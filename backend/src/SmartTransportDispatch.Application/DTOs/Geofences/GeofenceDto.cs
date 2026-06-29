namespace SmartTransportDispatch.Application.DTOs.Geofences;

public class GeofenceDto
{
    public int GeofenceId { get; set; }
    public string Name { get; set; } = null!;
    public string ZoneType { get; set; } = null!;
    public int? ZoneId { get; set; }
    public decimal CenterLatitude { get; set; }
    public decimal CenterLongitude { get; set; }
    public decimal RadiusMeters { get; set; }
    public bool IsActive { get; set; }
}

public class CreateGeofenceDto
{
    public string Name { get; set; } = null!;
    public string ZoneType { get; set; } = null!;
    public int? ZoneId { get; set; }
    public decimal CenterLatitude { get; set; }
    public decimal CenterLongitude { get; set; }
    public decimal RadiusMeters { get; set; } = 50;
}

public class GeofenceEventDto
{
    public long EventId { get; set; }
    public int GeofenceId { get; set; }
    public string GeofenceName { get; set; } = null!;
    public int DriverId { get; set; }
    public string DriverName { get; set; } = null!;
    public string EventType { get; set; } = null!;
    public DateTime OccurredAt { get; set; }
    public int? DurationSeconds { get; set; }
}
