namespace SmartTransportDispatch.Application.DTOs.Drivers;

public class DriverDto
{
    public int DriverId { get; set; }
    public int UserId { get; set; }
    public string FullName { get; set; } = null!;
    public string? Phone { get; set; }
    public string LicenseNumber { get; set; } = null!;
    public int? VehicleId { get; set; }
    public string? VehiclePlate { get; set; }
    public string Status { get; set; } = null!;
    public decimal? CurrentLatitude { get; set; }
    public decimal? CurrentLongitude { get; set; }
    public decimal? CurrentSpeed { get; set; }
    public DateTime? LastLocationUpdate { get; set; }
    public bool IsActive { get; set; }
}

public class CreateDriverDto
{
    public int UserId { get; set; }
    public string LicenseNumber { get; set; } = null!;
    public int? VehicleId { get; set; }
}

public class UpdateDriverDto
{
    public string LicenseNumber { get; set; } = null!;
    public int? VehicleId { get; set; }
    public string Status { get; set; } = null!;
    public bool IsActive { get; set; }
}

public class DriverStatusUpdateDto
{
    public string Status { get; set; } = null!;
}
