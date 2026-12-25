namespace GraduacionWeb.API.Models
{
    public class Pago
    {
        public int Id { get; set; }

        public int GraduadoId { get; set; }

        public DateTime Fecha { get; set; }
        public decimal Monto { get; set; }

        public string Concepto { get; set; } = string.Empty;

        // CONFIRMADO suma en los totales. EN_REVISION, RECHAZADO y CANCELADO no.
        public string Estado { get; set; } = "PENDIENTE";

        // TRANSFERENCIA o EFECTIVO (vacío en los pagos anteriores)
        public string? Metodo { get; set; }

        // Folio o clave de rastreo de la transferencia
        public string? Folio { get; set; }

        // Se guarda el nombre y no la cuenta: así se conserva si la cuenta se elimina
        public string? RegistradoPor { get; set; }

        public string? RevisadoPor { get; set; }

        public DateTime? RevisadoEn { get; set; }

        public string? MotivoRechazo { get; set; }

        public Graduado? Graduado { get; set; }

        public Comprobante? Comprobante { get; set; }
    }
}