using System.ComponentModel.DataAnnotations;

namespace GraduacionWeb.API.DTOs
{
    // Solo lo que la persona puede decidir. El rango y la aprobación no están aquí a
    // propósito: aunque alguien los mande en la petición, el servidor los ignora.
    public class SolicitudCrearDto
    {
        [Required(ErrorMessage = "El enlace de registro no está completo.")]
        [StringLength(20, ErrorMessage = "El enlace de registro no es válido.")]
        public string Clave { get; set; } = string.Empty;

        [Required(ErrorMessage = "Escribe tu nombre.")]
        [StringLength(100, MinimumLength = 2, ErrorMessage = "El nombre debe tener entre 2 y 100 caracteres.")]
        public string Nombre { get; set; } = string.Empty;

        [Required(ErrorMessage = "Escribe tu matrícula.")]
        [StringLength(20, MinimumLength = 4, ErrorMessage = "La matrícula debe tener entre 4 y 20 caracteres.")]
        public string Matricula { get; set; } = string.Empty;

        [Required(ErrorMessage = "Escribe tu correo.")]
        [EmailAddress(ErrorMessage = "El correo no es válido.")]
        [StringLength(256, ErrorMessage = "El correo es demasiado largo.")]
        public string Email { get; set; } = string.Empty;

        [Required(ErrorMessage = "Escribe una contraseña.")]
        [StringLength(100, ErrorMessage = "La contraseña es demasiado larga.")]
        public string Password { get; set; } = string.Empty;
    }

    public class SolicitudAprobarDto
    {
        [Range(1, int.MaxValue, ErrorMessage = "Elige a la persona de la lista.")]
        public int GraduadoId { get; set; }
    }
}
