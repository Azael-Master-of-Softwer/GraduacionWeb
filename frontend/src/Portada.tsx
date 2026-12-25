import type { ReactNode } from 'react'
import Cordon from './Cordon'
import { diasPara, fechaLarga } from './formato'
import Roseton from './Roseton'

type Cifra = { nombre: string; valor: string }

type Props = {
  titulo: string
  fecha: string | null | undefined // undefined: todavía cargando
  avance: number
  nombreAvance: string
  cifras: Cifra[]
  children?: ReactNode
}

function CuentaRegresiva({ fecha }: { fecha: string | null }) {
  if (!fecha) {
    return (
      <p className="portada-dias">
        <span>La fecha de la graduación todavía está por definirse.</span>
      </p>
    )
  }

  const dias = diasPara(fecha)
  if (dias < 0) {
    return (
      <p className="portada-dias">
        <strong className="texto">¡Felicidades, generación!</strong>
        <span>{fechaLarga(fecha)}</span>
      </p>
    )
  }
  if (dias === 0) {
    return (
      <p className="portada-dias">
        <strong className="texto">¡Hoy es el gran día!</strong>
      </p>
    )
  }
  return (
    <p className="portada-dias">
      <strong>{dias}</strong>
      <span>
        {dias === 1 ? 'día para la graduación' : 'días para la graduación'}
        <br />
        {fechaLarga(fecha)}
      </span>
    </p>
  )
}

// Encabezado de Inicio: cuenta regresiva y avance con el cordón del birrete
export default function Portada({ titulo, fecha, avance, nombreAvance, cifras, children }: Props) {
  return (
    <section className="portada">
      <Roseton />
      <div className="portada-arriba">
        <h2>{titulo}</h2>
        {fecha !== undefined && <CuentaRegresiva fecha={fecha} />}
      </div>

      <Cordon valor={avance} nombre={nombreAvance} />

      <dl className="portada-cifras">
        {cifras.map((c) => (
          <div key={c.nombre}>
            <dt>{c.nombre}</dt>
            <dd>{c.valor}</dd>
          </div>
        ))}
      </dl>
      {children && <p className="portada-nota">{children}</p>}
    </section>
  )
}
