namespace GraduacionWeb.API.DTOs
{
    public class PagoListadoDto
    {
        public int Id { get; set; }
        public int GraduadoId { get; set; }
        public string Identificador { get; set; } = string.Empty;
        public DateTime Fecha { get; set; }
        public decimal Monto { get; set; }
        public string Concepto { get; set; } = string.Empty;
        public string Estado { get; set; } = string.Empty;
        public string? Metodo { get; set; }
        public string? Folio { get; set; }
        public string? RegistradoPor { get; set; }
        public string? RevisadoPor { get; set; }
        public DateTime? RevisadoEn { get; set; }
        public string? MotivoRechazo { get; set; }
        public bool TieneComprobante { get; set; }

        // Hay otro pago vigente con el mismo folio
        public bool FolioRepetido { get; set; }

        // Es de quien está consultando: no puede aprobarlo
        public bool EsPropio { get; set; }
    }
}
