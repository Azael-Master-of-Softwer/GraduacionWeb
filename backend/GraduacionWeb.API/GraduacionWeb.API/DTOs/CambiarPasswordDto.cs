using System.ComponentModel.DataAnnotations;

namespace GraduacionWeb.API.DTOs
{
    public class CambiarPasswordDto
    {
        [Required(ErrorMessage = "Escribe tu contraseña actual.")]
        [StringLength(100, ErrorMessage = "La contraseña es demasiado larga.")]
        public string PasswordActual { get; set; } = string.Empty;

        [Required(ErrorMessage = "Escribe la contraseña nueva.")]
        [StringLength(100, ErrorMessage = "La contraseña es demasiado larga.")]
        public string PasswordNueva { get; set; } = string.Empty;
    }
}
