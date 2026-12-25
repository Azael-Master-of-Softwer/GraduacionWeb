using System.Security.Cryptography;

namespace GraduacionWeb.API.Helpers
{
    public static class PasswordHelper
    {
        // Marca (claim) que se guarda en la cuenta cuando entra con una
        // contraseña temporal y todavía tiene que elegir la suya.
        public const string ClaimDebeCambiar = "debe_cambiar_password";

        // Sin letras que se confunden al leerlas (l, I, 1, O, 0)
        private const string Mayusculas = "ABCDEFGHJKMNPQRSTUVWXYZ";
        private const string Minusculas = "abcdefghjkmnpqrstuvwxyz";
        private const string Numeros = "23456789";
        private const string Simbolos = "#$%*+?";

        // Contraseña temporal de 12 caracteres que cumple las reglas de Identity
        public static string GenerarTemporal()
        {
            var caracteres = new List<char>();

            caracteres.AddRange(RandomNumberGenerator.GetItems<char>(Mayusculas, 3));
            caracteres.AddRange(RandomNumberGenerator.GetItems<char>(Minusculas, 5));
            caracteres.AddRange(RandomNumberGenerator.GetItems<char>(Numeros, 3));
            caracteres.AddRange(RandomNumberGenerator.GetItems<char>(Simbolos, 1));

            var resultado = caracteres.ToArray();
            RandomNumberGenerator.Shuffle<char>(resultado);

            return new string(resultado);
        }
    }
}
