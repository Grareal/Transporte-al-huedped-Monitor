using AutoMapper;
using Microsoft.Extensions.DependencyInjection;
using SmartTransportDispatch.Application.Mappings;
using SmartTransportDispatch.Application.Services.Implementations;
using SmartTransportDispatch.Application.Services.Interfaces;

namespace SmartTransportDispatch.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddAutoMapper(cfg => cfg.AddProfile<MappingProfile>());

        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<IUserService, UserService>();
        services.AddScoped<IVehicleService, VehicleService>();
        services.AddScoped<IDriverService, DriverService>();
        services.AddScoped<ITransportRequestService, TransportRequestService>();
        services.AddScoped<ILocationService, LocationService>();
        services.AddScoped<IGeofenceService, GeofenceService>();
        services.AddScoped<IDashboardService, DashboardService>();
        services.AddScoped<IZoneService, ZoneService>();

        return services;
    }
}
