import { useState } from 'react'
import type { FormEvent } from 'react'
import { enviar, textoDeError } from './api'
import AvanceGeneracion from './AvanceGeneracion'
import { avisar, confirmar } from './avisar'
import {
  EstadoDeCuenta,
  GananciaPorActividad,
  ListaActividades,
  OrigenDelDinero,
} from './FinanzasVista'
import { alMediodia, dineroCorto, FECHA_MALA, fechaMala, hoyISO, leerMonto } from './formato'
import Movimientos from './Movimientos'
import type { Actividad, General, Movimiento, ResumenFinanzas } from './tipos'
import {
  Campo,
  CampoFecha,
  CampoMonto,
  Carga,
  Dialogo,
  ErrorFormulario,
  Filtro,
  Seccion,
} from './ui'
import { refrescarDatos, useDato } from './useDato'
import { useEnvio } from './useEnvio'

// Pide confirmación, manda el cambio y avisa cómo salió
async function eliminar(ruta: string, titulo: string, texto: string, listo: string) {
  if (!(await confirmar({ titulo, texto, accion: 'Sí, eliminar', peligro: true }))) return
  try {
    await enviar('DELETE', ruta)
    avisar(listo)
    refrescarDatos()
  } catch (err) {
    avisar(textoDeError(err), 'error')
  }
}

async function alternar(a: Actividad) {
  const terminada = a.estado === 'ACTIVA'
  try {
    await enviar('PUT', `/api/Actividades/${a.id}`, {
      nombre: a.nombre,
      descripcion: a.descripcion,
      meta: a.meta,
      fecha: a.fecha,
      estado: terminada ? 'TERMINADA' : 'ACTIVA',
    })
    avisar(terminada ? 'Actividad terminada.' : 'Actividad reabierta.')
    refrescarDatos()
  } catch (err) {
    avisar(textoDeError(err), 'error')
  }
}

export default function FinanzasAdmin() {
  const resumen = useDato<ResumenFinanzas>('/api/Finanzas/resumen')
  const actividades = useDato<Actividad[]>('/api/Actividades')
  const general = useDato<General>('/api/Configuracion/general')
  const [movimiento, setMovimiento] = useState(false)
  const [actividad, setActividad] = useState<Actividad | 'nueva' | null>(null)

  const nueva = (
    <button type="button" className="secundario" onClick={() => setActividad('nueva')}>
      Nueva actividad
    </button>
  )

  return (
    <>
      <div className="dos">
        <Seccion
          titulo="Cómo va el dinero"
          accion={
            <button type="button" onClick={() => setMovimiento(true)}>
              Registrar gasto o ingreso
            </button>
          }
        >
          <Carga fuente={resumen}>{(r) => <EstadoDeCuenta resumen={r} />}</Carga>
        </Seccion>
        <Seccion titulo="De dónde viene">
          <Carga fuente={resumen}>{(r) => <OrigenDelDinero resumen={r} />}</Carga>
        </Seccion>
      </div>

      <div className="dos">
        <Seccion titulo="Actividades" accion={nueva}>
          <Carga fuente={actividades}>
            {(lista) => (
              <ListaActividades
                actividades={lista}
                acciones={(a) => (
                  <>
                    <button type="button" className="enlace" onClick={() => setActividad(a)}>
                      Editar
                    </button>
                    <button type="button" className="enlace" onClick={() => void alternar(a)}>
                      {a.estado === 'ACTIVA' ? 'Marcar terminada' : 'Reabrir'}
                    </button>
                    {a.ingresos === 0 && a.egresos === 0 && (
                      <button
                        type="button"
                        className="enlace peligro"
                        onClick={() =>
                          void eliminar(
                            `/api/Actividades/${a.id}`,
                            'Eliminar esta actividad',
                            `"${a.nombre}" se quita de la lista. No se puede deshacer.`,
                            'Actividad eliminada.',
                          )
                        }
                      >
                        Eliminar
                      </button>
                    )}
                  </>
                )}
              />
            )}
          </Carga>
        </Seccion>
        <div className="pila">
          <Seccion titulo="Cuánto dejó cada actividad">
            <Carga fuente={actividades}>{(a) => <GananciaPorActividad actividades={a} />}</Carga>
          </Seccion>
          <Seccion titulo="Meta de aportaciones">
            <Carga fuente={general}>{(g) => <AvanceGeneracion general={g} />}</Carga>
          </Seccion>
        </div>
      </div>

      <Movimientos
        accion={(m: Movimiento) => (
          <button
            type="button"
            className="enlace peligro"
            aria-label={`Eliminar ${m.concepto}`}
            onClick={() =>
              void eliminar(
                `/api/Movimientos/${m.id}`,
                'Eliminar este movimiento',
                `"${m.concepto}" por ${dineroCorto(m.monto)} deja de contar en las finanzas. No se puede deshacer.`,
                'Movimiento eliminado.',
              )
            }
          >
            Eliminar
          </button>
        )}
      />

      {movimiento && (
        <NuevoMovimiento
          actividades={actividades.dato ?? []}
          onCerrar={() => setMovimiento(false)}
        />
      )}
      {actividad && (
        <FormularioActividad
          actividad={actividad === 'nueva' ? null : actividad}
          onCerrar={() => setActividad(null)}
        />
      )}
    </>
  )
}

