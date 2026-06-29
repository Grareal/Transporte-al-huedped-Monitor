namespace SmartTransportDispatch.Application.DTOs.Vehicles;

public class VehicleDto
{
    public int VehicleId { get; set; }
    public string Plate { get; set; } = null!;
    public string Brand { get; set; } = null!;
    public string Model { get; set; } = null!;
    public short? Year { get; set; }
    public byte Capacity { get; set; }
    public string VehicleType { get; set; } = null!;
    public string Status { get; set; } = null!;
    public bool IsActive { get; set; }
}

public class CreateVehicleDto
{
    public string Plate { get; set; } = null!;
    public string Brand { get; set; } = null!;
    public string Model { get; set; } = null!;
    public short? Year { get; set; }
    public byte Capacity { get; set; } = 4;
    public string VehicleType { get; set; } = "Carrito";
}

public class UpdateVehicleDto
{
    public string Brand { get; set; } = null!;
    public string Model { get; set; } = null!;
    public short? Year { get; set; }
    public byte Capacity { get; set; }
    public string VehicleType { get; set; } = null!;
    public string Status { get; set; } = null!;
    public bool IsActive { get; set; }
}
