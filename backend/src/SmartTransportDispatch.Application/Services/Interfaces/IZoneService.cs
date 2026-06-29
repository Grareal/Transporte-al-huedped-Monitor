using SmartTransportDispatch.Application.DTOs.Zones;

namespace SmartTransportDispatch.Application.Services.Interfaces;

public interface IZoneService
{
    Task<List<ZoneDto>> ListAsync(CancellationToken cancellationToken = default);
    Task<ZoneDto> CreateAsync(CreateZoneDto dto, CancellationToken cancellationToken = default);
    Task DeactivateAsync(int zoneId, CancellationToken cancellationToken = default);
}
