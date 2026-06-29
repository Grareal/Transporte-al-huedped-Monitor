using AutoMapper;
using SmartTransportDispatch.Application.Common.Interfaces;
using SmartTransportDispatch.Application.Common.Models;
using SmartTransportDispatch.Application.DTOs.Vehicles;
using SmartTransportDispatch.Application.Exceptions;
using SmartTransportDispatch.Application.Services.Interfaces;
using SmartTransportDispatch.Domain.Entities;
using SmartTransportDispatch.Domain.Enums;

namespace SmartTransportDispatch.Application.Services.Implementations;

public class VehicleService : IVehicleService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly IMapper _mapper;

    public VehicleService(IUnitOfWork unitOfWork, IMapper mapper)
    {
        _unitOfWork = unitOfWork;
        _mapper = mapper;
    }

    public async Task<VehicleDto> GetByIdAsync(int vehicleId, CancellationToken cancellationToken = default)
    {
        var vehicle = await _unitOfWork.Vehicles.GetByIdAsync(vehicleId, cancellationToken)
            ?? throw new NotFoundException(nameof(Vehicle), vehicleId);
        return _mapper.Map<VehicleDto>(vehicle);
    }

    public async Task<PagedResult<VehicleDto>> ListAsync(string? status, PagedRequest request, CancellationToken cancellationToken = default)
    {
        VehicleStatus? statusEnum = null;
        if (!string.IsNullOrWhiteSpace(status) && Enum.TryParse<VehicleStatus>(status, out var parsed))
            statusEnum = parsed;

        var (items, total) = await _unitOfWork.Vehicles.GetPagedAsync(
            request.Page, request.PageSize,
            predicate: v => v.IsActive && (statusEnum == null || v.Status == statusEnum),
            orderBy: q => q.OrderBy(v => v.Plate),
            cancellationToken);

        return new PagedResult<VehicleDto>
        {
            Items = _mapper.Map<List<VehicleDto>>(items),
            Page = request.Page,
            PageSize = request.PageSize,
            TotalCount = total
        };
    }

    public async Task<VehicleDto> CreateAsync(CreateVehicleDto dto, CancellationToken cancellationToken = default)
    {
        if (await _unitOfWork.Vehicles.AnyAsync(v => v.Plate == dto.Plate, cancellationToken))
            throw new BusinessRuleException($"Ya existe un vehículo con la placa '{dto.Plate}'.");

        var vehicle = new Vehicle
        {
            Plate = dto.Plate,
            Brand = dto.Brand,
            Model = dto.Model,
            Year = dto.Year,
            Capacity = dto.Capacity,
            VehicleType = dto.VehicleType,
            Status = VehicleStatus.Disponible
        };

        await _unitOfWork.Vehicles.AddAsync(vehicle, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);
        return _mapper.Map<VehicleDto>(vehicle);
    }

    public async Task<VehicleDto> UpdateAsync(int vehicleId, UpdateVehicleDto dto, CancellationToken cancellationToken = default)
    {
        var vehicle = await _unitOfWork.Vehicles.GetByIdAsync(vehicleId, cancellationToken)
            ?? throw new NotFoundException(nameof(Vehicle), vehicleId);

        if (!Enum.TryParse<VehicleStatus>(dto.Status, out var statusEnum))
            throw new BusinessRuleException($"Estado de vehículo inválido: '{dto.Status}'.");

        vehicle.Brand = dto.Brand;
        vehicle.Model = dto.Model;
        vehicle.Year = dto.Year;
        vehicle.Capacity = dto.Capacity;
        vehicle.VehicleType = dto.VehicleType;
        vehicle.Status = statusEnum;
        vehicle.IsActive = dto.IsActive;

        _unitOfWork.Vehicles.Update(vehicle);
        await _unitOfWork.SaveChangesAsync(cancellationToken);
        return _mapper.Map<VehicleDto>(vehicle);
    }

    public async Task DeactivateAsync(int vehicleId, CancellationToken cancellationToken = default)
    {
        var vehicle = await _unitOfWork.Vehicles.GetByIdAsync(vehicleId, cancellationToken)
            ?? throw new NotFoundException(nameof(Vehicle), vehicleId);

        vehicle.IsActive = false;
        _unitOfWork.Vehicles.Update(vehicle);
        await _unitOfWork.SaveChangesAsync(cancellationToken);
    }
}
