using SmartTransportDispatch.Application.Common.Interfaces;
using SmartTransportDispatch.Application.DTOs.Dashboard;
using SmartTransportDispatch.Application.Services.Interfaces;
using SmartTransportDispatch.Domain.Enums;

namespace SmartTransportDispatch.Application.Services.Implementations;

public class DashboardService : IDashboardService
{
    private readonly IUnitOfWork _unitOfWork;

    public DashboardService(IUnitOfWork unitOfWork)
    {
        _unitOfWork = unitOfWork;
    }

    public async Task<DashboardSummaryDto> GetSummaryAsync(DashboardFilterDto filter, CancellationToken cancellationToken = default)
    {
        var today = DateTime.UtcNow.Date;
        var from = filter.FromDate ?? today;
        var to = filter.ToDate?.AddDays(1) ?? today.AddDays(1);

        var requests = await _unitOfWork.TransportRequests.ListAsync(
            r => r.CreatedAt >= from && r.CreatedAt < to,
            cancellationToken);

        var requestsToday = await _unitOfWork.TransportRequests.CountAsync(
            r => r.CreatedAt >= today && r.CreatedAt < today.AddDays(1), cancellationToken);

        var activeRequests = requests.Count(r =>
            r.Status != RequestStatus.Finalizada && r.Status != RequestStatus.Cancelada);

        var cancelledRequests = requests.Count(r => r.Status == RequestStatus.Cancelada);
        var completedRequests = requests.Count(r => r.Status == RequestStatus.Finalizada);

        // promedio de tiempo de respuesta (Pendiente → Asignada)
        var responseMinutes = requests
            .Where(r => r.AssignedAt.HasValue)
            .Select(r => (r.AssignedAt!.Value - r.CreatedAt).TotalMinutes)
            .ToList();

        // promedio de tiempo de llegada (Asignada → LlegoAlPunto)
        var arrivalMinutes = requests
            .Where(r => r.AssignedAt.HasValue && r.ArrivedAt.HasValue)
            .Select(r => (r.ArrivedAt!.Value - r.AssignedAt!.Value).TotalMinutes)
            .ToList();

        var activeDrivers = await _unitOfWork.Drivers.CountAsync(
            d => d.IsActive && d.Status == DriverStatus.Ocupado, cancellationToken);

        var availableVehicles = await _unitOfWork.Vehicles.CountAsync(
            v => v.IsActive && v.Status == VehicleStatus.Disponible, cancellationToken);

        var busyVehicles = await _unitOfWork.Vehicles.CountAsync(
            v => v.IsActive && v.Status == VehicleStatus.Ocupado, cancellationToken);

        return new DashboardSummaryDto
        {
            RequestsToday = requestsToday,
            ActiveRequests = activeRequests,
            AverageResponseMinutes = responseMinutes.Count > 0 ? responseMinutes.Average() : 0,
            AverageArrivalMinutes = arrivalMinutes.Count > 0 ? arrivalMinutes.Average() : 0,
            CancelledRequests = cancelledRequests,
            CompletedRequests = completedRequests,
            ActiveDrivers = activeDrivers,
            AvailableVehicles = availableVehicles,
            BusyVehicles = busyVehicles
        };
    }

    public async Task<List<ChartPointDto>> GetRequestsChartAsync(ChartGranularity granularity, DashboardFilterDto filter, CancellationToken cancellationToken = default)
    {
        var from = filter.FromDate ?? DateTime.UtcNow.AddDays(-7);
        var to = filter.ToDate ?? DateTime.UtcNow;

        var requests = await _unitOfWork.TransportRequests.ListAsync(
            r => r.CreatedAt >= from && r.CreatedAt <= to,
            cancellationToken);

        return granularity switch
        {
            ChartGranularity.Hour => requests
                .GroupBy(r => new DateTime(r.CreatedAt.Year, r.CreatedAt.Month, r.CreatedAt.Day, r.CreatedAt.Hour, 0, 0))
                .OrderBy(g => g.Key)
                .Select(g => new ChartPointDto { Label = g.Key.ToString("dd/MM HH:mm"), Count = g.Count() })
                .ToList(),

            ChartGranularity.Week => requests
                .GroupBy(r => System.Globalization.ISOWeek.GetWeekOfYear(r.CreatedAt))
                .OrderBy(g => g.Key)
                .Select(g => new ChartPointDto { Label = $"Semana {g.Key}", Count = g.Count() })
                .ToList(),

            ChartGranularity.Month => requests
                .GroupBy(r => new DateTime(r.CreatedAt.Year, r.CreatedAt.Month, 1))
                .OrderBy(g => g.Key)
                .Select(g => new ChartPointDto { Label = g.Key.ToString("MMM yyyy"), Count = g.Count() })
                .ToList(),

            _ => requests // Day (default)
                .GroupBy(r => r.CreatedAt.Date)
                .OrderBy(g => g.Key)
                .Select(g => new ChartPointDto { Label = g.Key.ToString("dd/MM"), Count = g.Count() })
                .ToList()
        };
    }
}
