import { fechaHora } from './formato'
import type { Aviso } from './tipos'
import { Carga, Etiqueta, Seccion, Vacio } from './ui'
import type { Fuente } from './useDato'

type Props = { fuente: Fuente<Aviso[]>; esNuevo: (a: Aviso) => boolean }

export default function AvisosAlumno({ fuente, esNuevo }: Props) {
  return (
    <Seccion titulo="Del comité para todos">
      <Carga fuente={fuente}>
        {(avisos) =>
          avisos.length === 0 ? (
            <Vacio>El comité todavía no publica avisos.</Vacio>
          ) : (
            <ul className="lista lectura">
              {avisos.map((a) => (
                <li key={a.id}>
                  <div className="lista-cabecera">
                    <h3>{a.titulo}</h3>
                    {esNuevo(a) && <Etiqueta tono="oro">Nuevo</Etiqueta>}
                  </div>
                  <p className="mensaje">{a.mensaje}</p>
                  <p className="suave">{fechaHora(a.fecha)}</p>
                </li>
              ))}
            </ul>
          )
        }
      </Carga>
    </Seccion>
  )
}
