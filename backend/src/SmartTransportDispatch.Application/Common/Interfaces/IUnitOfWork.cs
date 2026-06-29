using SmartTransportDispatch.Domain.Entities;

namespace SmartTransportDispatch.Application.Common.Interfaces;

public interface IUnitOfWork
{
    IGenericRepository<User> Users { get; }
    IGenericRepository<Role> Roles { get; }
    IGenericRepository<RefreshToken> RefreshTokens { get; }
    IGenericRepository<Driver> Drivers { get; }
    IGenericRepository<Vehicle> Vehicles { get; }
    IGenericRepository<Zone> Zones { get; }
    IGenericRepository<TransportRequest> TransportRequests { get; }
    IGenericRepository<RequestStatusHistory> RequestStatusHistories { get; }
    IGenericRepository<DriverLocation> DriverLocations { get; }
    IGenericRepository<Geofence> Geofences { get; }
    IGenericRepository<GeofenceEvent> GeofenceEvents { get; }

    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}
