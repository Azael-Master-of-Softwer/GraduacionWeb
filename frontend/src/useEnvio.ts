import { useState } from 'react'
import { textoDeError } from './api'

// Estado de un formulario mientras se guarda: evita dobles envíos y
// muestra el error del servidor en el mismo formulario.
export function useEnvio() {
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')

  async function guardar(accion: () => Promise<void>) {
    if (enviando) return
    setError('')
    setEnviando(true)
    try {
      await accion()
    } catch (err) {
      setError(textoDeError(err))
    } finally {
      setEnviando(false)
    }
  }

  return { enviando, error, setError, guardar }
}
