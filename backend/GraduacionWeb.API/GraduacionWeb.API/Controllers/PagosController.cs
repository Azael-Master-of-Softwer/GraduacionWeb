using GraduacionWeb.API.Data;
using GraduacionWeb.API.DTOs;
using GraduacionWeb.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Globalization;

namespace GraduacionWeb.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class PagosController : ControllerBase
    {
        private readonly AppDbContext _context;

        public PagosController(AppDbContext context)
        {
            _context = context;
        }

        // Obtener todos los pagos
        [HttpGet]
        [Authorize(Roles = "ADMIN,COMITE")]
        public async Task<IActionResult> ObtenerPagos()
        {
            var pagos = await _context.Pagos
                .OrderByDescending(p => p.Fecha)
                .Select(p => new PagoListadoDto
                {
                    Id = p.Id,
                    GraduadoId = p.GraduadoId,
                    Identificador = p.Graduado!.Identificador,
                    Fecha = p.Fecha,
                    Monto = p.Monto,
                    Concepto = p.Concepto,
                    Estado = p.Estado
                })
                .ToListAsync();

            return Ok(pagos);
        }

        // Registrar un pago
        [HttpPost]
        [Authorize(Roles = "ADMIN")]
        public async Task<IActionResult> CrearPago(PagoCrearDto dto)
        {
            // Se aparta la fila del graduado hasta terminar: si llegan dos pagos a la
            // vez, el segundo espera y ya cuenta el primero.
            await using var transaccion =
                await _context.Database.BeginTransactionAsync();

            var graduado = await _context.Graduados
                .FromSql($"SELECT * FROM \"Graduados\" WHERE \"Id\" = {dto.GraduadoId} FOR UPDATE")
                .FirstOrDefaultAsync();

            if (graduado == null)
            {
                return NotFound("El graduado no existe.");
            }

            var concepto = dto.Concepto.Trim();

            // Si se fue el internet justo al guardar, es fácil registrarlo dos veces
            var haceDosMinutos = DateTime.UtcNow.AddMinutes(-2);

            if (await _context.Pagos.AnyAsync(p =>
                p.GraduadoId == dto.GraduadoId
                && p.Estado == "CONFIRMADO"
                && p.Monto == dto.Monto
                && p.Concepto == concepto
                && p.Fecha > haceDosMinutos))
            {
                return Conflict(
                    "Este mismo pago se acaba de registrar. Revísalo en la lista antes de repetirlo.");
            }

            var totalPagado = await _context.Pagos
                .Where(p => p.GraduadoId == dto.GraduadoId
                         && p.Estado == "CONFIRMADO")
                .SumAsync(p => p.Monto);

            var pendiente = graduado.TotalGraduacion - totalPagado;

            if (dto.Monto > pendiente)
            {
                // En el servidor no hay moneda local, por eso el signo $ va escrito
                var pendienteTexto = pendiente.ToString("N2", CultureInfo.InvariantCulture);

                return BadRequest(
                    $"El pago supera lo que falta por pagar. Falta: ${pendienteTexto}"
                );
            }

            var pago = new Pago
            {
                GraduadoId = dto.GraduadoId,
                Monto = dto.Monto,
                Concepto = concepto,
                Fecha = DateTime.UtcNow,
                Estado = "CONFIRMADO"
            };

            _context.Pagos.Add(pago);

            await _context.SaveChangesAsync();
            await transaccion.CommitAsync();

            return Ok(new PagoListadoDto
            {
                Id = pago.Id,
                GraduadoId = pago.GraduadoId,
                Identificador = graduado.Identificador,
                Fecha = pago.Fecha,
                Monto = pago.Monto,
                Concepto = pago.Concepto,
                Estado = pago.Estado
            });
        }

        // Cancelar un pago mal capturado. No se borra: queda en el historial
        // como CANCELADO y deja de sumar en los totales.
        [HttpPut("{id}/cancelar")]
        [Authorize(Roles = "ADMIN")]
        public async Task<IActionResult> CancelarPago(int id)
        {
            var pago = await _context.Pagos
                .FirstOrDefaultAsync(p => p.Id == id);

            if (pago == null)
            {
                return NotFound("El pago no existe.");
            }

            if (pago.Estado == "CANCELADO")
            {
                return BadRequest("Este pago ya estaba cancelado.");
            }

            pago.Estado = "CANCELADO";
            await _context.SaveChangesAsync();

            return Ok(new { mensaje = "Pago cancelado." });
        }
    }
}