type NuevoProps = { actividades: Actividad[]; onCerrar: () => void }

function NuevoMovimiento({ actividades, onCerrar }: NuevoProps) {
  const [tipo, setTipo] = useState<'EGRESO' | 'INGRESO'>('EGRESO')
  const [monto, setMonto] = useState('')
  const [fecha, setFecha] = useState(hoyISO)
  const [concepto, setConcepto] = useState('')
  const [actividadId, setActividadId] = useState('')
  const envio = useEnvio()

  function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (fechaMala(e.currentTarget)) return envio.setError(FECHA_MALA)
    const cantidad = leerMonto(monto)
    if (cantidad === null)
      return envio.setError('Escribe un monto válido, por ejemplo 500 o 99.50.')
    if (concepto.trim().length < 3)
      return envio.setError('Escribe el concepto, con al menos 3 letras.')
    if (!fecha) return envio.setError('Elige la fecha.')

    void envio.guardar(async () => {
      await enviar('POST', '/api/Movimientos', {
        tipo,
        monto: cantidad,
        fecha: alMediodia(fecha),
        concepto: concepto.trim(),
        actividadId: actividadId ? Number(actividadId) : null,
      })
      avisar(`${tipo === 'EGRESO' ? 'Gasto' : 'Ingreso'} de ${dineroCorto(cantidad)} registrado.`)
      refrescarDatos()
      onCerrar()
    })
  }

  return (
    <Dialogo titulo="Registrar gasto o ingreso" onCerrar={onCerrar} bloqueado={envio.enviando}>
      <form noValidate onSubmit={guardar}>
        <div className="campo">
          <Filtro
            nombre="Tipo de movimiento"
            activo={tipo}
            onElegir={setTipo}
            opciones={[
              { id: 'EGRESO', texto: 'Gasto' },
              { id: 'INGRESO', texto: 'Ingreso de actividad' },
            ]}
          />
          <span className="campo-ayuda">Las aportaciones de cada persona van en Pagos.</span>
        </div>
        <Campo etiqueta="Concepto">
          <input
            value={concepto}
            onChange={(e) => setConcepto(e.target.value)}
            maxLength={200}
            placeholder={tipo === 'EGRESO' ? 'Anticipo del salón' : 'Venta de llaveros'}
            autoComplete="off"
          />
        </Campo>
        <div className="campos-juntos">
          <Campo etiqueta="Monto">
            <CampoMonto valor={monto} onCambiar={setMonto} ejemplo="500" />
          </Campo>
          <Campo etiqueta="Fecha">
            <CampoFecha valor={fecha} onCambiar={setFecha} />
          </Campo>
        </div>
        <Campo etiqueta="Actividad (opcional)">
          <select value={actividadId} onChange={(e) => setActividadId(e.target.value)}>
            <option value="">Ninguna, es general</option>
            {actividades.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nombre}
              </option>
            ))}
          </select>
        </Campo>
        <ErrorFormulario>{envio.error}</ErrorFormulario>
        <div className="dialogo-acciones">
          <button type="button" className="secundario" onClick={onCerrar} disabled={envio.enviando}>
            Cancelar
          </button>
          <button type="submit" disabled={envio.enviando}>
            {envio.enviando
              ? 'Guardando…'
              : tipo === 'EGRESO'
                ? 'Registrar gasto'
                : 'Registrar ingreso'}
          </button>
        </div>
      </form>
    </Dialogo>
  )
}

