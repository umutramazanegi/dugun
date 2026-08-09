import { getConnection } from './db';

export async function runMigrations() {
  try {
    const pool = await getConnection();
    
    // Users (Login bilgileri)
    await pool.request().query(`
      IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Users' and xtype='U')
      BEGIN
        CREATE TABLE Users (
          id INT IDENTITY(1,1) PRIMARY KEY,
          username NVARCHAR(100) UNIQUE,
          password NVARCHAR(255),
          role VARCHAR(20)
        );
        INSERT INTO Users (username, password, role) VALUES ('admin', 'admin', 'admin');
        INSERT INTO Users (username, password, role) VALUES ('misafir', 'misafir', 'company');
      END
    `);

    // Invitations (Davetiyeler)
    await pool.request().query(`
      IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Invitations' and xtype='U')
      BEGIN
        CREATE TABLE Invitations (
          id INT IDENTITY(1,1) PRIMARY KEY,
          slug VARCHAR(100) UNIQUE,
          brideName NVARCHAR(100),
          groomName NVARCHAR(100),
          brideParents NVARCHAR(200),
          groomParents NVARCHAR(200),
          weddingDate DATETIME,
          location NVARCHAR(500),
          kinaDate NVARCHAR(200),
          kinaLocation NVARCHAR(500),
          ibanNumber NVARCHAR(100),
          ibanHolder NVARCHAR(100),
          templateId VARCHAR(50) DEFAULT 'gokyuzu',
          companyId INT,
          pin VARCHAR(20),
          audioUrl NVARCHAR(500),
          createdAt DATETIME DEFAULT GETDATE()
        );
        INSERT INTO Invitations (slug, brideName, groomName, brideParents, groomParents, weddingDate, location, kinaDate, kinaLocation, ibanNumber, ibanHolder, templateId, pin, audioUrl) 
        VALUES (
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
          'https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3?filename=wedding-piano-113527.mp3'
        );
      END
      ELSE
      BEGIN
        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Invitations') AND name = 'pin')
            ALTER TABLE Invitations ADD pin VARCHAR(20);
        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Invitations') AND name = 'audioUrl')
            ALTER TABLE Invitations ADD audioUrl NVARCHAR(500);
        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Invitations') AND name = 'brideParents')
            ALTER TABLE Invitations ADD brideParents NVARCHAR(200);
        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Invitations') AND name = 'groomParents')
            ALTER TABLE Invitations ADD groomParents NVARCHAR(200);
        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Invitations') AND name = 'kinaDate')
            ALTER TABLE Invitations ADD kinaDate NVARCHAR(200);
        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Invitations') AND name = 'kinaLocation')
            ALTER TABLE Invitations ADD kinaLocation NVARCHAR(500);
        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Invitations') AND name = 'ibanNumber')
            ALTER TABLE Invitations ADD ibanNumber NVARCHAR(100);
        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Invitations') AND name = 'ibanHolder')
            ALTER TABLE Invitations ADD ibanHolder NVARCHAR(100);
        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Invitations') AND name = 'templateId')
            ALTER TABLE Invitations ADD templateId VARCHAR(50) DEFAULT 'gokyuzu';
      END
    `);

    // Guests (Misafirler / LCV)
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
        DECLARE @InvId INT;
        SELECT @InvId = id FROM Invitations WHERE slug = 'ayse-mert';
        IF @InvId IS NOT NULL
        BEGIN
          INSERT INTO Guests (invitationId, name, guestCount, notes, status) VALUES (@InvId, 'Ahmet Yılmaz', 2, 'Vegan menü rica ediyoruz.', 'onaylandi');
          INSERT INTO Guests (invitationId, name, guestCount, notes, status) VALUES (@InvId, 'Selin Kaya', 1, '-', 'onaylandi');
          INSERT INTO Guests (invitationId, name, guestCount, notes, status) VALUES (@InvId, 'Mehmet Demir', 0, 'Yurtdışında olacağım, mutluluklar.', 'katilamiyor');
        END
      END
    `);

    // Gallery (Anı Duvarı / Fotoğraf-Video)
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
        DECLARE @InvId2 INT;
        SELECT @InvId2 = id FROM Invitations WHERE slug = 'ayse-mert';
        IF @InvId2 IS NOT NULL
        BEGIN
          INSERT INTO Gallery (invitationId, guestName, type, content, timestamp) VALUES (@InvId2, 'Canan Teyze', 'text', 'Canım çocuklarım, bir ömür mutluluklar!', 'Şimdi');
          INSERT INTO Gallery (invitationId, guestName, type, content, timestamp) VALUES (@InvId2, 'Mert''in Kuzeni', 'image', 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?q=80&w=400&auto=format&fit=crop', '10 dk önce');
        END
      END
    `);

    // Orders (Siparişler)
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

    // Platform Settings
    await pool.request().query(`
      IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='PlatformSettings' and xtype='U')
      BEGIN
        CREATE TABLE PlatformSettings (
          id INT IDENTITY(1,1) PRIMARY KEY,
          settingKey VARCHAR(50) UNIQUE,
          settingValue NVARCHAR(MAX)
        );
        INSERT INTO PlatformSettings (settingKey, settingValue) VALUES ('whatsappNumber', '+905435073342');
      END
      ELSE
      BEGIN
        UPDATE PlatformSettings SET settingValue = '+905435073342' WHERE settingKey = 'whatsappNumber';
      END
    `);

    console.log('Database migrated successfully with all required tables and mock data.');
  } catch (err) {
    console.error('Migration failed:', err);
  }
}
