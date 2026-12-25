import { useState } from 'react'
import { api, textoDeError } from './api'
import { avisar } from './avisar'
import { fechaHora } from './formato'
import type { EntradaHistorial } from './tipos'
import { Carga, Seccion, Vacio } from './ui'
import { useDato } from './useDato'

const POR_PAGINA = 50 // lo mismo que manda el servidor

// Quién hizo qué y cuándo. No se puede editar ni borrar desde la página.
export default function Historial() {
  const recientes = useDato<EntradaHistorial[]>('/api/Historial')

  return (
    <Seccion titulo="Quién hizo qué">
      <Carga fuente={recientes} lineas={6}>
        {(lista) =>
          lista.length === 0 ? (
            <Vacio>
              Aquí va quedando cada pago, gasto y cambio, con el nombre de quien lo hizo.
            </Vacio>
          ) : (
            // Con una entrada nueva se empieza otra vez desde arriba
            <Lista key={lista[0].id} recientes={lista} />
          )
        }
      </Carga>
    </Seccion>
  )
}

function Lista({ recientes }: { recientes: EntradaHistorial[] }) {
  const [anteriores, setAnteriores] = useState<EntradaHistorial[]>([])
  const [hayMas, setHayMas] = useState(recientes.length === POR_PAGINA)
  const [cargando, setCargando] = useState(false)
  const todas = [...recientes, ...anteriores]

  async function verMas() {
    setCargando(true)
    try {
      const mas = await api<EntradaHistorial[]>(
        `/api/Historial?antesDe=${todas[todas.length - 1].id}`,
      )
      setAnteriores((a) => [...a, ...mas])
      setHayMas(mas.length === POR_PAGINA)
    } catch (err) {
      avisar(textoDeError(err), 'error')
    } finally {
      setCargando(false)
    }
  }

  return (
    <>
      <ul className="renglones historial">
        {todas.map((h) => (
          <li key={h.id}>
            <span>
              <strong>{h.usuario}</strong> {h.accion.charAt(0).toLowerCase() + h.accion.slice(1)}
              <small>{h.detalle}</small>
            </span>
            <time dateTime={h.fecha}>{fechaHora(h.fecha)}</time>
          </li>
        ))}
      </ul>
      {hayMas && (
        <button
          type="button"
          className="secundario"
          onClick={() => void verMas()}
          disabled={cargando}
        >
          {cargando ? 'Cargando…' : 'Ver más'}
        </button>
      )}
    </>
  )
}
