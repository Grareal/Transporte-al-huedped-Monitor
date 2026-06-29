using AutoMapper;
using SmartTransportDispatch.Application.Common.Interfaces;
using SmartTransportDispatch.Application.Common.Models;
using SmartTransportDispatch.Application.DTOs.Drivers;
using SmartTransportDispatch.Application.DTOs.Locations;
using SmartTransportDispatch.Application.Exceptions;
using SmartTransportDispatch.Application.Services.Interfaces;
using SmartTransportDispatch.Domain.Entities;
using SmartTransportDispatch.Domain.Enums;

namespace SmartTransportDispatch.Application.Services.Implementations;

public class DriverService : IDriverService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly IMapper _mapper;

    public DriverService(IUnitOfWork unitOfWork, IMapper mapper)
    {
        _unitOfWork = unitOfWork;
        _mapper = mapper;
    }

    public async Task<DriverDto> GetByIdAsync(int driverId, CancellationToken cancellationToken = default)
    {
        var driver = await _unitOfWork.Drivers.FirstOrDefaultAsync(
            d => d.DriverId == driverId,
            cancellationToken,
            d => d.User, d => d.Vehicle)
            ?? throw new NotFoundException(nameof(Driver), driverId);
        return _mapper.Map<DriverDto>(driver);
    }

    public async Task<DriverDto> GetByUserIdAsync(int userId, CancellationToken cancellationToken = default)
    {
        var driver = await _unitOfWork.Drivers.FirstOrDefaultAsync(
            d => d.UserId == userId,
            cancellationToken,
            d => d.User, d => d.Vehicle)
            ?? throw new NotFoundException(nameof(Driver), $"UserId={userId}");
        return _mapper.Map<DriverDto>(driver);
    }

    public async Task<PagedResult<DriverDto>> ListAsync(string? status, PagedRequest request, CancellationToken cancellationToken = default)
    {
        DriverStatus? statusEnum = null;
        if (!string.IsNullOrWhiteSpace(status) && Enum.TryParse<DriverStatus>(status, out var parsed))
            statusEnum = parsed;

        var (items, total) = await _unitOfWork.Drivers.GetPagedAsync(
            request.Page, request.PageSize,
            predicate: d => d.IsActive && (statusEnum == null || d.Status == statusEnum),
            orderBy: q => q.OrderBy(d => d.DriverId),
            cancellationToken,
            d => d.User, d => d.Vehicle);

        return new PagedResult<DriverDto>
        {
            Items = _mapper.Map<List<DriverDto>>(items),
            Page = request.Page,
            PageSize = request.PageSize,
            TotalCount = total
        };
    }

    public async Task<DriverDto> CreateAsync(CreateDriverDto dto, CancellationToken cancellationToken = default)
    {
        var user = await _unitOfWork.Users.GetByIdAsync(dto.UserId, cancellationToken)
            ?? throw new NotFoundException(nameof(User), dto.UserId);

        if (await _unitOfWork.Drivers.AnyAsync(d => d.UserId == dto.UserId, cancellationToken))
            throw new BusinessRuleException("El usuario ya tiene un perfil de conductor asignado.");

        if (await _unitOfWork.Drivers.AnyAsync(d => d.LicenseNumber == dto.LicenseNumber, cancellationToken))
            throw new BusinessRuleException($"Ya existe un conductor con la licencia '{dto.LicenseNumber}'.");

        var driver = new Driver
        {
            UserId = dto.UserId,
            LicenseNumber = dto.LicenseNumber,
            VehicleId = dto.VehicleId,
            Status = DriverStatus.Disponible
        };

        await _unitOfWork.Drivers.AddAsync(driver, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return await GetByIdAsync(driver.DriverId, cancellationToken);
    }

    public async Task<DriverDto> UpdateAsync(int driverId, UpdateDriverDto dto, CancellationToken cancellationToken = default)
    {
        var driver = await _unitOfWork.Drivers.GetByIdAsync(driverId, cancellationToken)
            ?? throw new NotFoundException(nameof(Driver), driverId);

        if (!Enum.TryParse<DriverStatus>(dto.Status, out var statusEnum))
            throw new BusinessRuleException($"Estado de conductor inválido: '{dto.Status}'.");

        if (driver.LicenseNumber != dto.LicenseNumber &&
            await _unitOfWork.Drivers.AnyAsync(d => d.LicenseNumber == dto.LicenseNumber && d.DriverId != driverId, cancellationToken))
            throw new BusinessRuleException($"Ya existe un conductor con la licencia '{dto.LicenseNumber}'.");

        driver.LicenseNumber = dto.LicenseNumber;
        driver.VehicleId = dto.VehicleId;
        driver.Status = statusEnum;
        driver.IsActive = dto.IsActive;

        _unitOfWork.Drivers.Update(driver);
        await _unitOfWork.SaveChangesAsync(cancellationToken);
        return await GetByIdAsync(driverId, cancellationToken);
    }

    public async Task<DriverDto> UpdateStatusAsync(int driverId, string status, CancellationToken cancellationToken = default)
    {
        var driver = await _unitOfWork.Drivers.GetByIdAsync(driverId, cancellationToken)
            ?? throw new NotFoundException(nameof(Driver), driverId);

        if (!Enum.TryParse<DriverStatus>(status, out var statusEnum))
            throw new BusinessRuleException($"Estado de conductor inválido: '{status}'.");

        driver.Status = statusEnum;
        _unitOfWork.Drivers.Update(driver);
        await _unitOfWork.SaveChangesAsync(cancellationToken);
        return await GetByIdAsync(driverId, cancellationToken);
    }

    public async Task<List<DriverLocationDto>> GetLiveLocationsAsync(CancellationToken cancellationToken = default)
    {
        var drivers = await _unitOfWork.Drivers.ListAsync(
            d => d.IsActive,
            cancellationToken,
            d => d.User, d => d.Vehicle);

        var activeRequests = await _unitOfWork.TransportRequests.ListAsync(
            r => r.AssignedDriverId != null &&
                 r.Status != Domain.Enums.RequestStatus.Finalizada &&
                 r.Status != Domain.Enums.RequestStatus.Cancelada,
            cancellationToken);

        var requestByDriver = activeRequests
            .GroupBy(r => r.AssignedDriverId!.Value)
            .ToDictionary(g => g.Key, g => g.First().RequestId);

        return drivers.Select(d =>
        {
            var dto = _mapper.Map<DriverLocationDto>(d);
            dto.ActiveRequestId = requestByDriver.TryGetValue(d.DriverId, out var rid) ? rid : null;
            return dto;
        }).ToList();
    }
}
