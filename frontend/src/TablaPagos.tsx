import { useState } from 'react'
import type { ReactNode } from 'react'
import DetallePago from './DetallePago'
import EstadoPago from './EstadoPago'
import { dinero, fechaBreve, fechaLocal, simplificar } from './formato'
import { IconoFlecha } from './iconos'
import type { Pago } from './tipos'
import { Buscador, Carga, Vacio } from './ui'
import type { Fuente } from './useDato'

type Props = {
  fuente: Fuente<Pago[]>
  extra?: ReactNode
  puedeCancelar?: boolean
}

const PASO = 30

// Lista de pagos de todos, con buscador. La usan el comité y el admin.
// Al tocar uno se abre su detalle, con la foto del comprobante si tiene.
export default function TablaPagos({ fuente, extra, puedeCancelar }: Props) {
  const [buscar, setBuscar] = useState('')
  const [limite, setLimite] = useState(PASO)
  const [abierto, setAbierto] = useState<number | null>(null)

  return (
    <Carga fuente={fuente} lineas={5}>
      {(todos) => {
        if (todos.length === 0) return <Vacio>Aún no hay pagos registrados.</Vacio>

        const texto = simplificar(buscar)
        const lista = todos.filter((p) =>
          simplificar(`${p.identificador} ${p.concepto} ${p.folio ?? ''}`).includes(texto),
        )

        const pago = todos.find((p) => p.id === abierto)

        return (
          <>
            <div className="herramientas">
              <Buscador valor={buscar} onCambiar={setBuscar} que="nombre o concepto" />
              {extra}
            </div>
            {lista.length === 0 ? (
              <Vacio>Ningún pago coincide con esa búsqueda.</Vacio>
            ) : (
              <table className="con-detalle">
                <thead>
                  <tr>
                    <th>Nombre</th>
                    <th>Concepto</th>
                    <th>Fecha</th>
                    <th className="monto">Monto</th>
                    <th className="celda-accion">
                      <span className="oculto">Abrir</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {lista.slice(0, limite).map((p) => (
                    <tr
                      key={p.id}
                      className={
                        p.estado === 'CANCELADO' || p.estado === 'RECHAZADO' ? 'cancelado' : ''
                      }
                      onClick={() => setAbierto(p.id)}
                    >
                      <td>
                        <button type="button" className="abrir">
                          {p.identificador}
                        </button>
                        <EstadoPago estado={p.estado} />
                        <small className="solo-cel">
                          {p.concepto}, {fechaBreve(p.fecha)}
                        </small>
                      </td>
                      <td className="no-cel">{p.concepto}</td>
                      <td className="no-cel">{fechaLocal(p.fecha)}</td>
                      <td className="monto">{dinero(p.monto)}</td>
                      <td className="celda-accion flecha">
                        <IconoFlecha />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {lista.length > limite && (
              <button
                type="button"
                className="secundario"
                onClick={() => setLimite((n) => n + PASO)}
              >
                Ver más pagos ({lista.length - limite})
              </button>
            )}
            {pago && (
              <DetallePago
                pago={pago}
                puedeRevisar
                puedeCancelar={puedeCancelar}
                onCerrar={() => setAbierto(null)}
              />
            )}
          </>
        )
      }}
    </Carga>
  )
}
