using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SmartTransportDispatch.Application.DTOs.Geofences;
using SmartTransportDispatch.Application.Services.Interfaces;
using SmartTransportDispatch.Domain.Common;

namespace SmartTransportDispatch.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class GeofencesController : ControllerBase
{
    private readonly IGeofenceService _geofenceService;

    public GeofencesController(IGeofenceService geofenceService)
    {
        _geofenceService = geofenceService;
    }

    [HttpGet]
    public async Task<ActionResult<List<GeofenceDto>>> List(CancellationToken cancellationToken)
        => Ok(await _geofenceService.ListAsync(cancellationToken));

    [HttpPost]
    [Authorize(Roles = Roles.Administrador)]
    public async Task<ActionResult<GeofenceDto>> Create(
        CreateGeofenceDto dto, CancellationToken cancellationToken)
    {
        var result = await _geofenceService.CreateAsync(dto, cancellationToken);
        return CreatedAtAction(nameof(List), result);
    }

    [HttpDelete("{geofenceId:int}")]
    [Authorize(Roles = Roles.Administrador)]
    public async Task<IActionResult> Deactivate(int geofenceId, CancellationToken cancellationToken)
    {
        await _geofenceService.DeactivateAsync(geofenceId, cancellationToken);
        return NoContent();
    }

    [HttpGet("events")]
    [Authorize(Roles = $"{Roles.Administrador},{Roles.OperadorCentral}")]
    public async Task<ActionResult<List<GeofenceEventDto>>> GetEvents(
        [FromQuery] int? geofenceId,
        [FromQuery] int? driverId,
        [FromQuery] DateTime? fromDate,
        [FromQuery] DateTime? toDate,
        CancellationToken cancellationToken)
        => Ok(await _geofenceService.GetEventsAsync(geofenceId, driverId, fromDate, toDate, cancellationToken));
}
