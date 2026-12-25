import Avisos from './Avisos'
import Configuracion from './Configuracion'
import Eventos from './Eventos'
import FinanzasAdmin from './FinanzasAdmin'
import Graduados from './Graduados'
import {
  IconoAvisos,
  IconoCalendario,
  IconoConfiguracion,
  IconoFinanzas,
  IconoGraduados,
  IconoInicio,
  IconoPagos,
  IconoUsuarios,
} from './iconos'
import InicioAdmin from './InicioAdmin'
import Layout from './Layout'
import type { ItemMenu } from './Layout'
import Pagos from './Pagos'
import type { Sesion } from './session'
import { useSeccion } from './useSeccion'
import Usuarios from './Usuarios'

const SECCIONES = [
  'inicio',
  'graduados',
  'pagos',
  'finanzas',
  'avisos',
  'calendario',
  'usuarios',
  'configuracion',
] as const
export type SeccionAdmin = (typeof SECCIONES)[number]

const ITEMS: ItemMenu[] = [
  {
    id: 'inicio',
    texto: 'Inicio',
    icono: <IconoInicio />,
    descripcion: 'Cómo va la generación y qué falta por hacer',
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
    descripcion: 'Cuentas creadas, comité y contraseñas',
  },
  {
    id: 'configuracion',
    texto: 'Ajustes',
    icono: <IconoConfiguracion />,
    descripcion: 'Fecha de la graduación y meta por persona',
  },
]

type Props = { sesion: Sesion; onSalir: () => void }

export default function PanelAdmin({ sesion, onSalir }: Props) {
  const [seccion, ir] = useSeccion<SeccionAdmin>(SECCIONES, 'inicio')

  return (
    <Layout
      sesion={sesion}
      onSalir={onSalir}
      items={ITEMS}
      activo={seccion}
      onElegir={(id) => ir(id as SeccionAdmin)}
    >
      {seccion === 'inicio' && <InicioAdmin onIr={ir} />}
      {seccion === 'graduados' && <Graduados />}
      {seccion === 'pagos' && <Pagos />}
      {seccion === 'finanzas' && <FinanzasAdmin />}
      {seccion === 'avisos' && <Avisos />}
      {seccion === 'calendario' && <Eventos />}
      {seccion === 'usuarios' && <Usuarios />}
      {seccion === 'configuracion' && <Configuracion />}
    </Layout>
  )
}
