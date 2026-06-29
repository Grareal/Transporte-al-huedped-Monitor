using SmartTransportDispatch.Domain.Enums;

namespace SmartTransportDispatch.Domain.Entities;

public class GeofenceEvent
{
    public long EventId { get; set; }
    public int GeofenceId { get; set; }
    public int DriverId { get; set; }
    public GeofenceEventType EventType { get; set; }
    public DateTime OccurredAt { get; set; } = DateTime.UtcNow;
    public int? DurationSeconds { get; set; }

    public Geofence Geofence { get; set; } = null!;
    public Driver Driver { get; set; } = null!;
}
