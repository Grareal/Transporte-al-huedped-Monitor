/* ============================================================================
   Smart Transport Dispatch - Datos semilla
   ============================================================================ */
USE SmartTransportDispatch;
GO

-- Zonas base de un resort/hotel
INSERT INTO dbo.Zones (Name, Description) VALUES
    (N'Lobby Principal',        N'Recepción y acceso principal'),
    (N'Estacionamiento General', N'Área de estacionamiento de huéspedes'),
    (N'Zona de Restaurantes',   N'Conjunto de restaurantes del resort'),
    (N'Torre Habitaciones A',   N'Edificio de habitaciones - Torre A'),
    (N'Torre Habitaciones B',   N'Edificio de habitaciones - Torre B'),
    (N'Área de Servicio',       N'Zona de mantenimiento y personal'),
    (N'Aeropuerto / Traslados', N'Punto de traslados externos');
GO

-- Usuario administrador inicial (password: Admin#2026 -> hash BCrypt generado por la API en el seeding real)
-- Este INSERT es solo de referencia; el hash real se genera vía Infrastructure.Seed al levantar la API por primera vez.

-- Geocercas de ejemplo (coordenadas de muestra, ajustar a la propiedad real)
INSERT INTO dbo.Geofences (Name, ZoneType, ZoneId, CenterLatitude, CenterLongitude, RadiusMeters) VALUES
    (N'Geocerca Lobby',          N'Lobby',           1, 20.6534000, -105.2253000, 40),
    (N'Geocerca Estacionamiento',N'Estacionamiento',  2, 20.6540000, -105.2260000, 60),
    (N'Geocerca Restaurantes',   N'Restaurante',      3, 20.6530000, -105.2245000, 50),
    (N'Geocerca Torre A',        N'Habitaciones',     4, 20.6545000, -105.2270000, 70),
    (N'Geocerca Torre B',        N'Habitaciones',     5, 20.6550000, -105.2280000, 70),
    (N'Geocerca Servicio',       N'AreaServicio',      6, 20.6520000, -105.2230000, 40);
GO

PRINT 'Datos semilla insertados correctamente.';
GO
