/* ============================================================================
   Smart Transport Dispatch - Script de creación de base de datos
   Motor: SQL Server 2019+
   ============================================================================ */

IF DB_ID(N'SmartTransportDispatch') IS NULL
BEGIN
    CREATE DATABASE SmartTransportDispatch;
END
GO

USE SmartTransportDispatch;
GO

/* ============================================================================
   1. ROLES
   ============================================================================ */
CREATE TABLE dbo.Roles (
    RoleId          INT IDENTITY(1,1)   NOT NULL,
    Name            NVARCHAR(50)        NOT NULL,
    Description     NVARCHAR(200)       NULL,
    CONSTRAINT PK_Roles PRIMARY KEY CLUSTERED (RoleId),
    CONSTRAINT UQ_Roles_Name UNIQUE (Name)
);
GO

INSERT INTO dbo.Roles (Name, Description) VALUES
    (N'Administrador',      N'Acceso total al sistema, configuración y reportes'),
    (N'OperadorCentral',    N'Gestiona el despacho: asigna, reasigna y monitorea solicitudes'),
    (N'Conductor',          N'Atiende solicitudes de transporte asignadas'),
    (N'UsuarioSolicitante', N'Solicita servicios de transporte interno');
GO

/* ============================================================================
   2. ZONAS (para filtrado por zona y geocercas)
   ============================================================================ */
CREATE TABLE dbo.Zones (
    ZoneId          INT IDENTITY(1,1)   NOT NULL,
    Name            NVARCHAR(100)       NOT NULL,
    Description     NVARCHAR(300)       NULL,
    IsActive        BIT                 NOT NULL CONSTRAINT DF_Zones_IsActive DEFAULT (1),
    CreatedAt       DATETIME2(0)        NOT NULL CONSTRAINT DF_Zones_CreatedAt DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT PK_Zones PRIMARY KEY CLUSTERED (ZoneId)
);
GO

/* ============================================================================
   3. USUARIOS
   ============================================================================ */
CREATE TABLE dbo.Users (
    UserId          INT IDENTITY(1,1)   NOT NULL,
    RoleId          INT                 NOT NULL,
    Username        NVARCHAR(50)        NOT NULL,
    Email           NVARCHAR(150)       NOT NULL,
    PasswordHash    NVARCHAR(255)       NOT NULL,
    FullName        NVARCHAR(150)       NOT NULL,
    Phone           NVARCHAR(20)        NULL,
    RoomOrLocation  NVARCHAR(100)       NULL,        -- habitación / área del solicitante
    IsActive        BIT                 NOT NULL CONSTRAINT DF_Users_IsActive DEFAULT (1),
    CreatedAt       DATETIME2(0)        NOT NULL CONSTRAINT DF_Users_CreatedAt DEFAULT (SYSUTCDATETIME()),
    UpdatedAt       DATETIME2(0)        NULL,
    CONSTRAINT PK_Users PRIMARY KEY CLUSTERED (UserId),
    CONSTRAINT UQ_Users_Username UNIQUE (Username),
    CONSTRAINT UQ_Users_Email UNIQUE (Email),
    CONSTRAINT FK_Users_Roles FOREIGN KEY (RoleId) REFERENCES dbo.Roles (RoleId)
);
GO

CREATE INDEX IX_Users_RoleId ON dbo.Users (RoleId);
GO

/* ============================================================================
   4. REFRESH TOKENS (JWT)
   ============================================================================ */
CREATE TABLE dbo.RefreshTokens (
    TokenId         BIGINT IDENTITY(1,1) NOT NULL,
    UserId          INT                  NOT NULL,
    Token           NVARCHAR(400)        NOT NULL,
    ExpiresAt       DATETIME2(0)         NOT NULL,
    CreatedAt       DATETIME2(0)         NOT NULL CONSTRAINT DF_RefreshTokens_CreatedAt DEFAULT (SYSUTCDATETIME()),
    RevokedAt       DATETIME2(0)         NULL,
    CONSTRAINT PK_RefreshTokens PRIMARY KEY CLUSTERED (TokenId),
    CONSTRAINT FK_RefreshTokens_Users FOREIGN KEY (UserId) REFERENCES dbo.Users (UserId)
);
GO

CREATE INDEX IX_RefreshTokens_UserId ON dbo.RefreshTokens (UserId);
CREATE UNIQUE INDEX UQ_RefreshTokens_Token ON dbo.RefreshTokens (Token);
GO

/* ============================================================================
   5. VEHÍCULOS
   ============================================================================ */
