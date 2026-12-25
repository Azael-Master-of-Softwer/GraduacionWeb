import { useState } from 'react'
import type { FormEvent } from 'react'
import { enviar, renovarSesion } from './api'
import CampoContrasena from './CampoContrasena'
import ReglasContrasena from './ReglasContrasena'
import { contrasenaValida } from './contrasena'
import { Campo, ErrorFormulario } from './ui'
import { useEnvio } from './useEnvio'

type Props = {
  temporal?: boolean
  onTerminado: () => void
  onCancelar?: () => void
}

export default function CambiarPassword({ temporal, onTerminado, onCancelar }: Props) {
  const [actual, setActual] = useState('')
  const [nueva, setNueva] = useState('')
  const envio = useEnvio()

  function cambiar(e: FormEvent) {
    e.preventDefault()
    envio.setError('')

    if (!contrasenaValida(nueva)) {
      envio.setError('A la contraseña nueva le falta algo de la lista.')
      return
    }
    if (nueva === actual) {
      envio.setError('La contraseña nueva debe ser distinta a la actual.')
      return
    }

    void envio.guardar(async () => {
      const r = await enviar<{ token?: string }>('POST', '/api/Auth/cambiar-password', {
        passwordActual: actual,
        passwordNueva: nueva,
      })
      if (r.token) renovarSesion(r.token)
      onTerminado()
    })
  }

  return (
    <form onSubmit={cambiar}>
      <Campo etiqueta={temporal ? 'Contraseña temporal' : 'Contraseña actual'}>
        <CampoContrasena value={actual} onChange={setActual} autoComplete="current-password" />
      </Campo>

      <div>
        <Campo etiqueta="Contraseña nueva">
          <CampoContrasena value={nueva} onChange={setNueva} autoComplete="new-password" />
        </Campo>
        <ReglasContrasena valor={nueva} />
      </div>

      <ErrorFormulario>{envio.error}</ErrorFormulario>

      <div className="dialogo-acciones">
        {onCancelar && (
          <button type="button" className="secundario" onClick={onCancelar}>
            Cancelar
          </button>
        )}
        <button type="submit" disabled={envio.enviando}>
          {envio.enviando ? 'Guardando…' : 'Guardar contraseña'}
        </button>
      </div>
    </form>
  )
}