type ActividadProps = { actividad: Actividad | null; onCerrar: () => void }

function FormularioActividad({ actividad: a, onCerrar }: ActividadProps) {
  const [nombre, setNombre] = useState(a?.nombre ?? '')
  const [descripcion, setDescripcion] = useState(a?.descripcion ?? '')
  const [meta, setMeta] = useState(a?.meta ? String(a.meta) : '')
  const [fecha, setFecha] = useState(a?.fecha?.slice(0, 10) ?? '')
  const envio = useEnvio()

  function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (fechaMala(e.currentTarget)) return envio.setError(FECHA_MALA)
    const cantidad = meta.trim() === '' ? null : leerMonto(meta)
    if (nombre.trim().length < 3) return envio.setError('Escribe el nombre, con al menos 3 letras.')
    if (meta.trim() !== '' && cantidad === null) {
      return envio.setError('Escribe una meta válida, por ejemplo 5000.')
    }

    void envio.guardar(async () => {
      const datos = {
        nombre: nombre.trim(),
        descripcion: descripcion.trim(),
        meta: cantidad,
        fecha: fecha ? alMediodia(fecha) : null,
      }
      if (a) await enviar('PUT', `/api/Actividades/${a.id}`, { ...datos, estado: a.estado })
      else await enviar('POST', '/api/Actividades', datos)
      avisar(a ? 'Cambios guardados.' : 'Actividad creada.')
      refrescarDatos()
      onCerrar()
    })
  }

  return (
    <Dialogo
      titulo={a ? 'Editar actividad' : 'Nueva actividad'}
      onCerrar={onCerrar}
      bloqueado={envio.enviando}
    >
      <form noValidate onSubmit={guardar}>
        <Campo etiqueta="Nombre">
          <input
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            maxLength={100}
            placeholder="Venta de llaveros"
            autoComplete="off"
          />
        </Campo>
        <Campo etiqueta="Descripción (opcional)">
          <textarea
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            maxLength={500}
            rows={3}
          />
        </Campo>
        <div className="campos-juntos">
          <Campo etiqueta="Meta (opcional)" ayuda="Cuánto quieren que deje.">
            <CampoMonto valor={meta} onCambiar={setMeta} ejemplo="5000" />
          </Campo>
          <Campo etiqueta="Fecha (opcional)">
            <CampoFecha valor={fecha} onCambiar={setFecha} />
          </Campo>
        </div>
        <ErrorFormulario>{envio.error}</ErrorFormulario>
        <div className="dialogo-acciones">
          <button type="button" className="secundario" onClick={onCerrar} disabled={envio.enviando}>
            Cancelar
          </button>
          <button type="submit" disabled={envio.enviando}>
            {envio.enviando ? 'Guardando…' : a ? 'Guardar cambios' : 'Crear actividad'}
          </button>
        </div>
      </form>
    </Dialogo>
  )
}
