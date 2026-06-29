namespace SmartTransportDispatch.Application.DTOs.Dashboard;

public class DashboardSummaryDto
{
    public int RequestsToday { get; set; }
    public int ActiveRequests { get; set; }
    public double AverageResponseMinutes { get; set; }   // Pendiente -> Asignada
    public double AverageArrivalMinutes { get; set; }     // Asignada -> LlegoAlPunto
    public int CancelledRequests { get; set; }
    public int CompletedRequests { get; set; }
    public int ActiveDrivers { get; set; }
    public int AvailableVehicles { get; set; }
    public int BusyVehicles { get; set; }
}

public class ChartPointDto
{
    public string Label { get; set; } = null!;
    public int Count { get; set; }
}

public class ZoneRequestStatDto
{
    public string ZoneName { get; set; } = null!;
    public int Count { get; set; }
    public int GuestQrCount { get; set; }
    public int InternalCount { get; set; }
}

public class DashboardFilterDto
{
    public DateTime? FromDate { get; set; }
    public DateTime? ToDate { get; set; }
}

public enum ChartGranularity
{
    Hour,
    Day,
    Week,
    Month
}
