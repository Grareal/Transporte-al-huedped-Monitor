using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SmartTransportDispatch.Application.Common.Models;
using SmartTransportDispatch.Application.DTOs.Users;
using SmartTransportDispatch.Application.Services.Interfaces;
using SmartTransportDispatch.Domain.Common;

namespace SmartTransportDispatch.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class UsersController : ControllerBase
{
    private readonly IUserService _userService;

    public UsersController(IUserService userService)
    {
        _userService = userService;
    }

    [HttpGet]
    [Authorize(Roles = $"{Roles.Administrador},{Roles.OperadorCentral}")]
    public async Task<ActionResult<PagedResult<UserDto>>> List(
        [FromQuery] string? role,
        [FromQuery] PagedRequest request,
        CancellationToken cancellationToken)
        => Ok(await _userService.ListAsync(role, request, cancellationToken));

    [HttpGet("{userId:int}")]
    public async Task<ActionResult<UserDto>> GetById(int userId, CancellationToken cancellationToken)
        => Ok(await _userService.GetByIdAsync(userId, cancellationToken));

    [HttpPost]
    [Authorize(Roles = Roles.Administrador)]
    public async Task<ActionResult<UserDto>> Create(
        CreateUserDto dto, CancellationToken cancellationToken)
    {
        var user = await _userService.CreateAsync(dto, cancellationToken);
        return CreatedAtAction(nameof(GetById), new { userId = user.UserId }, user);
    }

    [HttpPut("{userId:int}")]
    [Authorize(Roles = $"{Roles.Administrador}")]
    public async Task<ActionResult<UserDto>> Update(
        int userId, UpdateUserDto dto, CancellationToken cancellationToken)
        => Ok(await _userService.UpdateAsync(userId, dto, cancellationToken));

    [HttpDelete("{userId:int}")]
    [Authorize(Roles = Roles.Administrador)]
    public async Task<IActionResult> Deactivate(int userId, CancellationToken cancellationToken)
    {
        await _userService.DeactivateAsync(userId, cancellationToken);
        return NoContent();
    }
}
