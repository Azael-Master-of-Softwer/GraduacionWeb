import { useCallback, useEffect, useState } from 'react'
import { configurarApi } from './api'
import CambiarPassword from './CambiarPassword'
import Login from './Login'
import Mensajes from './Mensajes'
import { avisar } from './avisar'
import PanelAdmin from './PanelAdmin'
import PanelAlumno from './PanelAlumno'
import PantallaAcceso from './PantallaAcceso'
import Registro from './Registro'
import {
  borrarSesion,
  cargarSesion,
  crearSesion,
  guardarDebeCambiar,
  guardarToken,
  leerDebeCambiar,
} from './session'
import type { Sesion } from './session'
import { olvidarDatos } from './useDato'
import { leerInvitacion, limpiarSeccion } from './useSeccion'
import type { Invitacion } from './useSeccion'

const SESION_VENCIDA = 'Tu sesión terminó por seguridad. Vuelve a entrar.'

type Acceso = {
  modo: 'login' | 'registro'
  aviso: string
  correo: string
  invitacion: Invitacion | null
}

// Con un enlace de invitación se abre el registro; si no, la entrada
function accesoInicial(aviso = ''): Acceso {
  const invitacion = leerInvitacion()
  return { modo: invitacion ? 'registro' : 'login', aviso, correo: '', invitacion }
}

export default function App() {
  const [sesion, setSesion] = useState<Sesion | null>(() => {
    const guardada = cargarSesion()
    configurarApi(guardada?.token ?? null)
    return guardada
  })
  const [debeCambiar, setDebeCambiar] = useState(leerDebeCambiar)
  const [acceso, setAcceso] = useState<Acceso>(() => accesoInicial())

  const token = sesion?.token ?? null

  const salir = useCallback(
    (aviso = '') => {
      const siguiente = accesoInicial(aviso)
      configurarApi(null)
      // Si solo venció la sesión, al volver a entrar regresa a donde estaba
      if (!aviso) limpiarSeccion()
      borrarSesion(token)
      olvidarDatos()
      setDebeCambiar(false)
      setAcceso(siguiente)
      setSesion(null)
    },
    [token],
  )

  // Enlace de invitación abierto con la página ya cargada, o con otra cuenta dentro
  const conSesion = sesion !== null
  useEffect(() => {
    function revisarEnlace() {
      if (!leerInvitacion()) return
      if (conSesion)
        avisar('Ya hay una cuenta abierta. Cierra sesión para usar el enlace.', 'error')
      else setAcceso(accesoInicial())
    }
    if (conSesion) revisarEnlace()
    window.addEventListener('hashchange', revisarEnlace)
    return () => window.removeEventListener('hashchange', revisarEnlace)
  }, [conSesion])

  // La sesión dura dos horas: se avisa cinco minutos antes y al vencer
  useEffect(() => {
    if (!sesion) return
    const vencer = () => salir(SESION_VENCIDA)
    configurarApi(sesion.token, {
      alVencer: vencer,
      alRenovar: (token) => {
        const renovada = crearSesion(token)
        if (!renovada) return
        guardarToken(token)
        setSesion(renovada)
      },
    })
    const queda = Math.max(0, sesion.vence - Date.now())
    const fin = setTimeout(vencer, queda)
    const previo = setTimeout(
      () =>
        avisar(
          'Tu sesión termina pronto. Guarda lo que estés escribiendo y vuelve a entrar.',
          'error',
        ),
      Math.max(0, queda - 5 * 60000),
    )
    return () => {
      clearTimeout(fin)
      clearTimeout(previo)
    }
  }, [sesion, salir])

  function iniciar(token: string, cambiar = false) {
    const nueva = crearSesion(token)
    if (!nueva) {
      setAcceso((a) => ({
        ...a,
        modo: 'login',
        aviso: 'La hora de tu dispositivo parece incorrecta. Ajústala y vuelve a entrar.',
      }))
      return
    }
    configurarApi(token)
    if (leerInvitacion()) limpiarSeccion()
    guardarToken(token)
    guardarDebeCambiar(cambiar)
    setDebeCambiar(cambiar)
    setSesion(nueva)
  }

  let pantalla
  if (!sesion) {
    pantalla =
      acceso.modo === 'registro' ? (
        <Registro
          key={acceso.invitacion?.valor}
          invitacion={acceso.invitacion}
          onRegistrado={(token) => iniciar(token)}
          onIrALogin={(aviso = '', correo = '') =>
            setAcceso((a) => ({ ...a, modo: 'login', aviso, correo }))
          }
        />
      ) : (
        <Login
          aviso={acceso.aviso}
          correoInicial={acceso.correo}
          onLogin={iniciar}
          onIrARegistro={() => setAcceso((a) => ({ ...a, modo: 'registro', aviso: '' }))}
        />
      )
  } else if (debeCambiar) {
    pantalla = (
      <PantallaAcceso>
        <h1>Elige tu contraseña</h1>
        <p className="suave">
          Entraste con una contraseña temporal. Cámbiala por una tuya para seguir.
        </p>
        <CambiarPassword
          temporal
          onTerminado={() => {
            guardarDebeCambiar(false)
            setDebeCambiar(false)
            avisar('Contraseña actualizada.')
          }}
        />
        <div className="acceso-pie">
          <button type="button" className="enlace" onClick={() => salir()}>
            Cerrar sesión
          </button>
        </div>
      </PantallaAcceso>
    )
  } else if (sesion.roles.includes('ADMIN')) {
    pantalla = <PanelAdmin sesion={sesion} onSalir={() => salir()} />
  } else {
    pantalla = (
      <PanelAlumno
        sesion={sesion}
        onSalir={() => salir()}
        esComite={sesion.roles.includes('COMITE')}
      />
    )
  }

  return (
    <>
      {pantalla}
      <Mensajes />
    </>
  )
}
