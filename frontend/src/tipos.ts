// Formas de los datos que manda la API

export type General = {
  fechaGraduacion: string | null
  metaPorAlumno: number | null
  datosDeposito?: string | null
  totalRecaudado: number
  totalMeta: number
  graduados: number
  registrados: number
}

export type PagoPropio = {
  id: number
  fecha: string
  monto: number
  concepto: string
  estado: string
  folio: string | null
  motivoRechazo: string | null
  tieneComprobante: boolean
}

export type Resumen = {
  identificador: string
  totalGraduacion: number
  totalPagado: number
  pendiente: number
  enRevision: number
  pagos: PagoPropio[]
}

export type Pago = PagoPropio & {
  id: number
  graduadoId: number
  identificador: string
  metodo: string | null
  registradoPor: string | null
  revisadoPor: string | null
  revisadoEn: string | null
  folioRepetido: boolean
  esPropio: boolean
}

// Cuenta creada con el enlace del grupo que todavía no se aprueba
export type Solicitud = {
  id: number
  nombre: string
  matricula: string
  email: string
  fecha: string
}

export type EntradaHistorial = {
  id: number
  fecha: string
  usuario: string
  accion: string
  detalle: string
}

export type Graduado = {
  id: number
  identificador: string
  totalGraduacion: number
  codigoRegistro: string
  applicationUserId: string | null
}

export type EstadoGraduado = {
  id: number
  identificador: string
  registrado: boolean
  total: number
  pagado: number
}

export type Aviso = {
  id: number
  titulo: string
  mensaje: string
  fecha: string
  estado: string
}

export type Evento = {
  id: number
  fecha: string
  titulo: string
  tipo: string
  descripcion: string
  estado: string
}

export type ResumenFinanzas = {
  aportaciones: number
  ingresosActividades: number
  egresos: number
  disponible: number
}

export type Actividad = {
  id: number
  nombre: string
  descripcion: string
  meta: number | null
  fecha: string | null
  estado: string
  ingresos: number
  egresos: number
  neto: number
}

export type Movimiento = {
  id: number
  tipo: string
  monto: number
  fecha: string
  concepto: string
  actividadId: number | null
  actividad: string | null
  registradoPor: string | null
}

export type Usuario = {
  id: string
  nombre: string
  email: string
  roles: string[]
  identificador: string | null
  esPrincipal: boolean
  esPropia: boolean
}
