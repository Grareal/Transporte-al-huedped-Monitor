using SmartTransportDispatch.Domain.Enums;

namespace SmartTransportDispatch.Domain.Entities;

public class Vehicle
{
    public int VehicleId { get; set; }
    public string Plate { get; set; } = null!;
    public string Brand { get; set; } = null!;
    public string Model { get; set; } = null!;
    public short? Year { get; set; }
    public byte Capacity { get; set; } = 4;
    public string VehicleType { get; set; } = "Carrito";
    public VehicleStatus Status { get; set; } = VehicleStatus.Disponible;
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<Driver> Drivers { get; set; } = new List<Driver>();
}
