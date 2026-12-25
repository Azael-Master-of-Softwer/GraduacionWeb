namespace GraduacionWeb.API.Helpers
{
    public static class ImagenHelper
    {
        // La página ya reduce las fotos antes de mandarlas; esto es el tope
        public const long TamanoMaximo = 2 * 1024 * 1024;

        // Reconoce la imagen por sus primeros bytes, no por el nombre ni por el tipo
        // que diga el navegador, que se pueden falsificar. Null si no es una foto.
        public static string? Tipo(byte[] datos)
        {
            if (datos.Length < 12)
            {
                return null;
            }

            if (datos[0] == 0xFF && datos[1] == 0xD8 && datos[2] == 0xFF)
            {
                return "image/jpeg";
            }

            if (datos.AsSpan(0, 8).SequenceEqual(
                new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A }))
            {
                return "image/png";
            }

            if (datos.AsSpan(0, 4).SequenceEqual("RIFF"u8)
                && datos.AsSpan(8, 4).SequenceEqual("WEBP"u8))
            {
                return "image/webp";
            }

            return null;
        }
    }
}