CREATE TABLE dbo.Vehicles (
    VehicleId       INT IDENTITY(1,1)   NOT NULL,
    Plate           NVARCHAR(20)        NOT NULL,
    Brand           NVARCHAR(50)        NOT NULL,
    Model           NVARCHAR(50)        NOT NULL,
    Year            SMALLINT            NULL,
    Capacity        TINYINT             NOT NULL CONSTRAINT DF_Vehicles_Capacity DEFAULT (4),
    VehicleType     NVARCHAR(30)        NOT NULL CONSTRAINT DF_Vehicles_Type DEFAULT (N'Carrito'), -- Carrito, Van, Sedan, Camioneta
    Status          NVARCHAR(20)        NOT NULL CONSTRAINT DF_Vehicles_Status DEFAULT (N'Disponible'), -- Disponible, Ocupado, Mantenimiento, Inactivo
    IsActive        BIT                 NOT NULL CONSTRAINT DF_Vehicles_IsActive DEFAULT (1),
    CreatedAt       DATETIME2(0)        NOT NULL CONSTRAINT DF_Vehicles_CreatedAt DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT PK_Vehicles PRIMARY KEY CLUSTERED (VehicleId),
    CONSTRAINT UQ_Vehicles_Plate UNIQUE (Plate)
);
GO

CREATE INDEX IX_Vehicles_Status ON dbo.Vehicles (Status);
GO

/* ============================================================================
   6. CONDUCTORES
   ============================================================================ */
CREATE TABLE dbo.Drivers (
    DriverId            INT IDENTITY(1,1)   NOT NULL,
    UserId              INT                 NOT NULL,
    LicenseNumber       NVARCHAR(30)        NOT NULL,
    VehicleId           INT                 NULL,
    Status              NVARCHAR(20)        NOT NULL CONSTRAINT DF_Drivers_Status DEFAULT (N'Inactivo'), -- Disponible, Ocupado, Inactivo, Descanso
    CurrentLatitude     DECIMAL(10,7)       NULL,
    CurrentLongitude    DECIMAL(10,7)       NULL,
    CurrentSpeed        DECIMAL(5,2)        NULL,
    LastLocationUpdate  DATETIME2(0)        NULL,
    IsActive            BIT                 NOT NULL CONSTRAINT DF_Drivers_IsActive DEFAULT (1),
    CreatedAt           DATETIME2(0)        NOT NULL CONSTRAINT DF_Drivers_CreatedAt DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT PK_Drivers PRIMARY KEY CLUSTERED (DriverId),
    CONSTRAINT UQ_Drivers_UserId UNIQUE (UserId),
    CONSTRAINT UQ_Drivers_License UNIQUE (LicenseNumber),
    CONSTRAINT FK_Drivers_Users FOREIGN KEY (UserId) REFERENCES dbo.Users (UserId),
    CONSTRAINT FK_Drivers_Vehicles FOREIGN KEY (VehicleId) REFERENCES dbo.Vehicles (VehicleId)
);
GO

CREATE INDEX IX_Drivers_Status ON dbo.Drivers (Status);
CREATE INDEX IX_Drivers_VehicleId ON dbo.Drivers (VehicleId);
GO

/* ============================================================================
   7. SOLICITUDES DE TRANSPORTE
   ============================================================================ */
