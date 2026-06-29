using SmartTransportDispatch.Application.Common.Interfaces;
using SmartTransportDispatch.Domain.Entities;
using SmartTransportDispatch.Infrastructure.Persistence.Repositories;

namespace SmartTransportDispatch.Infrastructure.Persistence;

public class UnitOfWork : IUnitOfWork
{
    private readonly AppDbContext _context;

    public UnitOfWork(AppDbContext context)
    {
        _context = context;
        Users = new GenericRepository<User>(context);
        Roles = new GenericRepository<Role>(context);
        RefreshTokens = new GenericRepository<RefreshToken>(context);
        Drivers = new GenericRepository<Driver>(context);
        Vehicles = new GenericRepository<Vehicle>(context);
        Zones = new GenericRepository<Zone>(context);
        TransportRequests = new GenericRepository<TransportRequest>(context);
        RequestStatusHistories = new GenericRepository<RequestStatusHistory>(context);
        DriverLocations = new GenericRepository<DriverLocation>(context);
        Geofences = new GenericRepository<Geofence>(context);
        GeofenceEvents = new GenericRepository<GeofenceEvent>(context);
    }

    public IGenericRepository<User> Users { get; }
    public IGenericRepository<Role> Roles { get; }
    public IGenericRepository<RefreshToken> RefreshTokens { get; }
    public IGenericRepository<Driver> Drivers { get; }
    public IGenericRepository<Vehicle> Vehicles { get; }
    public IGenericRepository<Zone> Zones { get; }
    public IGenericRepository<TransportRequest> TransportRequests { get; }
    public IGenericRepository<RequestStatusHistory> RequestStatusHistories { get; }
    public IGenericRepository<DriverLocation> DriverLocations { get; }
    public IGenericRepository<Geofence> Geofences { get; }
    public IGenericRepository<GeofenceEvent> GeofenceEvents { get; }

    public async Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
        => await _context.SaveChangesAsync(cancellationToken);
}
