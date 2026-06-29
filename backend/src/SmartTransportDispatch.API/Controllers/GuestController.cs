using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using SmartTransportDispatch.Application.DTOs.Requests;
using SmartTransportDispatch.Application.DTOs.Zones;
using SmartTransportDispatch.Application.Services.Interfaces;
using SmartTransportDispatch.Domain.Common;
using SmartTransportDispatch.Domain.Entities;
using SmartTransportDispatch.Infrastructure.Persistence;

namespace SmartTransportDispatch.API.Controllers;

[ApiController]
[Route("api/guest")]
[AllowAnonymous]
public class GuestController : ControllerBase
{
    private readonly IZoneService _zoneService;
    private readonly ITransportRequestService _requestService;
    private readonly AppDbContext _db;
    private readonly IConfiguration _config;

    public GuestController(
        IZoneService zoneService,
        ITransportRequestService requestService,
        AppDbContext db,
        IConfiguration config)
    {
        _zoneService = zoneService;
        _requestService = requestService;
        _db = db;
        _config = config;
    }

    // ── Zones (public) ───────────────────────────────────────────────────────

    [HttpGet("zones")]
    public async Task<ActionResult<List<ZoneDto>>> GetZones(CancellationToken ct)
    {
        var zones = await _zoneService.ListAsync(ct);
        return Ok(zones.Where(z => z.IsActive).ToList());
    }

    // ── Reservation lookup from TCADBOPE ─────────────────────────────────────

    [HttpGet("lookup")]
    public async Task<ActionResult<ReservationInfoDto>> Lookup(
        [FromQuery] string query, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(query))
            return BadRequest(new { error = "Ingresa el número de habitación o confirmación." });

        var cs = _config.GetConnectionString("ReservationConnection");
        if (string.IsNullOrEmpty(cs))
            return StatusCode(503, new { error = "Servicio de reservas no configurado." });

        try
        {
            await using var conn = new SqlConnection(cs);
            const string sql = @"
                SELECT TOP 1
                    CONFIRMATION_NO, RESV_STATUS, ROOM_CLASS, ROOM_TYPE, ROOM,
                    BEGIN_DATE, END_DATE, FULL_NAME, ACCOMPANYING_NAMES
                FROM [TCADBOPE].[dbo].[ReservationCloud]
                WHERE RESORT = 'VINV'
                  AND (ROOM = @q OR CONFIRMATION_NO = @q)
                  AND RESV_STATUS NOT IN ('CANCELLED', 'NOSHOW', 'CHECKEDOUT')
                ORDER BY BEGIN_DATE DESC";

            await using var cmd = new SqlCommand(sql, conn);
            cmd.Parameters.AddWithValue("@q", query.Trim().ToUpperInvariant());
            await conn.OpenAsync(ct);
            await using var reader = await cmd.ExecuteReaderAsync(ct);

            if (!await reader.ReadAsync(ct))
            {
                // Try without status filter (guest may already be checked-out but still on property)
                await reader.CloseAsync();
                cmd.CommandText = @"
                    SELECT TOP 1
                        CONFIRMATION_NO, RESV_STATUS, ROOM_CLASS, ROOM_TYPE, ROOM,
                        BEGIN_DATE, END_DATE, FULL_NAME, ACCOMPANYING_NAMES
                    FROM [TCADBOPE].[dbo].[ReservationCloud]
                    WHERE RESORT = 'VINV'
                      AND (ROOM = @q OR CONFIRMATION_NO = @q)
                    ORDER BY BEGIN_DATE DESC";
                await using var reader2 = await cmd.ExecuteReaderAsync(ct);
                if (!await reader2.ReadAsync(ct))
                    return NotFound(new { error = "No se encontró reserva para ese número en el resort VINV." });
                return Ok(MapReservation(reader2));
            }

            return Ok(MapReservation(reader));
        }
        catch (SqlException ex)
        {
            return StatusCode(503, new { error = $"Error al consultar reservas: {ex.Message}" });
        }
    }

    // ── Create guest request ──────────────────────────────────────────────────

    [HttpPost("request")]
    public async Task<ActionResult<object>> CreateRequest(
        [FromBody] GuestRequestDto dto, CancellationToken ct)
    {
        var guestUser = await EnsureGuestUserAsync(ct);

        var originDesc = dto.GuestName is not null
            ? $"{dto.GuestName}{(dto.Room is not null ? $" · Hab. {dto.Room}" : string.Empty)}"
            : dto.OriginDescription;

        var createDto = new CreateTransportRequestDto
        {
            OriginLatitude      = dto.OriginLatitude,
            OriginLongitude     = dto.OriginLongitude,
            OriginZoneId        = dto.OriginZoneId,
            OriginDescription   = originDesc,
            DestinationZoneId   = dto.DestinationZoneId,
            DestinationDescription = dto.DestinationDescription,
            RequestType         = "Huésped QR",
            Priority            = "Normal",
            Comments            = dto.Comments,
        };

        var result = await _requestService.CreateAsync(guestUser.UserId, createDto, ct);
        return Ok(new { folio = result.Folio, requestId = result.RequestId });
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private async Task<User> EnsureGuestUserAsync(CancellationToken ct)
    {
        const string guestUsername = "guest_kiosk";
        var existing = await _db.Users.FirstOrDefaultAsync(u => u.Username == guestUsername, ct);
        if (existing is not null) return existing;

        var role = await _db.Roles
            .FirstOrDefaultAsync(r => r.Name == Roles.UsuarioSolicitante, ct)
            ?? throw new InvalidOperationException("Rol UsuarioSolicitante no encontrado.");

        var guest = new User
        {
            RoleId       = role.RoleId,
            Username     = guestUsername,
            Email        = "guest.kiosk@smarttransport.internal",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(Guid.NewGuid().ToString(), workFactor: 4),
            FullName     = "Kiosco Huéspedes",
            IsActive     = true,
        };
        _db.Users.Add(guest);
        await _db.SaveChangesAsync(ct);
        return guest;
    }

    private static ReservationInfoDto MapReservation(SqlDataReader r) => new()
    {
        ConfirmationNo     = r["CONFIRMATION_NO"]?.ToString()?.Trim(),
        ResvStatus         = r["RESV_STATUS"]?.ToString()?.Trim(),
        Room               = r["ROOM"]?.ToString()?.Trim(),
        RoomType           = r["ROOM_TYPE"]?.ToString()?.Trim(),
        RoomClass          = r["ROOM_CLASS"]?.ToString()?.Trim(),
        FullName           = r["FULL_NAME"]?.ToString()?.Trim(),
        AccompanyingNames  = r["ACCOMPANYING_NAMES"]?.ToString()?.Trim(),
        BeginDate          = r["BEGIN_DATE"] is DateTime bd ? bd : null,
        EndDate            = r["END_DATE"]   is DateTime ed ? ed : null,
    };
}

public class ReservationInfoDto
{
    public string? ConfirmationNo    { get; set; }
    public string? ResvStatus        { get; set; }
    public string? Room              { get; set; }
    public string? RoomType          { get; set; }
    public string? RoomClass         { get; set; }
    public string? FullName          { get; set; }
    public string? AccompanyingNames { get; set; }
    public DateTime? BeginDate       { get; set; }
    public DateTime? EndDate         { get; set; }
}
