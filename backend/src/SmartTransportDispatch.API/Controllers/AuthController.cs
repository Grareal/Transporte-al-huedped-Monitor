using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SmartTransportDispatch.Application.Common.Interfaces;
using SmartTransportDispatch.Application.DTOs.Auth;
using SmartTransportDispatch.Application.Services.Interfaces;

namespace SmartTransportDispatch.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _authService;
    private readonly ICurrentUserService _currentUser;

    public AuthController(IAuthService authService, ICurrentUserService currentUser)
    {
        _authService = authService;
        _currentUser = currentUser;
    }

    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<ActionResult<LoginResponseDto>> Login(
        LoginRequestDto dto, CancellationToken cancellationToken)
        => Ok(await _authService.LoginAsync(dto, cancellationToken));

    [HttpPost("refresh")]
    [AllowAnonymous]
    public async Task<ActionResult<LoginResponseDto>> Refresh(
        RefreshTokenRequestDto dto, CancellationToken cancellationToken)
        => Ok(await _authService.RefreshTokenAsync(dto.RefreshToken, cancellationToken));

    [HttpPost("revoke")]
    [Authorize]
    public async Task<IActionResult> Revoke(
        RefreshTokenRequestDto dto, CancellationToken cancellationToken)
    {
        await _authService.RevokeRefreshTokenAsync(dto.RefreshToken, cancellationToken);
        return NoContent();
    }

    [HttpPost("change-password")]
    [Authorize]
    public async Task<IActionResult> ChangePassword(
        ChangePasswordDto dto, CancellationToken cancellationToken)
    {
        var userId = _currentUser.UserId
            ?? throw new UnauthorizedAccessException("Usuario no identificado.");
        await _authService.ChangePasswordAsync(userId, dto, cancellationToken);
        return NoContent();
    }
}
