import Avisos from './Avisos'
import Configuracion from './Configuracion'
import Eventos from './Eventos'
import FinanzasAdmin from './FinanzasAdmin'
import Graduados from './Graduados'
import Historial from './Historial'
import {
  IconoAvisos,
  IconoCalendario,
  IconoConfiguracion,
  IconoFinanzas,
  IconoBirrete,
  IconoGraduados,
  IconoHistorial,
  IconoInicio,
  IconoPagos,
  IconoUsuarios,
} from './iconos'
import InicioAdmin from './InicioAdmin'
import InicioAlumno from './InicioAlumno'
import Layout from './Layout'
import type { ItemMenu } from './Layout'
import Pagos from './Pagos'
import type { Sesion } from './session'
import type { Aviso, Pago, Solicitud } from './tipos'
import { porRevisar } from './siguientes'
import { useDato } from './useDato'
import { useSeccion } from './useSeccion'
import Usuarios from './Usuarios'

const SECCIONES = [
  'inicio',
  'mio',
  'graduados',
  'pagos',
  'finanzas',
  'avisos',
  'calendario',
  'usuarios',
  'historial',
  'configuracion',
] as const
export type SeccionAdmin = (typeof SECCIONES)[number]

const ITEMS: (ItemMenu & { id: SeccionAdmin })[] = [
  {
    id: 'inicio',
    texto: 'Inicio',
    icono: <IconoInicio />,
    descripcion: 'Cómo va la generación y qué falta por hacer',
  },
  {
    id: 'mio',
    texto: 'Lo mío',
    icono: <IconoBirrete />,
    descripcion: 'Tu propio avance y tus pagos',
  },
  {
    id: 'graduados',
    texto: 'Graduados',
    icono: <IconoGraduados />,
    descripcion: 'Quiénes se gradúan, su avance y sus códigos',
  },
  {
    id: 'pagos',
    texto: 'Pagos',
    icono: <IconoPagos />,
    descripcion: 'Aportaciones de cada persona',
  },
  {
    id: 'finanzas',
    texto: 'Finanzas',
    icono: <IconoFinanzas />,
    descripcion: 'Actividades, ingresos y gastos del grupo',
  },
  {
    id: 'avisos',
    texto: 'Avisos',
    icono: <IconoAvisos />,
    descripcion: 'Mensajes para toda la generación',
  },
  {
    id: 'calendario',
    texto: 'Calendario',
    icono: <IconoCalendario />,
    descripcion: 'Fechas de pago y actividades',
  },
  {
    id: 'usuarios',
    texto: 'Usuarios',
    icono: <IconoUsuarios />,
    descripcion: 'Registro del grupo, rangos y contraseñas',
  },
  {
    id: 'historial',
    texto: 'Historial',
    icono: <IconoHistorial />,
    descripcion: 'Cada pago, gasto y cambio, con quien lo hizo',
  },
  {
    id: 'configuracion',
    texto: 'Ajustes',
    icono: <IconoConfiguracion />,
    descripcion: 'Fecha, meta por persona y cuenta para depositar',
  },
]

type Props = { sesion: Sesion; onSalir: () => void }

export default function PanelAdmin({ sesion, onSalir }: Props) {
  const [seccion, ir] = useSeccion<SeccionAdmin>(SECCIONES, 'inicio')
  const pagos = useDato<Pago[]>('/api/Pagos', 120000)
  const solicitudes = useDato<Solicitud[]>('/api/Solicitudes', 120000)

  // Un admin que también se gradúa tiene su propio avance
  const seGradua = sesion.roles.includes('GRADUADO')
  const actual: SeccionAdmin = seccion === 'mio' && !seGradua ? 'inicio' : seccion

  const insignias: Partial<Record<SeccionAdmin, number>> = {
    pagos: porRevisar(pagos.dato),
    usuarios: solicitudes.dato?.length,
  }
  const items = ITEMS.filter((i) => i.id !== 'mio' || seGradua).map((i) => ({
    ...i,
    insignia: insignias[i.id],
  }))

  return (
    <Layout
      sesion={sesion}
      onSalir={onSalir}
      items={items}
      activo={actual}
      onElegir={(id) => ir(id as SeccionAdmin)}
    >
      {actual === 'inicio' && <InicioAdmin onIr={ir} />}
      {actual === 'mio' && <LoMio nombre={sesion.nombre} onIr={ir} />}
      {actual === 'graduados' && <Graduados />}
      {actual === 'pagos' && <Pagos />}
      {actual === 'finanzas' && <FinanzasAdmin />}
      {actual === 'avisos' && <Avisos />}
      {actual === 'calendario' && <Eventos />}
      {actual === 'usuarios' && <Usuarios />}
      {actual === 'historial' && <Historial />}
      {actual === 'configuracion' && <Configuracion />}
    </Layout>
  )
}

function LoMio({ nombre, onIr }: { nombre: string; onIr: (seccion: SeccionAdmin) => void }) {
  const avisos = useDato<Aviso[]>('/api/Avisos')
  return <InicioAlumno nombre={nombre} avisos={avisos} onIr={onIr} />
}
