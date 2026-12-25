using GraduacionWeb.API.Data;
using GraduacionWeb.API.Models;
using System.Globalization;
using System.Security.Claims;

namespace GraduacionWeb.API.Helpers
{
    public static class HistorialHelper
    {
        // Agrega la entrada al contexto: se guarda junto con el cambio, en el mismo
        // SaveChanges, para que no exista uno sin el otro.
        public static void Anotar(
            this AppDbContext context,
            ClaimsPrincipal quien,
            string accion,
            string detalle)
        {
            context.Historial.Add(new HistorialEntrada
            {
                Fecha = DateTime.UtcNow,
                Usuario = quien.Nombre(),
                Accion = accion,
                Detalle = detalle.Length > 500 ? detalle[..500] : detalle
            });
        }

        // Nombre de la persona con sesión (o su correo, en sesiones viejas)
        public static string Nombre(this ClaimsPrincipal quien) =>
            quien.FindFirstValue("nombre")
            ?? quien.FindFirstValue(ClaimTypes.Email)
            ?? "desconocido";

        // En el servidor no hay moneda local, por eso el signo $ va escrito
        public static string Dinero(this decimal monto) =>
            "$" + monto.ToString("N2", CultureInfo.InvariantCulture);
    }
}
