namespace SmartTransportDispatch.Application.DTOs.Requests;

public class TransportRequestDto
{
    public long RequestId { get; set; }
    public string Folio { get; set; } = null!;

    public int RequesterUserId { get; set; }
    public string RequesterName { get; set; } = null!;

    public decimal OriginLatitude { get; set; }
    public decimal OriginLongitude { get; set; }
    public string? OriginDescription { get; set; }
    public int? OriginZoneId { get; set; }
    public string? OriginZoneName { get; set; }

    public decimal DestinationLatitude { get; set; }
    public decimal DestinationLongitude { get; set; }
    public string? DestinationDescription { get; set; }
    public int? DestinationZoneId { get; set; }
    public string? DestinationZoneName { get; set; }

    public string RequestType { get; set; } = null!;
    public string Priority { get; set; } = null!;
    public string? Comments { get; set; }
    public string Status { get; set; } = null!;

    public int? AssignedDriverId { get; set; }
    public string? AssignedDriverName { get; set; }
    public int? VehicleId { get; set; }
    public string? VehiclePlate { get; set; }
    public string? AssignedByUserName { get; set; }

    public DateTime? AssignedAt { get; set; }
    public DateTime? StartedAt { get; set; }
    public DateTime? ArrivedAt { get; set; }
    public DateTime? AttendingAt { get; set; }
    public DateTime? FinishedAt { get; set; }
    public DateTime? CancelledAt { get; set; }
    public string? CancellationReason { get; set; }

    public bool IsActive { get; set; }
    public DateTime CreatedAt { get; set; }

    public decimal? EstimatedArrivalMinutes { get; set; }
}

public class CreateTransportRequestDto
{
    public decimal OriginLatitude { get; set; }
    public decimal OriginLongitude { get; set; }
    public string? OriginDescription { get; set; }
    public int? OriginZoneId { get; set; }

    public decimal DestinationLatitude { get; set; }
    public decimal DestinationLongitude { get; set; }
    public string? DestinationDescription { get; set; }
    public int? DestinationZoneId { get; set; }

    public string RequestType { get; set; } = "General";
    public string Priority { get; set; } = "Normal";
    public string? Comments { get; set; }
}

public class AssignDriverDto
{
    public int DriverId { get; set; }
}

public class UpdateRequestStatusDto
{
    public string Status { get; set; } = null!;
    public string? Comments { get; set; }
}

public class CancelRequestDto
{
    public string Reason { get; set; } = null!;
}

public class RequestStatusHistoryDto
{
    public long HistoryId { get; set; }
    public string Status { get; set; } = null!;
    public string? ChangedByUserName { get; set; }
    public DateTime ChangedAt { get; set; }
    public string? Comments { get; set; }
}

public class GuestRequestDto
{
    public string? GuestName { get; set; }
    public string? Room { get; set; }
    public decimal OriginLatitude { get; set; }
    public decimal OriginLongitude { get; set; }
    public int? OriginZoneId { get; set; }
    public string? OriginDescription { get; set; }
    public int DestinationZoneId { get; set; }
    public string? DestinationDescription { get; set; }
    public string? Comments { get; set; }
}

public class RequestFilterDto
{
    public string? Status { get; set; }
    public int? ZoneId { get; set; }
    public int? DriverId { get; set; }
    public DateTime? FromDate { get; set; }
    public DateTime? ToDate { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 20;
}
