const API_URL = (
  (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:5052'
).replace(/\/+$/, '')

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

// Errores de contraseña y correo que el servidor manda en inglés
const TRADUCCIONES: Record<string, string> = {
  PasswordTooShort: 'La contraseña debe tener al menos 8 caracteres.',
  PasswordRequiresNonAlphanumeric:
    'La contraseña debe incluir al menos un símbolo (por ejemplo ! # $ %).',
  PasswordRequiresDigit: 'La contraseña debe incluir al menos un número.',
  PasswordRequiresLower: 'La contraseña debe incluir al menos una letra minúscula.',
  PasswordRequiresUpper: 'La contraseña debe incluir al menos una letra mayúscula.',
  PasswordMismatch: 'La contraseña actual no es correcta.',
  DuplicateUserName: 'Ya existe una cuenta con ese correo.',
  DuplicateEmail: 'Ya existe una cuenta con ese correo.',
  InvalidUserName: 'El correo no es válido.',
  InvalidEmail: 'El correo no es válido.',
}

const POR_ESTADO: Record<number, string> = {
  401: 'Tu sesión terminó. Vuelve a entrar.',
  403: 'Tu cuenta no tiene permiso para hacer esto.',
  404: 'No se encontró lo que buscabas.',
  413: 'La foto pesa demasiado. Prueba con una captura de pantalla.',
  429: 'Demasiados intentos. Espera un minuto e inténtalo de nuevo.',
}

function mensajeDeError(texto: string, status: number): string {
  const general =
    POR_ESTADO[status] ?? 'Algo falló en el servidor. Inténtalo de nuevo en un momento.'
  if (!texto || status >= 500) return general

  try {
    const dato: unknown = JSON.parse(texto)
    if (typeof dato === 'string') return dato
    if (Array.isArray(dato)) {
      const mensajes = dato.map((d) => {
        if (d && typeof d === 'object') {
          const e = d as { code?: unknown; description?: unknown }
          const traducido = typeof e.code === 'string' ? TRADUCCIONES[e.code] : undefined
          if (traducido) return traducido
          if (e.description !== undefined) return String(e.description)
        }
        return String(d)
      })
      return [...new Set(mensajes)].join(' ')
    }
    if (dato && typeof dato === 'object') {
      const o = dato as { errors?: Record<string, string[]> }
      if (o.errors) return Object.values(o.errors).flat().join(' ')
    }
    return general
  } catch {
    return texto // No era JSON: es un texto simple y se muestra tal cual
  }
}

// La sesión activa: App la registra al entrar y la quita al salir
type Avisos = {
  alVencer: () => void // el servidor ya no acepta la sesión
  alRenovar: (token: string) => void // llegó un token nuevo para la misma cuenta
}

let tokenActual: string | null = null
let avisos: Avisos | null = null

export function configurarApi(token: string | null, nuevos: Avisos | null = null) {
  tokenActual = token
  avisos = nuevos
}

// Al cambiar la contraseña el servidor invalida el token anterior y manda otro
export function renovarSesion(token: string) {
  tokenActual = token
  avisos?.alRenovar(token)
}

async function pedir(ruta: string, opciones: RequestInit): Promise<Response> {
  const token = tokenActual
  const headers: Record<string, string> = {}
  // Con archivos (FormData) el navegador pone el tipo él solo
  if (typeof opciones.body === 'string') headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  let respuesta: Response
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, { ...opciones, headers })
  } catch {
    throw new ApiError(
      0,
      'No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.',
    )
  }

  if (!respuesta.ok) {
    // Con sesión iniciada, un 401 significa que el token ya venció
    if (respuesta.status === 401 && token && token === tokenActual) avisos?.alVencer()
    throw new ApiError(respuesta.status, mensajeDeError(await respuesta.text(), respuesta.status))
  }
  return respuesta
}

export async function api<T>(ruta: string, opciones: RequestInit = {}): Promise<T> {
  const texto = await (await pedir(ruta, opciones)).text()
  if (!texto) return undefined as T
  try {
    return JSON.parse(texto) as T
  } catch {
    return texto as unknown as T // la API a veces responde solo un texto
  }
}

// Fotos privadas: piden sesión, así que no se pueden poner directo en <img src>
export async function bajarArchivo(ruta: string): Promise<Blob> {
  return (await pedir(ruta, {})).blob()
}

// Atajo para guardar cambios: enviar('POST', '/api/Pagos', { ... })
export function enviar<T = unknown>(
  metodo: 'POST' | 'PUT' | 'DELETE',
  ruta: string,
  cuerpo?: unknown,
): Promise<T> {
  return api<T>(ruta, {
    method: metodo,
    ...(cuerpo !== undefined
      ? { body: cuerpo instanceof FormData ? cuerpo : JSON.stringify(cuerpo) }
      : {}),
  })
}

export function textoDeError(err: unknown): string {
  return err instanceof ApiError ? err.message : 'Algo falló. Inténtalo de nuevo.'
}
