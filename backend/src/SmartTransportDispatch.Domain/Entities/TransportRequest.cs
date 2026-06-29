using SmartTransportDispatch.Domain.Enums;

namespace SmartTransportDispatch.Domain.Entities;

public class TransportRequest
{
    public long RequestId { get; set; }
    public string Folio { get; set; } = null!;

    public int RequesterUserId { get; set; }

    public decimal OriginLatitude { get; set; }
    public decimal OriginLongitude { get; set; }
    public string? OriginDescription { get; set; }
    public int? OriginZoneId { get; set; }

    public decimal DestinationLatitude { get; set; }
    public decimal DestinationLongitude { get; set; }
    public string? DestinationDescription { get; set; }
    public int? DestinationZoneId { get; set; }

    public string RequestType { get; set; } = "General";
    public RequestPriority Priority { get; set; } = RequestPriority.Normal;
    public string? Comments { get; set; }
    public RequestStatus Status { get; set; } = RequestStatus.Pendiente;

    public int? AssignedDriverId { get; set; }
    public int? AssignedByUserId { get; set; }
    public DateTime? AssignedAt { get; set; }
    public DateTime? StartedAt { get; set; }
    public DateTime? ArrivedAt { get; set; }
    public DateTime? AttendingAt { get; set; }
    public DateTime? FinishedAt { get; set; }
    public DateTime? CancelledAt { get; set; }
    public int? CancelledByUserId { get; set; }
    public string? CancellationReason { get; set; }

    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }

    public User RequesterUser { get; set; } = null!;
    public Driver? AssignedDriver { get; set; }
    public User? AssignedByUser { get; set; }
    public User? CancelledByUser { get; set; }
    public Zone? OriginZone { get; set; }
    public Zone? DestinationZone { get; set; }
    public ICollection<RequestStatusHistory> StatusHistory { get; set; } = new List<RequestStatusHistory>();
    public ICollection<DriverLocation> RelatedLocations { get; set; } = new List<DriverLocation>();
}
