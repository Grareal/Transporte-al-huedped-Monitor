using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SmartTransportDispatch.Application.DTOs.Zones;
using SmartTransportDispatch.Application.Services.Interfaces;
using SmartTransportDispatch.Domain.Common;

namespace SmartTransportDispatch.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ZonesController : ControllerBase
{
    private readonly IZoneService _zoneService;

    public ZonesController(IZoneService zoneService)
    {
        _zoneService = zoneService;
    }

    [HttpGet]
    public async Task<ActionResult<List<ZoneDto>>> List(CancellationToken cancellationToken)
        => Ok(await _zoneService.ListAsync(cancellationToken));

    [HttpPost]
    [Authorize(Roles = Roles.Administrador)]
    public async Task<ActionResult<ZoneDto>> Create(
        CreateZoneDto dto, CancellationToken cancellationToken)
    {
        var zone = await _zoneService.CreateAsync(dto, cancellationToken);
        return CreatedAtAction(nameof(List), zone);
    }

    [HttpDelete("{zoneId:int}")]
    [Authorize(Roles = Roles.Administrador)]
    public async Task<IActionResult> Deactivate(int zoneId, CancellationToken cancellationToken)
    {
        await _zoneService.DeactivateAsync(zoneId, cancellationToken);
        return NoContent();
    }
}
