import { useEffect, useRef, useState } from 'react'

// Guarda la sección abierta en la dirección (#pagos, #avisos…).
// Así, al recargar la página se queda donde estabas y el botón "atrás" del
// navegador regresa a la sección anterior.
function leer<T extends string>(validas: readonly T[], inicial: T): T {
  const hash = window.location.hash.slice(1)
  return (validas as readonly string[]).includes(hash) ? (hash as T) : inicial
}

export function useSeccion<T extends string>(
  validas: readonly T[],
  inicial: T,
  alCambiar?: (anterior: T, nueva: T) => void,
): [T, (nueva: T) => void] {
  const [seccion, setSeccion] = useState<T>(() => leer(validas, inicial))
  const actual = useRef(seccion)
  const aviso = useRef(alCambiar)

  useEffect(() => {
    aviso.current = alCambiar
  })

  useEffect(() => {
    function alMoverse() {
      const nueva = leer(validas, inicial)
      if (nueva === actual.current) return
      aviso.current?.(actual.current, nueva)
      actual.current = nueva
      setSeccion(nueva)
      window.scrollTo({ top: 0 })
    }
    window.addEventListener('hashchange', alMoverse)
    return () => window.removeEventListener('hashchange', alMoverse)
  }, [validas, inicial])

  function ir(nueva: T) {
    if (nueva === actual.current) return
    // Cambiar el hash dispara "hashchange", que actualiza la sección
    window.location.hash = nueva
  }

  return [seccion, ir]
}

export function limpiarSeccion() {
  history.replaceState(null, '', window.location.pathname + window.location.search)
}

// Enlaces de invitación. Van después del # para que no queden en registros del servidor.
//   https://…/#codigo=ABCD1234  personal, con el código de una persona
//   https://…/#grupo=ABCD1234   el mismo para todos; la cuenta queda por aprobar
export type Invitacion = { tipo: 'codigo' | 'grupo'; valor: string }

export function leerInvitacion(): Invitacion | null {
  const encontrado = /^#(codigo|grupo)=([0-9a-z]{4,20})$/i.exec(window.location.hash)
  if (!encontrado) return null
  return {
    tipo: encontrado[1].toLowerCase() as Invitacion['tipo'],
    valor: encontrado[2].toUpperCase(),
  }
}
