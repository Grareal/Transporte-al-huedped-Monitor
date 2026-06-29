using Microsoft.EntityFrameworkCore;
using SmartTransportDispatch.Domain.Entities;
using SmartTransportDispatch.Domain.Enums;

namespace SmartTransportDispatch.Infrastructure.Persistence;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<Role> Roles => Set<Role>();
    public DbSet<User> Users => Set<User>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<Zone> Zones => Set<Zone>();
    public DbSet<Vehicle> Vehicles => Set<Vehicle>();
    public DbSet<Driver> Drivers => Set<Driver>();
    public DbSet<TransportRequest> TransportRequests => Set<TransportRequest>();
    public DbSet<RequestStatusHistory> RequestStatusHistories => Set<RequestStatusHistory>();
    public DbSet<DriverLocation> DriverLocations => Set<DriverLocation>();
    public DbSet<Geofence> Geofences => Set<Geofence>();
    public DbSet<GeofenceEvent> GeofenceEvents => Set<GeofenceEvent>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // ── Roles ────────────────────────────────────────────────────────────
        modelBuilder.Entity<Role>(e =>
        {
            e.ToTable("Roles");
            e.HasKey(r => r.RoleId);
            e.Property(r => r.Name).HasMaxLength(50).IsRequired();
            e.Property(r => r.Description).HasMaxLength(200);
            e.HasIndex(r => r.Name).IsUnique();
        });

        // ── Users ─────────────────────────────────────────────────────────────
        // Solo propiedades escalares; las relaciones se configuran desde la entidad dependiente.
        modelBuilder.Entity<User>(e =>
        {
            e.ToTable("Users");
            e.HasKey(u => u.UserId);
            e.Property(u => u.Username).HasMaxLength(50).IsRequired();
            e.Property(u => u.Email).HasMaxLength(150).IsRequired();
            e.Property(u => u.PasswordHash).HasMaxLength(255).IsRequired();
            e.Property(u => u.FullName).HasMaxLength(150).IsRequired();
            e.Property(u => u.Phone).HasMaxLength(20);
            e.Property(u => u.RoomOrLocation).HasMaxLength(100);
            e.Property(u => u.RoleId).HasColumnName("RoleId").IsRequired();
            e.HasIndex(u => u.Username).IsUnique();
            e.HasIndex(u => u.Email).IsUnique();
            // Driver se navega solo desde Driver.User — ignorar navegación inversa
            e.Ignore(u => u.Driver);
        });

        // Relación User → Role: vincular Role.Users para que EF Core no cree un segundo FK
        modelBuilder.Entity<User>()
            .HasOne(u => u.Role)
            .WithMany(r => r.Users)
            .HasForeignKey(u => u.RoleId)
            .IsRequired()
            .OnDelete(DeleteBehavior.Restrict);

        // ── RefreshTokens ─────────────────────────────────────────────────────
        modelBuilder.Entity<RefreshToken>(e =>
        {
            e.ToTable("RefreshTokens");
            e.HasKey(t => t.TokenId);
            e.Property(t => t.Token).HasMaxLength(400).IsRequired();
            e.HasIndex(t => t.Token).IsUnique();
            e.HasOne(t => t.User)
                .WithMany(u => u.RefreshTokens)
                .HasForeignKey(t => t.UserId)
                .OnDelete(DeleteBehavior.Cascade);
            e.Ignore(t => t.IsActive);
        });

        // ── Zones ─────────────────────────────────────────────────────────────
        modelBuilder.Entity<Zone>(e =>
        {
            e.ToTable("Zones");
            e.HasKey(z => z.ZoneId);
            e.Property(z => z.Name).HasMaxLength(100).IsRequired();
            e.Property(z => z.Description).HasMaxLength(300);
        });

        // ── Vehicles ──────────────────────────────────────────────────────────
        modelBuilder.Entity<Vehicle>(e =>
        {
            e.ToTable("Vehicles");
            e.HasKey(v => v.VehicleId);
            e.Property(v => v.Plate).HasMaxLength(20).IsRequired();
            e.Property(v => v.Brand).HasMaxLength(50).IsRequired();
            e.Property(v => v.Model).HasMaxLength(50).IsRequired();
            e.Property(v => v.VehicleType).HasMaxLength(30);
            e.Property(v => v.Status).HasConversion<string>().HasMaxLength(20);
            e.HasIndex(v => v.Plate).IsUnique();
        });

        // ── Drivers ───────────────────────────────────────────────────────────
        modelBuilder.Entity<Driver>(e =>
        {
            e.ToTable("Drivers");
            e.HasKey(d => d.DriverId);
            e.Property(d => d.LicenseNumber).HasMaxLength(30).IsRequired();
            e.Property(d => d.Status).HasConversion<string>().HasMaxLength(20);
            e.Property(d => d.CurrentLatitude).HasColumnType("decimal(10,7)");
            e.Property(d => d.CurrentLongitude).HasColumnType("decimal(10,7)");
            e.Property(d => d.CurrentSpeed).HasColumnType("decimal(5,2)");
            e.HasIndex(d => d.UserId).IsUnique();
            e.HasIndex(d => d.LicenseNumber).IsUnique();
            // FK en Driver.UserId → sin navegación inversa en User (Ignore arriba)
            e.HasOne(d => d.User)
                .WithOne()
                .HasForeignKey<Driver>(d => d.UserId)
                .OnDelete(DeleteBehavior.Restrict);
            e.HasOne(d => d.Vehicle)
                .WithMany(v => v.Drivers)
                .HasForeignKey(d => d.VehicleId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        // ── TransportRequests ─────────────────────────────────────────────────
        modelBuilder.Entity<TransportRequest>(e =>
        {
            e.ToTable("TransportRequests");
            e.HasKey(r => r.RequestId);
            e.Property(r => r.Folio).HasMaxLength(20).IsRequired();
            e.Property(r => r.RequestType).HasMaxLength(30);
            e.Property(r => r.Comments).HasMaxLength(500);
            e.Property(r => r.CancellationReason).HasMaxLength(300);
            e.Property(r => r.OriginDescription).HasMaxLength(200);
            e.Property(r => r.DestinationDescription).HasMaxLength(200);
            e.Property(r => r.Status).HasConversion<string>().HasMaxLength(20);
            e.Property(r => r.Priority).HasConversion<string>().HasMaxLength(20);
            e.Property(r => r.OriginLatitude).HasColumnType("decimal(10,7)");
            e.Property(r => r.OriginLongitude).HasColumnType("decimal(10,7)");
            e.Property(r => r.DestinationLatitude).HasColumnType("decimal(10,7)");
            e.Property(r => r.DestinationLongitude).HasColumnType("decimal(10,7)");
            e.HasIndex(r => r.Folio).IsUnique();

            e.HasOne(r => r.RequesterUser)
                .WithMany(u => u.RequestsMade)
                .HasForeignKey(r => r.RequesterUserId)
                .OnDelete(DeleteBehavior.Restrict);

            e.HasOne(r => r.AssignedDriver)
                .WithMany(d => d.AssignedRequests)
                .HasForeignKey(r => r.AssignedDriverId)
                .OnDelete(DeleteBehavior.Restrict);

            e.HasOne(r => r.AssignedByUser)
                .WithMany()
                .HasForeignKey(r => r.AssignedByUserId)
                .OnDelete(DeleteBehavior.Restrict);

            e.HasOne(r => r.CancelledByUser)
                .WithMany()
                .HasForeignKey(r => r.CancelledByUserId)
                .OnDelete(DeleteBehavior.Restrict);

            e.HasOne(r => r.OriginZone)
                .WithMany(z => z.OriginRequests)
                .HasForeignKey(r => r.OriginZoneId)
                .OnDelete(DeleteBehavior.Restrict);

            e.HasOne(r => r.DestinationZone)
                .WithMany(z => z.DestinationRequests)
                .HasForeignKey(r => r.DestinationZoneId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // ── RequestStatusHistory ──────────────────────────────────────────────
        modelBuilder.Entity<RequestStatusHistory>(e =>
        {
            e.ToTable("RequestStatusHistory");
            e.HasKey(h => h.HistoryId);
            e.Property(h => h.Status).HasConversion<string>().HasMaxLength(20);
            e.Property(h => h.Comments).HasMaxLength(300);
            e.HasOne(h => h.Request)
                .WithMany(r => r.StatusHistory)
                .HasForeignKey(h => h.RequestId)
                .OnDelete(DeleteBehavior.Cascade);
            e.HasOne(h => h.ChangedByUser)
                .WithMany()
                .HasForeignKey(h => h.ChangedByUserId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // ── DriverLocations ───────────────────────────────────────────────────
        modelBuilder.Entity<DriverLocation>(e =>
        {
            e.ToTable("DriverLocations");
            e.HasKey(l => l.LocationId);
            e.Property(l => l.Latitude).HasColumnType("decimal(10,7)");
            e.Property(l => l.Longitude).HasColumnType("decimal(10,7)");
            e.Property(l => l.Speed).HasColumnType("decimal(5,2)");
            e.Property(l => l.Heading).HasColumnType("decimal(5,2)");
            e.HasOne(l => l.Driver)
                .WithMany(d => d.LocationHistory)
                .HasForeignKey(l => l.DriverId)
                .OnDelete(DeleteBehavior.Restrict);
            e.HasOne(l => l.Request)
                .WithMany(r => r.RelatedLocations)
                .HasForeignKey(l => l.RequestId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // ── Geofences ─────────────────────────────────────────────────────────
        modelBuilder.Entity<Geofence>(e =>
        {
            e.ToTable("Geofences");
            e.HasKey(g => g.GeofenceId);
            e.Property(g => g.Name).HasMaxLength(100).IsRequired();
            e.Property(g => g.ZoneType).HasMaxLength(30).IsRequired();
            e.Property(g => g.CenterLatitude).HasColumnType("decimal(10,7)");
            e.Property(g => g.CenterLongitude).HasColumnType("decimal(10,7)");
            e.Property(g => g.RadiusMeters).HasColumnType("decimal(8,2)");
            e.HasOne(g => g.Zone)
                .WithMany(z => z.Geofences)
                .HasForeignKey(g => g.ZoneId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // ── GeofenceEvents ────────────────────────────────────────────────────
        modelBuilder.Entity<GeofenceEvent>(e =>
        {
            e.ToTable("GeofenceEvents");
            e.HasKey(ev => ev.EventId);
            e.Property(ev => ev.EventType).HasConversion<string>().HasMaxLength(10);
            e.HasOne(ev => ev.Geofence)
                .WithMany(g => g.Events)
                .HasForeignKey(ev => ev.GeofenceId)
                .OnDelete(DeleteBehavior.Restrict);
            e.HasOne(ev => ev.Driver)
                .WithMany(d => d.GeofenceEvents)
                .HasForeignKey(ev => ev.DriverId)
                .OnDelete(DeleteBehavior.Restrict);
        });
    }
}
