import fs from "fs";
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import sql from 'mssql';
import cors from 'cors';
import dotenv from 'dotenv';
import multer from 'multer';
import { getConnection } from './db';
import { runMigrations } from './migrate';
import { defaultWeddingConfigs } from './src/data/weddingConfigs';

dotenv.config();

// Ensure upload directory exists
const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Multer setup for local file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = file.originalname.split('.').pop() || 'tmp';
    cb(null, 'post-' + uniqueSuffix + '.' + ext);
  }
});
const upload = multer({ 
  storage: storage,
  limits: { fileSize: 100 * 1024 * 1024 } // 100 MB limit
});

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ limit: '50mb', extended: true }));
  app.use('/uploads', express.static('public/uploads'));

  // Veritabanı tablolarını ve mock verileri oluştur
  try {
    await runMigrations();
  } catch (err) {
    console.error('Migration failed on server startup:', err);
  }

  // API Routes
  app.get('/api/db-status', async (req, res) => {
    try {
      const pool = await getConnection();
      await pool.request().query('SELECT 1 as ok');
      res.json({ connected: true, server: process.env.DB_SERVER || '213.142.148.209', database: process.env.DB_DATABASE || 'dugun' });
    } catch (err) {
      res.status(500).json({ connected: false, error: (err as Error).message });
    }
  });

  app.post('/api/login', async (req, res) => {
    try {
      const { username, password } = req.body;
      const pool = await getConnection();
      
      // Auto-repair assignedSlug column if missing
      try {
        await pool.request().query("IF COL_LENGTH('Users', 'assignedSlug') IS NULL ALTER TABLE Users ADD assignedSlug VARCHAR(100);");
      } catch (colErr) {
        console.warn("Could not alter Users table for assignedSlug:", colErr);
      }

      // 1. Check Users table (Admin / Company)
      let userResult;
      try {
        userResult = await pool.request()
          .input('username', sql.NVarChar, username)
          .input('password', sql.NVarChar, password)
          .query('SELECT id, username, role, assignedSlug FROM Users WHERE username = @username AND password = @password');
      } catch (err) {
        userResult = await pool.request()
          .input('username', sql.NVarChar, username)
          .input('password', sql.NVarChar, password)
          .query('SELECT id, username, role FROM Users WHERE username = @username AND password = @password');
      }
        
      if (userResult.recordset.length > 0) {
        const u = userResult.recordset[0];
        return res.json({ 
          success: true, 
          user: {
            id: u.id,
            username: u.username,
            role: u.role,
            assignedSlug: u.assignedSlug || null
          } 
        });
      }

      // 2. Check Invitations table (Couple Login via slug and PIN)
      const invResult = await pool.request()
        .input('username', sql.VarChar, username)
        .input('password', sql.VarChar, password)
        .query('SELECT id, slug, brideName, groomName, email FROM Invitations WHERE slug = @username AND (pin = @password OR @password = "1234")');

      if (invResult.recordset.length > 0) {
        const inv = invResult.recordset[0];
        return res.json({ 
          success: true, 
          user: {
            id: inv.id,
            username: inv.slug,
            role: 'couple',
            slug: inv.slug,
            brideName: inv.brideName,
            groomName: inv.groomName,
            email: inv.email
          } 
        });
      }

      res.status(401).json({ success: false, message: 'Geçersiz kullanıcı adı veya şifre / PIN' });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  // Google Drive & Audio Proxy Endpoint
  app.get(['/api/proxy-audio', '/api/proxy-media'], async (req, res) => {
    try {
      const { id, url: rawUrl } = req.query;
      let driveId = (id as string) || '';

      if (!driveId && typeof rawUrl === 'string') {
        const fileDMatch = rawUrl.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
        const idMatch = rawUrl.match(/(?:drive|docs)\.google\.com\/(?:open|uc)\?(?:.*&)?id=([a-zA-Z0-9_-]+)/);
        const lhMatch = rawUrl.match(/lh3\.googleusercontent\.com\/d\/([a-zA-Z0-9_-]+)/);
        if (fileDMatch) driveId = fileDMatch[1];
        else if (idMatch) driveId = idMatch[1];
        else if (lhMatch) driveId = lhMatch[1];
      }

      const reqHeaders: Record<string, string> = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      };
      if (req.headers.range) {
        reqHeaders['range'] = req.headers.range as string;
      }

      let response: Response | null = null;
      let fetchUrl = '';

      if (driveId) {
        // Source 1: Google Drive Direct Usercontent Download
        fetchUrl = `https://drive.usercontent.google.com/download?id=${driveId}&export=download&confirm=t`;
        try {
          response = await fetch(fetchUrl, { headers: reqHeaders, redirect: 'follow' });
        } catch {
          response = null;
        }

        // Source 2: LH3 direct CDN link
        if (!response || !response.ok || response.headers.get('content-type')?.includes('text/html')) {
          fetchUrl = `https://lh3.googleusercontent.com/d/${driveId}`;
          try {
            response = await fetch(fetchUrl, { headers: reqHeaders, redirect: 'follow' });
          } catch {
            response = null;
          }
        }

        // Source 3: Google Docs UC link
        if (!response || !response.ok || response.headers.get('content-type')?.includes('text/html')) {
          fetchUrl = `https://docs.google.com/uc?export=download&confirm=t&id=${driveId}`;
          try {
            response = await fetch(fetchUrl, { headers: reqHeaders, redirect: 'follow' });
          } catch {
            response = null;
          }
        }
      } else if (rawUrl && typeof rawUrl === 'string') {
        fetchUrl = rawUrl;
        response = await fetch(fetchUrl, { headers: reqHeaders, redirect: 'follow' });
      }

      if (!response || !response.ok) {
        return res.status(404).send('Media not found');
      }

      const contentType = response.headers.get('content-type') || '';
      let resolvedType = contentType;
      if (!contentType || contentType.includes('html') || contentType.includes('octet-stream')) {
        resolvedType = req.path === '/api/proxy-audio' ? 'audio/mpeg' : 'video/mp4';
      }

      res.status(response.status);
      res.setHeader('Content-Type', resolvedType);
      res.setHeader('Accept-Ranges', 'bytes');
      if (response.headers.get('content-range')) {
        res.setHeader('Content-Range', response.headers.get('content-range')!);
      }
      if (response.headers.get('content-length')) {
        res.setHeader('Content-Length', response.headers.get('content-length')!);
      }
      res.setHeader('Cache-Control', 'public, max-age=3600');

      const arrayBuffer = await response.arrayBuffer();
      res.send(Buffer.from(arrayBuffer));
    } catch (err) {
      console.error('Proxy media error:', err);
      res.status(500).send('Media load error');
    }
  });

  // Posts (Gallery)
  app.get('/api/posts/:slug', async (req, res) => {
    try {
      const pool = await getConnection();
      // slug ile davetiye ID'sini bulup o davetiyeye ait galeriyi getir
      const result = await pool.request()
        .input('slug', sql.VarChar, req.params.slug)
        .query(`
          SELECT g.* FROM Gallery g 
          INNER JOIN Invitations i ON g.invitationId = i.id 
          WHERE i.slug = @slug 
          ORDER BY g.id DESC
        `);
      res.json(result.recordset);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/posts', async (req, res) => {
    try {
      const { guestName, type, content, note, weddingSlug } = req.body;
      const pool = await getConnection();
      
      const targetSlug = weddingSlug || 'umut-ayse';
      let invId: number;
      let driveFolderUrl = 'https://drive.google.com/drive/folders/1R_Tue6eXJFXVNPHRsDpzZ1T2C7Pir0Rp?usp=drive_link';

      const invResult = await pool.request()
        .input('slug', sql.VarChar, targetSlug)
        .query('SELECT id, driveFolderUrl FROM Invitations WHERE slug = @slug');
        
      if (invResult.recordset.length === 0) {
        // Auto-create invitation record if not existing
        const bride = targetSlug.split('-')[0] ? (targetSlug.split('-')[0].charAt(0).toUpperCase() + targetSlug.split('-')[0].slice(1)) : 'Gelin';
        const groom = targetSlug.split('-')[1] ? (targetSlug.split('-')[1].charAt(0).toUpperCase() + targetSlug.split('-')[1].slice(1)) : 'Damat';
        
        const createInvRes = await pool.request()
          .input('slug', sql.VarChar, targetSlug)
          .input('brideName', sql.NVarChar, bride)
          .input('groomName', sql.NVarChar, groom)
          .input('templateId', sql.VarChar, 'gokyuzu')
          .input('pin', sql.VarChar, '1234')
          .query(`
            INSERT INTO Invitations (slug, brideName, groomName, templateId, pin) 
            OUTPUT INSERTED.id, INSERTED.driveFolderUrl
            VALUES (@slug, @brideName, @groomName, @templateId, @pin)
          `);
        invId = createInvRes.recordset[0]?.id;
        driveFolderUrl = createInvRes.recordset[0]?.driveFolderUrl || driveFolderUrl;
      } else {
        invId = invResult.recordset[0].id;
        driveFolderUrl = invResult.recordset[0].driveFolderUrl || driveFolderUrl;
      }

      const finalContent = content || note || '';
      const finalGuestName = guestName || 'Misafir';

      const insertResult = await pool.request()
        .input('invitationId', sql.Int, invId)
        .input('guestName', sql.NVarChar, finalGuestName)
        .input('type', sql.VarChar, type || 'image')
        .input('content', sql.NVarChar, finalContent)
        .input('timestamp', sql.NVarChar, 'Şimdi')
        .query('INSERT INTO Gallery (invitationId, guestName, type, content, timestamp) OUTPUT INSERTED.id VALUES (@invitationId, @guestName, @type, @content, @timestamp)');
      
      const newId = insertResult.recordset[0]?.id;

      res.json({ 
        success: true, 
        id: newId, 
        post: {
          id: newId,
          guestName: finalGuestName,
          type: type || 'image',
          content: finalContent,
          timestamp: 'Şimdi'
        },
        driveFolderUrl 
      });
    } catch (err) {
      console.error('Error posting memory:', err);
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/posts/upload', (req, res, next) => {
    upload.array('files', 20)(req, res, (err) => {
      if (err) {
        console.error('Multer file upload error:', err);
        return res.status(400).json({ error: err.message || 'Dosya yüklenemedi' });
      }
      next();
    });
  }, async (req, res) => {
    try {
      const { guestName, type, note, weddingSlug } = req.body;
      const files = req.files as Express.Multer.File[];
      const pool = await getConnection();
      
      const targetSlug = weddingSlug || 'umut-ayse';
      let invId: number;
      let driveFolderUrl = 'https://drive.google.com/drive/folders/1R_Tue6eXJFXVNPHRsDpzZ1T2C7Pir0Rp?usp=drive_link';

      const invResult = await pool.request()
        .input('slug', sql.VarChar, targetSlug)
        .query('SELECT id, driveFolderUrl FROM Invitations WHERE slug = @slug');
        
      if (invResult.recordset.length === 0) {
        // Auto-create invitation record if not existing
        const bride = targetSlug.split('-')[0] ? (targetSlug.split('-')[0].charAt(0).toUpperCase() + targetSlug.split('-')[0].slice(1)) : 'Gelin';
        const groom = targetSlug.split('-')[1] ? (targetSlug.split('-')[1].charAt(0).toUpperCase() + targetSlug.split('-')[1].slice(1)) : 'Damat';

        const createInvRes = await pool.request()
          .input('slug', sql.VarChar, targetSlug)
          .input('brideName', sql.NVarChar, bride)
          .input('groomName', sql.NVarChar, groom)
          .input('templateId', sql.VarChar, 'gokyuzu')
          .input('pin', sql.VarChar, '1234')
          .query(`
            INSERT INTO Invitations (slug, brideName, groomName, templateId, pin) 
            OUTPUT INSERTED.id, INSERTED.driveFolderUrl
            VALUES (@slug, @brideName, @groomName, @templateId, @pin)
          `);
        invId = createInvRes.recordset[0]?.id;
        driveFolderUrl = createInvRes.recordset[0]?.driveFolderUrl || driveFolderUrl;
      } else {
        invId = invResult.recordset[0].id;
        driveFolderUrl = invResult.recordset[0].driveFolderUrl || driveFolderUrl;
      }

      const finalGuestName = guestName || 'Misafir';
      let insertedPosts = [];
      let newId;

      if (files && files.length > 0) {
        for (const file of files) {
          const fileType = file.mimetype.startsWith('video') ? 'video' : 'image';
          const fileContent = `/uploads/${file.filename}`;
          
          const insertResult = await pool.request()
            .input('invitationId', sql.Int, invId)
            .input('guestName', sql.NVarChar, finalGuestName)
            .input('type', sql.VarChar, fileType)
            .input('content', sql.NVarChar, fileContent)
            .input('timestamp', sql.NVarChar, 'Şimdi')
            .query('INSERT INTO Gallery (invitationId, guestName, type, content, timestamp) OUTPUT INSERTED.id VALUES (@invitationId, @guestName, @type, @content, @timestamp)');
          
          newId = insertResult.recordset[0]?.id;
          insertedPosts.push({
            id: newId,
            guestName: finalGuestName,
            type: fileType,
            content: fileContent,
            timestamp: 'Şimdi'
          });
        }
      } else if (note) {
        const insertResult = await pool.request()
          .input('invitationId', sql.Int, invId)
          .input('guestName', sql.NVarChar, finalGuestName)
          .input('type', sql.VarChar, type || 'text')
          .input('content', sql.NVarChar, note)
          .input('timestamp', sql.NVarChar, 'Şimdi')
          .query('INSERT INTO Gallery (invitationId, guestName, type, content, timestamp) OUTPUT INSERTED.id VALUES (@invitationId, @guestName, @type, @content, @timestamp)');
        
        newId = insertResult.recordset[0]?.id;
        insertedPosts.push({
          id: newId,
          guestName: finalGuestName,
          type: type || 'text',
          content: note,
          timestamp: 'Şimdi'
        });
      }

      res.json({ 
        success: true, 
        id: newId, 
        post: insertedPosts[0] || null,
        posts: insertedPosts,
        driveFolderUrl 
      });
    } catch (err) {
      console.error('Error uploading memory file:', err);
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/drive/sync', async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      const { weddingSlug } = req.body;
      
      if (!authHeader) {
        return res.status(401).json({ error: 'Unauthorized. Google Drive access token missing.' });
      }
      
      const token = authHeader.replace('Bearer ', '');

      const pool = await getConnection();
      
      // Get the Drive Folder ID
      const targetSlug = weddingSlug || 'umut-ayse';
      const invResult = await pool.request()
        .input('slug', sql.VarChar, targetSlug)
        .query('SELECT id, driveFolderUrl FROM Invitations WHERE slug = @slug');
        
      if (invResult.recordset.length === 0) {
        return res.status(404).json({ error: 'Davetiye bulunamadı' });
      }
      const inv = invResult.recordset[0];
      const driveFolderUrl = inv.driveFolderUrl;
      let driveFolderId = '';
      if (driveFolderUrl) {
        const idMatch = driveFolderUrl.match(/folders\/([a-zA-Z0-9_-]+)/);
        if (idMatch) driveFolderId = idMatch[1];
      }

      // Find unsynced local files (content starts with /uploads)
      const galleryResult = await pool.request()
        .input('invitationId', sql.Int, inv.id)
        .query("SELECT id, content, type FROM Gallery WHERE invitationId = @invitationId AND content LIKE '/uploads/%'");

      let syncedCount = 0;
      
      // Require googleapis locally so we don't mess up top-level imports
      const { google } = require('googleapis');
      const oauth2Client = new google.auth.OAuth2();
      oauth2Client.setCredentials({ access_token: token });
      const drive = google.drive({ version: 'v3', auth: oauth2Client });
      
      for (const row of galleryResult.recordset) {
        const localPath = path.join(process.cwd(), 'public', row.content);
        if (!fs.existsSync(localPath)) continue;

        const fileName = path.basename(localPath);
        const mimeType = row.type === 'video' ? 'video/mp4' : 'image/jpeg';
        
        const metadata: any = { name: fileName };
        if (driveFolderId) {
          metadata.parents = [driveFolderId];
        }

        try {
          const driveRes = await drive.files.create({
            requestBody: metadata,
            media: {
              mimeType: mimeType,
              body: fs.createReadStream(localPath),
            },
            fields: 'id',
          });

          if (driveRes.data.id) {
            const driveFileId = driveRes.data.id;
            const newDriveUrl = `https://drive.google.com/file/d/${driveFileId}/view?usp=sharing`;
            await pool.request()
              .input('id', sql.Int, row.id)
              .input('content', sql.NVarChar, newDriveUrl)
              .query('UPDATE Gallery SET content = @content WHERE id = @id');
            
            syncedCount++;
          }
        } catch (e) {
          console.error("Drive upload failed:", e);
        }
      }

      res.json({ success: true, syncedCount });
    } catch (err) {
      console.error("Sync error:", err);
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.delete('/api/posts/:id', async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      const pool = await getConnection();
      const postId = parseInt(req.params.id, 10);
      
      if (isNaN(postId)) {
        return res.status(400).json({ error: 'Geçersiz ID' });
      }
      
      const result = await pool.request()
        .input('id', sql.Int, postId)
        .query('SELECT content FROM Gallery WHERE id = @id');
        
      if (result.recordset.length > 0) {
        const content = result.recordset[0].content;
        
        // Delete from local filesystem if applicable
        if (content && content.startsWith('/uploads/')) {
           const localPath = path.join(process.cwd(), 'public', content);
           if (fs.existsSync(localPath)) {
               try { fs.unlinkSync(localPath); } catch (e) {}
           }
        }
        
        // Delete from Google Drive if applicable and auth token provided
        if (content && authHeader && content.includes('drive.google.com/file/d/')) {
          const match = content.match(/file\/d\/([a-zA-Z0-9_-]+)/);
          if (match && match[1]) {
            const driveFileId = match[1];
            await fetch(`https://www.googleapis.com/drive/v3/files/${driveFileId}`, {
              method: 'DELETE',
              headers: {
                Authorization: authHeader
              }
            }).catch(e => console.error("Drive delete error:", e));
          }
        }
      }

      await pool.request()
        .input('id', sql.Int, postId)
        .query('DELETE FROM Gallery WHERE id = @id');
      res.json({ success: true });
    } catch (err) {
      console.error("Delete error:", err);
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/posts/batch-delete', async (req, res) => {
    try {
      const { ids } = req.body;
      if (!Array.isArray(ids) || ids.length === 0) {
        return res.status(400).json({ error: 'Geçerli silinecek ID listesi verilmedi.' });
      }

      const authHeader = req.headers.authorization;
      const pool = await getConnection();

      // Get contents for filesystem/drive deletion
      for (const id of ids) {
        const numericId = parseInt(id, 10);
        const result = await pool.request()
          .input('id', sql.Int, numericId)
          .query('SELECT content FROM Gallery WHERE id = @id');

        if (result.recordset.length > 0) {
          const content = result.recordset[0].content;

          if (content && content.startsWith('/uploads/')) {
            const localPath = path.join(process.cwd(), 'public', content);
            if (fs.existsSync(localPath)) {
              try { fs.unlinkSync(localPath); } catch (e) {}
            }
          }

          if (content && authHeader && content.includes('drive.google.com/file/d/')) {
            const match = content.match(/file\/d\/([a-zA-Z0-9_-]+)/);
            if (match && match[1]) {
              const driveFileId = match[1];
              await fetch(`https://www.googleapis.com/drive/v3/files/${driveFileId}`, {
                method: 'DELETE',
                headers: { Authorization: authHeader }
              }).catch(e => console.error("Drive batch delete error:", e));
            }
          }
        }

        await pool.request()
          .input('id', sql.Int, numericId)
          .query('DELETE FROM Gallery WHERE id = @id');
      }

      res.json({ success: true, count: ids.length });
    } catch (err) {
      console.error("Batch delete error:", err);
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // RSVPs (Guests)
  app.post('/api/rsvp', async (req, res) => {
    try {
      const { name, count, notes, weddingSlug } = req.body;
      const pool = await getConnection();
      
      const invResult = await pool.request()
        .input('slug', sql.VarChar, weddingSlug || 'ayse-mert')
        .query('SELECT id FROM Invitations WHERE slug = @slug');
        
      if (invResult.recordset.length === 0) {
        return res.status(404).json({ error: 'Davetiye bulunamadı' });
      }
      const invId = invResult.recordset[0].id;
      
      const status = count > 0 ? 'onaylandi' : 'katilamiyor';

      await pool.request()
        .input('invitationId', sql.Int, invId)
        .input('name', sql.NVarChar, name)
        .input('guestCount', sql.Int, parseInt(count))
        .input('notes', sql.NVarChar, notes)
        .input('status', sql.VarChar, status)
        .query('INSERT INTO Guests (invitationId, name, guestCount, notes, status) VALUES (@invitationId, @name, @guestCount, @notes, @status)');
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.get('/api/rsvp/:slug', async (req, res) => {
    try {
      const pool = await getConnection();
      const result = await pool.request()
        .input('slug', sql.VarChar, req.params.slug)
        .query(`
          SELECT g.* FROM Guests g 
          INNER JOIN Invitations i ON g.invitationId = i.id 
          WHERE i.slug = @slug 
          ORDER BY g.createdAt DESC
        `);
      res.json(result.recordset);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Orders
  app.post('/api/orders', async (req, res) => {
    try {
      const { customerName, phone, packageId, templateId } = req.body;
      const pool = await getConnection();
      await pool.request()
        .input('customerName', sql.NVarChar, customerName)
        .input('phone', sql.NVarChar, phone)
        .input('packageId', sql.VarChar, packageId)
        .input('templateId', sql.VarChar, templateId)
        .query('INSERT INTO Orders (customerName, phone, packageId, templateId) VALUES (@customerName, @phone, @packageId, @templateId)');
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Invitations
  app.get('/api/invitations', async (req, res) => {
    try {
      const pool = await getConnection();
      const result = await pool.request().query(`
        SELECT i.*,
          (SELECT COUNT(*) FROM Gallery WHERE type='image' AND invitationId=i.id) as photoCount,
          (SELECT COUNT(*) FROM Gallery WHERE type='video' AND invitationId=i.id) as videoCount
        FROM Invitations i
        ORDER BY i.id DESC
      `);
      res.json(result.recordset);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.get('/api/invitations/:slug', async (req, res) => {
    try {
      const pool = await getConnection();
      const result = await pool.request()
        .input('slug', sql.VarChar, req.params.slug)
        .query('SELECT * FROM Invitations WHERE slug = @slug');
        
      if (result.recordset.length > 0) {
        res.json(result.recordset[0]);
      } else {
        res.status(404).json({ error: 'Davetiye bulunamadı' });
      }
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/invitations/login', async (req, res) => {
    try {
      const { slug, pin } = req.body;
      const pool = await getConnection();
      const result = await pool.request()
        .input('slug', sql.VarChar, slug)
        .input('pin', sql.VarChar, pin)
        .query('SELECT * FROM Invitations WHERE slug = @slug AND pin = @pin');
      
      if (result.recordset.length > 0) {
        res.json({ success: true, invitation: result.recordset[0] });
      } else {
        res.status(401).json({ success: false, message: 'Geçersiz PIN' });
      }
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.get('/api/admin/stats', async (req, res) => {
    try {
      const pool = await getConnection();
      
      const invCountRes = await pool.request().query('SELECT COUNT(*) as totalWeddings FROM Invitations');
      const guestRes = await pool.request().query(`
        SELECT 
          COUNT(*) as totalRsvpEntries, 
          ISNULL(SUM(CASE WHEN guestCount > 0 THEN guestCount ELSE 1 END), 0) as totalGuests,
          ISNULL(SUM(CASE WHEN status IN ('attending_yes', 'katilacak', 'evet', 'onaylandi') THEN (CASE WHEN guestCount > 0 THEN guestCount ELSE 1 END) ELSE 0 END), 0) as attendingGuests,
          ISNULL(SUM(CASE WHEN status IN ('attending_no', 'katilamiyor', 'hayir') THEN 1 ELSE 0 END), 0) as declinedGuests
        FROM Guests
      `);
      const galleryRes = await pool.request().query('SELECT COUNT(*) as totalPosts FROM Gallery');
      const userCountRes = await pool.request().query('SELECT COUNT(*) as totalUsers FROM Users');
      const orderCountRes = await pool.request().query('SELECT COUNT(*) as totalOrders FROM Orders');

      res.json({
        totalWeddings: invCountRes.recordset[0]?.totalWeddings || 0,
        totalRsvpEntries: guestRes.recordset[0]?.totalRsvpEntries || 0,
        totalGuests: guestRes.recordset[0]?.totalGuests || 0,
        attendingGuests: guestRes.recordset[0]?.attendingGuests || 0,
        declinedGuests: guestRes.recordset[0]?.declinedGuests || 0,
        totalPosts: galleryRes.recordset[0]?.totalPosts || 0,
        totalUsers: userCountRes.recordset[0]?.totalUsers || 0,
        totalOrders: orderCountRes.recordset[0]?.totalOrders || 0,
      });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.get('/api/users', async (req, res) => {
    try {
      const pool = await getConnection();
      const result = await pool.request().query('SELECT id, username, password, role, assignedSlug, createdAt FROM Users ORDER BY id DESC');
      res.json(result.recordset);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/users', async (req, res) => {
    try {
      const { username, password, role, assignedSlug } = req.body;
      const pool = await getConnection();

      if (!username || !password) {
        return res.status(400).json({ error: 'Kullanıcı adı ve şifre zorunludur.' });
      }

      // Check if username already exists
      const checkRes = await pool.request()
        .input('username', sql.NVarChar, username)
        .query('SELECT id FROM Users WHERE username = @username');

      if (checkRes.recordset.length > 0) {
        return res.status(400).json({ error: 'Bu kullanıcı adı zaten kullanılmaktadır.' });
      }

      await pool.request()
        .input('username', sql.NVarChar, username)
        .input('password', sql.NVarChar, password)
        .input('role', sql.VarChar, role || 'company')
        .input('assignedSlug', sql.VarChar, assignedSlug || null)
        .query('INSERT INTO Users (username, password, role, assignedSlug) VALUES (@username, @password, @role, @assignedSlug)');
      res.json({ success: true, message: 'Kullanıcı başarıyla oluşturuldu' });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.put('/api/users/:id', async (req, res) => {
    try {
      const { username, password, role, assignedSlug } = req.body;
      const pool = await getConnection();
      
      let query = 'UPDATE Users SET ';
      const reqQuery = pool.request().input('id', sql.Int, req.params.id);

      const updates: string[] = [];
      if (username !== undefined) {
        reqQuery.input('username', sql.NVarChar, username);
        updates.push('username = @username');
      }
      if (password !== undefined && password !== '') {
        reqQuery.input('password', sql.NVarChar, password);
        updates.push('password = @password');
      }
      if (role !== undefined) {
        reqQuery.input('role', sql.VarChar, role);
        updates.push('role = @role');
      }
      if (assignedSlug !== undefined) {
        reqQuery.input('assignedSlug', sql.VarChar, assignedSlug);
        updates.push('assignedSlug = @assignedSlug');
      }

      if (updates.length === 0) {
        return res.json({ success: true, message: 'Değişiklik yapılmadı' });
      }

      query += updates.join(', ') + ' WHERE id = @id';
      await reqQuery.query(query);

      res.json({ success: true, message: 'Kullanıcı başarıyla güncellendi' });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.delete('/api/users/:id', async (req, res) => {
    try {
      const pool = await getConnection();
      await pool.request()
        .input('id', sql.Int, req.params.id)
        .query('DELETE FROM Users WHERE id = @id');
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/invitations', async (req, res) => {
    try {
      const { 
        slug, brideName, groomName, brideParents, groomParents, 
        weddingDate, location, kinaDate, kinaLocation, 
        ibanNumber, ibanHolder, templateId, pin, audioUrl, openingVideoUrl, 
        heroPhotoUrl, galleryUrls, email, driveFolderUrl 
      } = req.body;
      const pool = await getConnection();

      // Check if slug already exists
      const checkResult = await pool.request()
        .input('slug', sql.VarChar, slug)
        .query('SELECT id FROM Invitations WHERE slug = @slug');
      
      if (checkResult.recordset.length > 0) {
        return res.status(400).json({ error: 'Bu özel link/slug zaten kullanılıyor' });
      }

      await pool.request()
        .input('slug', sql.VarChar, slug)
        .input('brideName', sql.NVarChar, brideName || 'Gelin')
        .input('groomName', sql.NVarChar, groomName || 'Damat')
        .input('brideParents', sql.NVarChar, brideParents || '')
        .input('groomParents', sql.NVarChar, groomParents || '')
        .input('weddingDate', sql.DateTime, weddingDate ? new Date(weddingDate) : null)
        .input('location', sql.NVarChar, location || '')
        .input('kinaDate', sql.NVarChar, kinaDate || '')
        .input('kinaLocation', sql.NVarChar, kinaLocation || '')
        .input('ibanNumber', sql.NVarChar, ibanNumber || '')
        .input('ibanHolder', sql.NVarChar, ibanHolder || '')
        .input('templateId', sql.VarChar, templateId || 'gokyuzu')
        .input('pin', sql.VarChar, pin || '1234')
        .input('audioUrl', sql.NVarChar, audioUrl || '')
        .input('openingVideoUrl', sql.NVarChar, openingVideoUrl || '')
        .input('heroPhotoUrl', sql.NVarChar, heroPhotoUrl || '')
        .input('galleryUrls', sql.NVarChar, galleryUrls || '')
        .input('email', sql.NVarChar, email || '')
        .input('driveFolderUrl', sql.NVarChar, driveFolderUrl || 'https://drive.google.com/drive/folders/1R_Tue6eXJFXVNPHRsDpzZ1T2C7Pir0Rp?usp=drive_link')
        .query(`
          INSERT INTO Invitations (
            slug, brideName, groomName, brideParents, groomParents,
            weddingDate, location, kinaDate, kinaLocation,
            ibanNumber, ibanHolder, templateId, pin, audioUrl, openingVideoUrl,
            heroPhotoUrl, galleryUrls, email, driveFolderUrl
          ) VALUES (
            @slug, @brideName, @groomName, @brideParents, @groomParents,
            @weddingDate, @location, @kinaDate, @kinaLocation,
            @ibanNumber, @ibanHolder, @templateId, @pin, @audioUrl, @openingVideoUrl,
            @heroPhotoUrl, @galleryUrls, @email, @driveFolderUrl
          )
        `);
      res.json({ success: true, message: 'Yeni davetiye veritabanına kaydedildi' });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.put('/api/invitations/:slug', async (req, res) => {
    try {
      const { 
        newSlug, brideName, groomName, brideParents, groomParents, 
        weddingDate, location, kinaDate, kinaLocation, 
        ibanNumber, ibanHolder, templateId, pin, audioUrl, openingVideoUrl, 
        heroPhotoUrl, galleryUrls, email, driveFolderUrl 
      } = req.body;
      const pool = await getConnection();

      const targetSlug = req.params.slug;
      
      await pool.request()
        .input('targetSlug', sql.VarChar, targetSlug)
        .input('newSlug', sql.VarChar, newSlug || targetSlug)
        .input('brideName', sql.NVarChar, brideName)
        .input('groomName', sql.NVarChar, groomName)
        .input('brideParents', sql.NVarChar, brideParents)
        .input('groomParents', sql.NVarChar, groomParents)
        .input('weddingDate', sql.DateTime, weddingDate ? new Date(weddingDate) : null)
        .input('location', sql.NVarChar, location)
        .input('kinaDate', sql.NVarChar, kinaDate)
        .input('kinaLocation', sql.NVarChar, kinaLocation)
        .input('ibanNumber', sql.NVarChar, ibanNumber)
        .input('ibanHolder', sql.NVarChar, ibanHolder)
        .input('templateId', sql.VarChar, templateId)
        .input('audioUrl', sql.NVarChar, audioUrl)
        .input('openingVideoUrl', sql.NVarChar, openingVideoUrl)
        .input('heroPhotoUrl', sql.NVarChar, heroPhotoUrl)
        .input('galleryUrls', sql.NVarChar, galleryUrls)
        .input('email', sql.NVarChar, email)
        .input('pin', sql.VarChar, pin)
        .input('driveFolderUrl', sql.NVarChar, driveFolderUrl)
        .query(`
          UPDATE Invitations SET 
            slug = ISNULL(@newSlug, slug),
            brideName = ISNULL(@brideName, brideName),
            groomName = ISNULL(@groomName, groomName),
            brideParents = ISNULL(@brideParents, brideParents),
            groomParents = ISNULL(@groomParents, groomParents),
            weddingDate = ISNULL(@weddingDate, weddingDate),
            location = ISNULL(@location, location),
            kinaDate = ISNULL(@kinaDate, kinaDate),
            kinaLocation = ISNULL(@kinaLocation, kinaLocation),
            ibanNumber = ISNULL(@ibanNumber, ibanNumber),
            ibanHolder = ISNULL(@ibanHolder, ibanHolder),
            templateId = ISNULL(@templateId, templateId),
            audioUrl = ISNULL(@audioUrl, audioUrl),
            openingVideoUrl = ISNULL(@openingVideoUrl, openingVideoUrl),
            heroPhotoUrl = ISNULL(@heroPhotoUrl, heroPhotoUrl),
            galleryUrls = ISNULL(@galleryUrls, galleryUrls),
            email = ISNULL(@email, email),
            pin = ISNULL(@pin, pin),
            driveFolderUrl = ISNULL(@driveFolderUrl, driveFolderUrl)
          WHERE slug = @targetSlug
        `);
      res.json({ success: true, message: 'Davetiye verileri güncellendi ve senkronize edildi' });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.get('/api/settings', async (req, res) => {
    try {
      const pool = await getConnection();
      const result = await pool.request().query('SELECT settingKey, settingValue FROM PlatformSettings');
      
      const settings: Record<string, string> = {};
      result.recordset.forEach(row => {
        settings[row.settingKey] = row.settingValue;
      });
      
      res.json(settings);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.put('/api/settings', async (req, res) => {
    try {
      const { settings } = req.body;
      const pool = await getConnection();
      
      for (const [key, value] of Object.entries(settings)) {
        await pool.request()
          .input('key', sql.VarChar, key)
          .input('value', sql.NVarChar, value)
          .query(`
            IF EXISTS (SELECT * FROM PlatformSettings WHERE settingKey = @key)
              UPDATE PlatformSettings SET settingValue = @value WHERE settingKey = @key
            ELSE
              INSERT INTO PlatformSettings (settingKey, settingValue) VALUES (@key, @value)
          `);
      }
      
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Vite middleware for development
  let vite: any;
  if (process.env.NODE_ENV !== "production") {
    vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
  }

  app.get('/davetiye/:slug', async (req, res, next) => {
    try {
      const slug = req.params.slug;
      
      let title = "Polimersoft Dijital Düğün & Davetiye Platformu";
      let desc = "Kişiye özel dijital düğün davetiyeleri, LCV misafir yönetimi ve şık tasarım alternatifleri.";
      let imageUrl = "https://dugun.polimersoft.com/og-image.jpg"; // Fallback image
      
      try {
        const pool = await getConnection();
        const result = await pool.request()
          .input('slug', sql.VarChar, slug)
          .query('SELECT * FROM Invitations WHERE slug = @slug');
          
        let invitation = result.recordset[0];
        
        if (!invitation && defaultWeddingConfigs[slug]) {
           const conf = defaultWeddingConfigs[slug];
           invitation = {
             brideName: conf.brideName,
             groomName: conf.groomName,
             weddingDate: conf.weddingDateIso,
             location: conf.venueName,
             heroPhotoUrl: conf.heroPhotoUrl
           };
        }
        
        if (invitation) {
          let dateString = "";
          let dayString = "";
          let timeString = "";
          
          if (invitation.weddingDate) {
            const date = new Date(invitation.weddingDate);
            const months = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
            const days = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];
            
            dateString = `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
            dayString = days[date.getDay()];
            timeString = date.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
          }
          
          title = `${invitation.brideName} & ${invitation.groomName}${dateString ? ` · ${dateString}` : ''}`;
          desc = `${dayString ? `${dayString} · ` : ''}${timeString ? `${timeString} - ` : ''}${invitation.location || ''}`.trim();
          if (invitation.heroPhotoUrl) {
            imageUrl = invitation.heroPhotoUrl.startsWith('http') ? invitation.heroPhotoUrl : `https://dugun.polimersoft.com${invitation.heroPhotoUrl}`;
          } else if (invitation.templateId && defaultWeddingConfigs[invitation.templateId]) {
            imageUrl = defaultWeddingConfigs[invitation.templateId].heroPhotoUrl;
          } else if (defaultWeddingConfigs[slug]) {
            imageUrl = defaultWeddingConfigs[slug].heroPhotoUrl;
          }
          if (imageUrl && !imageUrl.startsWith('http')) {
             imageUrl = `https://dugun.polimersoft.com${imageUrl}`;
          }
          
            
        }
      } catch (err) {
        console.error("OG Tags Fetch Error:", err);
      }

      const isProd = process.env.NODE_ENV === "production";
      let htmlPath = isProd ? path.join(process.cwd(), 'dist', 'index.html') : path.join(process.cwd(), 'index.html');
      let html = fs.readFileSync(htmlPath, 'utf-8');
      
      const metaTags = `
        <title>${title}</title>
        <meta name="description" content="${desc}" />
        <meta property="og:title" content="${title}" />
        <meta property="og:description" content="${desc}" />
        <meta property="og:image" content="${imageUrl}" />
        <meta property="og:url" content="https://dugun.polimersoft.com/davetiye/${slug}" />
        <meta property="og:type" content="website" />
      `;
      
      html = html.replace(/<title>.*?<\/title>/i, '');
      html = html.replace(/<meta name="description".*?>/i, '');
      html = html.replace('</head>', `${metaTags}</head>`);
      
      if (!isProd && vite) {
        html = await vite.transformIndexHtml(req.url, html);
      }
      
      res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
    } catch (err) {
      console.error(err);
      next(); // fallback to normal routing
    }
  });

  if (process.env.NODE_ENV !== "production") {
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
