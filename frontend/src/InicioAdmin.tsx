import { useState } from 'react'
import { EstadoDeCuenta } from './FinanzasVista'
import { dinero, dineroCorto, fechaLocal, plural, porcentaje, restante } from './formato'
import { IconoFlecha } from './iconos'
import type { SeccionAdmin } from './PanelAdmin'
import Portada from './Portada'
import ProximasFechas from './ProximasFechas'
import RegistrarPago from './RegistrarPago'
import type { EstadoGraduado, Evento, General, Pago, ResumenFinanzas, Solicitud } from './tipos'
import { Carga, Seccion, Vacio } from './ui'
import { useDato } from './useDato'

type Ir = (seccion: SeccionAdmin) => void
type Tarea = { texto: string; ir: SeccionAdmin }

// Lo que conviene atender, sacado de los mismos datos de la página
function pendientes(g: General, estado: EstadoGraduado[], pagos: Pago[], cuentas: number): Tarea[] {
  const lista: Tarea[] = []
  const porRevisar = pagos.filter((p) => p.estado === 'EN_REVISION').length
  if (porRevisar > 0) {
    lista.push({
      texto: `Revisar ${plural(porRevisar, 'comprobante', 'comprobantes')}`,
      ir: 'pagos',
    })
  }
  if (cuentas > 0) {
    lista.push({
      texto: `Aprobar ${plural(cuentas, 'cuenta nueva', 'cuentas nuevas')}`,
      ir: 'usuarios',
    })
  }
  if (!g.fechaGraduacion)
    lista.push({ texto: 'Definir la fecha de la graduación', ir: 'configuracion' })
  if (g.metaPorAlumno == null)
    lista.push({ texto: 'Definir la meta por persona', ir: 'configuracion' })
  if (!g.datosDeposito)
    lista.push({ texto: 'Escribir a qué cuenta se deposita', ir: 'configuracion' })
  if (g.graduados === 0) {
    lista.push({ texto: 'Agregar a los graduados', ir: 'graduados' })
    return lista
  }
  const sinCuenta = estado.filter((e) => !e.registrado).length
  if (sinCuenta > 0) {
    lista.push({
      texto: `${plural(sinCuenta, 'persona todavía no crea', 'personas todavía no crean')} su cuenta`,
      ir: 'graduados',
    })
  }
  const sinPagos = estado.filter((e) => e.pagado <= 0).length
  if (sinPagos > 0) {
    lista.push({
      texto: `${plural(sinPagos, 'persona no ha dado', 'personas no han dado')} su primer pago`,
      ir: 'graduados',
    })
  }
  return lista
}

export default function InicioAdmin({ onIr }: { onIr: Ir }) {
  const general = useDato<General>('/api/Configuracion/general')
  const estado = useDato<EstadoGraduado[]>('/api/Graduados/estado')
  const eventos = useDato<Evento[]>('/api/EventosCalendario')
  const pagos = useDato<Pago[]>('/api/Pagos')
  const solicitudes = useDato<Solicitud[]>('/api/Solicitudes')
  const finanzas = useDato<ResumenFinanzas>('/api/Finanzas/resumen')
  const [registrando, setRegistrando] = useState(false)

  return (
    <>
      <Carga fuente={general} lineas={5}>
        {(g) => (
          <Portada
            titulo="Así va la generación"
            fecha={g.fechaGraduacion}
            avance={porcentaje(g.totalRecaudado, g.totalMeta)}
            nombreAvance="Aportaciones reunidas de la meta de todos"
            cifras={[
              { nombre: 'Aportado', valor: dineroCorto(g.totalRecaudado) },
              { nombre: 'Falta', valor: dineroCorto(restante(g.totalMeta, g.totalRecaudado)) },
              { nombre: 'Meta de todos', valor: dineroCorto(g.totalMeta) },
            ]}
          >
            {g.graduados > 0
              ? `${g.registrados} de ${plural(g.graduados, 'persona', 'personas')} ya ${g.registrados === 1 ? 'tiene' : 'tienen'} su cuenta.`
              : ''}
          </Portada>
        )}
      </Carga>

      <div className="dos">
        <Seccion titulo="Por hacer">
          <Carga fuente={general}>
            {(g) => (
              <Carga fuente={estado}>
                {(e) => {
                  const lista = pendientes(g, e, pagos.dato ?? [], solicitudes.dato?.length ?? 0)
                  if (lista.length === 0) return <Vacio>Todo al día. No hay nada pendiente.</Vacio>
                  return (
                    <ul className="tareas">
                      {lista.map((t) => (
                        <li key={t.texto}>
                          <button type="button" onClick={() => onIr(t.ir)}>
                            {t.texto}
                            <IconoFlecha />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )
                }}
              </Carga>
            )}
          </Carga>
        </Seccion>

        <Seccion
          titulo="Lo que sigue"
          accion={
            <button type="button" className="enlace" onClick={() => onIr('calendario')}>
              Ver calendario
            </button>
          }
        >
          <Carga fuente={eventos}>
            {(lista) => <ProximasFechas eventos={lista} cuantos={3} />}
          </Carga>
        </Seccion>
      </div>

      <div className="dos ancha-izquierda">
        <Seccion
          titulo="Últimos pagos"
          accion={
            <button type="button" onClick={() => setRegistrando(true)}>
              Registrar pago
            </button>
          }
        >
          <Carga fuente={pagos}>
            {(todos) => {
              const lista = todos.filter((p) => p.estado === 'CONFIRMADO').slice(0, 5)
              if (lista.length === 0) return <Vacio>Aún no hay pagos registrados.</Vacio>
              return (
                <table>
                  <thead>
                    <tr>
                      <th>Nombre</th>
                      <th>Fecha</th>
                      <th className="monto">Monto</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lista.map((p) => (
                      <tr key={p.id}>
                        <td>
                          <span className="nombre-fila">{p.identificador}</span>
                          <small className="solo-cel">{fechaLocal(p.fecha)}</small>
                        </td>
                        <td className="no-cel">{fechaLocal(p.fecha)}</td>
                        <td className="monto">{dinero(p.monto)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )
            }}
          </Carga>
        </Seccion>

        <Seccion
          titulo="El dinero del grupo"
          accion={
            <button type="button" className="enlace" onClick={() => onIr('finanzas')}>
              Ver finanzas
            </button>
          }
        >
          <Carga fuente={finanzas}>{(r) => <EstadoDeCuenta resumen={r} />}</Carga>
        </Seccion>
      </div>

      {registrando && <RegistrarPago onCerrar={() => setRegistrando(false)} />}
    </>
  )
}
