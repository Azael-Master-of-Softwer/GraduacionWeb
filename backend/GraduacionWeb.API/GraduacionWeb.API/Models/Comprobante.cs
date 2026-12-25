namespace GraduacionWeb.API.Models
{
    // Foto del comprobante de un pago. Va en su propia tabla para que las listas
    // de pagos no tengan que cargar las imágenes.
    public class Comprobante
    {
        public int Id { get; set; }

        public int PagoId { get; set; }

        public string Tipo { get; set; } = string.Empty;

        public byte[] Contenido { get; set; } = Array.Empty<byte>();
    }
}
