namespace SmartTransportDispatch.Domain.Entities;

public class Zone
{
    public int ZoneId { get; set; }
    public string Name { get; set; } = null!;
    public string? Description { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<Geofence> Geofences { get; set; } = new List<Geofence>();
    public ICollection<TransportRequest> OriginRequests { get; set; } = new List<TransportRequest>();
    public ICollection<TransportRequest> DestinationRequests { get; set; } = new List<TransportRequest>();
}
