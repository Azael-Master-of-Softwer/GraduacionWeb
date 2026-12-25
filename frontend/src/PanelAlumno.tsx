import AvisosAlumno from './AvisosAlumno'
import Calendario from './Calendario'
import FinanzasAlumno from './FinanzasAlumno'
import {
  IconoAvisos,
  IconoCalendario,
  IconoComite,
  IconoFinanzas,
  IconoInicio,
  IconoMovimientos,
} from './iconos'
import InicioAlumno from './InicioAlumno'
import Layout from './Layout'
import type { ItemMenu } from './Layout'
import Movimientos from './Movimientos'
import type { Sesion } from './session'
import { useAvisosNuevos } from './useAvisosNuevos'
import { porRevisar } from './siguientes'
import type { Pago, Solicitud } from './tipos'
import { useDato } from './useDato'
import { useSeccion } from './useSeccion'
import VistaComite from './VistaComite'

const PESTANAS = ['inicio', 'finanzas', 'movimientos', 'avisos', 'calendario', 'comite'] as const
type Pestana = (typeof PESTANAS)[number]

type Props = { sesion: Sesion; onSalir: () => void; esComite: boolean }

export default function PanelAlumno({ sesion, onSalir, esComite }: Props) {
  const [pestana, ir] = useSeccion<Pestana>(PESTANAS, 'inicio', alCambiar)
  const av = useAvisosNuevos(sesion.email, pestana === 'avisos')

  function alCambiar(anterior: Pestana, nueva: Pestana) {
    if (nueva === 'avisos') av.alAbrir()
    else if (anterior === 'avisos') av.alCerrar()
  }

  // Si alguien abre #comite sin ser del comité, se queda en Inicio
  const actual: Pestana = pestana === 'comite' && !esComite ? 'inicio' : pestana

  const pagos = useDato<Pago[]>(esComite ? '/api/Pagos' : null, 120000)
  const solicitudes = useDato<Solicitud[]>(esComite ? '/api/Solicitudes' : null, 120000)
  const comite: ItemMenu = {
    id: 'comite',
    texto: 'Comité',
    icono: <IconoComite />,
    descripcion: 'Aprobar comprobantes y cuentas, y ver los pagos de todos. Solo lo ve el comité.',
    insignia: porRevisar(pagos.dato) + (solicitudes.dato?.length ?? 0),
  }

  const items: ItemMenu[] = [
    {
      id: 'inicio',
      texto: 'Inicio',
      icono: <IconoInicio />,
      descripcion: 'Tu avance y lo que sigue',
    },
    ...(esComite ? [comite] : []),
    {
      id: 'finanzas',
      texto: 'Finanzas',
      icono: <IconoFinanzas />,
      descripcion: 'Cuánto se ha juntado y en qué se usa',
    },
    {
      id: 'movimientos',
      texto: 'Movimientos',
      icono: <IconoMovimientos />,
      descripcion: 'Cada ingreso y cada gasto del grupo',
    },
    {
      id: 'avisos',
      texto: 'Avisos',
      icono: <IconoAvisos />,
      descripcion: 'Lo que el comité quiere que sepas',
      insignia: actual === 'avisos' ? 0 : av.nuevos,
    },
    {
      id: 'calendario',
      texto: 'Calendario',
      icono: <IconoCalendario />,
      descripcion: 'Fechas de pago y actividades',
    },
  ]

  return (
    <Layout
      sesion={sesion}
      onSalir={onSalir}
      items={items}
      activo={actual}
      onElegir={(id) => ir(id as Pestana)}
    >
      {av.nuevos > 0 && actual !== 'avisos' && (
        <button type="button" className="alerta" onClick={() => ir('avisos')}>
          <IconoAvisos />
          <span>{av.nuevos === 1 ? 'Hay un aviso nuevo' : `Hay ${av.nuevos} avisos nuevos`}</span>
          <strong>Leer</strong>
        </button>
      )}

      {actual === 'inicio' && <InicioAlumno nombre={sesion.nombre} avisos={av.fuente} onIr={ir} />}
      {actual === 'finanzas' && <FinanzasAlumno />}
      {actual === 'movimientos' && <Movimientos />}
      {actual === 'avisos' && <AvisosAlumno fuente={av.fuente} esNuevo={av.esNuevo} />}
      {actual === 'calendario' && <Calendario />}
      {actual === 'comite' && <VistaComite />}
    </Layout>
  )
}
