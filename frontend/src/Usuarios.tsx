import { useState } from 'react'
import { enviar, textoDeError } from './api'
import { avisar, confirmar } from './avisar'
import { mandar, mensajeTemporal, puedeCompartir } from './exportar'
import { simplificar } from './formato'
import { rango } from './session'
import type { Usuario } from './tipos'
import { Buscador, Carga, Dialogo, Etiqueta, Seccion, Vacio } from './ui'
import { refrescarDatos, useDato } from './useDato'

async function cambiarComite(u: Usuario, esComite: boolean) {
  const seguro = await confirmar({
    titulo: esComite ? 'Agregar al comité' : 'Quitar del comité',
    texto: esComite
      ? `${u.nombre} podrá ver los pagos y el avance de toda la generación. No podrá cambiar nada.`
      : `${u.nombre} deja de ver los pagos de los demás. Su sesión se cierra y tendrá que volver a entrar.`,
    accion: esComite ? 'Agregar al comité' : 'Quitar del comité',
  })
  if (!seguro) return
  try {
    await enviar('PUT', `/api/Usuarios/${u.id}/comite`, { esComite })
    avisar(
      esComite ? 'Listo. Verá la sección Comité la próxima vez que entre.' : 'Ya no es del comité.',
    )
    refrescarDatos()
  } catch (err) {
    avisar(textoDeError(err), 'error')
  }
}

async function eliminarCuenta(u: Usuario) {
  const seguro = await confirmar({
    titulo: `Eliminar la cuenta de ${u.nombre}`,
    texto: `Ya no podrá entrar con ${u.email}. Sus pagos se conservan, y en Graduados aparece un código nuevo por si debe volver a registrarse.`,
    accion: 'Sí, eliminar cuenta',
    peligro: true,
  })
  if (!seguro) return
  try {
    await enviar('DELETE', `/api/Usuarios/${u.id}`)
    avisar('Cuenta eliminada.')
    refrescarDatos()
  } catch (err) {
    avisar(textoDeError(err), 'error')
  }
}

type Temporal = { nombre: string; password: string }

export default function Usuarios() {
  const usuarios = useDato<Usuario[]>('/api/Usuarios')
  const [buscar, setBuscar] = useState('')
  const [temporal, setTemporal] = useState<Temporal | null>(null)

  async function restablecer(u: Usuario) {
    const seguro = await confirmar({
      titulo: 'Restablecer contraseña',
      texto: `La contraseña actual de ${u.nombre} deja de servir. Vas a recibir una temporal para mandársela, y al entrar elige una nueva.`,
      accion: 'Restablecer',
    })
    if (!seguro) return
    try {
      const r = await enviar<{ passwordTemporal: string }>(
        'POST',
        `/api/Usuarios/${u.id}/restablecer`,
      )
      setTemporal({ nombre: u.nombre, password: r.passwordTemporal })
    } catch (err) {
      avisar(textoDeError(err), 'error')
    }
  }

  return (
    <Seccion titulo="Cuentas creadas">
      <Carga fuente={usuarios}>
        {(todos) => {
          const texto = simplificar(buscar)
          const lista = todos.filter((u) =>
            simplificar(`${u.nombre} ${u.email} ${u.identificador ?? ''}`).includes(texto),
          )
          return (
            <>
              <div className="herramientas">
                <Buscador valor={buscar} onCambiar={setBuscar} que="nombre o correo" />
              </div>
              {lista.length === 0 ? (
                <Vacio>Ninguna cuenta coincide con esa búsqueda.</Vacio>
              ) : (
                <ul className="lista personas">
                  {lista.map((u) => {
                    const esAdmin = u.roles.includes('ADMIN')
                    const esComite = u.roles.includes('COMITE')
                    return (
                      <li key={u.id}>
                        <div className="persona">
                          <div className="lista-cabecera">
                            <h3>{u.nombre}</h3>
                            {(esAdmin || esComite) && (
                              <Etiqueta tono={esAdmin ? 'verde' : 'neutro'}>
                                {rango(u.roles)}
                              </Etiqueta>
                            )}
                          </div>
                          <p className="suave">
                            {u.email}
                            {u.identificador && u.identificador !== u.nombre
                              ? `, en la lista como ${u.identificador}`
                              : ''}
                          </p>
                        </div>
                        {!esAdmin && (
                          <div className="acciones">
                            <button
                              type="button"
                              className="enlace"
                              onClick={() => void cambiarComite(u, !esComite)}
                            >
                              {esComite ? 'Quitar del comité' : 'Agregar al comité'}
                            </button>
                            <button
                              type="button"
                              className="enlace"
                              onClick={() => void restablecer(u)}
                            >
                              Restablecer contraseña
                            </button>
                            <button
                              type="button"
                              className="enlace peligro"
                              onClick={() => void eliminarCuenta(u)}
                              aria-label={`Eliminar la cuenta de ${u.nombre}`}
                            >
                              Eliminar
                            </button>
                          </div>
                        )}
                      </li>
                    )
                  })}
                </ul>
              )}
            </>
          )
        }}
      </Carga>

      {temporal && (
        <Dialogo titulo="Contraseña temporal" onCerrar={() => setTemporal(null)} fijo>
          <p>
            Mándasela solo a {temporal.nombre}. No se vuelve a mostrar: si se pierde, puedes generar
            otra.
          </p>
          <p className="codigo">{temporal.password}</p>
          <div className="dialogo-acciones">
            <button type="button" className="secundario" onClick={() => setTemporal(null)}>
              Cerrar
            </button>
            <button type="button" onClick={() => void mandar(mensajeTemporal(temporal.password))}>
              {puedeCompartir ? 'Enviar contraseña' : 'Copiar mensaje'}
            </button>
          </div>
        </Dialogo>
      )}
    </Seccion>
  )
}
