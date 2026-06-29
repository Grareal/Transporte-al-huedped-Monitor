namespace SmartTransportDispatch.Application.DTOs.Locations;

/// <summary>DTO emitido por SignalR y consultas REST de ubicación.</summary>
public class DriverLocationDto
{
    public int DriverId { get; set; }
    public string DriverName { get; set; } = null!;
    public string Status { get; set; } = null!;
    public int? VehicleId { get; set; }
    public string? VehiclePlate { get; set; }
    public decimal Latitude { get; set; }
    public decimal Longitude { get; set; }
    public decimal? Speed { get; set; }
    public decimal? Heading { get; set; }
    public DateTime RecordedAt { get; set; }
    public long? ActiveRequestId { get; set; }
}

/// <summary>Payload que envía la app del conductor cada 5 segundos.</summary>
public class GpsPingDto
{
    public decimal Latitude { get; set; }
    public decimal Longitude { get; set; }
    public decimal? Speed { get; set; }
    public decimal? Heading { get; set; }
    public DateTime Timestamp { get; set; }
}

public class DriverRouteDto
{
    public int DriverId { get; set; }
    public long? RequestId { get; set; }
    public List<RoutePointDto> Points { get; set; } = new();
}

public class RoutePointDto
{
    public decimal Latitude { get; set; }
    public decimal Longitude { get; set; }
    public decimal? Speed { get; set; }
    public DateTime RecordedAt { get; set; }
}
