import { useState } from 'react'
import type { ReactNode } from 'react'
import { diasPara, enTexto, fechaConDia, hoyISO, mayuscula } from './formato'
import { IconoBirrete, IconoFlecha } from './iconos'
import ProximasFechas from './ProximasFechas'
import type { Evento, General } from './tipos'
import { Carga, Etiqueta, Seccion, Vacio } from './ui'
import { useDato } from './useDato'

type Props = {
  accion?: (dia: string) => ReactNode // botón para agregar en el día elegido
  accionesEvento?: (ev: Evento) => ReactNode
}

const DIAS = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom']
const dos = (n: number) => String(n).padStart(2, '0')

// Calendario de mes. En computadora se leen los títulos dentro de cada día;
// en el celular hay puntos y el detalle aparece debajo.
export default function Calendario({ accion, accionesEvento }: Props) {
  const eventos = useDato<Evento[]>('/api/EventosCalendario')
  const general = useDato<General>('/api/Configuracion/general')
  const hoy = hoyISO()

  const [mes, setMes] = useState(hoy.slice(0, 7)) // AAAA-MM
  const [elegido, setElegido] = useState(hoy)

  const [anio, numMes] = mes.split('-').map(Number)
  const primero = new Date(Date.UTC(anio, numMes - 1, 1))
  const vacias = (primero.getUTCDay() + 6) % 7 // la semana empieza en lunes
  const cuantos = new Date(Date.UTC(anio, numMes, 0)).getUTCDate()
  const nombreMes = mayuscula(
    primero.toLocaleDateString('es-MX', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
  )

  function mover(delta: number) {
    const d = new Date(Date.UTC(anio, numMes - 1 + delta, 1))
    setMes(`${d.getUTCFullYear()}-${dos(d.getUTCMonth() + 1)}`)
  }

  const graduacion = general.dato?.fechaGraduacion?.slice(0, 10) ?? null
  const faltan = graduacion ? diasPara(graduacion) : null

  return (
    <Carga fuente={eventos} lineas={7}>
      {(lista) => {
        const porDia = new Map<string, Evento[]>()
        for (const ev of lista) {
          const dia = ev.fecha.slice(0, 10)
          porDia.set(dia, [...(porDia.get(dia) ?? []), ev])
        }
        const delElegido = porDia.get(elegido) ?? []

        return (
          <div className="calendario">
            <section className="hoja">
              <header className="cal-cabecera">
                <h2 aria-live="polite">{nombreMes}</h2>
                {(mes !== hoy.slice(0, 7) || elegido !== hoy) && (
                  <button
                    type="button"
                    className="enlace"
                    onClick={() => {
                      setMes(hoy.slice(0, 7))
                      setElegido(hoy)
                    }}
                  >
                    Ir a hoy
                  </button>
                )}
                <button
                  type="button"
                  className="solo-icono"
                  onClick={() => mover(-1)}
                  aria-label="Mes anterior"
                >
                  <IconoFlecha atras />
                </button>
                <button
                  type="button"
                  className="solo-icono"
                  onClick={() => mover(1)}
                  aria-label="Mes siguiente"
                >
                  <IconoFlecha />
                </button>
              </header>

              <div className="cal-rejilla">
                {DIAS.map((d) => (
                  <span key={d} className="cal-nombre" aria-hidden="true">
                    {d}
                  </span>
                ))}
                {Array.from({ length: vacias }, (_, i) => (
                  <span key={`v${i}`} />
                ))}
                {Array.from({ length: cuantos }, (_, i) => {
                  const iso = `${mes}-${dos(i + 1)}`
                  const delDia = porDia.get(iso) ?? []
                  const esGraduacion = iso === graduacion
                  const clases = [
                    'cal-dia',
                    iso === hoy && 'hoy',
                    iso === elegido && 'elegido',
                    esGraduacion && 'graduacion',
                  ]
                  const contenido = delDia.length
                    ? `, ${delDia.map((e) => e.titulo).join(', ')}`
                    : ''
                  return (
                    <button
                      key={iso}
                      type="button"
                      className={clases.filter(Boolean).join(' ')}
                      onClick={() => setElegido(iso)}
                      aria-pressed={iso === elegido}
                      aria-label={`${fechaConDia(iso)}${esGraduacion ? ', graduación' : ''}${contenido}`}
                    >
                      <span className="cal-numero">
                        {i + 1}
                        {esGraduacion && <IconoBirrete tamano={16} />}
                      </span>
                      <span className="cal-eventos">
                        {delDia.slice(0, 3).map((e) => (
                          <span
                            key={e.id}
                            className={`${e.tipo === 'PAGO' ? 'pago' : ''} ${e.estado !== 'PENDIENTE' ? 'pasado' : ''}`}
                          >
                            {e.titulo}
                          </span>
                        ))}
                      </span>
                    </button>
                  )
                })}
              </div>

              <p className="cal-leyenda">
                <span className="punto fondo-oro" /> Fecha de pago
                <span className="punto fondo-verde" /> Otra actividad
                {faltan !== null && faltan > 0 && (
                  <span className="cal-faltan">
                    <IconoBirrete tamano={18} />{' '}
                    {faltan === 1 ? 'Falta 1 día' : `Faltan ${faltan} días`} para la graduación
                  </span>
                )}
              </p>
            </section>

            <div className="pila">
              <Seccion titulo={fechaConDia(elegido)} accion={accion?.(elegido)}>
                {elegido === graduacion && (
                  <p className="nota">
                    <strong>¡Es el día de la graduación!</strong>
                  </p>
                )}
                {delElegido.length === 0 && elegido !== graduacion && (
                  <Vacio>No hay nada programado este día.</Vacio>
                )}
                {delElegido.length > 0 && (
                  <ul className="lista">
                    {delElegido.map((ev) => (
                      <li key={ev.id} className={ev.estado === 'CANCELADO' ? 'apagado' : ''}>
                        <div className="lista-cabecera">
                          <h3>{ev.titulo}</h3>
                          <Etiqueta tono={ev.tipo === 'PAGO' ? 'oro' : 'verde'}>
                            {enTexto(ev.tipo)}
                          </Etiqueta>
                          {ev.estado !== 'PENDIENTE' && <Etiqueta>{enTexto(ev.estado)}</Etiqueta>}
                        </div>
                        {ev.descripcion && <p className="mensaje">{ev.descripcion}</p>}
                        {accionesEvento && <div className="acciones">{accionesEvento(ev)}</div>}
                      </li>
                    ))}
                  </ul>
                )}
              </Seccion>

              <Seccion titulo="Próximas fechas">
                <ProximasFechas eventos={lista} cuantos={5} />
              </Seccion>
            </div>
          </div>
        )
      }}
    </Carga>
  )
}
