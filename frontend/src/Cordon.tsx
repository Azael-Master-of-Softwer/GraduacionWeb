import type { CSSProperties } from 'react'
import { IconoBirrete } from './iconos'

type Props = {
  valor: number // 0 a 100
  nombre: string // lo que lee un lector de pantalla
  fino?: boolean // versión simple, sin borla
}

// El avance se dibuja como el cordón del birrete: crece conforme se paga
// y la borla cuelga justo donde va la persona.
export default function Cordon({ valor, nombre, fino }: Props) {
  const completo = valor >= 100
  const clases = ['cordon', fino && 'fino', completo && 'completo', valor > 70 && 'al-final']

  return (
    <div
      className={clases.filter(Boolean).join(' ')}
      style={{ '--parte': valor / 100 } as CSSProperties}
      role="progressbar"
      aria-label={nombre}
      aria-valuenow={valor}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuetext={`${valor}%`}
    >
      <div className="cordon-riel">
        <div className="cordon-hilo" />
      </div>
      {!fino && (
        <>
          <span className="cordon-meta">
            <IconoBirrete tamano={30} />
          </span>
          <span className="cordon-punta">
            <Borla />
            <strong>{valor}%</strong>
          </span>
        </>
      )}
    </div>
  )
}

export function Borla() {
  return (
    <svg className="borla" viewBox="0 0 26 58" width="26" height="58" aria-hidden="true">
      <path d="M13 0v9" className="borla-hilo" />
      <circle cx="13" cy="12" r="5" className="borla-nudo" />
      <path d="M8.5 16.5h9l1.5 5.5h-12z" className="borla-nudo" />
      <path
        d="M7 22h12l4 32q-2.500 3-5 .5-2.500 2.500-5 .5-2.500 2-5-.5-2.500 2.500-5-.5z"
        className="borla-falda"
      />
      <path d="M9.500 24L7 53M12 24l-1 30M14 24l1 30M16.500 24L19 53" className="borla-lineas" />
      <path d="M6.800 22h12.400" className="borla-banda" />
    </svg>
  )
}
