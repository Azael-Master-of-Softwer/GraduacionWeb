using GraduacionWeb.API.Data;
using GraduacionWeb.API.DTOs;
using GraduacionWeb.API.Helpers;
using GraduacionWeb.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace GraduacionWeb.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class GraduadosController : ControllerBase
    {
        private readonly AppDbContext _context;

        public GraduadosController(AppDbContext context)
        {
            _context = context;
        }

        // Obtener todos los graduados
        [HttpGet]
        [Authorize(Roles = "ADMIN")]
        public async Task<IActionResult> ObtenerGraduados()
        {
            var graduados = await _context.Graduados
                .AsNoTracking()
                .OrderBy(g => g.Identificador)
                .ToListAsync();
            return Ok(graduados);
        }

        // Crear un nuevo graduado
        [HttpPost]
        [Authorize(Roles = "ADMIN")]
        public async Task<IActionResult> CrearGraduado(GraduadoCrearDto dto)
        {
            var identificador = dto.Identificador.Trim();

            if (await _context.Graduados.AnyAsync(g => g.Identificador == identificador))
            {
                return Conflict("Ya hay alguien con ese nombre en la lista.");
            }

            decimal total;

            if (dto.TotalGraduacion.HasValue)
            {
                total = dto.TotalGraduacion.Value;
            }
            else
            {
                var meta = (await _context.Configuracion
                    .AsNoTracking()
                    .FirstOrDefaultAsync())?.MetaPorAlumno;

                if (!meta.HasValue)
                {
                    return BadRequest("Escribe su meta, o define una para todos en Ajustes.");
                }

                total = meta.Value;
            }

            var codigo = await CodigoHelper.GenerarAsync(_context);

            var graduado = new Graduado
            {
                Identificador = identificador,
                TotalGraduacion = total,
                CodigoRegistro = codigo,
                ApplicationUserId = null
            };

            _context.Graduados.Add(graduado);
            _context.Anotar(User, "Agregó a una persona",
                $"{identificador}, meta {total.Dinero()}");

            await _context.SaveChangesAsync();

            return Ok(new
            {
                mensaje = "Graduado creado correctamente.",
                graduado.Id,
                graduado.Identificador,
                graduado.TotalGraduacion,
                codigoRegistro = codigo
            });
        }

        // Corregir el nombre o el total de un graduado
        [HttpPut("{id}")]
        [Authorize(Roles = "ADMIN")]
        public async Task<IActionResult> EditarGraduado(int id, GraduadoEditarDto dto)
        {
            var graduado = await _context.Graduados
                .FirstOrDefaultAsync(g => g.Id == id);

            if (graduado == null)
            {
                return NotFound("Graduado no encontrado.");
            }

            var identificador = dto.Identificador.Trim();

            if (await _context.Graduados.AnyAsync(
                g => g.Id != id && g.Identificador == identificador))
            {
                return Conflict("Ya hay alguien con ese nombre en la lista.");
            }

            var pagado = await _context.Pagos
                .Where(p => p.GraduadoId == id && p.Estado == "CONFIRMADO")
                .SumAsync(p => (decimal?)p.Monto) ?? 0m;

            // Si la meta no cambia, siempre se puede corregir el nombre
            if (dto.TotalGraduacion != graduado.TotalGraduacion
                && dto.TotalGraduacion < pagado)
            {
                return BadRequest("La meta no puede ser menor a lo que ya pagó.");
            }

            _context.Anotar(User, "Editó a una persona",
                $"{graduado.Identificador}, meta {graduado.TotalGraduacion.Dinero()} → " +
                $"{identificador}, meta {dto.TotalGraduacion.Dinero()}");

            graduado.Identificador = identificador;
            graduado.TotalGraduacion = dto.TotalGraduacion;

            await _context.SaveChangesAsync();

            return Ok(new { mensaje = "Graduado actualizado." });
        }

        // Eliminar un graduado creado por error: solo si no tiene cuenta ni pagos
        [HttpDelete("{id}")]
        [Authorize(Roles = "ADMIN")]
        public async Task<IActionResult> EliminarGraduado(int id)
        {
            var graduado = await _context.Graduados
                .FirstOrDefaultAsync(g => g.Id == id);

            if (graduado == null)
            {
                return NotFound("Graduado no encontrado.");
            }

            if (graduado.ApplicationUserId != null)
            {
                return BadRequest("Esta persona ya creó su cuenta, por eso no se puede eliminar.");
            }

            if (await _context.Pagos.AnyAsync(p => p.GraduadoId == id))
            {
                return BadRequest("Este graduado tiene pagos registrados, por eso no se puede eliminar.");
            }

            // Se vuelve a revisar al borrar, por si se registró en ese instante
            var borrados = await _context.Graduados
                .Where(g => g.Id == id && g.ApplicationUserId == null)
                .ExecuteDeleteAsync();

            if (borrados == 0)
            {
                return BadRequest("Esta persona acaba de crear su cuenta, por eso no se puede eliminar.");
            }

            _context.Anotar(User, "Eliminó a una persona", graduado.Identificador);
            await _context.SaveChangesAsync();

            return Ok(new { mensaje = "Graduado eliminado." });
        }

        // Arma el resumen de un graduado (lo usan los dos endpoints)
        private async Task<ResumenGraduadoDto> ConstruirResumenAsync(Graduado graduado)
        {
            var pagos = await _context.Pagos
                .AsNoTracking()
                .Where(p => p.GraduadoId == graduado.Id)
                .OrderBy(p => p.Fecha)
                .ThenBy(p => p.Id)
                .Select(p => new PagoResumenDto
                {
                    Id = p.Id,
                    Fecha = p.Fecha,
                    Monto = p.Monto,
                    Concepto = p.Concepto,
                    Estado = p.Estado,
                    Folio = p.Folio,
                    MotivoRechazo = p.MotivoRechazo,
                    TieneComprobante = p.Comprobante != null
                })
                .ToListAsync();

            var totalPagado = pagos
                .Where(p => p.Estado == "CONFIRMADO")
                .Sum(p => p.Monto);

            return new ResumenGraduadoDto
            {
                Identificador = graduado.Identificador,
                TotalGraduacion = graduado.TotalGraduacion,
                TotalPagado = totalPagado,
                Pendiente = graduado.TotalGraduacion - totalPagado,
                EnRevision = pagos.Where(p => p.Estado == "EN_REVISION").Sum(p => p.Monto),
                Pagos = pagos
            };
        }

        // Estado de cuenta de todos los graduados, sin códigos: ADMIN y COMITE
        [HttpGet("estado")]
        [Authorize(Roles = "ADMIN,COMITE")]
        public async Task<IActionResult> ObtenerEstado()
        {
            var sumas = await _context.Pagos
                .Where(p => p.Estado == "CONFIRMADO")
                .GroupBy(p => p.GraduadoId)
                .Select(x => new { GraduadoId = x.Key, Pagado = x.Sum(p => p.Monto) })
                .ToDictionaryAsync(x => x.GraduadoId, x => x.Pagado);

            var graduados = await _context.Graduados
                .OrderBy(g => g.Identificador)
                .Select(g => new
                {
                    g.Id,
                    g.Identificador,
                    g.TotalGraduacion,
                    Registrado = g.ApplicationUserId != null
                })
                .ToListAsync();

            var estado = graduados.Select(g => new
            {
                g.Id,
                g.Identificador,
                g.Registrado,
                Total = g.TotalGraduacion,
                Pagado = sumas.GetValueOrDefault(g.Id)
            });

            return Ok(estado);
        }

        // Resumen de un graduado: el ADMIN ve cualquiera, el GRADUADO solo el suyo
        [HttpGet("{id}/resumen")]
        [Authorize(Roles = "ADMIN,GRADUADO")]
        public async Task<IActionResult> ObtenerResumen(int id)
        {
            var graduado = await _context.Graduados
                .FirstOrDefaultAsync(g => g.Id == id);

            if (graduado == null)
            {
                return NotFound("Graduado no encontrado.");
            }

            if (!User.IsInRole("ADMIN"))
            {
                var usuarioId = User.FindFirstValue(ClaimTypes.NameIdentifier);

                if (graduado.ApplicationUserId != usuarioId)
                {
                    return NotFound("Graduado no encontrado.");
                }
            }

            return Ok(await ConstruirResumenAsync(graduado));
        }

        // Resumen del graduado que tiene la sesión iniciada
        [HttpGet("mi-resumen")]
        [Authorize(Roles = "GRADUADO")]
        public async Task<IActionResult> ObtenerMiResumen()
        {
            var usuarioId = User.FindFirstValue(ClaimTypes.NameIdentifier);

            var graduado = await _context.Graduados
                .FirstOrDefaultAsync(g => g.ApplicationUserId == usuarioId);

            if (graduado == null)
            {
                return NotFound("No existe un registro de graduado asociado a este usuario.");
            }

            return Ok(await ConstruirResumenAsync(graduado));
        }
    }
}

