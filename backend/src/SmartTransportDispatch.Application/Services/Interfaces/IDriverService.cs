using SmartTransportDispatch.Application.Common.Models;
using SmartTransportDispatch.Application.DTOs.Drivers;
using SmartTransportDispatch.Application.DTOs.Locations;

namespace SmartTransportDispatch.Application.Services.Interfaces;

public interface IDriverService
{
    Task<DriverDto> GetByIdAsync(int driverId, CancellationToken cancellationToken = default);
    Task<DriverDto> GetByUserIdAsync(int userId, CancellationToken cancellationToken = default);
    Task<PagedResult<DriverDto>> ListAsync(string? status, PagedRequest request, CancellationToken cancellationToken = default);
    Task<DriverDto> CreateAsync(CreateDriverDto dto, CancellationToken cancellationToken = default);
    Task<DriverDto> UpdateAsync(int driverId, UpdateDriverDto dto, CancellationToken cancellationToken = default);
    Task<DriverDto> UpdateStatusAsync(int driverId, string status, CancellationToken cancellationToken = default);
    Task<List<DriverLocationDto>> GetLiveLocationsAsync(CancellationToken cancellationToken = default);
}
