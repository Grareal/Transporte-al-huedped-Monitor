using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SmartTransportDispatch.Application.Common.Models;
using SmartTransportDispatch.Application.DTOs.Drivers;
using SmartTransportDispatch.Application.DTOs.Locations;
using SmartTransportDispatch.Application.Services.Interfaces;
using SmartTransportDispatch.Domain.Common;

namespace SmartTransportDispatch.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class DriversController : ControllerBase
{
    private readonly IDriverService _driverService;

    public DriversController(IDriverService driverService)
    {
        _driverService = driverService;
    }

    [HttpGet]
    [Authorize(Roles = $"{Roles.Administrador},{Roles.OperadorCentral}")]
    public async Task<ActionResult<PagedResult<DriverDto>>> List(
        [FromQuery] string? status,
        [FromQuery] PagedRequest request,
        CancellationToken cancellationToken)
        => Ok(await _driverService.ListAsync(status, request, cancellationToken));

    [HttpGet("{driverId:int}")]
    public async Task<ActionResult<DriverDto>> GetById(int driverId, CancellationToken cancellationToken)
        => Ok(await _driverService.GetByIdAsync(driverId, cancellationToken));

    [HttpGet("by-user/{userId:int}")]
    public async Task<ActionResult<DriverDto>> GetByUserId(int userId, CancellationToken cancellationToken)
        => Ok(await _driverService.GetByUserIdAsync(userId, cancellationToken));

    [HttpGet("live-locations")]
    [Authorize(Roles = $"{Roles.Administrador},{Roles.OperadorCentral}")]
    public async Task<ActionResult<List<DriverLocationDto>>> GetLiveLocations(CancellationToken cancellationToken)
        => Ok(await _driverService.GetLiveLocationsAsync(cancellationToken));

    [HttpPost]
    [Authorize(Roles = Roles.Administrador)]
    public async Task<ActionResult<DriverDto>> Create(
        CreateDriverDto dto, CancellationToken cancellationToken)
    {
        var driver = await _driverService.CreateAsync(dto, cancellationToken);
        return CreatedAtAction(nameof(GetById), new { driverId = driver.DriverId }, driver);
    }

    [HttpPut("{driverId:int}")]
    [Authorize(Roles = $"{Roles.Administrador},{Roles.OperadorCentral}")]
    public async Task<ActionResult<DriverDto>> Update(
        int driverId, UpdateDriverDto dto, CancellationToken cancellationToken)
        => Ok(await _driverService.UpdateAsync(driverId, dto, cancellationToken));

    [HttpPatch("{driverId:int}/status")]
    [Authorize(Roles = $"{Roles.Administrador},{Roles.OperadorCentral},{Roles.Conductor}")]
    public async Task<ActionResult<DriverDto>> UpdateStatus(
        int driverId, DriverStatusUpdateDto dto, CancellationToken cancellationToken)
        => Ok(await _driverService.UpdateStatusAsync(driverId, dto.Status, cancellationToken));
}
