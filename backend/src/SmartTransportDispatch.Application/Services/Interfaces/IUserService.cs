using SmartTransportDispatch.Application.Common.Models;
using SmartTransportDispatch.Application.DTOs.Users;

namespace SmartTransportDispatch.Application.Services.Interfaces;

public interface IUserService
{
    Task<UserDto> GetByIdAsync(int userId, CancellationToken cancellationToken = default);
    Task<PagedResult<UserDto>> ListAsync(string? role, PagedRequest request, CancellationToken cancellationToken = default);
    Task<UserDto> CreateAsync(CreateUserDto dto, CancellationToken cancellationToken = default);
    Task<UserDto> UpdateAsync(int userId, UpdateUserDto dto, CancellationToken cancellationToken = default);
    Task DeactivateAsync(int userId, CancellationToken cancellationToken = default);
}
