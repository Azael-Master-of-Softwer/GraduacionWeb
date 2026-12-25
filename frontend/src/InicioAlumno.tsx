import AvanceGeneracion from './AvanceGeneracion'
import { dinero, dineroCorto, diasPara, enTexto, fechaLocal, porcentaje, restante } from './formato'
import Portada from './Portada'
import ProximasFechas from './ProximasFechas'
import type { Aviso, Evento, General, Resumen } from './tipos'
import { Carga, Etiqueta, Seccion, Vacio } from './ui'
import { useDato } from './useDato'
import type { Fuente } from './useDato'

type Props = {
  nombre: string
  avisos: Fuente<Aviso[]>
  onIr: (seccion: 'avisos' | 'calendario' | 'finanzas') => void
}

// "Con $187 al mes llegas a la meta" (redondeado hacia arriba)
function consejo(resumen: Resumen, fecha: string | null | undefined): string {
  if (resumen.pendiente <= 0) return '¡Ya cubriste tu meta! No debes nada.'
  if (!fecha) return ''
  const dias = diasPara(fecha)
  if (dias <= 0) return ''
  const meses = Math.max(1, Math.floor(dias / 30))
  if (meses === 1) return `Te faltan ${dineroCorto(resumen.pendiente)} por cubrir.`
  const alMes = Math.ceil(resumen.pendiente / meses)
  return `Con ${dineroCorto(alMes)} al mes llegas a tu meta antes de la graduación.`
}

export default function InicioAlumno({ nombre, avisos, onIr }: Props) {
  const resumen = useDato<Resumen>('/api/Graduados/mi-resumen')
  const general = useDato<General>('/api/Configuracion/general')
  const eventos = useDato<Evento[]>('/api/EventosCalendario')

  return (
    <>
      <Carga fuente={resumen} lineas={5}>
        {(r) => (
          <Portada
            titulo={`Hola, ${(nombre || r.identificador).split(' ')[0]}`}
            fecha={general.dato ? general.dato.fechaGraduacion : undefined}
            avance={porcentaje(r.totalPagado, r.totalGraduacion)}
            nombreAvance="Lo que llevas pagado de tu meta"
            cifras={[
              { nombre: 'Llevas', valor: dineroCorto(r.totalPagado) },
              {
                nombre: 'Te falta',
                valor: dineroCorto(restante(r.totalGraduacion, r.totalPagado)),
              },
              { nombre: 'Tu meta', valor: dineroCorto(r.totalGraduacion) },
            ]}
          >
            {consejo(r, general.dato?.fechaGraduacion)}
          </Portada>
        )}
      </Carga>

      <div className="dos">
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

        <Seccion
          titulo="Último aviso"
          accion={
            <button type="button" className="enlace" onClick={() => onIr('avisos')}>
              Ver todos
            </button>
          }
        >
          <Carga fuente={avisos}>
            {(lista) =>
              lista.length === 0 ? (
                <Vacio>El comité todavía no publica avisos.</Vacio>
              ) : (
                <article className="aviso">
                  <h3>{lista[0].titulo}</h3>
                  <p className="mensaje">{lista[0].mensaje}</p>
                  <p className="suave">{fechaLocal(lista[0].fecha)}</p>
                </article>
              )
            }
          </Carga>
        </Seccion>
      </div>

      <div className="dos ancha-izquierda">
        <Seccion titulo="Mis pagos">
          <Carga fuente={resumen}>
            {(r) =>
              r.pagos.length === 0 ? (
                <Vacio>
                  Aún no tienes pagos. Cuando des tu primera aportación, el comité la registra y
                  aparece aquí.
                </Vacio>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>Concepto</th>
                      <th>Fecha</th>
                      <th className="monto">Monto</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...r.pagos].reverse().map((p, i) => (
                      <tr key={i} className={p.estado === 'CANCELADO' ? 'cancelado' : ''}>
                        <td>
                          <span className="nombre-fila">{p.concepto}</span>
                          <small className="solo-cel">{fechaLocal(p.fecha)}</small>
                          {p.estado !== 'CONFIRMADO' && <Etiqueta>{enTexto(p.estado)}</Etiqueta>}
                        </td>
                        <td className="no-cel">{fechaLocal(p.fecha)}</td>
                        <td className="monto">{dinero(p.monto)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )
            }
          </Carga>
        </Seccion>

        <Seccion
          titulo="Toda la generación"
          accion={
            <button type="button" className="enlace" onClick={() => onIr('finanzas')}>
              Ver finanzas
            </button>
          }
        >
          <Carga fuente={general}>{(g) => <AvanceGeneracion general={g} />}</Carga>
        </Seccion>
      </div>
    </>
  )
}