CREATE TABLE dbo.TransportRequests (
    RequestId               BIGINT IDENTITY(1,1) NOT NULL,
    Folio                   NVARCHAR(20)         NOT NULL,
    RequesterUserId         INT                  NOT NULL,
    OriginLatitude          DECIMAL(10,7)        NOT NULL,
    OriginLongitude         DECIMAL(10,7)        NOT NULL,
    OriginDescription       NVARCHAR(200)        NULL,
    OriginZoneId            INT                  NULL,
    DestinationLatitude     DECIMAL(10,7)        NOT NULL,
    DestinationLongitude    DECIMAL(10,7)        NOT NULL,
    DestinationDescription  NVARCHAR(200)        NULL,
    DestinationZoneId       INT                  NULL,
    RequestType             NVARCHAR(30)         NOT NULL CONSTRAINT DF_Requests_Type DEFAULT (N'General'), -- General, Equipaje, Medica, VIP
    Priority                NVARCHAR(20)         NOT NULL CONSTRAINT DF_Requests_Priority DEFAULT (N'Normal'), -- Baja, Normal, Alta, Urgente
    Comments                NVARCHAR(500)        NULL,
    Status                  NVARCHAR(20)         NOT NULL CONSTRAINT DF_Requests_Status DEFAULT (N'Pendiente'),
        -- Pendiente, Asignada, EnCamino, LlegoAlPunto, Atendiendo, Finalizada, Cancelada
    AssignedDriverId        INT                  NULL,
    AssignedByUserId        INT                  NULL,
    AssignedAt              DATETIME2(0)         NULL,
    StartedAt               DATETIME2(0)         NULL,   -- EnCamino
    ArrivedAt               DATETIME2(0)         NULL,   -- LlegoAlPunto
    AttendingAt             DATETIME2(0)         NULL,   -- Atendiendo
    FinishedAt               DATETIME2(0)         NULL,   -- Finalizada
    CancelledAt              DATETIME2(0)         NULL,
    CancelledByUserId        INT                  NULL,
    CancellationReason        NVARCHAR(300)        NULL,
    IsActive                 BIT                  NOT NULL CONSTRAINT DF_Requests_IsActive DEFAULT (1), -- cancelación lógica, nunca se elimina
    CreatedAt                 DATETIME2(0)         NOT NULL CONSTRAINT DF_Requests_CreatedAt DEFAULT (SYSUTCDATETIME()),
    UpdatedAt                 DATETIME2(0)         NULL,
    CONSTRAINT PK_TransportRequests PRIMARY KEY CLUSTERED (RequestId),
    CONSTRAINT UQ_TransportRequests_Folio UNIQUE (Folio),
    CONSTRAINT FK_Requests_RequesterUser FOREIGN KEY (RequesterUserId) REFERENCES dbo.Users (UserId),
    CONSTRAINT FK_Requests_AssignedDriver FOREIGN KEY (AssignedDriverId) REFERENCES dbo.Drivers (DriverId),
    CONSTRAINT FK_Requests_AssignedByUser FOREIGN KEY (AssignedByUserId) REFERENCES dbo.Users (UserId),
    CONSTRAINT FK_Requests_CancelledByUser FOREIGN KEY (CancelledByUserId) REFERENCES dbo.Users (UserId),
    CONSTRAINT FK_Requests_OriginZone FOREIGN KEY (OriginZoneId) REFERENCES dbo.Zones (ZoneId),
    CONSTRAINT FK_Requests_DestinationZone FOREIGN KEY (DestinationZoneId) REFERENCES dbo.Zones (ZoneId),
    CONSTRAINT CK_Requests_Status CHECK (Status IN (N'Pendiente', N'Asignada', N'EnCamino', N'LlegoAlPunto', N'Atendiendo', N'Finalizada', N'Cancelada')),
    CONSTRAINT CK_Requests_Priority CHECK (Priority IN (N'Baja', N'Normal', N'Alta', N'Urgente'))
);
GO

CREATE INDEX IX_Requests_Status ON dbo.TransportRequests (Status);
CREATE INDEX IX_Requests_CreatedAt ON dbo.TransportRequests (CreatedAt DESC);
CREATE INDEX IX_Requests_RequesterUserId ON dbo.TransportRequests (RequesterUserId);
CREATE INDEX IX_Requests_AssignedDriverId ON dbo.TransportRequests (AssignedDriverId);
CREATE INDEX IX_Requests_IsActive_Status ON dbo.TransportRequests (IsActive, Status) INCLUDE (CreatedAt);
GO

/* ============================================================================
   8. HISTORIAL DE ESTADOS DE SOLICITUD
   ============================================================================ */
CREATE TABLE dbo.RequestStatusHistory (
    HistoryId       BIGINT IDENTITY(1,1) NOT NULL,
    RequestId       BIGINT               NOT NULL,
    Status          NVARCHAR(20)         NOT NULL,
    ChangedByUserId INT                  NULL,
    ChangedAt       DATETIME2(0)         NOT NULL CONSTRAINT DF_History_ChangedAt DEFAULT (SYSUTCDATETIME()),
    Comments        NVARCHAR(300)        NULL,
    CONSTRAINT PK_RequestStatusHistory PRIMARY KEY CLUSTERED (HistoryId),
    CONSTRAINT FK_History_Requests FOREIGN KEY (RequestId) REFERENCES dbo.TransportRequests (RequestId),
    CONSTRAINT FK_History_Users FOREIGN KEY (ChangedByUserId) REFERENCES dbo.Users (UserId)
);
GO

CREATE INDEX IX_History_RequestId ON dbo.RequestStatusHistory (RequestId, ChangedAt);
GO

/* ============================================================================
   9. UBICACIONES GPS (histórico, nunca se borra)
   ============================================================================ */
