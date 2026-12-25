import { useState } from 'react'
import type { FormEvent } from 'react'
import { enviar } from './api'
import CampoContrasena from './CampoContrasena'
import { AvisoDeEspera } from './Login'
import PantallaAcceso from './PantallaAcceso'
import ReglasContrasena from './ReglasContrasena'
import { contrasenaValida } from './contrasena'
import { Campo, ErrorFormulario } from './ui'
import { useEnvio } from './useEnvio'

type Props = {
  codigoInicial: string
  onRegistrado: (token: string) => void
  onIrALogin: (aviso?: string, correo?: string) => void
}

export default function Registro({ codigoInicial, onRegistrado, onIrALogin }: Props) {
  const [codigo, setCodigo] = useState(codigoInicial)
  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const envio = useEnvio()

  function crear(e: FormEvent) {
    e.preventDefault()
    envio.setError('')

    if (nombre.trim().length < 2) {
      envio.setError('Escribe tu nombre completo.')
      return
    }
    if (!contrasenaValida(password)) {
      envio.setError('A la contraseña le falta algo de la lista.')
      return
    }

    void envio.guardar(async () => {
      const correo = email.trim()
      await enviar('POST', '/api/Auth/registro', {
        nombre: nombre.trim(),
        email: correo,
        password,
        codigoRegistro: codigo.trim(),
      })

      // La cuenta ya existe: se entra de una vez, sin volver a escribir los datos
      try {
        const r = await enviar<{ token: string }>('POST', '/api/Auth/login', {
          email: correo,
          password,
        })
        onRegistrado(r.token)
      } catch {
        onIrALogin('Tu cuenta ya está creada. Entra con tu correo y contraseña.', correo)
      }
    })
  }

  return (
    <PantallaAcceso>
      <h1>Crea tu cuenta</h1>
      <p className="suave">Necesitas el código personal que te dio el comité.</p>

      <form onSubmit={crear}>
        <Campo etiqueta="Código de registro">
          <input
            className="codigo-entrada"
            value={codigo}
            onChange={(e) =>
              setCodigo(
                e.target.value
                  .toUpperCase()
                  .replace(/[^0-9A-Z]/g, '')
                  .slice(0, 8),
              )
            }
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            required
          />
        </Campo>

        <Campo etiqueta="Nombre completo">
          <input
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            maxLength={100}
            autoComplete="name"
            required
          />
        </Campo>

        <Campo etiqueta="Correo" ayuda="Con este correo vas a entrar.">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            maxLength={256}
            required
          />
        </Campo>

        <div>
          <Campo etiqueta="Contraseña">
            <CampoContrasena value={password} onChange={setPassword} autoComplete="new-password" />
          </Campo>
          <ReglasContrasena valor={password} />
        </div>

        <ErrorFormulario>{envio.error}</ErrorFormulario>

        <button type="submit" disabled={envio.enviando}>
          {envio.enviando ? 'Creando cuenta…' : 'Crear cuenta'}
        </button>
        <AvisoDeEspera activo={envio.enviando} />
      </form>

      <div className="acceso-pie">
        <p>¿Ya tienes cuenta?</p>
        <button type="button" className="secundario" onClick={() => onIrALogin()}>
          Entrar
        </button>
      </div>
    </PantallaAcceso>
  )
}
