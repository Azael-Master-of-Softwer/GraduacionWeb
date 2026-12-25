import { useState } from 'react'
import { enviar, textoDeError } from './api'
import { avisar, confirmar } from './avisar'
import EnlaceGrupo from './EnlaceGrupo'
import { mandar, mensajeTemporal, puedeCompartir } from './exportar'
import { simplificar } from './formato'
import { IconoFlecha } from './iconos'
import { rango } from './session'
import Solicitudes from './Solicitudes'
import type { Usuario } from './tipos'
import { Buscador, Carga, Dialogo, Etiqueta, Filtro, Seccion, Vacio } from './ui'
import { refrescarDatos, useDato } from './useDato'

type Rango = 'Alumno' | 'Comité' | 'Admin'

const EXPLICACION: Record<Rango, string> = {
  Alumno: 'Ve solo su avance y sus pagos, y puede mandar comprobantes.',
  Comité: 'Además, ve los pagos de todos, aprueba comprobantes y registra pagos en efectivo.',
  Admin: 'Puede cambiar todo: personas, pagos, gastos, avisos, cuentas y ajustes.',
}

export default function Usuarios() {
  const usuarios = useDato<Usuario[]>('/api/Usuarios')
  const [buscar, setBuscar] = useState('')
  const [abierto, setAbierto] = useState<string | null>(null)
  const usuario = (usuarios.dato ?? []).find((u) => u.id === abierto)

  return (
    <>
      <Solicitudes />
      <EnlaceGrupo />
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
                  <ul className="tareas">
                    {lista.map((u) => (
                      <li key={u.id}>
                        <button type="button" onClick={() => setAbierto(u.id)}>
                          <span className="revisar-datos">
                            <strong>{u.nombre}</strong>
                            <small>{u.email}</small>
                          </span>
                          {rango(u.roles) !== 'Alumno' && (
                            <Etiqueta tono={u.roles.includes('ADMIN') ? 'verde' : 'neutro'}>
                              {rango(u.roles)}
                            </Etiqueta>
                          )}
                          <IconoFlecha />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )
          }}
        </Carga>
        {usuario && <DetalleUsuario usuario={usuario} onCerrar={() => setAbierto(null)} />}
      </Seccion>
    </>
  )
}

function DetalleUsuario({ usuario: u, onCerrar }: { usuario: Usuario; onCerrar: () => void }) {
  const [temporal, setTemporal] = useState('')
  const actual = rango(u.roles) as Rango
  const fija = u.esPrincipal || u.esPropia

  async function cambiarRango(nuevo: Rango) {
    if (nuevo === actual) return
    const seguro = await confirmar({
      titulo: `Cambiar a ${u.nombre} a ${nuevo}`,
      texto: `${EXPLICACION[nuevo]} Si tiene la página abierta, tendrá que volver a entrar.`,
      accion: `Cambiar a ${nuevo}`,
      peligro: nuevo === 'Admin',
    })
    if (!seguro) return
    try {
      const ruta = `/api/Usuarios/${u.id}`
      if (nuevo === 'Admin') {
        await enviar('PUT', `${ruta}/admin`, { esAdmin: true })
      } else {
        if (actual === 'Admin') await enviar('PUT', `${ruta}/admin`, { esAdmin: false })
        await enviar('PUT', `${ruta}/comite`, { esComite: nuevo === 'Comité' })
      }
      avisar(`${u.nombre} ahora es ${nuevo}.`)
    } catch (err) {
      avisar(textoDeError(err), 'error')
    }
    refrescarDatos()
  }

  async function restablecer() {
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
      setTemporal(r.passwordTemporal)
    } catch (err) {
      avisar(textoDeError(err), 'error')
    }
  }

  async function eliminarCuenta() {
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
      onCerrar()
    } catch (err) {
      avisar(textoDeError(err), 'error')
    }
  }

  if (temporal) {
    return (
      <Dialogo titulo="Contraseña temporal" onCerrar={onCerrar} fijo>
        <p>
          Mándasela solo a {u.nombre}. No se vuelve a mostrar: si se pierde, puedes generar otra.
        </p>
        <p className="codigo">{temporal}</p>
        <div className="dialogo-acciones">
          <button type="button" className="secundario" onClick={onCerrar}>
            Cerrar
          </button>
          <button type="button" onClick={() => void mandar(mensajeTemporal(temporal))}>
            {puedeCompartir ? 'Enviar contraseña' : 'Copiar mensaje'}
          </button>
        </div>
      </Dialogo>
    )
  }

  return (
    <Dialogo titulo={u.nombre} onCerrar={onCerrar}>
      <p className="suave">
        {u.email}
        {u.identificador && u.identificador !== u.nombre
          ? `, en la lista como ${u.identificador}`
          : ''}
      </p>

      <div className="campo">
        <span className="campo-nombre">Rango</span>
        {fija ? (
          <p>
            {actual}.{' '}
            {u.esPrincipal
              ? 'Es la cuenta principal de la página y no se puede quitar.'
              : 'Es tu cuenta: solo otro admin puede cambiarte el rango.'}
          </p>
        ) : (
          <>
            <Filtro
              nombre="Rango"
              activo={actual}
              onElegir={(r) => void cambiarRango(r)}
              opciones={[
                { id: 'Alumno', texto: 'Alumno' },
                { id: 'Comité', texto: 'Comité' },
                { id: 'Admin', texto: 'Admin' },
              ]}
            />
            <span className="campo-ayuda">{EXPLICACION[actual]}</span>
          </>
        )}
      </div>

      {actual !== 'Admin' && (
        <div className="dialogo-acciones">
          <button type="button" className="enlace peligro" onClick={() => void eliminarCuenta()}>
            Eliminar cuenta
          </button>
          <button type="button" className="secundario" onClick={() => void restablecer()}>
            Restablecer contraseña
          </button>
        </div>
      )}
    </Dialogo>
  )
}
