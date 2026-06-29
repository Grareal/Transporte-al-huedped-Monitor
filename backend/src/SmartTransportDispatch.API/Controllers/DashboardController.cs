using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SmartTransportDispatch.Application.DTOs.Dashboard;
using SmartTransportDispatch.Application.Services.Interfaces;
using SmartTransportDispatch.Domain.Common;
using SmartTransportDispatch.Infrastructure.Persistence;

namespace SmartTransportDispatch.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = $"{Roles.Administrador},{Roles.OperadorCentral}")]
public class DashboardController : ControllerBase
{
    private readonly IDashboardService _dashboardService;
    private readonly AppDbContext _db;

    public DashboardController(IDashboardService dashboardService, AppDbContext db)
    {
        _dashboardService = dashboardService;
        _db = db;
    }

    [HttpGet("summary")]
    public async Task<ActionResult<DashboardSummaryDto>> GetSummary(
        [FromQuery] DashboardFilterDto filter, CancellationToken cancellationToken)
        => Ok(await _dashboardService.GetSummaryAsync(filter, cancellationToken));

    [HttpGet("chart/requests")]
    public async Task<ActionResult<List<ChartPointDto>>> GetRequestsChart(
        [FromQuery] ChartGranularity granularity = ChartGranularity.Day,
        [FromQuery] DashboardFilterDto? filter = null,
        CancellationToken cancellationToken = default)
        => Ok(await _dashboardService.GetRequestsChartAsync(granularity, filter ?? new(), cancellationToken));

    [HttpGet("zone-requests")]
    public async Task<ActionResult<List<ZoneRequestStatDto>>> GetZoneRequests(
        [FromQuery] int days = 30, CancellationToken cancellationToken = default)
    {
        var from = DateTime.UtcNow.AddDays(-days);

        var stats = await _db.TransportRequests
            .AsNoTracking()
            .Where(r => r.CreatedAt >= from && r.IsActive)
            .GroupBy(r => new
            {
                r.OriginZoneId,
                ZoneName = r.OriginZone != null ? r.OriginZone.Name : "Sin zona",
                IsGuest   = r.RequestType == "Huésped QR"
            })
            .Select(g => new
            {
                g.Key.ZoneName,
                g.Key.IsGuest,
                Count = g.Count()
            })
            .ToListAsync(cancellationToken);

        var result = stats
            .GroupBy(x => x.ZoneName)
            .Select(g => new ZoneRequestStatDto
            {
                ZoneName     = g.Key,
                Count        = g.Sum(x => x.Count),
                GuestQrCount = g.Where(x => x.IsGuest).Sum(x => x.Count),
                InternalCount = g.Where(x => !x.IsGuest).Sum(x => x.Count),
            })
            .OrderByDescending(x => x.Count)
            .ToList();

        return Ok(result);
    }
}
