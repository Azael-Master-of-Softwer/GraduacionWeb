import { useState } from 'react'
import type { ReactNode } from 'react'
import { dinero, enTexto, soloFecha } from './formato'
import type { Movimiento } from './tipos'
import { Carga, Filtro, Seccion, Vacio } from './ui'
import { useDato } from './useDato'

type Tipo = 'todos' | 'INGRESO' | 'EGRESO'

// Ingresos de actividades y gastos. La usan el alumno (solo lectura) y el admin.
export default function Movimientos({ accion }: { accion?: (m: Movimiento) => ReactNode }) {
  const movimientos = useDato<Movimiento[]>('/api/Movimientos')
  const [tipo, setTipo] = useState<Tipo>('todos')

  return (
    <Seccion titulo="Ingresos y gastos">
      <Carga fuente={movimientos} lineas={5}>
        {(todos) => {
          if (todos.length === 0) {
            return (
              <Vacio>
                Aún no hay movimientos. Aquí aparece cada ingreso y cada gasto del grupo.
              </Vacio>
            )
          }
          const lista = todos.filter((m) => tipo === 'todos' || m.tipo === tipo)
          return (
            <>
              <Filtro
                nombre="Tipo de movimiento"
                activo={tipo}
                onElegir={setTipo}
                opciones={[
                  { id: 'todos', texto: 'Todos', cuantos: todos.length },
                  {
                    id: 'INGRESO',
                    texto: 'Ingresos',
                    cuantos: todos.filter((m) => m.tipo === 'INGRESO').length,
                  },
                  {
                    id: 'EGRESO',
                    texto: 'Gastos',
                    cuantos: todos.filter((m) => m.tipo === 'EGRESO').length,
                  },
                ]}
              />
              {lista.length === 0 ? (
                <Vacio>No hay movimientos de este tipo.</Vacio>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>Concepto</th>
                      <th>Fecha</th>
                      <th>Actividad</th>
                      <th>Tipo</th>
                      <th className="monto">Monto</th>
                      {accion && (
                        <th className="celda-accion">
                          <span className="oculto">Acciones</span>
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {lista.map((m) => (
                      <tr key={m.id}>
                        <td>
                          <span className="nombre-fila">{m.concepto}</span>
                          <small className="solo-cel">
                            {soloFecha(m.fecha)}
                            {m.actividad ? `, ${m.actividad}` : ''}
                          </small>
                        </td>
                        <td className="no-cel">{soloFecha(m.fecha)}</td>
                        <td className="no-cel">
                          {m.actividad ?? <span className="suave">General</span>}
                        </td>
                        <td className="no-cel">{enTexto(m.tipo)}</td>
                        <td className={`monto ${m.tipo === 'EGRESO' ? 'sale' : 'entra'}`}>
                          {m.tipo === 'EGRESO' ? '− ' : '+ '}
                          {dinero(m.monto)}
                        </td>
                        {accion && <td className="celda-accion">{accion(m)}</td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          )
        }}
      </Carga>
    </Seccion>
  )
}
