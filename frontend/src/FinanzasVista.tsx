import type { ReactNode } from 'react'
import { dinero, dineroCorto, enTexto, porcentaje, soloFecha } from './formato'
import type { Actividad, ResumenFinanzas } from './tipos'
import { Etiqueta, Vacio } from './ui'

// La cuenta del grupo escrita como estado de cuenta: qué entra, qué sale y qué queda
export function EstadoDeCuenta({ resumen: r }: { resumen: ResumenFinanzas }) {
  return (
    <dl className="cuenta">
      <div>
        <dt>Aportaciones de los alumnos</dt>
        <dd>{dinero(r.aportaciones)}</dd>
      </div>
      <div>
        <dt>Ingresos de las actividades</dt>
        <dd>+ {dinero(r.ingresosActividades)}</dd>
      </div>
      <div>
        <dt>Gastos</dt>
        <dd className="sale">− {dinero(r.egresos)}</dd>
      </div>
      <div className="cuenta-total">
        <dt>Disponible</dt>
        <dd>{dinero(r.disponible)}</dd>
      </div>
    </dl>
  )
}

// De dónde viene el dinero: aportaciones contra actividades
export function OrigenDelDinero({ resumen: r }: { resumen: ResumenFinanzas }) {
  const total = r.aportaciones + r.ingresosActividades
  if (total <= 0) return <Vacio>La gráfica aparece con el primer pago o ingreso.</Vacio>

  const radio = 40
  const vuelta = 2 * Math.PI * radio
  const parte = r.aportaciones / total
  const ambas = parte > 0 && parte < 1
  const hueco = ambas ? 2 : 0 // separación entre los dos tramos

  const tramos = [
    { nombre: 'Aportaciones', valor: r.aportaciones, desde: 0, largo: parte, clase: 'verde' },
    {
      nombre: 'Actividades',
      valor: r.ingresosActividades,
      desde: parte,
      largo: 1 - parte,
      clase: 'oro',
    },
  ]
  const pct = Math.round(parte * 100)

  return (
    <div className="dona">
      <svg
        viewBox="0 0 100 100"
        role="img"
        aria-label={`Aportaciones ${pct}%, actividades ${100 - pct}%`}
      >
        {tramos
          .filter((t) => t.largo > 0)
          .map((t) => (
            <circle
              key={t.nombre}
              className={`trazo-${t.clase}`}
              cx="50"
              cy="50"
              r={radio}
              strokeDasharray={`${Math.max(0.5, t.largo * vuelta - hueco)} ${vuelta}`}
              transform={`rotate(${t.desde * 360 - 90} 50 50)`}
            >
              <title>{`${t.nombre}: ${dinero(t.valor)}`}</title>
            </circle>
          ))}
        <text x="50" y="49" className="dona-total">
          {dineroCorto(Math.round(total))}
        </text>
        <text x="50" y="60" className="dona-pie">
          reunidos
        </text>
      </svg>
      <ul>
        {tramos.map((t, i) => (
          <li key={t.nombre}>
            <span className={`punto fondo-${t.clase}`} />
            <span>
              {t.nombre}
              <strong>
                {i === 0 ? pct : 100 - pct}%, {dineroCorto(t.valor)}
              </strong>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

// Ganancia de cada actividad desde una misma línea de cero: a la derecha
// lo que dejó, a la izquierda lo que todavía no se recupera.
export function GananciaPorActividad({ actividades }: { actividades: Actividad[] }) {
  const con = actividades
    .filter((a) => a.ingresos > 0 || a.egresos > 0)
    .sort((a, b) => b.neto - a.neto)
  if (con.length === 0) {
    return <Vacio>Aquí se compara cuánto dejó cada actividad, en cuanto tengan movimientos.</Vacio>
  }

  const minimo = Math.min(0, ...con.map((a) => a.neto))
  const maximo = Math.max(0, ...con.map((a) => a.neto))
  const rango = maximo - minimo || 1
  const cero = (-minimo / rango) * 100

  return (
    <ul className="barras">
      {con.map((a) => {
        const ancho = (Math.abs(a.neto) / rango) * 100
        return (
          <li key={a.id} title={`Ingresos ${dinero(a.ingresos)}, gastos ${dinero(a.egresos)}`}>
            <span className="barras-nombre">{a.nombre}</span>
            <strong>{dineroCorto(a.neto)}</strong>
            <span className="barras-pista">
              <i
                className={a.neto < 0 ? 'negativa' : ''}
                style={{ left: `${a.neto < 0 ? cero - ancho : cero}%`, width: `${ancho}%` }}
              />
              {minimo < 0 && <b style={{ left: `${cero}%` }} />}
            </span>
          </li>
        )
      })}
    </ul>
  )
}

type ListaProps = {
  actividades: Actividad[]
  acciones?: (a: Actividad) => ReactNode
  vacio?: ReactNode
}

export function ListaActividades({ actividades, acciones, vacio }: ListaProps) {
  if (actividades.length === 0) {
    return <Vacio accion={vacio}>Todavía no hay actividades para juntar fondos.</Vacio>
  }
  return (
    <ul className="lista">
      {actividades.map((a) => (
        <li key={a.id} className={a.estado === 'ACTIVA' ? '' : 'apagado'}>
          <div className="lista-cabecera">
            <h3>{a.nombre}</h3>
            {a.estado !== 'ACTIVA' && <Etiqueta>{enTexto(a.estado)}</Etiqueta>}
            {a.fecha && <span className="suave">{soloFecha(a.fecha)}</span>}
          </div>
          {a.descripcion && <p className="mensaje">{a.descripcion}</p>}
          <p className="suave">
            Entró {dineroCorto(a.ingresos)} y se gastó {dineroCorto(a.egresos)}.{' '}
            {a.neto < 0 ? 'Faltan por recuperar ' : 'Quedan '}
            <strong>{dineroCorto(Math.abs(a.neto))}</strong>
            {a.meta && a.neto >= 0
              ? `, el ${porcentaje(a.neto, a.meta)}% de su meta de ${dineroCorto(a.meta)}`
              : ''}
            {a.meta && a.neto < 0 ? `. Su meta es de ${dineroCorto(a.meta)}` : ''}.
          </p>
          {acciones && <div className="acciones">{acciones(a)}</div>}
        </li>
      ))}
    </ul>
  )
}
