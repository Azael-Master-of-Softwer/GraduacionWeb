import { useState } from 'react'
import { enviar, textoDeError } from './api'
import { avisar, confirmar } from './avisar'
import { fechaHora, porNombre, simplificar } from './formato'
import { IconoFlecha } from './iconos'
import type { EstadoGraduado, Solicitud } from './tipos'
import { Campo, Dialogo, ErrorFormulario, Etiqueta, Seccion } from './ui'
import { refrescarDatos, useDato } from './useDato'
import { useEnvio } from './useEnvio'

const palabras = (nombre: string) => simplificar(nombre).split(/\s+/).filter(Boolean)

// A quién se parece de la lista. "exacta" si es el mismo nombre; si no, basta con que
// uno contenga todas las palabras del otro ("Ana Pérez" y "Ana Sofía Pérez").
function buscarEnLista(nombre: string, lista: EstadoGraduado[]) {
  const buscadas = palabras(nombre)
  const exacta = lista.find((g) => palabras(g.identificador).join(' ') === buscadas.join(' '))
  if (exacta) return { graduado: exacta, exacta: true }

  const parecidas = lista.filter((g) => {
    const suyas = palabras(g.identificador)
    const [corta, larga] = suyas.length < buscadas.length ? [suyas, buscadas] : [buscadas, suyas]
    return corta.length >= 2 && corta.every((p) => larga.includes(p))
  })
  return parecidas.length === 1 ? { graduado: parecidas[0], exacta: false } : null
}

// Cuentas creadas con el enlace del grupo. Si no hay ninguna, la sección no aparece.
export default function Solicitudes() {
  const solicitudes = useDato<Solicitud[]>('/api/Solicitudes')
  const estado = useDato<EstadoGraduado[]>('/api/Graduados/estado')
  const [abierta, setAbierta] = useState<number | null>(null)
  const [aprobando, setAprobando] = useState(false)

  const lista = solicitudes.dato ?? []
  const graduados = estado.dato ?? []
  const actual = lista.find((s) => s.id === abierta)
  if (lista.length === 0) return null

  // Para aprobar juntas: nombre idéntico, persona sin cuenta y una sola solicitud
  const veces = new Map<number, number>()
  const conCoincidencia = lista.map((s) => {
    const encontrado = buscarEnLista(s.nombre, graduados)
    if (encontrado) {
      veces.set(encontrado.graduado.id, (veces.get(encontrado.graduado.id) ?? 0) + 1)
    }
    return { solicitud: s, encontrado }
  })
  const repetida = (id?: number) => id !== undefined && (veces.get(id) ?? 0) > 1
  const seguras = conCoincidencia.filter(
    ({ encontrado: e }) => e?.exacta && !e.graduado.registrado && !repetida(e.graduado.id),
  )

  async function aprobarJuntas() {
    const seguro = await confirmar({
      titulo: `Aprobar ${seguras.length} cuentas`,
      texto: `Que el nombre coincida no prueba que sea esa persona. Revisa que los correos sean suyos: ${seguras
        .map(({ solicitud: s }) => `${s.nombre} (${s.email})`)
        .join(', ')}.`,
      accion: 'Ya los revisé, aprobar',
    })
    if (!seguro) return

    setAprobando(true)
    let listas = 0
    let fallo = ''
    for (const { solicitud, encontrado } of seguras) {
      try {
        await enviar('PUT', `/api/Solicitudes/${solicitud.id}/aprobar`, {
          graduadoId: encontrado!.graduado.id,
        })
        listas += 1
      } catch (err) {
        fallo = textoDeError(err)
      }
    }
    setAprobando(false)
    if (fallo) avisar(`Se aprobaron ${listas} de ${seguras.length}. ${fallo}`, 'error')
    else avisar(`Se aprobaron ${listas} cuentas.`)
    refrescarDatos()
  }

  return (
    <Seccion
      titulo={`Cuentas por aprobar (${lista.length})`}
      accion={
        seguras.length > 1 && (
          <button
            type="button"
            className="secundario"
            onClick={() => void aprobarJuntas()}
            disabled={aprobando}
          >
            {aprobando ? 'Aprobando…' : `Aprobar las ${seguras.length} que coinciden`}
          </button>
        )
      }
    >
      <ul className="tareas">
        {conCoincidencia.map(({ solicitud: s, encontrado }) => (
          <li key={s.id}>
            <button type="button" onClick={() => setAbierta(s.id)}>
              <span className="revisar-datos">
                <strong>{s.nombre}</strong>
                <small>
                  {s.matricula}, {s.email}
                </small>
              </span>
              {!encontrado && <Etiqueta tono="oro">No está en la lista</Etiqueta>}
              {encontrado?.graduado.registrado && <Etiqueta tono="rojo">Ya tiene cuenta</Etiqueta>}
              {!encontrado?.graduado.registrado && repetida(encontrado?.graduado.id) && (
                <Etiqueta tono="rojo">Repetida</Etiqueta>
              )}
              <IconoFlecha />
            </button>
          </li>
        ))}
      </ul>
      {actual && (
        <Revisar
          key={actual.id}
          solicitud={actual}
          graduados={graduados}
          repetida={repetida(buscarEnLista(actual.nombre, graduados)?.graduado.id)}
          onCerrar={() => setAbierta(null)}
        />
      )}
    </Seccion>
  )
}

