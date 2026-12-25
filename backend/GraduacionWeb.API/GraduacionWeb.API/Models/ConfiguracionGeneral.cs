namespace GraduacionWeb.API.Models
{
    public class ConfiguracionGeneral
    {
        public int Id { get; set; }

        public DateTime? FechaGraduacion { get; set; }

        public decimal? MetaPorAlumno { get; set; }

        // Banco, titular y CLABE donde deposita la generación
        public string? DatosDeposito { get; set; }

        // Clave del enlace de registro del grupo. Sin ella, el registro está cerrado.
        public string? ClaveRegistro { get; set; }
    }
}