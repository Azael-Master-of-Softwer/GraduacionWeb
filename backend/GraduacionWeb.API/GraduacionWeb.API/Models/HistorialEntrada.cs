namespace GraduacionWeb.API.Models
{
    // Quién hizo qué y cuándo. Solo se agrega: la página no permite editarlo ni borrarlo.
    public class HistorialEntrada
    {
        public int Id { get; set; }

        public DateTime Fecha { get; set; }

        public string Usuario { get; set; } = string.Empty;

        public string Accion { get; set; } = string.Empty;

        public string Detalle { get; set; } = string.Empty;
    }
}