type RevisarProps = {
  solicitud: Solicitud
  graduados: EstadoGraduado[]
  repetida: boolean
  onCerrar: () => void
}

function Revisar({ solicitud: s, graduados, repetida, onCerrar }: RevisarProps) {
  const parecido = buscarEnLista(s.nombre, graduados)?.graduado
  const [id, setId] = useState(parecido && !parecido.registrado ? String(parecido.id) : '')
  const envio = useEnvio()
  const libres = graduados.filter((g) => !g.registrado).sort(porNombre)

  function aprobar() {
    if (!id) return envio.setError('Elige quién es de la lista.')
    void envio.guardar(async () => {
      await enviar('PUT', `/api/Solicitudes/${s.id}/aprobar`, { graduadoId: Number(id) })
      avisar(`Cuenta de ${s.nombre} aprobada. Avísale que ya puede entrar.`)
      refrescarDatos()
      onCerrar()
    })
  }

  async function rechazar() {
    const seguro = await confirmar({
      titulo: `Rechazar a ${s.nombre}`,
      texto: `Se borra su solicitud y no podrá entrar con ${s.email}. Si fue un error, puede volver a registrarse.`,
      accion: 'Sí, rechazar',
      peligro: true,
    })
    if (!seguro) return
    void envio.guardar(async () => {
      await enviar('DELETE', `/api/Solicitudes/${s.id}`)
      avisar('Solicitud rechazada.')
      refrescarDatos()
      onCerrar()
    })
  }

  return (
    <Dialogo titulo={s.nombre} onCerrar={onCerrar} bloqueado={envio.enviando}>
      <dl className="ficha">
        <div>
          <dt>Matrícula</dt>
          <dd>{s.matricula}</dd>
        </div>
        <div>
          <dt>Correo</dt>
          <dd>{s.email}</dd>
        </div>
        <div>
          <dt>Enviada</dt>
          <dd>{fechaHora(s.fecha)}</dd>
        </div>
      </dl>

      {parecido?.registrado && (
        <p className="error">
          {parecido.identificador} ya tiene una cuenta. Pregúntale si esta también es suya antes de
          hacer algo.
        </p>
      )}
      {repetida && !parecido?.registrado && (
        <p className="error">
          Hay más de una solicitud con este nombre. Averigua cuál es la buena.
        </p>
      )}

      <Campo
        etiqueta="¿Quién es de la lista?"
        ayuda={
          libres.length === 0
            ? 'Todas las personas de la lista ya tienen cuenta.'
            : 'Va a ver el avance y los pagos de quien elijas. Si no aparece, primero hay que agregarla en Graduados.'
        }
      >
        <select value={id} onChange={(e) => setId(e.target.value)}>
          <option value="">Elige a una persona</option>
          {libres.map((g) => (
            <option key={g.id} value={g.id}>
              {g.identificador}
            </option>
          ))}
        </select>
      </Campo>

      <ErrorFormulario>{envio.error}</ErrorFormulario>
      <div className="dialogo-acciones">
        <button
          type="button"
          className="secundario"
          onClick={() => void rechazar()}
          disabled={envio.enviando}
        >
          Rechazar
        </button>
        <button type="button" onClick={aprobar} disabled={envio.enviando}>
          {envio.enviando ? 'Guardando…' : 'Aprobar cuenta'}
        </button>
      </div>
    </Dialogo>
  )
}
