import { useEffect, useState } from 'react'
import { bajarArchivo, textoDeError } from './api'
import { aDataUrl } from './foto'

// Foto del comprobante. Se toca para verla a todo el ancho y leer el folio.
export default function Comprobante({ pagoId }: { pagoId: number }) {
  const [foto, setFoto] = useState('')
  const [error, setError] = useState('')
  const [grande, setGrande] = useState(false)

  useEffect(() => {
    let activo = true
    bajarArchivo(`/api/Pagos/${pagoId}/comprobante`)
      .then(aDataUrl)
      .then((url) => {
        if (activo) setFoto(url)
      })
      .catch((err: unknown) => {
        if (activo) setError(textoDeError(err))
      })
    return () => {
      activo = false
    }
  }, [pagoId])

  if (error) return <p className="error">{error}</p>
  if (!foto)
    return (
      <span className="esqueleto comprobante-hueco" role="status" aria-label="Cargando la foto" />
    )

  return (
    <button
      type="button"
      className={`comprobante ${grande ? 'grande' : ''}`}
      onClick={() => setGrande((v) => !v)}
      aria-label={grande ? 'Reducir la foto' : 'Ampliar la foto'}
    >
      <img src={foto} alt="Comprobante del pago" />
    </button>
  )
}
