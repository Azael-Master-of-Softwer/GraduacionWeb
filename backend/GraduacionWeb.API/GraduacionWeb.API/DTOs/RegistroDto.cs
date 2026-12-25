using System.ComponentModel.DataAnnotations;

namespace GraduacionWeb.API.DTOs
{
    public class RegistroDto
    {
        [Required(ErrorMessage = "Escribe tu nombre.")]
        [StringLength(100, MinimumLength = 2, ErrorMessage = "El nombre debe tener entre 2 y 100 caracteres.")]
        public string Nombre { get; set; } = string.Empty;

        [Required(ErrorMessage = "Escribe tu correo.")]
        [EmailAddress(ErrorMessage = "El correo no es válido.")]
        [StringLength(256, ErrorMessage = "El correo es demasiado largo.")]
        public string Email { get; set; } = string.Empty;

        [Required(ErrorMessage = "Escribe una contraseña.")]
        [StringLength(100, ErrorMessage = "La contraseña es demasiado larga.")]
        public string Password { get; set; } = string.Empty;

        [Required(ErrorMessage = "Escribe tu código de registro.")]
        [StringLength(20, ErrorMessage = "El código de registro no es válido.")]
        public string CodigoRegistro { get; set; } = string.Empty;
    }
}