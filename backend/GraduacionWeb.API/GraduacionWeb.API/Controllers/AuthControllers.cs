using GraduacionWeb.API.Data;
using GraduacionWeb.API.DTOs;
using GraduacionWeb.API.Helpers;
using GraduacionWeb.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.AspNetCore.RateLimiting;
using System.Text;

namespace GraduacionWeb.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly UserManager<ApplicationUser> _userManager;
        private readonly SignInManager<ApplicationUser> _signInManager;
        private readonly IConfiguration _configuration;
        private readonly AppDbContext _context;

        public AuthController(
            UserManager<ApplicationUser> userManager,
            SignInManager<ApplicationUser> signInManager,
            IConfiguration configuration,
            AppDbContext context)
        {
            _userManager = userManager;
            _signInManager = signInManager;
            _configuration = configuration;
            _context = context;
        }

        // El mismo texto si el correo no existe, si la contraseña está mal o si la cuenta
        // está bloqueada, para no revelar quién tiene cuenta
        private const string AccesoIncorrecto =
            "Correo o contraseña incorrectos. " +
            "Si ya fallaste varias veces, espera 15 minutos y vuelve a intentar.";

        private const string CodigoUsado =
            "Este código ya se usó para crear una cuenta. " +
            "Si fuiste tú, entra con tu correo y contraseña.";

        // REGISTRO
        [AllowAnonymous]
        [EnableRateLimiting("auth")]
        [HttpPost("registro")]
        public async Task<IActionResult> Registro(RegistroDto registro)
        {
            // 1. Normalizar el código (sin espacios y en mayúsculas)
            var codigo = registro.CodigoRegistro.Trim().ToUpperInvariant();

            // 2. Buscar el graduado mediante su código
            var graduado = await _context.Graduados
                .FirstOrDefaultAsync(g => g.CodigoRegistro == codigo);

            if (graduado == null)
            {
                return BadRequest("El código de registro no es válido.");
            }

            // 3. Comprobar que el código todavía no fue utilizado
            if (!string.IsNullOrEmpty(graduado.ApplicationUserId))
            {
                return BadRequest(CodigoUsado);
            }

            // 4. Todo lo siguiente se hace dentro de una transacción:
            //    si algo falla o se hace return antes del Commit, se deshace todo
            await using var transaccion =
                await _context.Database.BeginTransactionAsync();

            // 5. Crear el usuario
            var usuario = new ApplicationUser
            {
                UserName = registro.Email,
                Email = registro.Email,
                Nombre = registro.Nombre.Trim()
            };

            var resultado = await _userManager.CreateAsync(
                usuario,
                registro.Password
            );

            if (!resultado.Succeeded)
            {
                return BadRequest(resultado.Errors);
            }

            // 6. Asignar el rol de GRADUADO
            var resultadoRol = await _userManager.AddToRoleAsync(
                usuario,
                "GRADUADO"
            );

            if (!resultadoRol.Succeeded)
            {
                return BadRequest(resultadoRol.Errors);
            }

            // 7. Vincular el usuario con el graduado, solo si sigue libre
            var filasActualizadas = await _context.Graduados
                .Where(g => g.Id == graduado.Id && g.ApplicationUserId == null)
                .ExecuteUpdateAsync(s =>
                    s.SetProperty(g => g.ApplicationUserId, usuario.Id));

            if (filasActualizadas == 0)
            {
                // Otra persona usó el código justo antes: se cancela todo
                return BadRequest(CodigoUsado);
            }

            // 8. Confirmar la transacción
            await transaccion.CommitAsync();

            // 9. Respuesta
            return Ok(new
            {
                mensaje = "Usuario y graduado creados correctamente",
                email = usuario.Email,
                identificador = graduado.Identificador
            });
        }

        // LOGIN
        [AllowAnonymous]
        [EnableRateLimiting("auth")]
        [HttpPost("login")]
        public async Task<IActionResult> Login(LoginDto login)
        {
            var usuario = await _userManager.FindByEmailAsync(login.Email);

            if (usuario == null || await _userManager.IsLockedOutAsync(usuario))
            {
                // Se hace el mismo trabajo que al revisar una contraseña real. Si se
                // respondiera de inmediato, por el tiempo se sabría qué correos existen.
                _userManager.PasswordHasher.HashPassword(new ApplicationUser(), login.Password);

                return Unauthorized(AccesoIncorrecto);
            }

            var resultado = await _signInManager.CheckPasswordSignInAsync(
                usuario,
                login.Password,
                true
            );

            if (!resultado.Succeeded)
            {
                return Unauthorized(AccesoIncorrecto);
            }

            // Se registró con el enlace del grupo y nadie la ha aprobado. No recibe token,
            // así que no puede ver nada. Solo se le dice a quien puso bien la contraseña.
            if (await _context.Solicitudes.AnyAsync(s => s.ApplicationUserId == usuario.Id))
            {
                return StatusCode(
                    StatusCodes.Status403Forbidden,
                    "Tu cuenta está en espera. Podrás entrar cuando el comité la apruebe.");
            }

            var claimsCuenta = await _userManager.GetClaimsAsync(usuario);

            return Ok(new
            {
                mensaje = "Login correcto",
                token = await CrearTokenAsync(usuario),
                debeCambiarPassword = claimsCuenta
                    .Any(c => c.Type == PasswordHelper.ClaimDebeCambiar)
            });
        }

        // Token de sesión con los datos y roles de la cuenta. Dura 2 horas.
        private async Task<string> CrearTokenAsync(ApplicationUser usuario)
        {
            var roles = await _userManager.GetRolesAsync(usuario);

            var claims = new List<Claim>
            {
                new Claim(ClaimTypes.NameIdentifier, usuario.Id),
                new Claim(ClaimTypes.Name, usuario.UserName ?? ""),
                new Claim(ClaimTypes.Email, usuario.Email ?? ""),
                new Claim("nombre", usuario.Nombre),
                // Cambia junto con la contraseña: ver OnTokenValidated en Program.cs
                new Claim("sello", usuario.SecurityStamp ?? "")
            };

            foreach (var rol in roles)
            {
                claims.Add(new Claim(ClaimTypes.Role, rol));
            }

            var key = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(
                    _configuration["Jwt:Key"]!
                )
            );

            var credentials = new SigningCredentials(
                key,
                SecurityAlgorithms.HmacSha256
            );

            var token = new JwtSecurityToken(
                issuer: _configuration["Jwt:Issuer"],
                audience: _configuration["Jwt:Audience"],
                claims: claims,
                expires: DateTime.UtcNow.AddHours(2),
                signingCredentials: credentials
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }

        // CAMBIAR MI CONTRASEÑA (cualquier cuenta con sesión iniciada)
        [Authorize]
        [EnableRateLimiting("auth")]
        [HttpPost("cambiar-password")]
        public async Task<IActionResult> CambiarPassword(CambiarPasswordDto dto)
        {
            var usuarioId = User.FindFirstValue(ClaimTypes.NameIdentifier);

            var usuario = usuarioId == null
                ? null
                : await _userManager.FindByIdAsync(usuarioId);

            if (usuario == null)
            {
                return Unauthorized();
            }

            if (dto.PasswordNueva == dto.PasswordActual)
            {
                return BadRequest("La contraseña nueva debe ser distinta a la actual.");
            }

            var resultado = await _userManager.ChangePasswordAsync(
                usuario,
                dto.PasswordActual,
                dto.PasswordNueva
            );

            if (!resultado.Succeeded)
            {
                return BadRequest(resultado.Errors);
            }

            // Si entró con una contraseña temporal, ya cumplió con cambiarla
            var marcas = (await _userManager.GetClaimsAsync(usuario))
                .Where(c => c.Type == PasswordHelper.ClaimDebeCambiar)
                .ToList();

            if (marcas.Count > 0)
            {
                await _userManager.RemoveClaimsAsync(usuario, marcas);
            }

            // Las demás sesiones se cierran; esta sigue con un token nuevo
            return Ok(new
            {
                mensaje = "Contraseña actualizada.",
                token = await CrearTokenAsync(usuario)
            });
        }
    }
}