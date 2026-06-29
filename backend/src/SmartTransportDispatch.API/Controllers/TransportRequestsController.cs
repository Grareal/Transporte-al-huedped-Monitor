using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SmartTransportDispatch.Application.Common.Interfaces;
using SmartTransportDispatch.Application.Common.Models;
using SmartTransportDispatch.Application.DTOs.Requests;
using SmartTransportDispatch.Application.Services.Interfaces;
using SmartTransportDispatch.Domain.Common;
using SmartTransportDispatch.Infrastructure.Persistence;

namespace SmartTransportDispatch.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class TransportRequestsController : ControllerBase
{
    private readonly ITransportRequestService _requestService;
    private readonly ICurrentUserService _currentUser;
    private readonly AppDbContext _db;

    public TransportRequestsController(
        ITransportRequestService requestService,
        ICurrentUserService currentUser,
        AppDbContext db)
    {
        _requestService = requestService;
        _currentUser = currentUser;
        _db = db;
    }

    [HttpGet]
    [Authorize(Roles = $"{Roles.Administrador},{Roles.OperadorCentral}")]
    public async Task<ActionResult<PagedResult<TransportRequestDto>>> List(
        [FromQuery] RequestFilterDto filter, CancellationToken cancellationToken)
        => Ok(await _requestService.ListAsync(filter, cancellationToken));

    [HttpGet("active")]
    [Authorize(Roles = $"{Roles.Administrador},{Roles.OperadorCentral}")]
    public async Task<ActionResult<List<TransportRequestDto>>> GetActive(CancellationToken cancellationToken)
        => Ok(await _requestService.GetActiveAsync(cancellationToken));

    [HttpGet("{requestId:long}")]
    public async Task<ActionResult<TransportRequestDto>> GetById(long requestId, CancellationToken cancellationToken)
        => Ok(await _requestService.GetByIdAsync(requestId, cancellationToken));

    [HttpGet("{requestId:long}/history")]
    public async Task<ActionResult<List<RequestStatusHistoryDto>>> GetHistory(
        long requestId, CancellationToken cancellationToken)
        => Ok(await _requestService.GetHistoryAsync(requestId, cancellationToken));

    /// <summary>
    /// Returns requests for the authenticated user.
    /// - Conductores → returns their assigned trips (via AssignedDriverId).
    /// - Everyone else → returns requests they submitted (RequesterUserId).
    /// </summary>
    [HttpGet("my-requests")]
    public async Task<ActionResult<List<TransportRequestDto>>> GetMyRequests(
        [FromQuery] bool onlyActive = false, CancellationToken cancellationToken = default)
    {
        var userId = _currentUser.UserId
            ?? throw new UnauthorizedAccessException("Usuario no identificado.");

        if (_currentUser.Role == Roles.Conductor)
        {
            var driver = await _db.Drivers
                .AsNoTracking()
                .FirstOrDefaultAsync(d => d.UserId == userId, cancellationToken);

            if (driver is null)
                return Ok(new List<TransportRequestDto>());

            return Ok(await _requestService.GetForDriverAsync(driver.DriverId, onlyActive, cancellationToken));
        }

        return Ok(await _requestService.GetForRequesterAsync(userId, onlyActive, cancellationToken));
    }

    [HttpGet("driver/{driverId:int}")]
    [Authorize(Roles = $"{Roles.Administrador},{Roles.OperadorCentral},{Roles.Conductor}")]
    public async Task<ActionResult<List<TransportRequestDto>>> GetForDriver(
        int driverId,
        [FromQuery] bool onlyActive = false,
        CancellationToken cancellationToken = default)
        => Ok(await _requestService.GetForDriverAsync(driverId, onlyActive, cancellationToken));

    [HttpPost]
    public async Task<ActionResult<TransportRequestDto>> Create(
        CreateTransportRequestDto dto, CancellationToken cancellationToken)
    {
        var userId = _currentUser.UserId
            ?? throw new UnauthorizedAccessException("Usuario no identificado.");
        var result = await _requestService.CreateAsync(userId, dto, cancellationToken);
        return CreatedAtAction(nameof(GetById), new { requestId = result.RequestId }, result);
    }

    [HttpPost("{requestId:long}/assign")]
    [Authorize(Roles = $"{Roles.Administrador},{Roles.OperadorCentral}")]
    public async Task<ActionResult<TransportRequestDto>> AssignDriver(
        long requestId, AssignDriverDto dto, CancellationToken cancellationToken)
    {
        var operatorId = _currentUser.UserId!.Value;
        return Ok(await _requestService.AssignDriverAsync(requestId, dto.DriverId, operatorId, cancellationToken));
    }

    [HttpPost("{requestId:long}/reassign")]
    [Authorize(Roles = $"{Roles.Administrador},{Roles.OperadorCentral}")]
    public async Task<ActionResult<TransportRequestDto>> ReassignDriver(
        long requestId, AssignDriverDto dto, CancellationToken cancellationToken)
    {
        var operatorId = _currentUser.UserId!.Value;
        return Ok(await _requestService.ReassignDriverAsync(requestId, dto.DriverId, operatorId, cancellationToken));
    }

    [HttpPatch("{requestId:long}/status")]
    [Authorize(Roles = $"{Roles.Conductor},{Roles.OperadorCentral},{Roles.Administrador}")]
    public async Task<ActionResult<TransportRequestDto>> UpdateStatus(
        long requestId, UpdateRequestStatusDto dto, CancellationToken cancellationToken)
    {
        var userId = _currentUser.UserId!.Value;
        return Ok(await _requestService.UpdateStatusAsync(requestId, userId, dto, cancellationToken));
    }

    [HttpPost("{requestId:long}/cancel")]
    public async Task<ActionResult<TransportRequestDto>> Cancel(
        long requestId, CancelRequestDto dto, CancellationToken cancellationToken)
    {
        var userId = _currentUser.UserId!.Value;
        return Ok(await _requestService.CancelAsync(requestId, userId, dto, cancellationToken));
    }
}
