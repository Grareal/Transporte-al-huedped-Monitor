using SmartTransportDispatch.Application.DTOs.Geofences;

namespace SmartTransportDispatch.Application.Services.Interfaces;

public interface IGeofenceService
{
    Task<List<GeofenceDto>> ListAsync(CancellationToken cancellationToken = default);
    Task<GeofenceDto> CreateAsync(CreateGeofenceDto dto, CancellationToken cancellationToken = default);
    Task DeactivateAsync(int geofenceId, CancellationToken cancellationToken = default);
    Task<List<GeofenceEventDto>> GetEventsAsync(int? geofenceId, int? driverId, DateTime? fromDate, DateTime? toDate, CancellationToken cancellationToken = default);

    /// <summary>Evalúa la posición actual del conductor contra todas las geocercas activas y registra entradas/salidas.</summary>
    Task EvaluatePositionAsync(int driverId, decimal latitude, decimal longitude, CancellationToken cancellationToken = default);
}
