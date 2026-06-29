using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using SmartTransportDispatch.Domain.Common;
using SmartTransportDispatch.Domain.Entities;

namespace SmartTransportDispatch.Infrastructure.Persistence;

public static class DbSeeder
{
    public static async Task SeedAsync(IServiceProvider serviceProvider)
    {
        using var scope = serviceProvider.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var logger = scope.ServiceProvider.GetRequiredService<ILogger<AppDbContext>>();

        try
        {
            // Solo crea el admin si no existe ningún usuario
            if (await context.Users.AnyAsync()) return;

            var adminRole = await context.Roles.FirstOrDefaultAsync(r => r.Name == Roles.Administrador);
            if (adminRole is null)
            {
                logger.LogWarning("Rol Administrador no encontrado. Ejecuta primero los scripts SQL de la carpeta /database.");
                return;
            }

            var admin = new User
            {
                RoleId = adminRole.RoleId,
                Username = "admin",
                Email = "admin@smarttransport.local",
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("Admin#2026", workFactor: 12),
                FullName = "Administrador del Sistema",
                IsActive = true
            };

            context.Users.Add(admin);
            await context.SaveChangesAsync();

            logger.LogInformation("Usuario administrador creado. Usuario: admin | Contraseña: Admin#2026");
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Error al ejecutar el seeder de base de datos.");
        }
    }
}
