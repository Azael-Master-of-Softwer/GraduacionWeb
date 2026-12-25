using GraduacionWeb.API.Models;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace GraduacionWeb.API.Data
{
    public class AppDbContext : IdentityDbContext<ApplicationUser>
    {
        public AppDbContext(DbContextOptions<AppDbContext> options)
            : base(options)
        {
        }

        public DbSet<Graduado> Graduados { get; set; }

        public DbSet<Pago> Pagos { get; set; }

        public DbSet<EventoCalendario> EventosCalendario { get; set; }

        public DbSet<Aviso> Avisos { get; set; }

        public DbSet<ConfiguracionGeneral> Configuracion { get; set; }

        public DbSet<Actividad> Actividades { get; set; }

        public DbSet<Movimiento> Movimientos { get; set; }

        public DbSet<Comprobante> Comprobantes { get; set; }

        public DbSet<HistorialEntrada> Historial { get; set; }

        public DbSet<Solicitud> Solicitudes { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // Relación ApplicationUser → Graduado
            modelBuilder.Entity<Graduado>()
                .HasOne(g => g.ApplicationUser)
                .WithOne()
                .HasForeignKey<Graduado>(g => g.ApplicationUserId)
                .OnDelete(DeleteBehavior.SetNull);

            // Relación Graduado → Pagos
            modelBuilder.Entity<Pago>()
                .HasOne(p => p.Graduado)
                .WithMany()
                .HasForeignKey(p => p.GraduadoId)
                .OnDelete(DeleteBehavior.Restrict);

            // Restricciones de Graduado
            modelBuilder.Entity<Graduado>(e =>
            {
                e.HasIndex(g => g.CodigoRegistro).IsUnique();
                e.HasIndex(g => g.Identificador).IsUnique();
                e.Property(g => g.Identificador).HasMaxLength(50);
                e.Property(g => g.CodigoRegistro).HasMaxLength(8);
                e.Property(g => g.TotalGraduacion).HasPrecision(18, 2);
            });

            // Restricciones de Pago
            modelBuilder.Entity<Pago>(e =>
            {
                e.Property(p => p.Monto).HasPrecision(18, 2);
                e.Property(p => p.Concepto).HasMaxLength(200);
                e.Property(p => p.Estado).HasMaxLength(20);
                e.Property(p => p.Metodo).HasMaxLength(20);
                e.Property(p => p.Folio).HasMaxLength(60);
                e.Property(p => p.RegistradoPor).HasMaxLength(256);
                e.Property(p => p.RevisadoPor).HasMaxLength(256);
                e.Property(p => p.MotivoRechazo).HasMaxLength(300);

                // Un comprobante por pago; se borra junto con él
                e.HasOne(p => p.Comprobante)
                    .WithOne()
                    .HasForeignKey<Comprobante>(c => c.PagoId)
                    .OnDelete(DeleteBehavior.Cascade);
            });

            modelBuilder.Entity<Comprobante>(e =>
            {
                e.Property(c => c.Tipo).HasMaxLength(20);
            });

            // Una solicitud por cuenta; si la cuenta se borra, se va con ella
            modelBuilder.Entity<Solicitud>(e =>
            {
                e.Property(s => s.Matricula).HasMaxLength(20);

                e.HasOne(s => s.ApplicationUser)
                    .WithOne()
                    .HasForeignKey<Solicitud>(s => s.ApplicationUserId)
                    .OnDelete(DeleteBehavior.Cascade);
            });

            modelBuilder.Entity<HistorialEntrada>(e =>
            {
                e.Property(h => h.Usuario).HasMaxLength(256);
                e.Property(h => h.Accion).HasMaxLength(60);
                e.Property(h => h.Detalle).HasMaxLength(500);
            });

            // Configuración general de la generación
            modelBuilder.Entity<ConfiguracionGeneral>(e =>
            {
                e.Property(c => c.MetaPorAlumno).HasPrecision(18, 2);
                e.Property(c => c.DatosDeposito).HasMaxLength(300);
                e.Property(c => c.ClaveRegistro).HasMaxLength(20);
            });

            // Actividades y movimientos de dinero
            modelBuilder.Entity<Actividad>(e =>
            {
                e.Property(a => a.Nombre).HasMaxLength(100);
                e.Property(a => a.Descripcion).HasMaxLength(500);
                e.Property(a => a.Estado).HasMaxLength(20);
                e.Property(a => a.Meta).HasPrecision(18, 2);
            });

            modelBuilder.Entity<Movimiento>(e =>
            {
                e.Property(m => m.Tipo).HasMaxLength(10);
                e.Property(m => m.Monto).HasPrecision(18, 2);
                e.Property(m => m.Concepto).HasMaxLength(200);
                e.Property(m => m.RegistradoPor).HasMaxLength(256);

                e.HasOne(m => m.Actividad)
                    .WithMany()
                    .HasForeignKey(m => m.ActividadId)
                    .OnDelete(DeleteBehavior.Restrict);
            });
        }
    }
}