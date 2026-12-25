using GraduacionWeb.API.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GraduacionWeb.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = "ADMIN,COMITE")]
    public class HistorialController : ControllerBase
    {
        private const int PorPagina = 50;

        private readonly AppDbContext _context;

        public HistorialController(AppDbContext context)
        {
            _context = context;
        }

        // De lo más nuevo a lo más viejo. "antesDe" es el Id de la última entrada que
        // ya se tiene, para pedir las siguientes.
        [HttpGet]
        public async Task<IActionResult> Obtener(int? antesDe)
        {
            var entradas = await _context.Historial
                .AsNoTracking()
                .Where(h => antesDe == null || h.Id < antesDe)
                .OrderByDescending(h => h.Id)
                .Take(PorPagina)
                .ToListAsync();

            return Ok(entradas);
        }
    }
}
