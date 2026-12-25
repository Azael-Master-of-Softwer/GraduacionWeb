using GraduacionWeb.API.Data;
using Microsoft.EntityFrameworkCore;
using System.Security.Cryptography;

namespace GraduacionWeb.API.Helpers
{
    public static class CodigoHelper
    {
        // Código de registro de 8 caracteres que no esté usando nadie más
        public static async Task<string> GenerarAsync(AppDbContext context)
        {
            string codigo;

            do
            {
                codigo = Convert.ToHexString(RandomNumberGenerator.GetBytes(4));
            }
            while (await context.Graduados.AnyAsync(g => g.CodigoRegistro == codigo));

            return codigo;
        }
    }
}
