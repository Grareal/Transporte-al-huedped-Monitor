using SmartTransportDispatch.Application.DTOs.Locations;
using SmartTransportDispatch.Application.DTOs.Requests;

namespace SmartTransportDispatch.Application.Common.Interfaces;

/// <summary>
/// Abstracción de notificaciones en tiempo real (implementada en la capa API con SignalR)
/// para que la capa Application no dependa de AspNetCore.SignalR directamente.
/// </summary>
public interface IRealtimeNotifier
{
    Task NotifyDriverLocationAsync(DriverLocationDto location, CancellationToken cancellationToken = default);
    Task NotifyRequestCreatedAsync(TransportRequestDto request, CancellationToken cancellationToken = default);
    Task NotifyRequestUpdatedAsync(TransportRequestDto request, CancellationToken cancellationToken = default);
}
