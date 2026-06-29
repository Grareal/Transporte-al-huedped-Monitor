namespace SmartTransportDispatch.Domain.Entities;

public class Geofence
{
    public int GeofenceId { get; set; }
    public string Name { get; set; } = null!;
    public string ZoneType { get; set; } = null!; // Lobby, Recepcion, Estacionamiento, Restaurante, Habitaciones, AreaServicio, Otro
    public int? ZoneId { get; set; }
    public decimal CenterLatitude { get; set; }
    public decimal CenterLongitude { get; set; }
    public decimal RadiusMeters { get; set; } = 50;
    public string? PolygonGeoJson { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public Zone? Zone { get; set; }
    public ICollection<GeofenceEvent> Events { get; set; } = new List<GeofenceEvent>();
}
