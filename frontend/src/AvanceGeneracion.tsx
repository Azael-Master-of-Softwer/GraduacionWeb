import Cordon from './Cordon'
import { dineroCorto, plural, porcentaje } from './formato'
import type { General } from './tipos'
import { Vacio } from './ui'

// Cuánto lleva todo el grupo de su meta de aportaciones
export default function AvanceGeneracion({ general: g }: { general: General }) {
  if (g.totalMeta <= 0) return <Vacio>Aún no hay una meta definida.</Vacio>
  const avance = porcentaje(g.totalRecaudado, g.totalMeta)
  return (
    <div className="generacion">
      <p>
        <strong className="cifra">{dineroCorto(g.totalRecaudado)}</strong>
        <span className="suave"> de {dineroCorto(g.totalMeta)}</span>
      </p>
      <Cordon fino valor={avance} nombre="Lo que lleva la generación de su meta" />
      <p className="suave">
        {avance}% de la meta en aportaciones. {g.registrados} de{' '}
        {plural(g.graduados, 'compañero', 'compañeros')} ya{' '}
        {g.registrados === 1 ? 'tiene' : 'tienen'} su cuenta.
      </p>
    </div>
  )
}
