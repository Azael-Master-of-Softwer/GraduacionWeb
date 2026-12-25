import { hoyISO } from './formato'
import type { Evento } from './tipos'

// Lo que viene, en orden, sin lo cancelado ni lo completado
export function siguientes(eventos: Evento[], cuantos: number): Evento[] {
  const hoy = hoyISO()
  return eventos
    .filter((e) => e.fecha.slice(0, 10) >= hoy && e.estado === 'PENDIENTE')
    .sort((a, b) => a.fecha.localeCompare(b.fecha))
    .slice(0, cuantos)
}
