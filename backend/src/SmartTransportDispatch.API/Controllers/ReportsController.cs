using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SmartTransportDispatch.Domain.Common;
using SmartTransportDispatch.Infrastructure.Persistence;

namespace SmartTransportDispatch.API.Controllers;

[ApiController]
[Route("api/reports")]
[Authorize(Roles = $"{Roles.Administrador},{Roles.OperadorCentral}")]
public class ReportsController : ControllerBase
{
    private readonly AppDbContext _db;

    public ReportsController(AppDbContext db) => _db = db;

    [HttpGet("requests")]
    public async Task<ActionResult<List<RequestReportRow>>> GetRequests(
        [FromQuery] DateTime? from,
        [FromQuery] DateTime? to,
        [FromQuery] string?   status,
        [FromQuery] int?      zoneId,
        [FromQuery] string?   requestType,
        CancellationToken     ct)
    {
        var fromDate = from ?? DateTime.UtcNow.AddDays(-30);
        var toDate   = to   ?? DateTime.UtcNow;

        var query = _db.TransportRequests
            .AsNoTracking()
            .Where(r =>
                r.CreatedAt >= fromDate &&
                r.CreatedAt <= toDate   &&
                r.IsActive)
            .Include(r => r.RequesterUser)
            .Include(r => r.AssignedDriver).ThenInclude(d => d.User)
            .Include(r => r.AssignedDriver).ThenInclude(d => d.Vehicle)
            .Include(r => r.OriginZone)
            .Include(r => r.DestinationZone)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(status))
            query = query.Where(r => r.Status.ToString() == status);

        if (zoneId.HasValue)
            query = query.Where(r => r.OriginZoneId == zoneId || r.DestinationZoneId == zoneId);

        if (!string.IsNullOrWhiteSpace(requestType))
            query = query.Where(r => r.RequestType == requestType);

        var rows = await query
            .OrderByDescending(r => r.CreatedAt)
            .Select(r => new RequestReportRow
            {
                RequestId          = r.RequestId,
                Folio              = r.Folio,
                CreatedAt          = r.CreatedAt,
                Status             = r.Status.ToString(),
                Priority           = r.Priority.ToString(),
                RequestType        = r.RequestType,
                RequesterName      = r.RequesterUser != null ? r.RequesterUser.FullName : "—",
                OriginZone         = r.OriginZone    != null ? r.OriginZone.Name    : "—",
                DestinationZone    = r.DestinationZone != null ? r.DestinationZone.Name : "—",
                OriginDescription  = r.OriginDescription,
                DestDescription    = r.DestinationDescription,
                DriverName         = r.AssignedDriver != null ? r.AssignedDriver.User.FullName : "—",
                VehiclePlate       = r.AssignedDriver != null && r.AssignedDriver.Vehicle != null
                                        ? r.AssignedDriver.Vehicle.Plate : "—",
                AssignedAt         = r.AssignedAt,
                StartedAt          = r.StartedAt,
                ArrivedAt          = r.ArrivedAt,
                FinishedAt         = r.FinishedAt,
                CancelledAt        = r.CancelledAt,
                CancellationReason = r.CancellationReason,
                Comments           = r.Comments,
                ResponseMinutes    = r.AssignedAt.HasValue
                    ? (double?)(r.AssignedAt.Value - r.CreatedAt).TotalMinutes : null,
                ArrivalMinutes     = r.AssignedAt.HasValue && r.ArrivedAt.HasValue
                    ? (double?)(r.ArrivedAt.Value - r.AssignedAt.Value).TotalMinutes : null,
                TotalMinutes       = r.FinishedAt.HasValue
                    ? (double?)(r.FinishedAt.Value - r.CreatedAt).TotalMinutes : null,
            })
            .Take(5000)
            .ToListAsync(ct);

        return Ok(rows);
    }
}

public class RequestReportRow
{
    public long      RequestId          { get; set; }
    public string    Folio              { get; set; } = null!;
    public DateTime  CreatedAt          { get; set; }
    public string    Status             { get; set; } = null!;
    public string    Priority           { get; set; } = null!;
    public string    RequestType        { get; set; } = null!;
    public string    RequesterName      { get; set; } = null!;
    public string    OriginZone         { get; set; } = null!;
    public string    DestinationZone    { get; set; } = null!;
    public string?   OriginDescription  { get; set; }
    public string?   DestDescription    { get; set; }
    public string    DriverName         { get; set; } = null!;
    public string    VehiclePlate       { get; set; } = null!;
    public DateTime? AssignedAt         { get; set; }
    public DateTime? StartedAt          { get; set; }
    public DateTime? ArrivedAt          { get; set; }
    public DateTime? FinishedAt         { get; set; }
    public DateTime? CancelledAt        { get; set; }
    public string?   CancellationReason { get; set; }
    public string?   Comments           { get; set; }
    public double?   ResponseMinutes    { get; set; }
    public double?   ArrivalMinutes     { get; set; }
    public double?   TotalMinutes       { get; set; }
}
