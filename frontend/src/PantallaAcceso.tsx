import type { ReactNode } from 'react'
import BotonTema from './BotonTema'
import { Borla } from './Cordon'
import { GENERACION } from './formato'
import { IconoAvisos, IconoBirrete, IconoCalendario, IconoFinanzas } from './iconos'
import Roseton from './Roseton'

// Inicio de sesión y registro. En computadora: portada a la izquierda y
// formulario a la derecha. En celular: portada corta arriba.
export default function PantallaAcceso({ children }: { children: ReactNode }) {
  return (
    <div className="acceso">
      <aside className="acceso-portada">
        <Roseton />
        <span className="acceso-cordon">
          <Borla />
        </span>

        <div className="marca">
          <IconoBirrete tamano={34} />
          <span>
            <strong>Graduación</strong>
            <small>{GENERACION}</small>
          </span>
        </div>

        <div className="acceso-texto">
          <p className="lema">Toda tu graduación, en un solo lugar</p>
          <ul>
            <li>
              <IconoFinanzas /> Tus pagos y lo que falta para la meta
            </li>
            <li>
              <IconoCalendario /> Las fechas importantes en un calendario
            </li>
            <li>
              <IconoAvisos /> Los avisos del comité
            </li>
          </ul>
        </div>
      </aside>

      <main className="acceso-formulario">
        <BotonTema />
        <div className="acceso-caja">{children}</div>
      </main>
    </div>
  )
}
