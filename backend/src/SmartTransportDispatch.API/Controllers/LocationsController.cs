using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SmartTransportDispatch.Application.Common.Interfaces;
using SmartTransportDispatch.Application.DTOs.Locations;
using SmartTransportDispatch.Application.Services.Interfaces;
using SmartTransportDispatch.Domain.Common;

namespace SmartTransportDispatch.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class LocationsController : ControllerBase
{
    private readonly ILocationService _locationService;
    private readonly ICurrentUserService _currentUser;

    public LocationsController(ILocationService locationService, ICurrentUserService currentUser)
    {
        _locationService = locationService;
        _currentUser = currentUser;
    }

    /// <summary>El conductor envía su posición GPS cada N segundos.</summary>
    [HttpPost("ping/{driverId:int}")]
    [Authorize(Roles = $"{Roles.Conductor},{Roles.Administrador}")]
    public async Task<ActionResult<DriverLocationDto>> Ping(
        int driverId, GpsPingDto dto, CancellationToken cancellationToken)
        => Ok(await _locationService.RecordGpsPingAsync(driverId, dto, cancellationToken));

    [HttpGet("live")]
    [Authorize(Roles = $"{Roles.Administrador},{Roles.OperadorCentral}")]
    public async Task<ActionResult<List<DriverLocationDto>>> GetLive(CancellationToken cancellationToken)
        => Ok(await _locationService.GetLiveLocationsAsync(cancellationToken));

    [HttpGet("route/{driverId:int}")]
    [Authorize(Roles = $"{Roles.Administrador},{Roles.OperadorCentral}")]
    public async Task<ActionResult<DriverRouteDto>> GetRoute(
        int driverId,
        [FromQuery] long? requestId,
        [FromQuery] DateTime? fromDate,
        [FromQuery] DateTime? toDate,
        CancellationToken cancellationToken)
        => Ok(await _locationService.GetRouteAsync(driverId, requestId, fromDate, toDate, cancellationToken));
}
