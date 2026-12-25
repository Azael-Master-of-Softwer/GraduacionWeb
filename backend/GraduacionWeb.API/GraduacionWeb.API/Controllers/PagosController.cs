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
    public class PagosController : ControllerBase
    {
        private const string Confirmado = "CONFIRMADO";
        private const string EnRevision = "EN_REVISION";
        private const string Rechazado = "RECHAZADO";
        private const string Cancelado = "CANCELADO";

        // Tope de pagos sin revisar por persona, para que nadie llene la base de fotos
        private const int MaximoEnRevision = 5;

        private readonly AppDbContext _context;

        public PagosController(AppDbContext context)
        {
            _context = context;
        }

        private string? MiId => User.FindFirstValue(ClaimTypes.NameIdentifier);

        // Obtener todos los pagos
        [HttpGet]
        [Authorize(Roles = "ADMIN,COMITE")]
        public async Task<IActionResult> ObtenerPagos()
        {
            var miId = MiId;

            var pagos = await _context.Pagos
                .AsNoTracking()
                .OrderByDescending(p => p.Fecha)
                .ThenByDescending(p => p.Id)
                .Select(p => new PagoListadoDto
                {
                    Id = p.Id,
                    GraduadoId = p.GraduadoId,
                    Identificador = p.Graduado!.Identificador,
                    Fecha = p.Fecha,
                    Monto = p.Monto,
                    Concepto = p.Concepto,
                    Estado = p.Estado,
                    Metodo = p.Metodo,
                    Folio = p.Folio,
                    RegistradoPor = p.RegistradoPor,
                    RevisadoPor = p.RevisadoPor,
                    RevisadoEn = p.RevisadoEn,
                    MotivoRechazo = p.MotivoRechazo,
                    TieneComprobante = p.Comprobante != null,
                    EsPropio = p.Graduado.ApplicationUserId == miId
                })
                .ToListAsync();

            // El mismo folio en dos pagos vigentes casi siempre es un depósito repetido
            var repetidos = pagos
                .Where(p => p.Folio != null && p.Estado is Confirmado or EnRevision)
                .GroupBy(p => (p.Folio ?? "").ToUpperInvariant())
                .Where(g => g.Key != "" && g.Count() > 1)
                .SelectMany(g => g);

            foreach (var pago in repetidos)
            {
                pago.FolioRepetido = true;
            }

            return Ok(pagos);
        }

        // Registrar un pago que ya se recibió: cuenta de inmediato
        [HttpPost]
        [Authorize(Roles = "ADMIN,COMITE")]
        public async Task<IActionResult> CrearPago(PagoCrearDto dto)
        {
            await using var transaccion =
                await _context.Database.BeginTransactionAsync();

            var graduado = await ApartarGraduadoAsync(dto.GraduadoId);

            if (graduado == null)
            {
                return NotFound("El graduado no existe.");
            }

            if (graduado.ApplicationUserId == MiId)
            {
                return BadRequest("No puedes registrar tu propio pago. Pídeselo a otra persona del comité.");
            }

            var concepto = dto.Concepto.Trim();

            // Si se fue el internet justo al guardar, es fácil registrarlo dos veces
            var haceDosMinutos = DateTime.UtcNow.AddMinutes(-2);

            if (await _context.Pagos.AnyAsync(p =>
                p.GraduadoId == dto.GraduadoId
                && p.Estado == Confirmado
                && p.Monto == dto.Monto
                && p.Concepto == concepto
                && p.Fecha > haceDosMinutos))
            {
                return Conflict(
                    "Este mismo pago se acaba de registrar. Revísalo en la lista antes de repetirlo.");
            }

            var falta = graduado.TotalGraduacion - await SumarAsync(graduado.Id, Confirmado);

            if (dto.Monto > falta)
            {
                return BadRequest($"El pago supera lo que falta por pagar. Falta: {falta.Dinero()}");
            }

            var pago = new Pago
            {
                GraduadoId = graduado.Id,
                Monto = dto.Monto,
                Concepto = concepto,
                Fecha = DateTime.UtcNow,
                Estado = Confirmado,
                Metodo = dto.Metodo,
                Folio = Limpio(dto.Folio),
                RegistradoPor = User.Nombre()
            };

            _context.Pagos.Add(pago);
            _context.Anotar(User, "Registró un pago",
                $"{graduado.Identificador}, {pago.Monto.Dinero()}, {concepto}");

            await _context.SaveChangesAsync();
            await transaccion.CommitAsync();

            return Ok(new { pago.Id, mensaje = "Pago registrado." });
        }

        // Un alumno manda su pago con la foto del comprobante. Queda en revisión y
        // no suma hasta que alguien del comité lo apruebe.
        [HttpPost("enviar")]
        [Authorize(Roles = "GRADUADO")]
        [RequestSizeLimit(ImagenHelper.TamanoMaximo + 64 * 1024)]
        public async Task<IActionResult> EnviarPago([FromForm] PagoEnviarDto dto)
        {
            if (dto.Foto!.Length > ImagenHelper.TamanoMaximo)
            {
                return BadRequest("La foto pesa demasiado. Prueba con una captura de pantalla.");
            }

            using var memoria = new MemoryStream();
            await dto.Foto.CopyToAsync(memoria);
            var foto = memoria.ToArray();
            var tipo = ImagenHelper.Tipo(foto);

            if (tipo == null)
            {
                return BadRequest("El comprobante debe ser una foto o captura de pantalla (JPG, PNG o WebP).");
            }

            var fecha = FechaHelper.AUtc(dto.Fecha!.Value);

            if (fecha > DateTime.UtcNow.AddDays(1) || fecha < DateTime.UtcNow.AddYears(-2))
            {
                return BadRequest("Revisa la fecha del depósito.");
            }

            var miId = MiId;
            var graduadoId = await _context.Graduados
                .Where(g => g.ApplicationUserId == miId)
                .Select(g => (int?)g.Id)
                .FirstOrDefaultAsync();

            if (graduadoId == null)
            {
                return NotFound("Tu cuenta no está ligada a nadie de la lista. Avisa al comité.");
            }

            await using var transaccion =
                await _context.Database.BeginTransactionAsync();

            var graduado = (await ApartarGraduadoAsync(graduadoId.Value))!;
            var folio = Limpio(dto.Folio)!;
            var folioMayusculas = folio.ToUpperInvariant();

            if (await _context.Pagos.AnyAsync(p =>
                p.GraduadoId == graduado.Id
                && (p.Estado == EnRevision || p.Estado == Confirmado)
                && p.Folio != null
                && p.Folio.ToUpper() == folioMayusculas))
            {
                return Conflict("Ya mandaste un pago con ese folio.");
            }

            if (await _context.Pagos.CountAsync(p =>
                p.GraduadoId == graduado.Id && p.Estado == EnRevision) >= MaximoEnRevision)
            {
                return BadRequest("Ya tienes varios pagos en revisión. Espera a que el comité los revise.");
            }

            var enRevision = await SumarAsync(graduado.Id, EnRevision);
            var falta = graduado.TotalGraduacion
                - await SumarAsync(graduado.Id, Confirmado) - enRevision;

            if (dto.Monto > falta)
            {
                return BadRequest(enRevision > 0
                    ? $"Contando lo que está en revisión, solo te faltan {Math.Max(0, falta).Dinero()}."
                    : $"Solo te faltan {Math.Max(0, falta).Dinero()}.");
            }

            var pago = new Pago
            {
                GraduadoId = graduado.Id,
                Monto = dto.Monto,
                Concepto = dto.Concepto.Trim(),
                Fecha = fecha,
                Estado = EnRevision,
                Metodo = "TRANSFERENCIA",
                Folio = folio,
                RegistradoPor = User.Nombre(),
                Comprobante = new Comprobante { Tipo = tipo, Contenido = foto }
            };

            _context.Pagos.Add(pago);
            _context.Anotar(User, "Envió un comprobante",
                $"{graduado.Identificador}, {pago.Monto.Dinero()}, folio {folio}");

            await _context.SaveChangesAsync();
            await transaccion.CommitAsync();

            return Ok(new { pago.Id, mensaje = "Comprobante enviado." });
        }

        // La foto la ven quien la subió, el comité y el admin
        [HttpGet("{id}/comprobante")]
        [Authorize]
        public async Task<IActionResult> VerComprobante(int id)
        {
            var datos = await _context.Pagos
                .AsNoTracking()
                .Where(p => p.Id == id && p.Comprobante != null)
                .Select(p => new
                {
                    Dueno = p.Graduado!.ApplicationUserId,
                    p.Comprobante!.Tipo,
                    p.Comprobante.Contenido
                })
                .FirstOrDefaultAsync();

            var puedeVer = datos != null
                && (User.IsInRole("ADMIN") || User.IsInRole("COMITE") || datos.Dueno == MiId);

            if (!puedeVer)
            {
                return NotFound("No se encontró el comprobante.");
            }

            // Trae datos bancarios: que no se quede guardado en el camino
            Response.Headers.CacheControl = "private, no-store";
            Response.Headers.XContentTypeOptions = "nosniff";

            return File(datos!.Contenido, datos.Tipo);
        }

        [HttpPut("{id}/aprobar")]
        [Authorize(Roles = "ADMIN,COMITE")]
        public Task<IActionResult> AprobarPago(int id) => RevisarAsync(id, null);

        [HttpPut("{id}/rechazar")]
        [Authorize(Roles = "ADMIN,COMITE")]
        public Task<IActionResult> RechazarPago(int id, PagoRechazarDto dto) =>
            RevisarAsync(id, dto.Motivo.Trim());

        // Aprueba (sin motivo) o rechaza (con motivo) un pago en revisión
        private async Task<IActionResult> RevisarAsync(int id, string? motivo)
        {
            var graduadoId = await _context.Pagos
                .Where(p => p.Id == id)
                .Select(p => (int?)p.GraduadoId)
                .FirstOrDefaultAsync();

            if (graduadoId == null)
            {
                return NotFound("El pago no existe.");
            }

            await using var transaccion =
                await _context.Database.BeginTransactionAsync();

            // Con la fila apartada, dos personas no pueden revisar el mismo pago a la vez
            var graduado = (await ApartarGraduadoAsync(graduadoId.Value))!;
            var pago = await _context.Pagos.FirstAsync(p => p.Id == id);

            if (pago.Estado != EnRevision)
            {
                return Conflict(pago.RevisadoPor == null
                    ? "Este pago ya no está en revisión."
                    : $"Este pago ya lo revisó {pago.RevisadoPor}.");
            }

            if (graduado.ApplicationUserId == MiId)
            {
                return BadRequest("No puedes revisar tu propio pago. Le toca a otra persona del comité.");
            }

            if (motivo == null)
            {
                var falta = graduado.TotalGraduacion - await SumarAsync(graduado.Id, Confirmado);

                if (pago.Monto > falta)
                {
                    return BadRequest(
                        $"A {graduado.Identificador} solo le faltan {Math.Max(0, falta).Dinero()}, " +
                        "por eso no se puede aprobar completo.");
                }
            }

            pago.Estado = motivo == null ? Confirmado : Rechazado;
            pago.MotivoRechazo = motivo;
            pago.RevisadoPor = User.Nombre();
            pago.RevisadoEn = DateTime.UtcNow;

            var resumen = $"{graduado.Identificador}, {pago.Monto.Dinero()}, folio {pago.Folio}";
            _context.Anotar(User,
                motivo == null ? "Aprobó un pago" : "Rechazó un pago",
                motivo == null ? resumen : $"{resumen}. Motivo: {motivo}");

            await _context.SaveChangesAsync();
            await transaccion.CommitAsync();

            return Ok(new { mensaje = motivo == null ? "Pago aprobado." : "Pago rechazado." });
        }

        // Cancelar un pago mal capturado. No se borra: queda en el historial
        // como CANCELADO y deja de sumar en los totales.
        [HttpPut("{id}/cancelar")]
        [Authorize(Roles = "ADMIN")]
        public async Task<IActionResult> CancelarPago(int id)
        {
            var pago = await _context.Pagos
                .Include(p => p.Graduado)
                .FirstOrDefaultAsync(p => p.Id == id);

            if (pago == null)
            {
                return NotFound("El pago no existe.");
            }

            if (pago.Estado != Confirmado)
            {
                return BadRequest("Solo se puede cancelar un pago confirmado.");
            }

            pago.Estado = Cancelado;
            pago.RevisadoPor = User.Nombre();
            pago.RevisadoEn = DateTime.UtcNow;

            _context.Anotar(User, "Canceló un pago",
                $"{pago.Graduado!.Identificador}, {pago.Monto.Dinero()}, {pago.Concepto}");

            await _context.SaveChangesAsync();

            return Ok(new { mensaje = "Pago cancelado." });
        }

        // Aparta la fila del graduado hasta que termine la transacción: si llegan dos
        // pagos a la vez, el segundo espera y ya cuenta el primero.
        private Task<Graduado?> ApartarGraduadoAsync(int id) =>
            _context.Graduados
                .FromSql($"SELECT * FROM \"Graduados\" WHERE \"Id\" = {id} FOR UPDATE")
                .FirstOrDefaultAsync();

        private async Task<decimal> SumarAsync(int graduadoId, string estado) =>
            await _context.Pagos
                .Where(p => p.GraduadoId == graduadoId && p.Estado == estado)
                .SumAsync(p => (decimal?)p.Monto) ?? 0m;

        private static string? Limpio(string? texto) =>
            string.IsNullOrWhiteSpace(texto) ? null : texto.Trim();
    }
}
