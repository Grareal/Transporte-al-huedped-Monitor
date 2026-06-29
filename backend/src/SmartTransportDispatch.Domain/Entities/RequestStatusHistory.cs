using SmartTransportDispatch.Domain.Enums;

namespace SmartTransportDispatch.Domain.Entities;

public class RequestStatusHistory
{
    public long HistoryId { get; set; }
    public long RequestId { get; set; }
    public RequestStatus Status { get; set; }
    public int? ChangedByUserId { get; set; }
    public DateTime ChangedAt { get; set; } = DateTime.UtcNow;
    public string? Comments { get; set; }

    public TransportRequest Request { get; set; } = null!;
    public User? ChangedByUser { get; set; }
}
