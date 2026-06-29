namespace SmartTransportDispatch.Domain.Entities;

public class DriverLocation
{
    public long LocationId { get; set; }
    public int DriverId { get; set; }
    public long? RequestId { get; set; }
    public decimal Latitude { get; set; }
    public decimal Longitude { get; set; }
    public decimal? Speed { get; set; }
    public decimal? Heading { get; set; }
    public DateTime RecordedAt { get; set; }

    public Driver Driver { get; set; } = null!;
    public TransportRequest? Request { get; set; }
}
