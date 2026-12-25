import { useState } from 'react'
import DetallePago from './DetallePago'
import EnviarPago from './EnviarPago'
import EstadoPago from './EstadoPago'
import { dinero, fechaBreve, fechaLocal, restante } from './formato'
import { IconoFlecha } from './iconos'
import type { Resumen } from './tipos'
import { Carga, Seccion, Vacio } from './ui'
import type { Fuente } from './useDato'

const apagado = (estado: string) => estado === 'CANCELADO' || estado === 'RECHAZADO'

export default function MisPagos({ fuente }: { fuente: Fuente<Resumen> }) {
  const [enviando, setEnviando] = useState(false)
  const [abierto, setAbierto] = useState<number | null>(null)
  const r = fuente.dato
  const pago = r?.pagos.find((p) => p.id === abierto)
  const falta = r ? restante(r.totalGraduacion, r.totalPagado + r.enRevision) : 0

  return (
    <Seccion
      titulo="Mis pagos"
      accion={
        falta > 0 && (
          <button type="button" onClick={() => setEnviando(true)}>
            Registrar mi pago
          </button>
        )
      }
    >
      <Carga fuente={fuente}>
        {(resumen) =>
          resumen.pagos.length === 0 ? (
            <Vacio>
              Aún no tienes pagos. Cuando deposites, manda aquí la foto del comprobante y el comité
              la revisa.
            </Vacio>
          ) : (
            <table className="con-detalle">
              <thead>
                <tr>
                  <th>Concepto</th>
                  <th>Fecha</th>
                  <th className="monto">Monto</th>
                  <th className="celda-accion">
                    <span className="oculto">Abrir</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {[...resumen.pagos].reverse().map((p) => (
                  <tr
                    key={p.id}
                    className={apagado(p.estado) ? 'cancelado' : ''}
                    onClick={() => setAbierto(p.id)}
                  >
                    <td>
                      <button type="button" className="abrir">
                        {p.concepto}
                      </button>
                      <EstadoPago estado={p.estado} />
                      <small className="solo-cel">{fechaBreve(p.fecha)}</small>
                    </td>
                    <td className="no-cel">{fechaLocal(p.fecha)}</td>
                    <td className="monto">{dinero(p.monto)}</td>
                    <td className="celda-accion flecha">
                      <IconoFlecha />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )
        }
      </Carga>
      {enviando && r && <EnviarPago resumen={r} onCerrar={() => setEnviando(false)} />}
      {pago && <DetallePago pago={pago} onCerrar={() => setAbierto(null)} />}
    </Seccion>
  )
}
