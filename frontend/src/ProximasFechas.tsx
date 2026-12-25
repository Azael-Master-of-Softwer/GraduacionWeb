import { siguientes } from './siguientes'
import { cuandoEs, diaDelMes, enTexto, mesCorto } from './formato'
import type { Evento } from './tipos'
import { Etiqueta, Vacio } from './ui'

// Lista corta con la fecha a la izquierda, como hoja de calendario
export default function ProximasFechas({
  eventos,
  cuantos,
}: {
  eventos: Evento[]
  cuantos: number
}) {
  const lista = siguientes(eventos, cuantos)
  if (lista.length === 0) return <Vacio>No hay fechas próximas.</Vacio>

  return (
    <ul className="fechas">
      {lista.map((ev) => (
        <li key={ev.id}>
          <span className={`hoja-dia ${ev.tipo === 'PAGO' ? 'pago' : ''}`}>
            <strong>{diaDelMes(ev.fecha)}</strong>
            {mesCorto(ev.fecha)}
          </span>
          <span className="fecha-datos">
            <strong>{ev.titulo}</strong>
            <span className="suave">{cuandoEs(ev.fecha)}</span>
          </span>
          <Etiqueta tono={ev.tipo === 'PAGO' ? 'oro' : 'verde'}>{enTexto(ev.tipo)}</Etiqueta>
        </li>
      ))}
    </ul>
  )
}
