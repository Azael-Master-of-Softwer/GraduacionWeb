using System.ComponentModel.DataAnnotations;

namespace GraduacionWeb.API.DTOs
{
    // Pago que registra el comité o el admin (cuenta de inmediato)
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

        [RegularExpression("^(TRANSFERENCIA|EFECTIVO)$",
            ErrorMessage = "La forma de pago debe ser transferencia o efectivo.")]
        public string? Metodo { get; set; }

        [StringLength(60, ErrorMessage = "El folio no puede pasar de 60 caracteres.")]
        public string? Folio { get; set; }
    }

    // Pago que manda un alumno con la foto de su comprobante (queda en revisión)
    public class PagoEnviarDto
    {
        [Range(typeof(decimal), "0.01", "1000000",
            ParseLimitsInInvariantCulture = true,
            ConvertValueInInvariantCulture = true,
            ErrorMessage = "El monto debe ser mayor a 0.")]
        public decimal Monto { get; set; }

        [Required(ErrorMessage = "Elige la fecha del depósito.")]
        public DateTime? Fecha { get; set; }

        [Required(ErrorMessage = "Escribe el concepto del pago.")]
        [StringLength(200, ErrorMessage = "El concepto no puede pasar de 200 caracteres.")]
        public string Concepto { get; set; } = string.Empty;

        [Required(ErrorMessage = "Escribe el folio o clave de rastreo.")]
        [StringLength(60, MinimumLength = 3, ErrorMessage = "El folio debe tener entre 3 y 60 caracteres.")]
        public string Folio { get; set; } = string.Empty;

        [Required(ErrorMessage = "Agrega la foto del comprobante.")]
        public IFormFile? Foto { get; set; }
    }

    public class PagoRechazarDto
    {
        [Required(ErrorMessage = "Escribe el motivo, para que la persona sepa qué corregir.")]
        [StringLength(300, MinimumLength = 3, ErrorMessage = "El motivo debe tener entre 3 y 300 caracteres.")]
        public string Motivo { get; set; } = string.Empty;
    }
}
