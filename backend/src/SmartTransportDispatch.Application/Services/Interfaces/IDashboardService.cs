using SmartTransportDispatch.Application.DTOs.Dashboard;

namespace SmartTransportDispatch.Application.Services.Interfaces;

public interface IDashboardService
{
    Task<DashboardSummaryDto> GetSummaryAsync(DashboardFilterDto filter, CancellationToken cancellationToken = default);
    Task<List<ChartPointDto>> GetRequestsChartAsync(ChartGranularity granularity, DashboardFilterDto filter, CancellationToken cancellationToken = default);
}
