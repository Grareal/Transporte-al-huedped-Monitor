namespace SmartTransportDispatch.Application.DTOs.Zones;

public class ZoneDto
{
    public int ZoneId { get; set; }
    public string Name { get; set; } = null!;
    public string? Description { get; set; }
    public bool IsActive { get; set; }
}

public class CreateZoneDto
{
    public string Name { get; set; } = null!;
    public string? Description { get; set; }
}
