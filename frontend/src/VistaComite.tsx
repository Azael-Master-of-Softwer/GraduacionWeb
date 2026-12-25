import { useState } from 'react'
import Cordon from './Cordon'
import {
  dinero,
  dineroCorto,
  plural,
  porcentaje,
  porNombre,
  restante,
  simplificar,
} from './formato'
import Historial from './Historial'
import PorRevisar from './PorRevisar'
import RegistrarPago from './RegistrarPago'
import Solicitudes from './Solicitudes'
import TablaPagos from './TablaPagos'
import type { EstadoGraduado, Pago } from './tipos'
import { Buscador, Carga, Etiqueta, Filtro, Seccion, Vacio } from './ui'
import { useDato } from './useDato'

type Grupo = 'todos' | 'sinPagos' | 'enCamino' | 'completos'

const grupoDe = (g: EstadoGraduado): Grupo =>
  g.pagado <= 0 ? 'sinPagos' : g.pagado >= g.total ? 'completos' : 'enCamino'

function EstadoGraduados() {
  const estado = useDato<EstadoGraduado[]>('/api/Graduados/estado')
  const [buscar, setBuscar] = useState('')
  const [grupo, setGrupo] = useState<Grupo>('todos')

  return (
    <Seccion titulo="Cómo va cada quien">
      <Carga fuente={estado} lineas={6}>
        {(todos) => {
          if (todos.length === 0) return <Vacio>Aún no hay graduados en la lista.</Vacio>
          const contar = (g: Grupo) => todos.filter((x) => grupoDe(x) === g).length
          const lista = todos
            .filter((g) => grupo === 'todos' || grupoDe(g) === grupo)
            .filter((g) => simplificar(g.identificador).includes(simplificar(buscar)))
            .sort(porNombre)
          return (
            <>
              <div className="herramientas">
                <Buscador valor={buscar} onCambiar={setBuscar} que="nombre" />
                <Filtro
                  nombre="Avance"
                  activo={grupo}
                  onElegir={setGrupo}
                  opciones={[
                    { id: 'todos', texto: 'Todos', cuantos: todos.length },
                    { id: 'sinPagos', texto: 'Sin pagos', cuantos: contar('sinPagos') },
                    { id: 'enCamino', texto: 'En camino', cuantos: contar('enCamino') },
                    { id: 'completos', texto: 'Completos', cuantos: contar('completos') },
                  ]}
                />
              </div>
              {lista.length === 0 ? (
                <Vacio>Nadie coincide con esa búsqueda.</Vacio>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>Nombre</th>
                      <th>Avance</th>
                      <th className="monto">Pagado</th>
                      <th className="monto">Falta</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lista.map((g) => {
                      const falta = restante(g.total, g.pagado)
                      return (
                        <tr key={g.id}>
                          <td>
                            <span className="nombre-fila">{g.identificador}</span>
                            {!g.registrado && <Etiqueta>Sin cuenta</Etiqueta>}
                            <small className="solo-cel">
                              {falta > 0 ? `Le faltan ${dineroCorto(falta)}` : 'Meta cubierta'}
                            </small>
                          </td>
                          <td className="no-cel celda-avance">
                            <Cordon
                              fino
                              valor={porcentaje(g.pagado, g.total)}
                              nombre={`Avance de ${g.identificador}`}
                            />
                          </td>
                          <td className="monto">{dinero(g.pagado)}</td>
                          <td className="monto no-cel">{dinero(falta)}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )}
              <p className="suave">{plural(lista.length, 'persona', 'personas')} en esta lista.</p>
            </>
          )
        }}
      </Carga>
    </Seccion>
  )
}

export default function VistaComite() {
  const pagos = useDato<Pago[]>('/api/Pagos')
  const [registrando, setRegistrando] = useState(false)

  return (
    <>
      <PorRevisar pagos={pagos.dato ?? []} />
      <Solicitudes />
      <EstadoGraduados />
      <Seccion
        titulo="Pagos registrados"
        accion={
          <button type="button" onClick={() => setRegistrando(true)}>
            Registrar pago
          </button>
        }
      >
        <TablaPagos fuente={pagos} />
      </Seccion>
      <Historial />
      {registrando && <RegistrarPago onCerrar={() => setRegistrando(false)} />}
    </>
  )
}
