using System.ComponentModel.DataAnnotations;

namespace GraduacionWeb.API.DTOs
{
    public class AvisoCrearDto
    {
        [Required(ErrorMessage = "Escribe el título del aviso.")]
        [StringLength(100, MinimumLength = 3, ErrorMessage = "El título debe tener entre 3 y 100 caracteres.")]
        public string Titulo { get; set; } = string.Empty;

        [Required(ErrorMessage = "Escribe el mensaje del aviso.")]
        [StringLength(2000, MinimumLength = 3, ErrorMessage = "El mensaje debe tener entre 3 y 2000 caracteres.")]
        public string Mensaje { get; set; } = string.Empty;
    }

    public class AvisoEditarDto
    {
        [Required(ErrorMessage = "Escribe el título del aviso.")]
        [StringLength(100, MinimumLength = 3, ErrorMessage = "El título debe tener entre 3 y 100 caracteres.")]
        public string Titulo { get; set; } = string.Empty;

        [Required(ErrorMessage = "Escribe el mensaje del aviso.")]
        [StringLength(2000, MinimumLength = 3, ErrorMessage = "El mensaje debe tener entre 3 y 2000 caracteres.")]
        public string Mensaje { get; set; } = string.Empty;

        [Required(ErrorMessage = "Falta el estado del aviso.")]
        [RegularExpression("^(ACTIVO|INACTIVO)$",
            ErrorMessage = "El estado debe ser ACTIVO o INACTIVO.")]
        public string Estado { get; set; } = string.Empty;
    }
}