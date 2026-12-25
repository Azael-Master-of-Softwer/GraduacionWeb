namespace GraduacionWeb.API.Models
{
    // Alguien se registró con el enlace del grupo y espera que lo aprueben. Mientras
    // exista esta fila, su cuenta no puede entrar. Al aprobarla o rechazarla se borra.
    public class Solicitud
    {
        public int Id { get; set; }

        public string ApplicationUserId { get; set; } = string.Empty;

        public string Matricula { get; set; } = string.Empty;

        public DateTime Fecha { get; set; }

        public ApplicationUser? ApplicationUser { get; set; }
    }
}
