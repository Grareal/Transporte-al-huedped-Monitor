using AutoMapper;
using SmartTransportDispatch.Application.Common.Interfaces;
using SmartTransportDispatch.Application.Common.Models;
using SmartTransportDispatch.Application.DTOs.Requests;
using SmartTransportDispatch.Application.Exceptions;
using SmartTransportDispatch.Application.Services.Interfaces;
using SmartTransportDispatch.Domain.Entities;
using SmartTransportDispatch.Domain.Enums;

namespace SmartTransportDispatch.Application.Services.Implementations;

public class TransportRequestService : ITransportRequestService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly IMapper _mapper;
    private readonly IRealtimeNotifier _notifier;

    public TransportRequestService(IUnitOfWork unitOfWork, IMapper mapper, IRealtimeNotifier notifier)
    {
        _unitOfWork = unitOfWork;
        _mapper = mapper;
        _notifier = notifier;
    }

    public async Task<TransportRequestDto> CreateAsync(int requesterUserId, CreateTransportRequestDto dto, CancellationToken cancellationToken = default)
    {
        if (!Enum.TryParse<RequestPriority>(dto.Priority, out var priority))
            priority = RequestPriority.Normal;

        var folio = await GenerateFolioAsync(cancellationToken);

        var request = new TransportRequest
        {
            Folio = folio,
            RequesterUserId = requesterUserId,
            OriginLatitude = dto.OriginLatitude,
            OriginLongitude = dto.OriginLongitude,
            OriginDescription = dto.OriginDescription,
            OriginZoneId = dto.OriginZoneId,
            DestinationLatitude = dto.DestinationLatitude,
            DestinationLongitude = dto.DestinationLongitude,
            DestinationDescription = dto.DestinationDescription,
            DestinationZoneId = dto.DestinationZoneId,
            RequestType = dto.RequestType,
            Priority = priority,
            Comments = dto.Comments,
            Status = RequestStatus.Pendiente
        };

        await _unitOfWork.TransportRequests.AddAsync(request, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        await _unitOfWork.RequestStatusHistories.AddAsync(new RequestStatusHistory
        {
            RequestId = request.RequestId,
            Status = RequestStatus.Pendiente,
            ChangedByUserId = requesterUserId
        }, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        var result = await GetByIdAsync(request.RequestId, cancellationToken);
        await _notifier.NotifyRequestCreatedAsync(result, cancellationToken);
        return result;
    }

    public async Task<TransportRequestDto> GetByIdAsync(long requestId, CancellationToken cancellationToken = default)
    {
        var request = await _unitOfWork.TransportRequests.FirstOrDefaultAsync(
            r => r.RequestId == requestId,
            cancellationToken,
            r => r.RequesterUser,
            r => r.AssignedDriver,
            r => r.AssignedDriver.User,
            r => r.AssignedDriver.Vehicle,
            r => r.AssignedByUser,
            r => r.OriginZone,
            r => r.DestinationZone)
            ?? throw new NotFoundException(nameof(TransportRequest), requestId);

        return _mapper.Map<TransportRequestDto>(request);
    }

    public async Task<PagedResult<TransportRequestDto>> ListAsync(RequestFilterDto filter, CancellationToken cancellationToken = default)
    {
        RequestStatus? statusEnum = null;
        if (!string.IsNullOrWhiteSpace(filter.Status) && Enum.TryParse<RequestStatus>(filter.Status, out var parsed))
            statusEnum = parsed;

        var from = filter.FromDate ?? DateTime.MinValue;
        var to = filter.ToDate ?? DateTime.MaxValue;

        var (items, total) = await _unitOfWork.TransportRequests.GetPagedAsync(
            filter.Page, filter.PageSize,
            predicate: r =>
                r.IsActive &&
                (statusEnum == null || r.Status == statusEnum) &&
                (filter.ZoneId == null || r.OriginZoneId == filter.ZoneId || r.DestinationZoneId == filter.ZoneId) &&
                (filter.DriverId == null || r.AssignedDriverId == filter.DriverId) &&
                r.CreatedAt >= from && r.CreatedAt <= to,
            orderBy: q => q.OrderByDescending(r => r.CreatedAt),
            cancellationToken,
            r => r.RequesterUser,
            r => r.AssignedDriver,
            r => r.AssignedDriver.User,
            r => r.AssignedDriver.Vehicle,
            r => r.AssignedByUser,
            r => r.OriginZone,
            r => r.DestinationZone);

        return new PagedResult<TransportRequestDto>
        {
            Items = _mapper.Map<List<TransportRequestDto>>(items),
            Page = filter.Page,
            PageSize = filter.PageSize,
            TotalCount = total
        };
    }

    public async Task<List<TransportRequestDto>> GetActiveAsync(CancellationToken cancellationToken = default)
    {
        var items = await _unitOfWork.TransportRequests.ListAsync(
            r => r.IsActive &&
                 r.Status != RequestStatus.Finalizada &&
                 r.Status != RequestStatus.Cancelada,
            cancellationToken,
            r => r.RequesterUser,
            r => r.AssignedDriver,
            r => r.AssignedDriver.User,
            r => r.AssignedDriver.Vehicle,
            r => r.OriginZone,
            r => r.DestinationZone);

        return _mapper.Map<List<TransportRequestDto>>(items);
    }

    public async Task<List<TransportRequestDto>> GetForRequesterAsync(int requesterUserId, bool onlyActive, CancellationToken cancellationToken = default)
    {
        var items = await _unitOfWork.TransportRequests.ListAsync(
            r => r.RequesterUserId == requesterUserId && r.IsActive &&
                 (!onlyActive || (r.Status != RequestStatus.Finalizada && r.Status != RequestStatus.Cancelada)),
            cancellationToken,
            r => r.RequesterUser,
            r => r.AssignedDriver,
            r => r.AssignedDriver.User,
            r => r.AssignedDriver.Vehicle,
            r => r.OriginZone,
            r => r.DestinationZone);

        return _mapper.Map<List<TransportRequestDto>>(items);
    }

    public async Task<List<TransportRequestDto>> GetForDriverAsync(int driverId, bool onlyActive, CancellationToken cancellationToken = default)
    {
        var items = await _unitOfWork.TransportRequests.ListAsync(
            r => r.AssignedDriverId == driverId && r.IsActive &&
                 (!onlyActive || (r.Status != RequestStatus.Finalizada && r.Status != RequestStatus.Cancelada)),
            cancellationToken,
            r => r.RequesterUser,
            r => r.AssignedDriver,
            r => r.AssignedDriver.User,
            r => r.AssignedDriver.Vehicle,
            r => r.OriginZone,
            r => r.DestinationZone);

        return _mapper.Map<List<TransportRequestDto>>(items);
    }

    public async Task<TransportRequestDto> AssignDriverAsync(long requestId, int driverId, int operatorUserId, CancellationToken cancellationToken = default)
    {
        var request = await _unitOfWork.TransportRequests.GetByIdAsync(requestId, cancellationToken)
            ?? throw new NotFoundException(nameof(TransportRequest), requestId);

        if (request.Status != RequestStatus.Pendiente)
            throw new BusinessRuleException("Solo se pueden asignar conductores a solicitudes en estado Pendiente.");

        var driver = await _unitOfWork.Drivers.GetByIdAsync(driverId, cancellationToken)
            ?? throw new NotFoundException(nameof(Driver), driverId);

        if (!driver.IsActive)
            throw new BusinessRuleException("El conductor no está activo.");

        if (driver.Status != DriverStatus.Disponible)
            throw new BusinessRuleException($"El conductor no está disponible (estado actual: {driver.Status}).");

        request.AssignedDriverId = driverId;
        request.AssignedByUserId = operatorUserId;
        request.AssignedAt = DateTime.UtcNow;
        request.Status = RequestStatus.Asignada;
        request.UpdatedAt = DateTime.UtcNow;

        driver.Status = DriverStatus.Ocupado;

        _unitOfWork.TransportRequests.Update(request);
        _unitOfWork.Drivers.Update(driver);

        await _unitOfWork.RequestStatusHistories.AddAsync(new RequestStatusHistory
        {
            RequestId = requestId,
            Status = RequestStatus.Asignada,
            ChangedByUserId = operatorUserId
        }, cancellationToken);

        await _unitOfWork.SaveChangesAsync(cancellationToken);

        var result = await GetByIdAsync(requestId, cancellationToken);
        await _notifier.NotifyRequestUpdatedAsync(result, cancellationToken);
        return result;
    }

    public async Task<TransportRequestDto> ReassignDriverAsync(long requestId, int driverId, int operatorUserId, CancellationToken cancellationToken = default)
    {
        var request = await _unitOfWork.TransportRequests.GetByIdAsync(requestId, cancellationToken)
            ?? throw new NotFoundException(nameof(TransportRequest), requestId);

        var allowedStatuses = new[] { RequestStatus.Asignada, RequestStatus.EnCamino };
        if (!allowedStatuses.Contains(request.Status))
            throw new BusinessRuleException("Solo se puede reasignar una solicitud en estado Asignada o EnCamino.");

        // liberar conductor anterior
        if (request.AssignedDriverId.HasValue && request.AssignedDriverId != driverId)
        {
            var prevDriver = await _unitOfWork.Drivers.GetByIdAsync(request.AssignedDriverId.Value, cancellationToken);
            if (prevDriver != null)
            {
                prevDriver.Status = DriverStatus.Disponible;
                _unitOfWork.Drivers.Update(prevDriver);
            }
        }

        var newDriver = await _unitOfWork.Drivers.GetByIdAsync(driverId, cancellationToken)
            ?? throw new NotFoundException(nameof(Driver), driverId);

        if (!newDriver.IsActive || newDriver.Status != DriverStatus.Disponible)
            throw new BusinessRuleException("El conductor nuevo no está disponible.");

        request.AssignedDriverId = driverId;
        request.AssignedByUserId = operatorUserId;
        request.AssignedAt = DateTime.UtcNow;
        request.Status = RequestStatus.Asignada;
        request.UpdatedAt = DateTime.UtcNow;

        newDriver.Status = DriverStatus.Ocupado;

        _unitOfWork.TransportRequests.Update(request);
        _unitOfWork.Drivers.Update(newDriver);

        await _unitOfWork.RequestStatusHistories.AddAsync(new RequestStatusHistory
        {
            RequestId = requestId,
            Status = RequestStatus.Asignada,
            ChangedByUserId = operatorUserId,
            Comments = $"Reasignada al conductor {driverId}"
        }, cancellationToken);

        await _unitOfWork.SaveChangesAsync(cancellationToken);

        var result = await GetByIdAsync(requestId, cancellationToken);
        await _notifier.NotifyRequestUpdatedAsync(result, cancellationToken);
        return result;
    }

    public async Task<TransportRequestDto> UpdateStatusAsync(long requestId, int actingUserId, UpdateRequestStatusDto dto, CancellationToken cancellationToken = default)
    {
        var request = await _unitOfWork.TransportRequests.GetByIdAsync(requestId, cancellationToken)
            ?? throw new NotFoundException(nameof(TransportRequest), requestId);

        if (!Enum.TryParse<RequestStatus>(dto.Status, out var newStatus))
            throw new BusinessRuleException($"Estado inválido: '{dto.Status}'.");

        ValidateStatusTransition(request.Status, newStatus);

        var now = DateTime.UtcNow;
        request.Status = newStatus;
        request.UpdatedAt = now;

        switch (newStatus)
        {
            case RequestStatus.EnCamino:    request.StartedAt = now; break;
            case RequestStatus.LlegoAlPunto: request.ArrivedAt = now; break;
            case RequestStatus.Atendiendo:  request.AttendingAt = now; break;
            case RequestStatus.Finalizada:
                request.FinishedAt = now;
                await FreeDriverAsync(request.AssignedDriverId, cancellationToken);
                break;
        }

        _unitOfWork.TransportRequests.Update(request);

        await _unitOfWork.RequestStatusHistories.AddAsync(new RequestStatusHistory
        {
            RequestId = requestId,
            Status = newStatus,
            ChangedByUserId = actingUserId,
            Comments = dto.Comments
        }, cancellationToken);

        await _unitOfWork.SaveChangesAsync(cancellationToken);

        var result = await GetByIdAsync(requestId, cancellationToken);
        await _notifier.NotifyRequestUpdatedAsync(result, cancellationToken);
        return result;
    }

    public async Task<TransportRequestDto> CancelAsync(long requestId, int actingUserId, CancelRequestDto dto, CancellationToken cancellationToken = default)
    {
        var request = await _unitOfWork.TransportRequests.GetByIdAsync(requestId, cancellationToken)
            ?? throw new NotFoundException(nameof(TransportRequest), requestId);

        var terminal = new[] { RequestStatus.Finalizada, RequestStatus.Cancelada };
        if (terminal.Contains(request.Status))
            throw new BusinessRuleException("La solicitud ya está finalizada o cancelada.");

        request.Status = RequestStatus.Cancelada;
        request.CancelledAt = DateTime.UtcNow;
        request.CancelledByUserId = actingUserId;
        request.CancellationReason = dto.Reason;
        request.UpdatedAt = DateTime.UtcNow;

        _unitOfWork.TransportRequests.Update(request);

        await _unitOfWork.RequestStatusHistories.AddAsync(new RequestStatusHistory
        {
            RequestId = requestId,
            Status = RequestStatus.Cancelada,
            ChangedByUserId = actingUserId,
            Comments = dto.Reason
        }, cancellationToken);

        await FreeDriverAsync(request.AssignedDriverId, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        var result = await GetByIdAsync(requestId, cancellationToken);
        await _notifier.NotifyRequestUpdatedAsync(result, cancellationToken);
        return result;
    }

    public async Task<List<RequestStatusHistoryDto>> GetHistoryAsync(long requestId, CancellationToken cancellationToken = default)
    {
        var history = await _unitOfWork.RequestStatusHistories.ListAsync(
            h => h.RequestId == requestId,
            cancellationToken,
            h => h.ChangedByUser);

        return _mapper.Map<List<RequestStatusHistoryDto>>(
            history.OrderBy(h => h.ChangedAt).ToList());
    }

    private static void ValidateStatusTransition(RequestStatus current, RequestStatus next)
    {
        var allowed = current switch
        {
            RequestStatus.Asignada    => new[] { RequestStatus.EnCamino },
            RequestStatus.EnCamino    => new[] { RequestStatus.LlegoAlPunto },
            RequestStatus.LlegoAlPunto => new[] { RequestStatus.Atendiendo },
            RequestStatus.Atendiendo  => new[] { RequestStatus.Finalizada },
            _ => Array.Empty<RequestStatus>()
        };

        if (!allowed.Contains(next))
            throw new BusinessRuleException(
                $"Transición de estado inválida: {current} → {next}.");
    }

    private async Task FreeDriverAsync(int? driverId, CancellationToken cancellationToken)
    {
        if (!driverId.HasValue) return;
        var driver = await _unitOfWork.Drivers.GetByIdAsync(driverId.Value, cancellationToken);
        if (driver is null) return;
        driver.Status = DriverStatus.Disponible;
        _unitOfWork.Drivers.Update(driver);
    }

    private async Task<string> GenerateFolioAsync(CancellationToken cancellationToken)
    {
        string folio;
        do
        {
            var suffix = Guid.NewGuid().ToString("N")[..6].ToUpper();
            folio = $"TR-{DateTime.UtcNow:yyyyMMdd}-{suffix}";
        } while (await _unitOfWork.TransportRequests.AnyAsync(r => r.Folio == folio, cancellationToken));

        return folio;
    }
}
