import { useState } from 'react'
import DetallePago from './DetallePago'
import { dinero, fechaBreve } from './formato'
import { IconoFlecha } from './iconos'
import type { Pago } from './tipos'
import { Etiqueta, Seccion } from './ui'

// Comprobantes que esperan aprobación, del más viejo al más nuevo.
// Si no hay ninguno, la sección no aparece.
export default function PorRevisar({ pagos }: { pagos: Pago[] }) {
  const [abierto, setAbierto] = useState<number | null>(null)
  const lista = pagos.filter((p) => p.estado === 'EN_REVISION').sort((a, b) => a.id - b.id)
  const pago = lista.find((p) => p.id === abierto)

  if (lista.length === 0) return null

  return (
    <Seccion titulo={`Por revisar (${lista.length})`}>
      <ul className="tareas">
        {lista.map((p) => (
          <li key={p.id}>
            <button type="button" onClick={() => setAbierto(p.id)}>
              <span className="revisar-datos">
                <strong>{p.identificador}</strong>
                <small>
                  {p.concepto}, {fechaBreve(p.fecha)}
                </small>
              </span>
              {p.folioRepetido && <Etiqueta tono="rojo">Folio repetido</Etiqueta>}
              {p.esPropio && <Etiqueta>Tuyo</Etiqueta>}
              <span className="monto">{dinero(p.monto)}</span>
              <IconoFlecha />
            </button>
          </li>
        ))}
      </ul>
      {pago && <DetallePago pago={pago} puedeRevisar onCerrar={() => setAbierto(null)} />}
    </Seccion>
  )
}
