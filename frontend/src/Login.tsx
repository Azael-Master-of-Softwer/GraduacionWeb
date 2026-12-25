import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { enviar } from './api'
import CampoContrasena from './CampoContrasena'
import PantallaAcceso from './PantallaAcceso'
import { Campo, ErrorFormulario } from './ui'
import { useEnvio } from './useEnvio'

type Props = {
  aviso: string
  correoInicial: string
  onLogin: (token: string, debeCambiar: boolean) => void
  onIrARegistro: () => void
}

// Si la respuesta tarda, se explica por qué en vez de dejar solo "Entrando…"
export function AvisoDeEspera({ activo }: { activo: boolean }) {
  return activo ? <EsperaLarga /> : null
}

function EsperaLarga() {
  const [tarda, setTarda] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setTarda(true), 3000)
    return () => clearTimeout(t)
  }, [])
  if (!tarda) return null
  return (
    <p className="suave" role="status">
      El servidor está despertando. La primera visita del día puede tardar hasta un minuto.
    </p>
  )
}

export default function Login({ aviso, correoInicial, onLogin, onIrARegistro }: Props) {
  const [email, setEmail] = useState(correoInicial)
  const [password, setPassword] = useState('')
  const [ayuda, setAyuda] = useState(false)
  const envio = useEnvio()

  function entrar(e: FormEvent) {
    e.preventDefault()
    void envio.guardar(async () => {
      const r = await enviar<{ token: string; debeCambiarPassword?: boolean }>(
        'POST',
        '/api/Auth/login',
        { email: email.trim(), password },
      )
      onLogin(r.token, Boolean(r.debeCambiarPassword))
    })
  }

  return (
    <PantallaAcceso>
      <h1>Entra a tu cuenta</h1>
      {aviso && (
        <p className="nota" role="status">
          {aviso}
        </p>
      )}

      <form onSubmit={entrar}>
        <Campo etiqueta="Correo">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
        </Campo>

        <Campo etiqueta="Contraseña">
          <CampoContrasena
            value={password}
            onChange={setPassword}
            autoComplete="current-password"
          />
        </Campo>

        <ErrorFormulario>{envio.error}</ErrorFormulario>

        <button type="submit" disabled={envio.enviando}>
          {envio.enviando ? 'Entrando…' : 'Entrar'}
        </button>
        <AvisoDeEspera activo={envio.enviando} />
      </form>

      <button
        type="button"
        className="enlace"
        onClick={() => setAyuda((v) => !v)}
        aria-expanded={ayuda}
      >
        Olvidé mi contraseña
      </button>
      {ayuda && (
        <p className="nota">
          Pide a quien administra la página que la restablezca. Te dará una contraseña temporal y,
          al entrar, eliges una nueva.
        </p>
      )}

      <div className="acceso-pie">
        <p>¿Te dieron un código de registro?</p>
        <button type="button" className="secundario" onClick={onIrARegistro}>
          Crear mi cuenta
        </button>
      </div>
    </PantallaAcceso>
  )
}
