using GraduacionWeb.API.Data;
using GraduacionWeb.API.DTOs;
using GraduacionWeb.API.Helpers;
using GraduacionWeb.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using System.Security.Cryptography;

namespace GraduacionWeb.API.Controllers
{
    // Registro con un solo enlace para todo el grupo. La cuenta se crea sin ningún
    // permiso y no puede entrar hasta que alguien la apruebe.
    [ApiController]
    [Route("api/[controller]")]
    public class SolicitudesController : ControllerBase
    {
        // Tope de solicitudes sin atender, por si alguien quiere llenar la base
        private const int MaximoEnEspera = 200;

        private readonly AppDbContext _context;
        private readonly UserManager<ApplicationUser> _userManager;

        public SolicitudesController(
            AppDbContext context,
            UserManager<ApplicationUser> userManager)
        {
            _context = context;
            _userManager = userManager;
        }

        [HttpPost]
        [AllowAnonymous]
        [EnableRateLimiting("auth")]
        public async Task<IActionResult> Crear(SolicitudCrearDto dto)
        {
            var clave = dto.Clave.Trim().ToUpperInvariant();

            if (!await _context.Configuracion.AnyAsync(
                c => c.ClaveRegistro != null && c.ClaveRegistro == clave))
            {
                return BadRequest("Este enlace de registro ya no sirve. Pide el nuevo al comité.");
            }

            var usuario = new ApplicationUser
            {
                UserName = dto.Email.Trim(),
                Email = dto.Email.Trim(),
                Nombre = dto.Nombre.Trim()
            };

            // La contraseña se revisa antes que el correo, para que la respuesta no
            // cambie según si ese correo ya tiene cuenta
            foreach (var validador in _userManager.PasswordValidators)
            {
                var revision = await validador.ValidateAsync(_userManager, usuario, dto.Password);

                if (!revision.Succeeded)
                {
                    return BadRequest(revision.Errors);
                }
            }

            if (await _context.Solicitudes.CountAsync() >= MaximoEnEspera)
            {
                return BadRequest("Hay demasiadas solicitudes en espera. Avisa al comité.");
            }

            if (await _userManager.FindByEmailAsync(usuario.Email) != null)
            {
                // Mismo trabajo y misma respuesta que si no existiera
                _userManager.PasswordHasher.HashPassword(usuario, dto.Password);
                return Recibida();
            }

            await using var transaccion =
                await _context.Database.BeginTransactionAsync();

            IdentityResult resultado;

            try
            {
                resultado = await _userManager.CreateAsync(usuario, dto.Password);
            }
            catch (DbUpdateException)
            {
                // Mandó el mismo formulario dos veces a la vez: la otra ya entró
                return Recibida();
            }

            if (!resultado.Succeeded)
            {
                return resultado.Errors.Any(e => e.Code.StartsWith("Duplicate"))
                    ? Recibida()
                    : BadRequest(resultado.Errors);
            }

            _context.Solicitudes.Add(new Solicitud
            {
                ApplicationUserId = usuario.Id,
                Matricula = dto.Matricula.Trim(),
                Fecha = DateTime.UtcNow
            });

            await _context.SaveChangesAsync();
            await transaccion.CommitAsync();

            return Recibida();
        }

        private IActionResult Recibida() => Ok(new { mensaje = "Solicitud recibida." });

        [HttpGet]
        [Authorize(Roles = "ADMIN,COMITE")]
        public async Task<IActionResult> Obtener()
        {
            var solicitudes = await _context.Solicitudes
                .AsNoTracking()
                .OrderBy(s => s.Id)
                .Select(s => new
                {
                    s.Id,
                    nombre = s.ApplicationUser!.Nombre,
                    s.Matricula,
                    email = s.ApplicationUser.Email,
                    s.Fecha
                })
                .ToListAsync();

            return Ok(solicitudes);
        }

