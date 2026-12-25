import AvanceGeneracion from './AvanceGeneracion'
import {
  EstadoDeCuenta,
  GananciaPorActividad,
  ListaActividades,
  OrigenDelDinero,
} from './FinanzasVista'
import type { Actividad, General, ResumenFinanzas } from './tipos'
import { Carga, Seccion } from './ui'
import { useDato } from './useDato'

export default function FinanzasAlumno() {
  const resumen = useDato<ResumenFinanzas>('/api/Finanzas/resumen')
  const actividades = useDato<Actividad[]>('/api/Actividades')
  const general = useDato<General>('/api/Configuracion/general')

  return (
    <>
      <div className="dos">
        <Seccion titulo="Cómo va el dinero">
          <Carga fuente={resumen}>{(r) => <EstadoDeCuenta resumen={r} />}</Carga>
        </Seccion>
        <Seccion titulo="De dónde viene">
          <Carga fuente={resumen}>{(r) => <OrigenDelDinero resumen={r} />}</Carga>
        </Seccion>
      </div>
      <div className="dos">
        <Seccion titulo="Meta de aportaciones">
          <Carga fuente={general}>{(g) => <AvanceGeneracion general={g} />}</Carga>
        </Seccion>
        <Seccion titulo="Cuánto dejó cada actividad">
          <Carga fuente={actividades}>{(a) => <GananciaPorActividad actividades={a} />}</Carga>
        </Seccion>
      </div>
      <Seccion titulo="Actividades">
        <Carga fuente={actividades}>{(a) => <ListaActividades actividades={a} />}</Carga>
      </Seccion>
    </>
  )
}
