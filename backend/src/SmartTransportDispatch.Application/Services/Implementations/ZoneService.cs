using AutoMapper;
using SmartTransportDispatch.Application.Common.Interfaces;
using SmartTransportDispatch.Application.DTOs.Zones;
using SmartTransportDispatch.Application.Exceptions;
using SmartTransportDispatch.Application.Services.Interfaces;
using SmartTransportDispatch.Domain.Entities;

namespace SmartTransportDispatch.Application.Services.Implementations;

public class ZoneService : IZoneService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly IMapper _mapper;

    public ZoneService(IUnitOfWork unitOfWork, IMapper mapper)
    {
        _unitOfWork = unitOfWork;
        _mapper = mapper;
    }

    public async Task<List<ZoneDto>> ListAsync(CancellationToken cancellationToken = default)
    {
        var zones = await _unitOfWork.Zones.ListAsync(z => z.IsActive, cancellationToken);
        return _mapper.Map<List<ZoneDto>>(zones);
    }

    public async Task<ZoneDto> CreateAsync(CreateZoneDto dto, CancellationToken cancellationToken = default)
    {
        var zone = new Zone { Name = dto.Name, Description = dto.Description };
        await _unitOfWork.Zones.AddAsync(zone, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);
        return _mapper.Map<ZoneDto>(zone);
    }

    public async Task DeactivateAsync(int zoneId, CancellationToken cancellationToken = default)
    {
        var zone = await _unitOfWork.Zones.GetByIdAsync(zoneId, cancellationToken)
            ?? throw new NotFoundException(nameof(Zone), zoneId);
        zone.IsActive = false;
        _unitOfWork.Zones.Update(zone);
        await _unitOfWork.SaveChangesAsync(cancellationToken);
    }
}
