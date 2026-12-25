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
import type { Invitacion } from './useSeccion'

type Props = {
  invitacion: Invitacion | null
  onRegistrado: (token: string) => void
  onIrALogin: (aviso?: string, correo?: string) => void
}

// Dos formas de registrarse: con un código personal (entra de una vez) o con el enlace
// del grupo (queda en espera hasta que el comité la apruebe).
export default function Registro({ invitacion, onRegistrado, onIrALogin }: Props) {
  const grupo = invitacion?.tipo === 'grupo' ? invitacion.valor : ''
  const [codigo, setCodigo] = useState(grupo ? '' : (invitacion?.valor ?? ''))
  const [matricula, setMatricula] = useState('')
  const [enEspera, setEnEspera] = useState(false)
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
    if (grupo && matricula.trim().length < 4) {
      envio.setError('Escribe tu matrícula.')
      return
    }
    if (!contrasenaValida(password)) {
      envio.setError('A la contraseña le falta algo de la lista.')
      return
    }

    void envio.guardar(async () => {
      const correo = email.trim()
      if (grupo) {
        await enviar('POST', '/api/Solicitudes', {
          clave: grupo,
          nombre: nombre.trim(),
          matricula: matricula.trim(),
          email: correo,
          password,
        })
        setEnEspera(true)
        return
      }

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

  if (enEspera) {
    return (
      <PantallaAcceso>
        <h1>Tu solicitud ya se envió</h1>
        <p>
          El comité va a revisar que seas tú y aprobará tu cuenta. Después entras con{' '}
          <strong>{email.trim()}</strong> y la contraseña que acabas de crear.
        </p>
        <p className="nota">
          Si ya tenías cuenta con ese correo no cambió nada: entra con tu contraseña de siempre.
        </p>
        <button type="button" onClick={() => onIrALogin('', email.trim())}>
          Ir a la entrada
        </button>
      </PantallaAcceso>
    )
  }

  return (
    <PantallaAcceso>
      <h1>Crea tu cuenta</h1>
      <p className="suave">
        {grupo
          ? 'Usa tus datos reales: el comité los revisa antes de aprobar tu cuenta.'
          : 'Necesitas el código personal que te dio el comité.'}
      </p>

      <form onSubmit={crear}>
        {!grupo && (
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
        )}

        <Campo etiqueta="Nombre completo">
          <input
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            maxLength={100}
            autoComplete="name"
            required
          />
        </Campo>

        {grupo && (
          <Campo etiqueta="Matrícula">
            <input
              value={matricula}
              onChange={(e) => setMatricula(e.target.value)}
              maxLength={20}
              inputMode="numeric"
              autoComplete="off"
              required
            />
          </Campo>
        )}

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
