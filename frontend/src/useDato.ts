import { useEffect, useState } from 'react'
import { api, textoDeError } from './api'

// Guarda la última respuesta de cada ruta. Al cambiar de sección se muestra
// al instante lo que ya se tenía y se actualiza por detrás.
const guardados = new Map<string, unknown>()
const oyentes = new Set<() => void>()
let epoca = 0

// Después de guardar un cambio: todo lo que está en pantalla se vuelve a pedir
export function refrescarDatos() {
  oyentes.forEach((avisar) => avisar())
}

// Al salir: que la siguiente persona no vea nada de la anterior
export function olvidarDatos() {
  epoca += 1
  guardados.clear()
}

export type Fuente<T> = {
  dato: T | null
  error: string
  reintentar: () => void
}

// Con ruta null no pide nada (por ejemplo, si la cuenta no tiene permiso)
export function useDato<T>(ruta: string | null, cadaMs?: number): Fuente<T> {
  const [dato, setDato] = useState<T | null>(
    () => (guardados.get(ruta ?? '') as T | undefined) ?? null,
  )
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)

  useEffect(() => {
    if (!ruta) return
    let activo = true
    const miEpoca = epoca

    api<T>(ruta)
      .then((respuesta) => {
        if (miEpoca !== epoca) return
        guardados.set(ruta, respuesta)
        if (activo) {
          setDato(respuesta)
          setError('')
        }
      })
      .catch((err: unknown) => {
        if (activo) setError(textoDeError(err))
      })

    return () => {
      activo = false
    }
  }, [ruta, version])

  useEffect(() => {
    const volverAPedir = () => setVersion((v) => v + 1)
    oyentes.add(volverAPedir)
    return () => {
      oyentes.delete(volverAPedir)
    }
  }, [])

  // Si se pide, se vuelve a cargar cada cierto tiempo (solo con la página a la vista)
  useEffect(() => {
    if (!cadaMs) return
    const temporizador = setInterval(() => {
      if (document.visibilityState === 'visible') setVersion((v) => v + 1)
    }, cadaMs)
    return () => clearInterval(temporizador)
  }, [cadaMs])

  return {
    dato,
    error,
    reintentar: () => {
      setError('')
      setVersion((v) => v + 1)
    },
  }
}
