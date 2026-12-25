import { avisar } from './avisar'

// Copia un texto y avisa si se pudo o no
export async function copiar(texto: string, listo = 'Copiado.') {
  try {
    await navigator.clipboard.writeText(texto)
    avisar(listo)
  } catch {
    avisar('El navegador no dejó copiar. Selecciona el texto y cópialo a mano.', 'error')
  }
}

// En el celular se abre el menú de compartir (WhatsApp, Mensajes…)
export const puedeCompartir =
  typeof navigator.share === 'function' && window.matchMedia('(pointer: coarse)').matches

export async function mandar(texto: string, destino = 'el chat de esa persona') {
  if (!puedeCompartir) return copiar(texto, `Mensaje copiado. Pégalo en ${destino}.`)
  try {
    await navigator.share({ text: texto })
  } catch (err) {
    // AbortError: la persona cerró el menú sin elegir nada
    if (!(err instanceof DOMException && err.name === 'AbortError')) await copiar(texto)
  }
}

// Descarga una tabla como archivo CSV (con acentos bien en Excel)
export function descargarCsv(nombreArchivo: string, filas: string[][]) {
  const celda = (valor: string) => {
    // Un texto que empieza con = + - @ Excel lo ejecutaría como fórmula
    const seguro = /^[=+\-@]/.test(valor) && Number.isNaN(Number(valor)) ? `'${valor}` : valor
    return `"${seguro.replace(/"/g, '""')}"`
  }
  const csv = filas.map((fila) => fila.map(celda).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }))
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = nombreArchivo
  enlace.click()
  setTimeout(() => URL.revokeObjectURL(url), 60000) // Safari pregunta antes de descargar
}

// El enlace abre el registro con el código ya escrito
export function mensajeDeCodigo(nombre: string, codigo: string): string {
  return (
    `Hola, ${nombre}. Ya está lista la página de nuestra graduación.\n` +
    `Crea tu cuenta aquí: ${window.location.origin}/#codigo=${codigo}\n` +
    `Tu código personal es ${codigo}. Es solo tuyo, no lo compartas.`
  )
}

export const enlaceDeGrupo = (clave: string) => `${window.location.origin}/#grupo=${clave}`

export const mensajeDeGrupo = (clave: string) =>
  'Ya está lista la página de nuestra graduación.\n' +
  `Crea tu cuenta aquí: ${enlaceDeGrupo(clave)}\n` +
  'Usa tu nombre completo y tu matrícula. El comité aprueba cada cuenta antes de que puedas entrar.'

export function mensajeTemporal(password: string): string {
  return (
    `Tu contraseña temporal para la página de la graduación es: ${password}\n` +
    `Entra a ${window.location.origin} y ahí mismo te pedirá elegir una nueva.`
  )
}
