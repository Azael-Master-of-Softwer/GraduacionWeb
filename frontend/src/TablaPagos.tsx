import { useState } from 'react'
import type { ReactNode } from 'react'
import { dinero, enTexto, fechaBreve, fechaLocal, simplificar } from './formato'
import type { Pago } from './tipos'
import { Buscador, Carga, Etiqueta, Vacio } from './ui'
import type { Fuente } from './useDato'

type Props = {
  fuente: Fuente<Pago[]>
  accion?: (p: Pago) => ReactNode
  extra?: ReactNode
  vacio?: ReactNode
}

const PASO = 30

// Lista de pagos de todos, con buscador. La usan el comité y el admin.
export default function TablaPagos({ fuente, accion, extra, vacio }: Props) {
  const [buscar, setBuscar] = useState('')
  const [limite, setLimite] = useState(PASO)

  return (
    <Carga fuente={fuente} lineas={5}>
      {(todos) => {
        if (todos.length === 0) return <Vacio accion={vacio}>Aún no hay pagos registrados.</Vacio>

        const texto = simplificar(buscar)
        const lista = todos.filter((p) =>
          simplificar(`${p.identificador} ${p.concepto}`).includes(texto),
        )

        return (
          <>
            <div className="herramientas">
              <Buscador valor={buscar} onCambiar={setBuscar} que="nombre o concepto" />
              {extra}
            </div>
            {lista.length === 0 ? (
              <Vacio>Ningún pago coincide con esa búsqueda.</Vacio>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Nombre</th>
                    <th>Concepto</th>
                    <th>Fecha</th>
                    <th className="monto">Monto</th>
                    {accion && (
                      <th className="celda-accion">
                        <span className="oculto">Acciones</span>
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {lista.slice(0, limite).map((p) => (
                    <tr key={p.id} className={p.estado === 'CANCELADO' ? 'cancelado' : ''}>
                      <td>
                        <span className="nombre-fila">{p.identificador}</span>
                        {p.estado !== 'CONFIRMADO' && <Etiqueta>{enTexto(p.estado)}</Etiqueta>}
                        <small className="solo-cel">
                          {p.concepto}, {fechaBreve(p.fecha)}
                        </small>
                      </td>
                      <td className="no-cel">{p.concepto}</td>
                      <td className="no-cel">{fechaLocal(p.fecha)}</td>
                      <td className="monto">{dinero(p.monto)}</td>
                      {accion && <td className="celda-accion">{accion(p)}</td>}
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
          </>
        )
      }}
    </Carga>
  )
}
