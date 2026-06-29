using AutoMapper;
using SmartTransportDispatch.Application.Common.Interfaces;
using SmartTransportDispatch.Application.DTOs.Geofences;
using SmartTransportDispatch.Application.Exceptions;
using SmartTransportDispatch.Application.Services.Interfaces;
using SmartTransportDispatch.Domain.Entities;
using SmartTransportDispatch.Domain.Enums;

namespace SmartTransportDispatch.Application.Services.Implementations;

public class GeofenceService : IGeofenceService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly IMapper _mapper;

    public GeofenceService(IUnitOfWork unitOfWork, IMapper mapper)
    {
        _unitOfWork = unitOfWork;
        _mapper = mapper;
    }

    public async Task<List<GeofenceDto>> ListAsync(CancellationToken cancellationToken = default)
    {
        var geofences = await _unitOfWork.Geofences.ListAsync(
            g => g.IsActive,
            cancellationToken);
        return _mapper.Map<List<GeofenceDto>>(geofences);
    }

    public async Task<GeofenceDto> CreateAsync(CreateGeofenceDto dto, CancellationToken cancellationToken = default)
    {
        var geofence = new Geofence
        {
            Name = dto.Name,
            ZoneType = dto.ZoneType,
            ZoneId = dto.ZoneId,
            CenterLatitude = dto.CenterLatitude,
            CenterLongitude = dto.CenterLongitude,
            RadiusMeters = dto.RadiusMeters
        };

        await _unitOfWork.Geofences.AddAsync(geofence, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);
        return _mapper.Map<GeofenceDto>(geofence);
    }

    public async Task DeactivateAsync(int geofenceId, CancellationToken cancellationToken = default)
    {
        var geofence = await _unitOfWork.Geofences.GetByIdAsync(geofenceId, cancellationToken)
            ?? throw new NotFoundException(nameof(Geofence), geofenceId);

        geofence.IsActive = false;
        _unitOfWork.Geofences.Update(geofence);
        await _unitOfWork.SaveChangesAsync(cancellationToken);
    }

    public async Task<List<GeofenceEventDto>> GetEventsAsync(int? geofenceId, int? driverId, DateTime? fromDate, DateTime? toDate, CancellationToken cancellationToken = default)
    {
        var from = fromDate ?? DateTime.UtcNow.AddDays(-7);
        var to = toDate ?? DateTime.UtcNow;

        var events = await _unitOfWork.GeofenceEvents.ListAsync(
            ev => (geofenceId == null || ev.GeofenceId == geofenceId) &&
                  (driverId == null || ev.DriverId == driverId) &&
                  ev.OccurredAt >= from && ev.OccurredAt <= to,
            cancellationToken,
            ev => ev.Geofence,
            ev => ev.Driver,
            ev => ev.Driver.User);

        return _mapper.Map<List<GeofenceEventDto>>(
            events.OrderByDescending(ev => ev.OccurredAt).ToList());
    }

    public async Task EvaluatePositionAsync(int driverId, decimal latitude, decimal longitude, CancellationToken cancellationToken = default)
    {
        var geofences = await _unitOfWork.Geofences.ListAsync(g => g.IsActive, cancellationToken);
        if (geofences.Count == 0) return;

        // último evento por geocerca para este conductor
        var lastEvents = await _unitOfWork.GeofenceEvents.ListAsync(
            ev => ev.DriverId == driverId,
            cancellationToken);

        var lastEventByGeofence = lastEvents
            .GroupBy(ev => ev.GeofenceId)
            .ToDictionary(g => g.Key, g => g.OrderByDescending(ev => ev.OccurredAt).First());

        var now = DateTime.UtcNow;

        foreach (var geofence in geofences)
        {
            var distanceMeters = HaversineMeters(
                latitude, longitude,
                geofence.CenterLatitude, geofence.CenterLongitude);

            bool isInside = distanceMeters <= (double)geofence.RadiusMeters;
            bool wasInside = lastEventByGeofence.TryGetValue(geofence.GeofenceId, out var lastEvent)
                && lastEvent.EventType == GeofenceEventType.Entrada;

            if (isInside && !wasInside)
            {
                await _unitOfWork.GeofenceEvents.AddAsync(new GeofenceEvent
                {
                    GeofenceId = geofence.GeofenceId,
                    DriverId = driverId,
                    EventType = GeofenceEventType.Entrada,
                    OccurredAt = now
                }, cancellationToken);
            }
            else if (!isInside && wasInside)
            {
                int? durationSeconds = null;
                if (lastEvent != null)
                    durationSeconds = (int)(now - lastEvent.OccurredAt).TotalSeconds;

                await _unitOfWork.GeofenceEvents.AddAsync(new GeofenceEvent
                {
                    GeofenceId = geofence.GeofenceId,
                    DriverId = driverId,
                    EventType = GeofenceEventType.Salida,
                    OccurredAt = now,
                    DurationSeconds = durationSeconds
                }, cancellationToken);
            }
        }

        await _unitOfWork.SaveChangesAsync(cancellationToken);
    }

    // Haversine formula: devuelve distancia en metros
    private static double HaversineMeters(decimal lat1, decimal lon1, decimal lat2, decimal lon2)
    {
        const double R = 6_371_000; // radio de la tierra en metros
        var dLat = ToRad((double)(lat2 - lat1));
        var dLon = ToRad((double)(lon2 - lon1));
        var a = Math.Sin(dLat / 2) * Math.Sin(dLat / 2)
              + Math.Cos(ToRad((double)lat1)) * Math.Cos(ToRad((double)lat2))
              * Math.Sin(dLon / 2) * Math.Sin(dLon / 2);
        return R * 2 * Math.Atan2(Math.Sqrt(a), Math.Sqrt(1 - a));
    }

    private static double ToRad(double degrees) => degrees * Math.PI / 180.0;
}
