using System.ComponentModel.DataAnnotations;

namespace GraduacionWeb.API.DTOs
{
    public class PagoCrearDto
    {
        [Range(1, int.MaxValue, ErrorMessage = "Elige un graduado.")]
        public int GraduadoId { get; set; }

        [Range(typeof(decimal), "0.01", "1000000",
            ParseLimitsInInvariantCulture = true,
            ConvertValueInInvariantCulture = true,
            ErrorMessage = "El monto debe ser mayor a 0.")]
        public decimal Monto { get; set; }

        [Required(ErrorMessage = "Escribe el concepto del pago.")]
        [StringLength(200, ErrorMessage = "El concepto no puede pasar de 200 caracteres.")]
        public string Concepto { get; set; } = string.Empty;
    }
}