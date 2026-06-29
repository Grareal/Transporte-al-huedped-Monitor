using SmartTransportDispatch.Application.DTOs.Locations;

namespace SmartTransportDispatch.Application.Services.Interfaces;

public interface ILocationService
{
    Task<DriverLocationDto> RecordGpsPingAsync(int driverId, GpsPingDto dto, CancellationToken cancellationToken = default);
    Task<List<DriverLocationDto>> GetLiveLocationsAsync(CancellationToken cancellationToken = default);
    Task<DriverRouteDto> GetRouteAsync(int driverId, long? requestId, DateTime? fromDate, DateTime? toDate, CancellationToken cancellationToken = default);
}
