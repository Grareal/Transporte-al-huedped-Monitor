namespace SmartTransportDispatch.Application.DTOs.Users;

public class UserDto
{
    public int UserId { get; set; }
    public string Username { get; set; } = null!;
    public string Email { get; set; } = null!;
    public string FullName { get; set; } = null!;
    public string? Phone { get; set; }
    public string? RoomOrLocation { get; set; }
    public string Role { get; set; } = null!;
    public bool IsActive { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class CreateUserDto
{
    public string Username { get; set; } = null!;
    public string Email { get; set; } = null!;
    public string Password { get; set; } = null!;
    public string FullName { get; set; } = null!;
    public string? Phone { get; set; }
    public string? RoomOrLocation { get; set; }
    public string Role { get; set; } = null!;
}

public class UpdateUserDto
{
    public string FullName { get; set; } = null!;
    public string? Phone { get; set; }
    public string? RoomOrLocation { get; set; }
    public bool IsActive { get; set; }
}
