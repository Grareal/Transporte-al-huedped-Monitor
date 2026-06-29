using AutoMapper;
using SmartTransportDispatch.Application.Common.Interfaces;
using SmartTransportDispatch.Application.Common.Models;
using SmartTransportDispatch.Application.DTOs.Users;
using SmartTransportDispatch.Application.Exceptions;
using SmartTransportDispatch.Application.Services.Interfaces;
using SmartTransportDispatch.Domain.Entities;

namespace SmartTransportDispatch.Application.Services.Implementations;

public class UserService : IUserService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly IPasswordHasher _passwordHasher;
    private readonly IMapper _mapper;

    public UserService(IUnitOfWork unitOfWork, IPasswordHasher passwordHasher, IMapper mapper)
    {
        _unitOfWork = unitOfWork;
        _passwordHasher = passwordHasher;
        _mapper = mapper;
    }

    public async Task<UserDto> GetByIdAsync(int userId, CancellationToken cancellationToken = default)
    {
        var user = await _unitOfWork.Users.FirstOrDefaultAsync(
            u => u.UserId == userId, cancellationToken, u => u.Role)
            ?? throw new NotFoundException(nameof(User), userId);
        return _mapper.Map<UserDto>(user);
    }

    public async Task<PagedResult<UserDto>> ListAsync(string? role, PagedRequest request, CancellationToken cancellationToken = default)
    {
        var (items, total) = await _unitOfWork.Users.GetPagedAsync(
            request.Page, request.PageSize,
            predicate: u => u.IsActive && (role == null || u.Role.Name == role),
            orderBy: q => q.OrderBy(u => u.FullName),
            cancellationToken,
            u => u.Role);

        return new PagedResult<UserDto>
        {
            Items = _mapper.Map<List<UserDto>>(items),
            Page = request.Page,
            PageSize = request.PageSize,
            TotalCount = total
        };
    }

    public async Task<UserDto> CreateAsync(CreateUserDto dto, CancellationToken cancellationToken = default)
    {
        if (await _unitOfWork.Users.AnyAsync(u => u.Username == dto.Username, cancellationToken))
            throw new BusinessRuleException($"El nombre de usuario '{dto.Username}' ya está en uso.");

        if (await _unitOfWork.Users.AnyAsync(u => u.Email == dto.Email, cancellationToken))
            throw new BusinessRuleException($"El correo '{dto.Email}' ya está registrado.");

        var role = await _unitOfWork.Roles.FirstOrDefaultAsync(r => r.Name == dto.Role, cancellationToken)
            ?? throw new NotFoundException(nameof(Role), dto.Role);

        var user = new User
        {
            RoleId = role.RoleId,
            Username = dto.Username,
            Email = dto.Email,
            PasswordHash = _passwordHasher.Hash(dto.Password),
            FullName = dto.FullName,
            Phone = dto.Phone,
            RoomOrLocation = dto.RoomOrLocation
        };

        await _unitOfWork.Users.AddAsync(user, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return await GetByIdAsync(user.UserId, cancellationToken);
    }

    public async Task<UserDto> UpdateAsync(int userId, UpdateUserDto dto, CancellationToken cancellationToken = default)
    {
        var user = await _unitOfWork.Users.GetByIdAsync(userId, cancellationToken)
            ?? throw new NotFoundException(nameof(User), userId);

        user.FullName = dto.FullName;
        user.Phone = dto.Phone;
        user.RoomOrLocation = dto.RoomOrLocation;
        user.IsActive = dto.IsActive;
        user.UpdatedAt = DateTime.UtcNow;

        _unitOfWork.Users.Update(user);
        await _unitOfWork.SaveChangesAsync(cancellationToken);
        return await GetByIdAsync(userId, cancellationToken);
    }

    public async Task DeactivateAsync(int userId, CancellationToken cancellationToken = default)
    {
        var user = await _unitOfWork.Users.GetByIdAsync(userId, cancellationToken)
            ?? throw new NotFoundException(nameof(User), userId);

        user.IsActive = false;
        user.UpdatedAt = DateTime.UtcNow;
        _unitOfWork.Users.Update(user);
        await _unitOfWork.SaveChangesAsync(cancellationToken);
    }
}
