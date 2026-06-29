using Microsoft.AspNetCore.SignalR;
using SmartTransportDispatch.API.Hubs;
using SmartTransportDispatch.Application.Common.Interfaces;
using SmartTransportDispatch.Application.DTOs.Locations;
using SmartTransportDispatch.Application.DTOs.Requests;

namespace SmartTransportDispatch.API.Services;

public class SignalRRealtimeNotifier : IRealtimeNotifier
{
    private readonly IHubContext<DispatchHub> _hub;

    public SignalRRealtimeNotifier(IHubContext<DispatchHub> hub)
    {
        _hub = hub;
    }

    public Task NotifyDriverLocationAsync(DriverLocationDto location, CancellationToken cancellationToken = default)
        => _hub.Clients.Group("operators")
               .SendAsync("ReceiveLocationUpdated", location, cancellationToken);

    public Task NotifyRequestCreatedAsync(TransportRequestDto request, CancellationToken cancellationToken = default)
        => _hub.Clients.Group("operators")
               .SendAsync("ReceiveRequestCreated", request, cancellationToken);

    public async Task NotifyRequestUpdatedAsync(TransportRequestDto request, CancellationToken cancellationToken = default)
    {
        // All operators see every update
        await _hub.Clients.Group("operators")
                  .SendAsync("ReceiveRequestUpdated", request, cancellationToken);

        // The assigned driver also receives their specific update
        if (request.AssignedDriverId.HasValue)
        {
            await _hub.Clients.Group($"driver-{request.AssignedDriverId.Value}")
                      .SendAsync("ReceiveRequestUpdated", request, cancellationToken);
        }
    }
}
