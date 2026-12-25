export const GENERACION = 'Generación 2027'

// Con centavos: para tablas, donde las cantidades se comparan en columna
export const dinero = (n: number) =>
  n.toLocaleString('es-MX', { style: 'currency', currency: 'MXN' }).replace('-', '−')

// Sin ".00" cuando la cantidad es cerrada: para textos y cifras grandes
export const dineroCorto = (n: number) =>
  n
    .toLocaleString('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    })
    .replace('-', '−')

// Fecha en la zona horaria de quien mira la página (pagos y avisos)
export const fechaLocal = (iso: string) =>
  new Date(iso).toLocaleDateString('es-MX', { dateStyle: 'medium' })

// Sin el año cuando es el actual: para el celular, donde hay poco espacio
export const fechaBreve = (iso: string) => {
  const d = new Date(iso)
  const esteAnio = d.getFullYear() === new Date().getFullYear()
  return d
    .toLocaleDateString('es-MX', {
      day: 'numeric',
      month: 'short',
      ...(esteAnio ? {} : { year: 'numeric' }),
    })
    .replace('.', '')
}

export const fechaHora = (iso: string) =>
  new Date(iso).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' })

// Fechas de calendario: se guardan al mediodía UTC para que no cambien de día
const enUtc = (iso: string, opciones: Intl.DateTimeFormatOptions) =>
  new Date(iso).toLocaleDateString('es-MX', { ...opciones, timeZone: 'UTC' })

export const soloFecha = (iso: string) => enUtc(iso, { dateStyle: 'medium' })
export const fechaLarga = (iso: string) => enUtc(iso, { dateStyle: 'long' })
export const diaDelMes = (iso: string) => enUtc(iso, { day: 'numeric' })
export const mesCorto = (iso: string) => enUtc(iso, { month: 'short' }).replace('.', '')
export const fechaConDia = (iso: string) =>
  mayuscula(enUtc(iso, { weekday: 'long', day: 'numeric', month: 'long' }))

export const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

// Fecha de hoy (según el reloj de quien mira la página) como AAAA-MM-DD
export function hoyISO(): string {
  return new Date().toLocaleDateString('en-CA')
}

// Lo que se manda al servidor cuando alguien elige un día
export const alMediodia = (dia: string) => `${dia}T12:00:00Z`

// Días que faltan para una fecha de calendario (negativo si ya pasó)
export function diasPara(iso: string): number {
  const destino = Date.UTC(
    Number(iso.slice(0, 4)),
    Number(iso.slice(5, 7)) - 1,
    Number(iso.slice(8, 10)),
  )
  const [a, m, d] = hoyISO().split('-').map(Number)
  return Math.round((destino - Date.UTC(a, m - 1, d)) / 86400000)
}

export function cuandoEs(iso: string): string {
  const dias = diasPara(iso)
  if (dias === 0) return 'Hoy'
  if (dias === 1) return 'Mañana'
  if (dias === -1) return 'Ayer'
  return dias > 0 ? `En ${dias} días` : `Hace ${-dias} días`
}

export const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`

export function porcentaje(parte: number, total: number): number {
  if (total <= 0) return 0
  const p = (parte / total) * 100
  // Nunca se redondea a 100 si todavía falta algo
  return p >= 100 ? 100 : Math.min(99, Math.round(Math.max(0, p)))
}

// Acepta "1500", "1,500.50" o "$1,500". Devuelve null si no es un monto válido.
// La coma solo vale para separar miles: "99,50" se rechaza en vez de leerse como 9950.
export function leerMonto(texto: string): number | null {
  const limpio = texto.replace(/[$\s]/g, '')
  if (!/^(\d{1,3}(,\d{3})+|\d+)(\.\d{1,2})?$/.test(limpio)) return null
  const n = Number(limpio.replace(/,/g, ''))
  return n > 0 ? n : null
}

// Lo que falta por pagar, redondeado a centavos (3000 - 1976.65 no da exacto)
export const restante = (total: number, pagado: number) =>
  Math.max(0, Math.round((total - pagado) * 100) / 100)

// Un día a medio escribir vale "" para la página: se detecta antes de guardar
export const FECHA_MALA = 'La fecha está incompleta o no es válida.'
export const fechaMala = (formulario: HTMLFormElement) =>
  formulario.querySelector('input[type=date]:invalid') !== null

// Para buscar sin importar acentos ni mayúsculas
export const simplificar = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()

export const porNombre = (a: { identificador: string }, b: { identificador: string }) =>
  a.identificador.localeCompare(b.identificador, 'es')

// Los estados y tipos se guardan en mayúsculas; así se muestran
const TEXTOS: Record<string, string> = {
  PAGO: 'Pago',
  REUNION: 'Reunión',
  EVENTO: 'Evento',
  OTRO: 'Otro',
  PENDIENTE: 'Pendiente',
  COMPLETADO: 'Completado',
  CANCELADO: 'Cancelado',
  CONFIRMADO: 'Confirmado',
  EN_REVISION: 'En revisión',
  RECHAZADO: 'Rechazado',
  TRANSFERENCIA: 'Transferencia',
  EFECTIVO: 'Efectivo',
  ACTIVA: 'Activa',
  TERMINADA: 'Terminada',
  ACTIVO: 'Publicado',
  INACTIVO: 'Oculto',
  INGRESO: 'Ingreso',
  EGRESO: 'Gasto',
}
export const enTexto = (clave: string) => TEXTOS[clave] ?? clave
