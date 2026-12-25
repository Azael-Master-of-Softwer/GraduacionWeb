import { useEffect, useState } from 'react'
import type { Aviso } from './tipos'
import { useDato } from './useDato'

// Avisos de la generación y cuántos son nuevos para esta persona.
// "Visto" se guarda en este dispositivo, separado por correo.
export function useAvisosNuevos(email: string, viendo: boolean) {
  const fuente = useDato<Aviso[]>('/api/Avisos', 120000)
  const clave = `graduacion_avisos_visto_${email}`

  const [visto, setVisto] = useState<number>(() => {
    try {
      return Number(localStorage.getItem(clave) ?? 0) || 0
    } catch {
      return 0
    }
  })
  // Hasta dónde había visto antes de abrir la sección: con esto la etiqueta
  // "Nuevo" sigue ahí mientras los lee.
  const [corte, setCorte] = useState(visto)

  const mayorId = (fuente.dato ?? []).reduce((m, a) => Math.max(m, a.id), 0)
  const nuevos = (fuente.dato ?? []).filter((a) => a.id > visto).length

  // Si cierra la página estando en Avisos, también cuentan como leídos
  useEffect(() => {
    if (!viendo || mayorId === 0) return
    try {
      localStorage.setItem(clave, String(mayorId))
    } catch {
      // Sin almacenamiento, se vuelve a avisar en la siguiente visita
    }
  }, [viendo, mayorId, clave])

  function marcarVistos() {
    if (mayorId <= visto) return
    try {
      localStorage.setItem(clave, String(mayorId))
    } catch {
      // Si el navegador no deja guardar, solo se pierde el recordatorio
    }
    setVisto(mayorId)
  }

  return {
    fuente,
    nuevos,
    esNuevo: (a: Aviso) => a.id > corte,
    alAbrir: () => {
      setCorte(visto)
      marcarVistos()
    },
    alCerrar: marcarVistos,
  }
}
