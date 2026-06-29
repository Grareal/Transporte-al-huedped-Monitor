using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace SmartTransportDispatch.API.Hubs;

[Authorize]
public class DispatchHub : Hub
{
    public override async Task OnConnectedAsync()
    {
        var role = Context.User?.FindFirst(System.Security.Claims.ClaimTypes.Role)?.Value;

        if (role is "Administrador" or "OperadorCentral")
            await Groups.AddToGroupAsync(Context.ConnectionId, "operators");

        await base.OnConnectedAsync();
    }

    public async Task JoinDriverGroup(int driverId)
        => await Groups.AddToGroupAsync(Context.ConnectionId, $"driver-{driverId}");

    public async Task LeaveDriverGroup(int driverId)
        => await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"driver-{driverId}");
}
