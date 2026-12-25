import { enTexto } from './formato'
import { Etiqueta } from './ui'
import type { Tono } from './ui'

const TONOS: Record<string, Tono> = { EN_REVISION: 'oro', RECHAZADO: 'rojo' }

// Lo normal es que esté confirmado: solo se marca lo que no lo está
export default function EstadoPago({ estado }: { estado: string }) {
  if (estado === 'CONFIRMADO') return null
  return <Etiqueta tono={TONOS[estado]}>{enTexto(estado)}</Etiqueta>
}
