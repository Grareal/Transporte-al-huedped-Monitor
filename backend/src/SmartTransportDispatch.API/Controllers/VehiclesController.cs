using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SmartTransportDispatch.Application.Common.Models;
using SmartTransportDispatch.Application.DTOs.Vehicles;
using SmartTransportDispatch.Application.Services.Interfaces;
using SmartTransportDispatch.Domain.Common;

namespace SmartTransportDispatch.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class VehiclesController : ControllerBase
{
    private readonly IVehicleService _vehicleService;

    public VehiclesController(IVehicleService vehicleService)
    {
        _vehicleService = vehicleService;
    }

    [HttpGet]
    public async Task<ActionResult<PagedResult<VehicleDto>>> List(
        [FromQuery] string? status,
        [FromQuery] PagedRequest request,
        CancellationToken cancellationToken)
        => Ok(await _vehicleService.ListAsync(status, request, cancellationToken));

    [HttpGet("{vehicleId:int}")]
    public async Task<ActionResult<VehicleDto>> GetById(int vehicleId, CancellationToken cancellationToken)
        => Ok(await _vehicleService.GetByIdAsync(vehicleId, cancellationToken));

    [HttpPost]
    [Authorize(Roles = Roles.Administrador)]
    public async Task<ActionResult<VehicleDto>> Create(
        CreateVehicleDto dto, CancellationToken cancellationToken)
    {
        var vehicle = await _vehicleService.CreateAsync(dto, cancellationToken);
        return CreatedAtAction(nameof(GetById), new { vehicleId = vehicle.VehicleId }, vehicle);
    }

    [HttpPut("{vehicleId:int}")]
    [Authorize(Roles = $"{Roles.Administrador},{Roles.OperadorCentral}")]
    public async Task<ActionResult<VehicleDto>> Update(
        int vehicleId, UpdateVehicleDto dto, CancellationToken cancellationToken)
        => Ok(await _vehicleService.UpdateAsync(vehicleId, dto, cancellationToken));

    [HttpDelete("{vehicleId:int}")]
    [Authorize(Roles = Roles.Administrador)]
    public async Task<IActionResult> Deactivate(int vehicleId, CancellationToken cancellationToken)
    {
        await _vehicleService.DeactivateAsync(vehicleId, cancellationToken);
        return NoContent();
    }
}
