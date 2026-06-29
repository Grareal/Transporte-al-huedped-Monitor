using AutoMapper;
using SmartTransportDispatch.Application.DTOs.Drivers;
using SmartTransportDispatch.Application.DTOs.Geofences;
using SmartTransportDispatch.Application.DTOs.Locations;
using SmartTransportDispatch.Application.DTOs.Requests;
using SmartTransportDispatch.Application.DTOs.Users;
using SmartTransportDispatch.Application.DTOs.Vehicles;
using SmartTransportDispatch.Application.DTOs.Zones;
using SmartTransportDispatch.Domain.Entities;

namespace SmartTransportDispatch.Application.Mappings;

public class MappingProfile : Profile
{
    public MappingProfile()
    {
        CreateMap<User, UserDto>()
            .ForMember(d => d.Role, o => o.MapFrom(s => s.Role.Name));

        CreateMap<Vehicle, VehicleDto>()
            .ForMember(d => d.Status, o => o.MapFrom(s => s.Status.ToString()));

        CreateMap<Driver, DriverDto>()
            .ForMember(d => d.FullName, o => o.MapFrom(s => s.User.FullName))
            .ForMember(d => d.Phone, o => o.MapFrom(s => s.User.Phone))
            .ForMember(d => d.VehiclePlate, o => o.MapFrom(s => s.Vehicle != null ? s.Vehicle.Plate : null))
            .ForMember(d => d.Status, o => o.MapFrom(s => s.Status.ToString()));

        CreateMap<Driver, DriverLocationDto>()
            .ForMember(d => d.DriverName, o => o.MapFrom(s => s.User.FullName))
            .ForMember(d => d.VehiclePlate, o => o.MapFrom(s => s.Vehicle != null ? s.Vehicle.Plate : null))
            .ForMember(d => d.Status, o => o.MapFrom(s => s.Status.ToString()))
            .ForMember(d => d.Latitude, o => o.MapFrom(s => s.CurrentLatitude ?? 0))
            .ForMember(d => d.Longitude, o => o.MapFrom(s => s.CurrentLongitude ?? 0))
            .ForMember(d => d.Speed, o => o.MapFrom(s => s.CurrentSpeed))
            .ForMember(d => d.RecordedAt, o => o.MapFrom(s => s.LastLocationUpdate ?? DateTime.UtcNow))
            .ForMember(d => d.ActiveRequestId, o => o.Ignore());

        CreateMap<DriverLocation, RoutePointDto>();

        CreateMap<TransportRequest, TransportRequestDto>()
            .ForMember(d => d.RequesterName, o => o.MapFrom(s => s.RequesterUser.FullName))
            .ForMember(d => d.OriginZoneName, o => o.MapFrom(s => s.OriginZone != null ? s.OriginZone.Name : null))
            .ForMember(d => d.DestinationZoneName, o => o.MapFrom(s => s.DestinationZone != null ? s.DestinationZone.Name : null))
            .ForMember(d => d.AssignedDriverName, o => o.MapFrom(s => s.AssignedDriver != null ? s.AssignedDriver.User.FullName : null))
            .ForMember(d => d.VehicleId, o => o.MapFrom(s => s.AssignedDriver != null ? s.AssignedDriver.VehicleId : null))
            .ForMember(d => d.VehiclePlate, o => o.MapFrom(s => s.AssignedDriver != null && s.AssignedDriver.Vehicle != null ? s.AssignedDriver.Vehicle.Plate : null))
            .ForMember(d => d.AssignedByUserName, o => o.MapFrom(s => s.AssignedByUser != null ? s.AssignedByUser.FullName : null))
            .ForMember(d => d.Priority, o => o.MapFrom(s => s.Priority.ToString()))
            .ForMember(d => d.Status, o => o.MapFrom(s => s.Status.ToString()))
            .ForMember(d => d.EstimatedArrivalMinutes, o => o.Ignore());

        CreateMap<RequestStatusHistory, RequestStatusHistoryDto>()
            .ForMember(d => d.Status, o => o.MapFrom(s => s.Status.ToString()))
            .ForMember(d => d.ChangedByUserName, o => o.MapFrom(s => s.ChangedByUser != null ? s.ChangedByUser.FullName : null));

        CreateMap<Zone, ZoneDto>();
        CreateMap<Geofence, GeofenceDto>();

        CreateMap<GeofenceEvent, GeofenceEventDto>()
            .ForMember(d => d.GeofenceName, o => o.MapFrom(s => s.Geofence.Name))
            .ForMember(d => d.DriverName, o => o.MapFrom(s => s.Driver.User.FullName))
            .ForMember(d => d.EventType, o => o.MapFrom(s => s.EventType.ToString()));
    }
}
