export type Sesion = {
  token: string
  email: string
  nombre: string
  roles: string[]
  vence: number
}

const CLAVE = 'graduacion_token'
const CLAVE_CAMBIO = 'graduacion_debe_cambiar'
const CLAIM_ROL = 'http://schemas.microsoft.com/ws/2008/06/identity/claims/role'
const CLAIM_EMAIL = 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'

function leerToken(token: string): Record<string, unknown> | null {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const bytes = atob(base64)
      .split('')
      .map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
      .join('')
    return JSON.parse(decodeURIComponent(bytes)) as Record<string, unknown>
  } catch {
    return null
  }
}

export function crearSesion(token: string): Sesion | null {
  const datos = leerToken(token)
  if (!datos) return null

  const vence = (typeof datos.exp === 'number' ? datos.exp : 0) * 1000
  if (vence < Date.now()) return null // token vencido

  const rol = datos[CLAIM_ROL] ?? datos.role
  const roles = Array.isArray(rol) ? rol.map(String) : rol ? [String(rol)] : []
  const email = String(datos[CLAIM_EMAIL] ?? datos.email ?? '')
  const nombre = String(datos.nombre ?? '')

  return { token, email, nombre, roles, vence }
}

// Todo lo que se guarda en el navegador va protegido: en ventanas privadas
// puede fallar, y entonces la sesión dura solo mientras la página está abierta.
function guardar(clave: string, valor: string | null) {
  try {
    if (valor === null) localStorage.removeItem(clave)
    else localStorage.setItem(clave, valor)
  } catch {
    // Sin almacenamiento disponible
  }
}

function leer(clave: string): string | null {
  try {
    return localStorage.getItem(clave)
  } catch {
    return null
  }
}

export function guardarToken(token: string) {
  guardar(CLAVE, token)
}

export function cargarSesion(): Sesion | null {
  const token = leer(CLAVE)
  return token ? crearSesion(token) : null
}

// Si otra pestaña ya guardó una sesión más nueva, esa no se toca
export function borrarSesion(token: string | null) {
  const guardado = leer(CLAVE)
  if (guardado && token && guardado !== token) return
  guardar(CLAVE, null)
  guardar(CLAVE_CAMBIO, null)
}

// Marca que la persona entró con una contraseña temporal y debe cambiarla
export function guardarDebeCambiar(valor: boolean) {
  guardar(CLAVE_CAMBIO, valor ? '1' : null)
}

export function leerDebeCambiar(): boolean {
  return leer(CLAVE_CAMBIO) === '1'
}

// Rango visible de la persona según sus roles
export function rango(roles: string[]): string {
  if (roles.includes('ADMIN')) return 'Admin'
  if (roles.includes('COMITE')) return 'Comité'
  return 'Alumno'
}
