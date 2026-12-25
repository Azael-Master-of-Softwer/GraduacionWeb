using System.ComponentModel.DataAnnotations;

namespace GraduacionWeb.API.DTOs
{
    public class ActividadCrearDto
    {
        [Required(ErrorMessage = "Escribe el nombre de la actividad.")]
        [StringLength(100, MinimumLength = 3, ErrorMessage = "El nombre debe tener entre 3 y 100 caracteres.")]
        public string Nombre { get; set; } = string.Empty;

        [StringLength(500, ErrorMessage = "La descripción no puede pasar de 500 caracteres.")]
        public string Descripcion { get; set; } = string.Empty;

        [Range(typeof(decimal), "0.01", "10000000",
            ParseLimitsInInvariantCulture = true,
            ConvertValueInInvariantCulture = true,
            ErrorMessage = "La meta debe ser mayor a 0.")]
        public decimal? Meta { get; set; }

        public DateTime? Fecha { get; set; }
    }

    public class ActividadEditarDto : ActividadCrearDto
    {
        [Required]
        [RegularExpression("^(ACTIVA|TERMINADA)$",
            ErrorMessage = "El estado debe ser ACTIVA o TERMINADA.")]
        public string Estado { get; set; } = string.Empty;
    }

    public class MovimientoCrearDto
    {
        [Required]
        [RegularExpression("^(INGRESO|EGRESO)$",
            ErrorMessage = "El tipo debe ser INGRESO o EGRESO.")]
        public string Tipo { get; set; } = string.Empty;

        [Range(typeof(decimal), "0.01", "10000000",
            ParseLimitsInInvariantCulture = true,
            ConvertValueInInvariantCulture = true,
            ErrorMessage = "El monto debe ser mayor a 0.")]
        public decimal Monto { get; set; }

        [Required(ErrorMessage = "Elige la fecha.")]
        public DateTime? Fecha { get; set; }

        [Required(ErrorMessage = "Escribe el concepto.")]
        [StringLength(200, MinimumLength = 3, ErrorMessage = "El concepto debe tener entre 3 y 200 caracteres.")]
        public string Concepto { get; set; } = string.Empty;

        public int? ActividadId { get; set; }
    }
}