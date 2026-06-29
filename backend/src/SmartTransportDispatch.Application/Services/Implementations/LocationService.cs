using AutoMapper;
using SmartTransportDispatch.Application.Common.Interfaces;
using SmartTransportDispatch.Application.DTOs.Locations;
using SmartTransportDispatch.Application.Exceptions;
using SmartTransportDispatch.Application.Services.Interfaces;
using SmartTransportDispatch.Domain.Entities;
using SmartTransportDispatch.Domain.Enums;

namespace SmartTransportDispatch.Application.Services.Implementations;

public class LocationService : ILocationService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly IMapper _mapper;
    private readonly IRealtimeNotifier _notifier;
    private readonly IGeofenceService _geofenceService;

    public LocationService(
        IUnitOfWork unitOfWork,
        IMapper mapper,
        IRealtimeNotifier notifier,
        IGeofenceService geofenceService)
    {
        _unitOfWork = unitOfWork;
        _mapper = mapper;
        _notifier = notifier;
        _geofenceService = geofenceService;
    }

    public async Task<DriverLocationDto> RecordGpsPingAsync(int driverId, GpsPingDto dto, CancellationToken cancellationToken = default)
    {
        var driver = await _unitOfWork.Drivers.FirstOrDefaultAsync(
            d => d.DriverId == driverId,
            cancellationToken,
            d => d.User, d => d.Vehicle)
            ?? throw new NotFoundException(nameof(Driver), driverId);

        // buscar solicitud activa del conductor
        var activeRequest = await _unitOfWork.TransportRequests.FirstOrDefaultAsync(
            r => r.AssignedDriverId == driverId &&
                 r.Status != RequestStatus.Finalizada &&
                 r.Status != RequestStatus.Cancelada,
            cancellationToken);

        // guardar historial GPS
        await _unitOfWork.DriverLocations.AddAsync(new DriverLocation
        {
            DriverId = driverId,
            RequestId = activeRequest?.RequestId,
            Latitude = dto.Latitude,
            Longitude = dto.Longitude,
            Speed = dto.Speed,
            Heading = dto.Heading,
            RecordedAt = dto.Timestamp
        }, cancellationToken);

        // actualizar posición en tiempo real del conductor
        driver.CurrentLatitude = dto.Latitude;
        driver.CurrentLongitude = dto.Longitude;
        driver.CurrentSpeed = dto.Speed;
        driver.LastLocationUpdate = dto.Timestamp;
        _unitOfWork.Drivers.Update(driver);

        await _unitOfWork.SaveChangesAsync(cancellationToken);

        // evaluar geocercas (sin bloquear el resultado)
        await _geofenceService.EvaluatePositionAsync(driverId, dto.Latitude, dto.Longitude, cancellationToken);

        var locationDto = _mapper.Map<DriverLocationDto>(driver);
        locationDto.ActiveRequestId = activeRequest?.RequestId;

        await _notifier.NotifyDriverLocationAsync(locationDto, cancellationToken);
        return locationDto;
    }

    public async Task<List<DriverLocationDto>> GetLiveLocationsAsync(CancellationToken cancellationToken = default)
    {
        var drivers = await _unitOfWork.Drivers.ListAsync(
            d => d.IsActive,
            cancellationToken,
            d => d.User, d => d.Vehicle);

        var activeRequests = await _unitOfWork.TransportRequests.ListAsync(
            r => r.AssignedDriverId != null &&
                 r.Status != RequestStatus.Finalizada &&
                 r.Status != RequestStatus.Cancelada,
            cancellationToken);

        var requestByDriver = activeRequests
            .GroupBy(r => r.AssignedDriverId!.Value)
            .ToDictionary(g => g.Key, g => g.First().RequestId);

        return drivers.Select(d =>
        {
            var locationDto = _mapper.Map<DriverLocationDto>(d);
            locationDto.ActiveRequestId = requestByDriver.TryGetValue(d.DriverId, out var rid) ? rid : null;
            return locationDto;
        }).ToList();
    }

    public async Task<DriverRouteDto> GetRouteAsync(int driverId, long? requestId, DateTime? fromDate, DateTime? toDate, CancellationToken cancellationToken = default)
    {
        var from = fromDate ?? DateTime.UtcNow.AddHours(-8);
        var to = toDate ?? DateTime.UtcNow;

        var points = await _unitOfWork.DriverLocations.ListAsync(
            l => l.DriverId == driverId &&
                 (requestId == null || l.RequestId == requestId) &&
                 l.RecordedAt >= from && l.RecordedAt <= to,
            cancellationToken);

        return new DriverRouteDto
        {
            DriverId = driverId,
            RequestId = requestId,
            Points = _mapper.Map<List<RoutePointDto>>(
                points.OrderBy(p => p.RecordedAt).ToList())
        };
    }
}