        // Liga la cuenta con una persona de la lista y le da el rango de alumno
        [HttpPut("{id}/aprobar")]
        [Authorize(Roles = "ADMIN,COMITE")]
        public async Task<IActionResult> Aprobar(int id, SolicitudAprobarDto dto)
        {
            var identificador = await _context.Graduados
                .Where(g => g.Id == dto.GraduadoId)
                .Select(g => g.Identificador)
                .FirstOrDefaultAsync();

            if (identificador == null)
            {
                return NotFound("Esa persona no está en la lista.");
            }

            await using var transaccion =
                await _context.Database.BeginTransactionAsync();

            var usuario = await TomarAsync(id);

            if (usuario == null)
            {
                return NotFound("Esta solicitud ya se atendió.");
            }

            // Solo si nadie más la tomó. También se cambia el código, para que el
            // anterior no se pueda usar si algún día se elimina esta cuenta.
            var codigo = await CodigoHelper.GenerarAsync(_context);
            var ligados = await _context.Graduados
                .Where(g => g.Id == dto.GraduadoId && g.ApplicationUserId == null)
                .ExecuteUpdateAsync(s => s
                    .SetProperty(g => g.ApplicationUserId, usuario.Id)
                    .SetProperty(g => g.CodigoRegistro, codigo));

            // Al salir sin confirmar la transacción, la solicitud vuelve a quedar en espera
            if (ligados == 0)
            {
                return Conflict($"{identificador} ya tiene una cuenta.");
            }

            var resultado = await _userManager.AddToRoleAsync(usuario, "GRADUADO");

            if (!resultado.Succeeded)
            {
                return BadRequest(resultado.Errors);
            }

            _context.Anotar(User, "Aprobó una cuenta",
                $"{usuario.Nombre} ({usuario.Email}), en la lista como {identificador}");

            await _context.SaveChangesAsync();
            await transaccion.CommitAsync();

            return Ok(new { mensaje = "Cuenta aprobada." });
        }

        // Rechaza la solicitud y borra la cuenta, para que el correo quede libre
        [HttpDelete("{id}")]
        [Authorize(Roles = "ADMIN,COMITE")]
        public async Task<IActionResult> Rechazar(int id)
        {
            await using var transaccion =
                await _context.Database.BeginTransactionAsync();

            var usuario = await TomarAsync(id);

            if (usuario == null)
            {
                return NotFound("Esta solicitud ya se atendió.");
            }

            await _userManager.DeleteAsync(usuario);

            _context.Anotar(User, "Rechazó una solicitud de cuenta",
                $"{usuario.Nombre} ({usuario.Email})");
            await _context.SaveChangesAsync();
            await transaccion.CommitAsync();

            return Ok(new { mensaje = "Solicitud rechazada." });
        }

        // Quita la solicitud y devuelve su cuenta. Si dos personas la atienden al mismo
        // tiempo, la segunda espera a la primera y recibe null.
        private async Task<ApplicationUser?> TomarAsync(int id)
        {
            var usuario = await _context.Solicitudes
                .Where(s => s.Id == id)
                .Select(s => s.ApplicationUser)
                .FirstOrDefaultAsync();

            var borradas = await _context.Solicitudes
                .Where(s => s.Id == id)
                .ExecuteDeleteAsync();

            return borradas == 0 ? null : usuario;
        }

        // Clave del enlace del grupo (null si el registro está cerrado)
        [HttpGet("enlace")]
        [Authorize(Roles = "ADMIN,COMITE")]
        public async Task<IActionResult> ObtenerEnlace()
        {
            var clave = await _context.Configuracion
                .Select(c => c.ClaveRegistro)
                .FirstOrDefaultAsync();

            return Ok(new { clave });
        }

        // Crea un enlace nuevo: el anterior deja de servir
        [HttpPost("enlace")]
        [Authorize(Roles = "ADMIN")]
        public Task<IActionResult> CrearEnlace() => CambiarEnlaceAsync(
            Convert.ToHexString(RandomNumberGenerator.GetBytes(6)));

        // Cierra el registro
        [HttpDelete("enlace")]
        [Authorize(Roles = "ADMIN")]
        public Task<IActionResult> CerrarEnlace() => CambiarEnlaceAsync(null);

        private async Task<IActionResult> CambiarEnlaceAsync(string? clave)
        {
            var config = await _context.Configuracion.FirstOrDefaultAsync();

            if (config == null)
            {
                config = new ConfiguracionGeneral();
                _context.Configuracion.Add(config);
            }

            config.ClaveRegistro = clave;

            _context.Anotar(User,
                clave == null ? "Cerró el registro" : "Creó un enlace de registro",
                clave == null ? "El enlace del grupo dejó de servir" : "El enlace anterior dejó de servir");

            await _context.SaveChangesAsync();

            return Ok(new { clave });
        }
    }
}
