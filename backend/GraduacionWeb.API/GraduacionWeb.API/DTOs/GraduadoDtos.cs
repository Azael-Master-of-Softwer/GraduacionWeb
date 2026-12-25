using System.ComponentModel.DataAnnotations;

namespace GraduacionWeb.API.DTOs
{
    public class GraduadoCrearDto
    {
        [Required(ErrorMessage = "Escribe el nombre o identificador.")]
        [StringLength(50, ErrorMessage = "El identificador no puede pasar de 50 caracteres.")]
        public string Identificador { get; set; } = string.Empty;

        [Range(typeof(decimal), "0.01", "1000000",
            ParseLimitsInInvariantCulture = true,
            ConvertValueInInvariantCulture = true,
            ErrorMessage = "El total debe ser mayor a 0.")]
        public decimal? TotalGraduacion { get; set; }
    }

    // Corregir el nombre o el total de un graduado ya creado
    public class GraduadoEditarDto
    {
        [Required(ErrorMessage = "Escribe el nombre o identificador.")]
        [StringLength(50, ErrorMessage = "El identificador no puede pasar de 50 caracteres.")]
        public string Identificador { get; set; } = string.Empty;

        [Range(typeof(decimal), "0.01", "1000000",
            ParseLimitsInInvariantCulture = true,
            ConvertValueInInvariantCulture = true,
            ErrorMessage = "El total debe ser mayor a 0.")]
        public decimal TotalGraduacion { get; set; }
    }
}
