// Avisos breves ("Pago registrado") y preguntas de confirmación.
// Cualquier pantalla los pide con avisar() o confirmar(); <Mensajes /> los dibuja.
export type Aviso = { id: number; texto: string; tono: 'ok' | 'error' }

export type Pregunta = {
  titulo: string
  texto: string
  accion: string
  peligro?: boolean
  responder: (si: boolean) => void
}

type Estado = { avisos: Aviso[]; pregunta: Pregunta | null }

let estado: Estado = { avisos: [], pregunta: null }
let siguiente = 1
const oyentes = new Set<() => void>()

function cambiar(nuevo: Partial<Estado>) {
  estado = { ...estado, ...nuevo }
  oyentes.forEach((f) => f())
}

export function suscribir(f: () => void) {
  oyentes.add(f)
  return () => {
    oyentes.delete(f)
  }
}

export const leerMensajes = () => estado

function quitarAviso(id: number) {
  cambiar({ avisos: estado.avisos.filter((a) => a.id !== id) })
}

export function avisar(texto: string, tono: Aviso['tono'] = 'ok') {
  const id = siguiente++
  cambiar({ avisos: [{ id, texto, tono }] }) // solo el más reciente, para no tapar la página
  setTimeout(() => quitarAviso(id), tono === 'error' ? 7000 : 4000)
}

export function confirmar(datos: Omit<Pregunta, 'responder'>): Promise<boolean> {
  estado.pregunta?.responder(false)
  return new Promise((resolver) => {
    cambiar({
      pregunta: {
        ...datos,
        responder: (si) => {
          cambiar({ pregunta: null })
          resolver(si)
        },
      },
    })
  })
}
