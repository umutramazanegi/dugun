import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import sql from 'mssql';
import cors from 'cors';
import dotenv from 'dotenv';
import { getConnection } from './db';
import { runMigrations } from './migrate';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // Veritabanı tablolarını ve mock verileri oluştur
  await runMigrations();

  // API Routes
  app.post('/api/login', async (req, res) => {
    try {
      const { username, password, loginType } = req.body;
      const pool = await getConnection();
      
      const roleToMatch = loginType === 'platform' ? 'admin' : 'company';
      
      const result = await pool.request()
        .input('username', sql.NVarChar, username)
        .input('password', sql.NVarChar, password)
        .input('role', sql.VarChar, roleToMatch)
        .query('SELECT id, username, role FROM Users WHERE username = @username AND password = @password AND role = @role');
        
      if (result.recordset.length > 0) {
        res.json({ success: true, user: result.recordset[0] });
      } else {
        res.status(401).json({ success: false, message: 'Geçersiz kullanıcı adı veya şifre' });
      }
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  // Google Drive & Audio Proxy Endpoint
  app.get('/api/proxy-audio', async (req, res) => {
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

      let fetchUrl = typeof rawUrl === 'string' ? rawUrl : '';
      if (driveId) {
        fetchUrl = `https://lh3.googleusercontent.com/d/${driveId}`;
      }

      if (!fetchUrl) {
        return res.status(400).send('Audio URL or Drive ID required');
      }

      let response = await fetch(fetchUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        }
      });

      if (!response.ok && driveId) {
        fetchUrl = `https://docs.google.com/uc?export=download&id=${driveId}`;
        response = await fetch(fetchUrl, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
          }
        });
      }

      const contentType = response.headers.get('content-type') || 'audio/mpeg';
      res.setHeader('Content-Type', contentType.includes('html') ? 'audio/mpeg' : contentType);
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Cache-Control', 'public, max-age=3600');

      const arrayBuffer = await response.arrayBuffer();
      res.send(Buffer.from(arrayBuffer));
    } catch (err) {
      console.error('Proxy audio error:', err);
      res.status(500).send('Audio load error');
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
      const { guestName, type, content, weddingSlug } = req.body;
      const pool = await getConnection();
      
      const invResult = await pool.request()
        .input('slug', sql.VarChar, weddingSlug || 'ayse-mert')
        .query('SELECT id FROM Invitations WHERE slug = @slug');
        
      if (invResult.recordset.length === 0) {
        return res.status(404).json({ error: 'Davetiye bulunamadı' });
      }
      const invId = invResult.recordset[0].id;

      await pool.request()
        .input('invitationId', sql.Int, invId)
        .input('guestName', sql.NVarChar, guestName)
        .input('type', sql.VarChar, type)
        .input('content', sql.NVarChar, content)
        .input('timestamp', sql.NVarChar, 'Şimdi')
        .query('INSERT INTO Gallery (invitationId, guestName, type, content, timestamp) VALUES (@invitationId, @guestName, @type, @content, @timestamp)');
      res.json({ success: true });
    } catch (err) {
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

  app.post('/api/users', async (req, res) => {
    try {
      const { username, password, role } = req.body;
      const pool = await getConnection();
      await pool.request()
        .input('username', sql.NVarChar, username)
        .input('password', sql.NVarChar, password)
        .input('role', sql.VarChar, role || 'company')
        .query('INSERT INTO Users (username, password, role) VALUES (@username, @password, @role)');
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
        ibanNumber, ibanHolder, templateId, pin, audioUrl 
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
        .query(`
          INSERT INTO Invitations (
            slug, brideName, groomName, brideParents, groomParents,
            weddingDate, location, kinaDate, kinaLocation,
            ibanNumber, ibanHolder, templateId, pin, audioUrl
          ) VALUES (
            @slug, @brideName, @groomName, @brideParents, @groomParents,
            @weddingDate, @location, @kinaDate, @kinaLocation,
            @ibanNumber, @ibanHolder, @templateId, @pin, @audioUrl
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
        ibanNumber, ibanHolder, templateId, pin, audioUrl 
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
        .input('pin', sql.VarChar, pin)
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
            pin = ISNULL(@pin, pin)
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
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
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
