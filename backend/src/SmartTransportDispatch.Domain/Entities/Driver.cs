using SmartTransportDispatch.Domain.Enums;

namespace SmartTransportDispatch.Domain.Entities;

public class Driver
{
    public int DriverId { get; set; }
    public int UserId { get; set; }
    public string LicenseNumber { get; set; } = null!;
    public int? VehicleId { get; set; }
    public DriverStatus Status { get; set; } = DriverStatus.Inactivo;
    public decimal? CurrentLatitude { get; set; }
    public decimal? CurrentLongitude { get; set; }
    public decimal? CurrentSpeed { get; set; }
    public DateTime? LastLocationUpdate { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public User User { get; set; } = null!;
    public Vehicle? Vehicle { get; set; }
    public ICollection<TransportRequest> AssignedRequests { get; set; } = new List<TransportRequest>();
    public ICollection<DriverLocation> LocationHistory { get; set; } = new List<DriverLocation>();
    public ICollection<GeofenceEvent> GeofenceEvents { get; set; } = new List<GeofenceEvent>();
}