CREATE TABLE dbo.DriverLocations (
    LocationId      BIGINT IDENTITY(1,1) NOT NULL,
    DriverId        INT                  NOT NULL,
    RequestId       BIGINT               NULL,    -- solicitud que estaba atendiendo en ese momento, si aplica
    Latitude        DECIMAL(10,7)        NOT NULL,
    Longitude       DECIMAL(10,7)        NOT NULL,
    Speed           DECIMAL(5,2)         NULL,     -- km/h
    Heading         DECIMAL(5,2)         NULL,     -- grados 0-360
    RecordedAt      DATETIME2(3)         NOT NULL,
    CONSTRAINT PK_DriverLocations PRIMARY KEY CLUSTERED (LocationId),
    CONSTRAINT FK_Locations_Drivers FOREIGN KEY (DriverId) REFERENCES dbo.Drivers (DriverId),
    CONSTRAINT FK_Locations_Requests FOREIGN KEY (RequestId) REFERENCES dbo.TransportRequests (RequestId)
);
GO

CREATE INDEX IX_Locations_DriverId_RecordedAt ON dbo.DriverLocations (DriverId, RecordedAt DESC);
CREATE INDEX IX_Locations_RequestId ON dbo.DriverLocations (RequestId);
GO

/* ============================================================================
   10. GEOCERCAS
   ============================================================================ */
CREATE TABLE dbo.Geofences (
    GeofenceId      INT IDENTITY(1,1)   NOT NULL,
    Name            NVARCHAR(100)       NOT NULL,
    ZoneType        NVARCHAR(30)        NOT NULL, -- Lobby, Recepcion, Estacionamiento, Restaurante, Habitaciones, AreaServicio, Otro
    ZoneId          INT                 NULL,
    CenterLatitude  DECIMAL(10,7)       NOT NULL,
    CenterLongitude DECIMAL(10,7)       NOT NULL,
    RadiusMeters    DECIMAL(8,2)        NOT NULL CONSTRAINT DF_Geofences_Radius DEFAULT (50),
    PolygonGeoJson  NVARCHAR(MAX)       NULL,      -- opcional, geocercas poligonales
    IsActive        BIT                 NOT NULL CONSTRAINT DF_Geofences_IsActive DEFAULT (1),
    CreatedAt       DATETIME2(0)        NOT NULL CONSTRAINT DF_Geofences_CreatedAt DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT PK_Geofences PRIMARY KEY CLUSTERED (GeofenceId),
    CONSTRAINT FK_Geofences_Zones FOREIGN KEY (ZoneId) REFERENCES dbo.Zones (ZoneId),
    CONSTRAINT CK_Geofences_ZoneType CHECK (ZoneType IN (N'Lobby', N'Recepcion', N'Estacionamiento', N'Restaurante', N'Habitaciones', N'AreaServicio', N'Otro'))
);
GO

CREATE INDEX IX_Geofences_ZoneType ON dbo.Geofences (ZoneType);
GO

/* ============================================================================
   11. EVENTOS DE GEOCERCA (entrada / salida / permanencia)
   ============================================================================ */
CREATE TABLE dbo.GeofenceEvents (
    EventId         BIGINT IDENTITY(1,1) NOT NULL,
    GeofenceId      INT                  NOT NULL,
    DriverId        INT                  NOT NULL,
    EventType       NVARCHAR(10)         NOT NULL, -- Entrada, Salida
    OccurredAt      DATETIME2(0)         NOT NULL CONSTRAINT DF_GeofenceEvents_OccurredAt DEFAULT (SYSUTCDATETIME()),
    DurationSeconds INT                  NULL,      -- calculado al registrar la Salida
    CONSTRAINT PK_GeofenceEvents PRIMARY KEY CLUSTERED (EventId),
    CONSTRAINT FK_GeofenceEvents_Geofences FOREIGN KEY (GeofenceId) REFERENCES dbo.Geofences (GeofenceId),
    CONSTRAINT FK_GeofenceEvents_Drivers FOREIGN KEY (DriverId) REFERENCES dbo.Drivers (DriverId),
    CONSTRAINT CK_GeofenceEvents_Type CHECK (EventType IN (N'Entrada', N'Salida'))
);
GO

CREATE INDEX IX_GeofenceEvents_GeofenceId ON dbo.GeofenceEvents (GeofenceId, OccurredAt DESC);
CREATE INDEX IX_GeofenceEvents_DriverId ON dbo.GeofenceEvents (DriverId, OccurredAt DESC);
GO

PRINT 'Esquema Smart Transport Dispatch creado correctamente.';
GO
