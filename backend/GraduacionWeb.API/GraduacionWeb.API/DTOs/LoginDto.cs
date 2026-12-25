using System.ComponentModel.DataAnnotations;

namespace GraduacionWeb.API.DTOs
{
    public class LoginDto
    {
        [Required(ErrorMessage = "Escribe tu correo.")]
        [EmailAddress(ErrorMessage = "El correo no es válido.")]
        public string Email { get; set; } = string.Empty;

        [Required(ErrorMessage = "Escribe tu contraseña.")]
        [StringLength(100, ErrorMessage = "La contraseña es demasiado larga.")]
        public string Password { get; set; } = string.Empty;
    }
}