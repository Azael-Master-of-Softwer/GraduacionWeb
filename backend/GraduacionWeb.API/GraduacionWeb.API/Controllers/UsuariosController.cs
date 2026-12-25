using GraduacionWeb.API.Data;
using GraduacionWeb.API.DTOs;
using GraduacionWeb.API.Helpers;
using GraduacionWeb.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace GraduacionWeb.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = "ADMIN")]
    public class UsuariosController : ControllerBase
    {
        private readonly AppDbContext _context;
        private readonly UserManager<ApplicationUser> _userManager;
        private readonly string? _correoPrincipal;

        public UsuariosController(
            AppDbContext context,
            UserManager<ApplicationUser> userManager,
            IConfiguration configuration)
        {
            _context = context;
            _userManager = userManager;
            _correoPrincipal = configuration["AdminSeed:Email"];
        }

        // La cuenta con la que se creó la página. Ningún otro admin puede quitarla,
        // para que nadie se quede con el control por error o a propósito.
        private bool EsPrincipal(ApplicationUser usuario) =>
            string.Equals(usuario.Email, _correoPrincipal, StringComparison.OrdinalIgnoreCase);

        private bool SoyYo(ApplicationUser usuario) =>
            usuario.Id == User.FindFirstValue(ClaimTypes.NameIdentifier);

        // Lista de cuentas con su rango y el graduado al que están ligadas
        [HttpGet]
        public async Task<IActionResult> ObtenerUsuarios()
        {
            // Las que esperan aprobación se ven aparte, en Solicitudes
            var usuarios = await _userManager.Users
                .Where(u => !_context.Solicitudes.Any(s => s.ApplicationUserId == u.Id))
                .OrderBy(u => u.Nombre)
                .ToListAsync();

            var vinculos = await _context.Graduados
                .Where(g => g.ApplicationUserId != null)
                .Select(g => new { g.ApplicationUserId, g.Identificador })
                .ToListAsync();

            var resultado = new List<object>();

            foreach (var u in usuarios)
            {
                var roles = await _userManager.GetRolesAsync(u);

                resultado.Add(new
                {
                    id = u.Id,
                    nombre = u.Nombre,
                    email = u.Email,
                    roles,
                    esPrincipal = EsPrincipal(u),
                    esPropia = SoyYo(u),
                    identificador = vinculos
                        .FirstOrDefault(v => v.ApplicationUserId == u.Id)?.Identificador
                });
            }

            return Ok(resultado);
        }

        // Agregar o quitar a una persona del Comité (un ADMIN no se puede cambiar)
        [HttpPut("{id}/comite")]
        public async Task<IActionResult> CambiarComite(string id, ComiteDto dto)
        {
            var usuario = await _userManager.FindByIdAsync(id);

            if (usuario == null)
            {
                return NotFound("Usuario no encontrado.");
            }

            if (await _userManager.IsInRoleAsync(usuario, "ADMIN"))
            {
                return BadRequest("Es admin. Primero quítale ese rango.");
            }

            var yaEsComite = await _userManager.IsInRoleAsync(usuario, "COMITE");

            if (dto.EsComite && !yaEsComite)
            {
                var resultado = await _userManager.AddToRoleAsync(usuario, "COMITE");

                if (!resultado.Succeeded)
                {
                    return BadRequest(resultado.Errors);
                }

                _context.Anotar(User, "Agregó al comité", usuario.Nombre);
                await _context.SaveChangesAsync();
            }
            else if (!dto.EsComite && yaEsComite)
            {
                var resultado = await _userManager.RemoveFromRoleAsync(usuario, "COMITE");

                if (!resultado.Succeeded)
                {
                    return BadRequest(resultado.Errors);
                }

                // Se cierra su sesión para que deje de ver los pagos desde ahora
                await _userManager.UpdateSecurityStampAsync(usuario);

                _context.Anotar(User, "Quitó del comité", usuario.Nombre);
                await _context.SaveChangesAsync();
            }

            return Ok(new
            {
                mensaje = dto.EsComite
                    ? "Ahora forma parte del Comité."
                    : "Ya no forma parte del Comité."
            });
        }

        // Dar o quitar el rango de admin. Quien era del comité pasa a admin y, si se le
        // quita, vuelve a ser alumno.
        [HttpPut("{id}/admin")]
        public async Task<IActionResult> CambiarAdmin(string id, AdminDto dto)
        {
            var usuario = await _userManager.FindByIdAsync(id);

            if (usuario == null)
            {
                return NotFound("Usuario no encontrado.");
            }

            if (!dto.EsAdmin && EsPrincipal(usuario))
            {
                return BadRequest("Es la cuenta principal de la página: siempre es admin.");
            }

            if (!dto.EsAdmin && SoyYo(usuario))
            {
                return BadRequest("No puedes quitarte el rango a ti. Pídeselo a otro admin.");
            }

            if (await _userManager.IsInRoleAsync(usuario, "ADMIN") == dto.EsAdmin)
            {
                return Ok(new { mensaje = "Sin cambios." });
            }

            await using var transaccion =
                await _context.Database.BeginTransactionAsync();

            var resultado = dto.EsAdmin
                ? await _userManager.AddToRoleAsync(usuario, "ADMIN")
                : await _userManager.RemoveFromRoleAsync(usuario, "ADMIN");

            if (resultado.Succeeded
                && dto.EsAdmin
                && await _userManager.IsInRoleAsync(usuario, "COMITE"))
            {
                resultado = await _userManager.RemoveFromRoleAsync(usuario, "COMITE");
            }

            if (!resultado.Succeeded)
            {
                return BadRequest(resultado.Errors);
            }

            // Vuelve a entrar para que su sesión tome los permisos nuevos
            await _userManager.UpdateSecurityStampAsync(usuario);

            _context.Anotar(User,
                dto.EsAdmin ? "Hizo admin a alguien" : "Quitó el rango de admin",
                usuario.Nombre);

            await _context.SaveChangesAsync();
            await transaccion.CommitAsync();

            return Ok(new { mensaje = dto.EsAdmin ? "Ahora es admin." : "Ya no es admin." });
        }

        // Genera una contraseña temporal para quien olvidó la suya.
        // Solo se muestra una vez y la persona debe cambiarla al entrar.
        [HttpPost("{id}/restablecer")]
        public async Task<IActionResult> RestablecerPassword(string id)
        {
            var usuario = await _userManager.FindByIdAsync(id);

            if (usuario == null)
            {
                return NotFound("Usuario no encontrado.");
            }

            if (await _userManager.IsInRoleAsync(usuario, "ADMIN"))
            {
                return BadRequest("La contraseña de un administrador se cambia desde su propia cuenta.");
            }

            var temporal = PasswordHelper.GenerarTemporal();
            var permiso = await _userManager.GeneratePasswordResetTokenAsync(usuario);
            var resultado = await _userManager.ResetPasswordAsync(usuario, permiso, temporal);

            if (!resultado.Succeeded)
            {
                return BadRequest(resultado.Errors);
            }

            // Si la cuenta estaba bloqueada por intentos fallidos, se desbloquea
            await _userManager.SetLockoutEndDateAsync(usuario, null);
            await _userManager.ResetAccessFailedCountAsync(usuario);

            var claims = await _userManager.GetClaimsAsync(usuario);

            if (!claims.Any(c => c.Type == PasswordHelper.ClaimDebeCambiar))
            {
                await _userManager.AddClaimAsync(
                    usuario,
                    new Claim(PasswordHelper.ClaimDebeCambiar, "si"));
            }

            _context.Anotar(User, "Restableció una contraseña", usuario.Nombre);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                mensaje = "Contraseña restablecida.",
                passwordTemporal = temporal
            });
        }

        // Elimina la cuenta, no a la persona: sigue en la lista con sus pagos y
        // recibe un código nuevo. Sirve si alguien usó el código de otro.
        [HttpDelete("{id}")]
        public async Task<IActionResult> EliminarCuenta(string id)
        {
            var usuario = await _userManager.FindByIdAsync(id);

            if (usuario == null)
            {
                return NotFound("Usuario no encontrado.");
            }

            if (await _userManager.IsInRoleAsync(usuario, "ADMIN"))
            {
                return BadRequest("Es admin. Primero quítale ese rango.");
            }

            await using var transaccion =
                await _context.Database.BeginTransactionAsync();

            var codigo = await CodigoHelper.GenerarAsync(_context);

            await _context.Graduados
                .Where(g => g.ApplicationUserId == id)
                .ExecuteUpdateAsync(s => s
                    .SetProperty(g => g.ApplicationUserId, (string?)null)
                    .SetProperty(g => g.CodigoRegistro, codigo));

            var resultado = await _userManager.DeleteAsync(usuario);

            if (!resultado.Succeeded)
            {
                return BadRequest(resultado.Errors);
            }

            _context.Anotar(User, "Eliminó una cuenta", $"{usuario.Nombre} ({usuario.Email})");
            await _context.SaveChangesAsync();
            await transaccion.CommitAsync();

            return Ok(new { mensaje = "Cuenta eliminada." });
        }
    }
}