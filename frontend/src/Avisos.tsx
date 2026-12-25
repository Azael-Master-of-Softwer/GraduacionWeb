import { useState } from 'react'
import type { FormEvent } from 'react'
import { enviar, textoDeError } from './api'
import { avisar, confirmar } from './avisar'
import { fechaHora } from './formato'
import type { Aviso } from './tipos'
import { Campo, Carga, Dialogo, ErrorFormulario, Etiqueta, Seccion, Vacio } from './ui'
import { refrescarDatos, useDato } from './useDato'
import { useEnvio } from './useEnvio'

async function alternar(a: Aviso) {
  const ocultar = a.estado === 'ACTIVO'
  try {
    await enviar('PUT', `/api/Avisos/${a.id}`, {
      titulo: a.titulo,
      mensaje: a.mensaje,
      estado: ocultar ? 'INACTIVO' : 'ACTIVO',
    })
    avisar(ocultar ? 'El aviso ya no lo ven los alumnos.' : 'Aviso publicado.')
    refrescarDatos()
  } catch (err) {
    avisar(textoDeError(err), 'error')
  }
}

async function eliminar(a: Aviso) {
  const seguro = await confirmar({
    titulo: 'Eliminar este aviso',
    texto: `"${a.titulo}" se borra para todos. Si solo quieres que no se vea, puedes ocultarlo.`,
    accion: 'Sí, eliminar',
    peligro: true,
  })
  if (!seguro) return
  try {
    await enviar('DELETE', `/api/Avisos/${a.id}`)
    avisar('Aviso eliminado.')
    refrescarDatos()
  } catch (err) {
    avisar(textoDeError(err), 'error')
  }
}

export default function Avisos() {
  const avisos = useDato<Aviso[]>('/api/Avisos')
  const [abierto, setAbierto] = useState<Aviso | 'nuevo' | null>(null)

  return (
    <Seccion
      titulo="Avisos para la generación"
      accion={
        <button type="button" onClick={() => setAbierto('nuevo')}>
          Escribir aviso
        </button>
      }
    >
      <Carga fuente={avisos}>
        {(lista) =>
          lista.length === 0 ? (
            <Vacio>Aún no hay avisos. Lo que publiques les aparece a todos al entrar.</Vacio>
          ) : (
            <ul className="lista lectura">
              {lista.map((a) => (
                <li key={a.id} className={a.estado === 'ACTIVO' ? '' : 'apagado'}>
                  <div className="lista-cabecera">
                    <h3>{a.titulo}</h3>
                    {a.estado !== 'ACTIVO' && <Etiqueta>Oculto</Etiqueta>}
                  </div>
                  <p className="mensaje">{a.mensaje}</p>
                  <p className="suave">{fechaHora(a.fecha)}</p>
                  <div className="acciones">
                    <button type="button" className="enlace" onClick={() => setAbierto(a)}>
                      Editar
                    </button>
                    <button type="button" className="enlace" onClick={() => void alternar(a)}>
                      {a.estado === 'ACTIVO' ? 'Ocultar' : 'Publicar'}
                    </button>
                    <button
                      type="button"
                      className="enlace peligro"
                      onClick={() => void eliminar(a)}
                    >
                      Eliminar
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )
        }
      </Carga>
      {abierto && (
        <FormularioAviso
          aviso={abierto === 'nuevo' ? null : abierto}
          onCerrar={() => setAbierto(null)}
        />
      )}
    </Seccion>
  )
}

function FormularioAviso({ aviso: a, onCerrar }: { aviso: Aviso | null; onCerrar: () => void }) {
  const [titulo, setTitulo] = useState(a?.titulo ?? '')
  const [mensaje, setMensaje] = useState(a?.mensaje ?? '')
  const envio = useEnvio()

  function guardar(e: FormEvent) {
    e.preventDefault()
    const datos = { titulo: titulo.trim(), mensaje: mensaje.trim() }
    if (datos.titulo.length < 3) return envio.setError('Escribe un título, con al menos 3 letras.')
    if (datos.mensaje.length < 3) return envio.setError('Escribe el mensaje.')

    void envio.guardar(async () => {
      if (a) await enviar('PUT', `/api/Avisos/${a.id}`, { ...datos, estado: a.estado })
      else await enviar('POST', '/api/Avisos', datos)
      avisar(a ? 'Cambios guardados.' : 'Aviso publicado.')
      refrescarDatos()
      onCerrar()
    })
  }

  return (
    <Dialogo
      titulo={a ? 'Editar aviso' : 'Escribir aviso'}
      onCerrar={onCerrar}
      bloqueado={envio.enviando}
    >
      <form noValidate onSubmit={guardar}>
        <Campo etiqueta="Título">
          <input
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            maxLength={100}
            autoComplete="off"
          />
        </Campo>
        <Campo etiqueta="Mensaje">
          <textarea
            value={mensaje}
            onChange={(e) => setMensaje(e.target.value)}
            maxLength={2000}
            rows={6}
          />
        </Campo>
        <ErrorFormulario>{envio.error}</ErrorFormulario>
        <div className="dialogo-acciones">
          <button type="button" className="secundario" onClick={onCerrar} disabled={envio.enviando}>
            Cancelar
          </button>
          <button type="submit" disabled={envio.enviando}>
            {envio.enviando ? 'Guardando…' : a ? 'Guardar cambios' : 'Publicar aviso'}
          </button>
        </div>
      </form>
    </Dialogo>
  )
}
