using SmartTransportDispatch.Application.Common.Models;
using SmartTransportDispatch.Application.DTOs.Vehicles;

namespace SmartTransportDispatch.Application.Services.Interfaces;

public interface IVehicleService
{
    Task<VehicleDto> GetByIdAsync(int vehicleId, CancellationToken cancellationToken = default);
    Task<PagedResult<VehicleDto>> ListAsync(string? status, PagedRequest request, CancellationToken cancellationToken = default);
    Task<VehicleDto> CreateAsync(CreateVehicleDto dto, CancellationToken cancellationToken = default);
    Task<VehicleDto> UpdateAsync(int vehicleId, UpdateVehicleDto dto, CancellationToken cancellationToken = default);
    Task DeactivateAsync(int vehicleId, CancellationToken cancellationToken = default);
}
