import { useState } from 'react'
import type { FormEvent } from 'react'
import { enviar, textoDeError } from './api'
import { avisar, confirmar } from './avisar'
import Calendario from './Calendario'
import { alMediodia, enTexto, FECHA_MALA, fechaMala } from './formato'
import type { Evento } from './tipos'
import { Campo, CampoFecha, Dialogo, ErrorFormulario } from './ui'
import { refrescarDatos } from './useDato'
import { useEnvio } from './useEnvio'

const TIPOS = ['PAGO', 'REUNION', 'EVENTO', 'OTRO']
const ESTADOS = ['PENDIENTE', 'COMPLETADO', 'CANCELADO']

async function eliminar(ev: Evento) {
  const seguro = await confirmar({
    titulo: 'Eliminar esta fecha',
    texto: `"${ev.titulo}" se quita del calendario de todos. No se puede deshacer.`,
    accion: 'Sí, eliminar',
    peligro: true,
  })
  if (!seguro) return
  try {
    await enviar('DELETE', `/api/EventosCalendario/${ev.id}`)
    avisar('Fecha eliminada.')
    refrescarDatos()
  } catch (err) {
    avisar(textoDeError(err), 'error')
  }
}

// El mismo calendario que ven los alumnos, con botones para cambiarlo
export default function Eventos() {
  const [abierto, setAbierto] = useState<{ evento: Evento | null; dia: string } | null>(null)

  return (
    <>
      <Calendario
        accion={(dia) => (
          <button type="button" onClick={() => setAbierto({ evento: null, dia })}>
            Agregar fecha
          </button>
        )}
        accionesEvento={(ev) => (
          <>
            <button
              type="button"
              className="enlace"
              onClick={() => setAbierto({ evento: ev, dia: ev.fecha.slice(0, 10) })}
            >
              Editar
            </button>
            <button type="button" className="enlace peligro" onClick={() => void eliminar(ev)}>
              Eliminar
            </button>
          </>
        )}
      />
      {abierto && <FormularioEvento {...abierto} onCerrar={() => setAbierto(null)} />}
    </>
  )
}

type FormularioProps = { evento: Evento | null; dia: string; onCerrar: () => void }

function FormularioEvento({ evento: ev, dia, onCerrar }: FormularioProps) {
  const [fecha, setFecha] = useState(dia)
  const [titulo, setTitulo] = useState(ev?.titulo ?? '')
  const [tipo, setTipo] = useState(ev?.tipo ?? 'PAGO')
  const [descripcion, setDescripcion] = useState(ev?.descripcion ?? '')
  const [estado, setEstado] = useState(ev?.estado ?? 'PENDIENTE')
  const envio = useEnvio()

  function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (fechaMala(e.currentTarget)) return envio.setError(FECHA_MALA)
    if (titulo.trim().length < 3) return envio.setError('Escribe un título, con al menos 3 letras.')
    if (!fecha) return envio.setError('Elige la fecha.')

    void envio.guardar(async () => {
      const datos = {
        fecha: alMediodia(fecha),
        titulo: titulo.trim(),
        tipo,
        descripcion: descripcion.trim(),
      }
      if (ev) await enviar('PUT', `/api/EventosCalendario/${ev.id}`, { ...datos, estado })
      else await enviar('POST', '/api/EventosCalendario', datos)
      avisar(ev ? 'Cambios guardados.' : 'Fecha agregada al calendario.')
      refrescarDatos()
      onCerrar()
    })
  }

  return (
    <Dialogo
      titulo={ev ? 'Editar fecha' : 'Agregar fecha'}
      onCerrar={onCerrar}
      bloqueado={envio.enviando}
    >
      <form noValidate onSubmit={guardar}>
        <Campo etiqueta="Título">
          <input
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            maxLength={100}
            placeholder="Pago de la segunda cuota"
            autoComplete="off"
          />
        </Campo>
        <div className="campos-juntos">
          <Campo etiqueta="Fecha">
            <CampoFecha valor={fecha} onCambiar={setFecha} />
          </Campo>
          <Campo etiqueta="Tipo">
            <select value={tipo} onChange={(e) => setTipo(e.target.value)}>
              {TIPOS.map((t) => (
                <option key={t} value={t}>
                  {enTexto(t)}
                </option>
              ))}
            </select>
          </Campo>
        </div>
        <Campo etiqueta="Descripción (opcional)">
          <textarea
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            maxLength={1000}
            rows={3}
          />
        </Campo>
        {ev && (
          <Campo
            etiqueta="Estado"
            ayuda="Lo completado o cancelado ya no sale en las próximas fechas."
          >
            <select value={estado} onChange={(e) => setEstado(e.target.value)}>
              {ESTADOS.map((t) => (
                <option key={t} value={t}>
                  {enTexto(t)}
                </option>
              ))}
            </select>
          </Campo>
        )}
        <ErrorFormulario>{envio.error}</ErrorFormulario>
        <div className="dialogo-acciones">
          <button type="button" className="secundario" onClick={onCerrar} disabled={envio.enviando}>
            Cancelar
          </button>
          <button type="submit" disabled={envio.enviando}>
            {envio.enviando ? 'Guardando…' : ev ? 'Guardar cambios' : 'Agregar fecha'}
          </button>
        </div>
      </form>
    </Dialogo>
  )
}
