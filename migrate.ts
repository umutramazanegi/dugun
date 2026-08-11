import { getConnection } from './db';

export async function runMigrations() {
  try {
    const pool = await getConnection();
    
    // 1. Users (Login bilgileri)
    await pool.request().query(`
      IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Users' and xtype='U')
      BEGIN
        CREATE TABLE Users (
          id INT IDENTITY(1,1) PRIMARY KEY,
          username NVARCHAR(100) UNIQUE,
          password NVARCHAR(255),
          role VARCHAR(20),
          assignedSlug VARCHAR(100),
          createdAt DATETIME DEFAULT GETDATE()
        );
        INSERT INTO Users (username, password, role, assignedSlug) VALUES ('admin', 'admin', 'admin', 'umut-ayse');
        INSERT INTO Users (username, password, role, assignedSlug) VALUES ('misafir', 'misafir', 'company', 'ayse-mert');
      END
    `);

    // Ensure columns exist on Users table if created earlier
    const userColumns = [
      { name: 'assignedSlug', type: 'VARCHAR(100)' },
      { name: 'createdAt', type: 'DATETIME DEFAULT GETDATE()' }
    ];
    for (const col of userColumns) {
      try {
        await pool.request().query(`
          IF COL_LENGTH('Users', '${col.name}') IS NULL
          BEGIN
            ALTER TABLE Users ADD ${col.name} ${col.type};
          END
        `);
      } catch (colErr) {
        console.warn(`Users column check error for ${col.name}:`, colErr);
      }
    }

    // 2. Invitations (Davetiyeler) - Table structure creation
    await pool.request().query(`
      IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Invitations' and xtype='U')
      BEGIN
        CREATE TABLE Invitations (
          id INT IDENTITY(1,1) PRIMARY KEY,
          slug VARCHAR(100) UNIQUE,
          brideName NVARCHAR(100),
          groomName NVARCHAR(100),
          weddingDate DATETIME,
          location NVARCHAR(500),
          companyId INT,
          createdAt DATETIME DEFAULT GETDATE()
        );
      END
    `);

    // 3. Ensure all columns exist on Invitations table individually
    const columns = [
      { name: 'brideParents', type: 'NVARCHAR(200)' },
      { name: 'groomParents', type: 'NVARCHAR(200)' },
      { name: 'kinaDate', type: 'NVARCHAR(200)' },
      { name: 'kinaLocation', type: 'NVARCHAR(500)' },
      { name: 'ibanNumber', type: 'NVARCHAR(100)' },
      { name: 'ibanHolder', type: 'NVARCHAR(100)' },
      { name: 'templateId', type: "VARCHAR(50) DEFAULT 'gokyuzu'" },
      { name: 'pin', type: 'VARCHAR(20)' },
      { name: 'audioUrl', type: 'NVARCHAR(500)' },
      { name: 'openingVideoUrl', type: 'NVARCHAR(500)' },
      { name: 'heroPhotoUrl', type: 'NVARCHAR(500)' },
      { name: 'galleryUrls', type: 'NVARCHAR(MAX)' },
      { name: 'email', type: 'NVARCHAR(200)' },
      { name: 'driveFolderUrl', type: "NVARCHAR(500) DEFAULT 'https://drive.google.com/drive/folders/1R_Tue6eXJFXVNPHRsDpzZ1T2C7Pir0Rp?usp=drive_link'" }
    ];

    for (const col of columns) {
      try {
        await pool.request().query(`
          IF COL_LENGTH('Invitations', '${col.name}') IS NULL
          BEGIN
            ALTER TABLE Invitations ADD ${col.name} ${col.type};
          END
        `);
      } catch (colErr) {
        console.warn(`Invitations column check error for ${col.name}:`, colErr);
      }
    }

    // 4. Seed initial records into Invitations (now that all columns are guaranteed to exist)
    await pool.request().query(`
      IF NOT EXISTS (SELECT * FROM Invitations WHERE slug = 'umut-ayse')
      BEGIN
        INSERT INTO Invitations (
          slug, brideName, groomName, brideParents, groomParents, 
          weddingDate, location, kinaDate, kinaLocation, 
          ibanNumber, ibanHolder, templateId, pin, audioUrl
        ) VALUES (
          'umut-ayse', 
          'Ayşe', 
          'Umut', 
          'Fatma & Ali Yılmaz', 
          'Aysel & Hasan Demir', 
          '2026-09-15T19:30:00', 
          'Boğaz Garden Wedding, Beşiktaş / İstanbul', 
          '14 Eylül 2026 - 19:00', 
          'Lale Sultan Kına Salonu, Beşiktaş / İstanbul', 
          'TR12 0006 2000 0000 0000 0000 00', 
          'Umut Demir', 
          'gokyuzu', 
          '1234',
          'https://drive.google.com/file/d/1o3dd7gsUOuxDP339yhzIBE6vhauxiOXZ/view?usp=sharing'
        );
      END
    `);

    await pool.request().query(`
      IF NOT EXISTS (SELECT * FROM Invitations WHERE slug = 'ayse-mert')
      BEGIN
        INSERT INTO Invitations (
          slug, brideName, groomName, brideParents, groomParents, 
          weddingDate, location, kinaDate, kinaLocation, 
          ibanNumber, ibanHolder, templateId, pin, audioUrl
        ) VALUES (
          'ayse-mert', 
          'Ayşe', 
          'Mert', 
          'Fatma & Ali Yılmaz', 
          'Aysel & Hasan Demir', 
          '2026-09-15T19:30:00', 
          'Hayal Düğün Salonu, Beşiktaş / İstanbul', 
          '14 Eylül 2026 - 19:00', 
          'Lale Sultan Kına Salonu, Beşiktaş / İstanbul', 
          'TR12 0006 2000 0000 0000 0000 00', 
          'Mert Yılmaz', 
          'gokyuzu', 
          '1234',
          'https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3?filename=wedding-piano-113527.mp3'
        );
      END
    `);

    // 5. Guests (Misafirler / LCV)
    await pool.request().query(`
      IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Guests' and xtype='U')
      BEGIN
        CREATE TABLE Guests (
          id INT IDENTITY(1,1) PRIMARY KEY,
          invitationId INT FOREIGN KEY REFERENCES Invitations(id),
          name NVARCHAR(100),
          guestCount INT,
          notes NVARCHAR(MAX),
          status NVARCHAR(50),
          createdAt DATETIME DEFAULT GETDATE()
        );
      END
    `);

    await pool.request().query(`
      IF NOT EXISTS (SELECT * FROM Guests)
      BEGIN
        DECLARE @InvId INT;
        SELECT TOP 1 @InvId = id FROM Invitations ORDER BY id ASC;
        IF @InvId IS NOT NULL
        BEGIN
          INSERT INTO Guests (invitationId, name, guestCount, notes, status) VALUES (@InvId, 'Ahmet Yılmaz', 2, 'Vegan menü rica ediyoruz.', 'onaylandi');
          INSERT INTO Guests (invitationId, name, guestCount, notes, status) VALUES (@InvId, 'Selin Kaya', 1, '-', 'onaylandi');
          INSERT INTO Guests (invitationId, name, guestCount, notes, status) VALUES (@InvId, 'Mehmet Demir', 0, 'Yurtdışında olacağım, mutluluklar.', 'katilamiyor');
        END
      END
    `);

    // 6. Gallery (Anı Duvarı / Fotoğraf-Video)
    await pool.request().query(`
      IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Gallery' and xtype='U')
      BEGIN
        CREATE TABLE Gallery (
          id INT IDENTITY(1,1) PRIMARY KEY,
          invitationId INT FOREIGN KEY REFERENCES Invitations(id),
          guestName NVARCHAR(100),
          type VARCHAR(20),
          content NVARCHAR(MAX),
          timestamp NVARCHAR(50),
          createdAt DATETIME DEFAULT GETDATE()
        );
      END
    `);

    await pool.request().query(`
      IF NOT EXISTS (SELECT * FROM Gallery)
      BEGIN
        DECLARE @InvId2 INT;
        SELECT TOP 1 @InvId2 = id FROM Invitations ORDER BY id ASC;
        IF @InvId2 IS NOT NULL
        BEGIN
          INSERT INTO Gallery (invitationId, guestName, type, content, timestamp) VALUES (@InvId2, 'Canan Teyze', 'text', 'Canım çocuklarım, bir ömür mutluluklar!', 'Şimdi');
          INSERT INTO Gallery (invitationId, guestName, type, content, timestamp) VALUES (@InvId2, 'Mert''in Kuzeni', 'image', 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?q=80&w=400&auto=format&fit=crop', '10 dk önce');
        END
      END
    `);

    // 7. Orders (Siparişler)
    await pool.request().query(`
      IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Orders' and xtype='U')
      BEGIN
        CREATE TABLE Orders (
          id INT IDENTITY(1,1) PRIMARY KEY,
          customerName NVARCHAR(100),
          phone NVARCHAR(50),
          packageId VARCHAR(50),
          templateId VARCHAR(50),
          status VARCHAR(50) DEFAULT 'pending',
          createdAt DATETIME DEFAULT GETDATE()
        );
      END
    `);

    // 8. Platform Settings
    await pool.request().query(`
      IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='PlatformSettings' and xtype='U')
      BEGIN
        CREATE TABLE PlatformSettings (
          id INT IDENTITY(1,1) PRIMARY KEY,
          settingKey VARCHAR(50) UNIQUE,
          settingValue NVARCHAR(MAX)
        );
        INSERT INTO PlatformSettings (settingKey, settingValue) VALUES ('whatsappNumber', '+905435073342');
        INSERT INTO PlatformSettings (settingKey, settingValue) VALUES ('driveFolderUrl', 'https://drive.google.com/drive/folders/1R_Tue6eXJFXVNPHRsDpzZ1T2C7Pir0Rp?usp=drive_link');
      END
      ELSE
      BEGIN
        UPDATE PlatformSettings SET settingValue = '+905435073342' WHERE settingKey = 'whatsappNumber';
        IF NOT EXISTS (SELECT * FROM PlatformSettings WHERE settingKey = 'driveFolderUrl')
          INSERT INTO PlatformSettings (settingKey, settingValue) VALUES ('driveFolderUrl', 'https://drive.google.com/drive/folders/1R_Tue6eXJFXVNPHRsDpzZ1T2C7Pir0Rp?usp=drive_link');
      END
    `);

    console.log('Database migrated successfully with all required tables and mock data.');
  } catch (err) {
    console.error('Migration failed:', err);
  }
}

