import { useState } from 'react'
import type { FormEvent } from 'react'
import { enviar } from './api'
import CargaMasiva from './CargaMasiva'
import Cordon from './Cordon'
import { copiar, descargarCsv, mandar, mensajeDeCodigo, puedeCompartir } from './exportar'
import {
  dinero,
  dineroCorto,
  hoyISO,
  leerMonto,
  porcentaje,
  porNombre,
  restante,
  simplificar,
} from './formato'
import GraduadoDetalle from './GraduadoDetalle'
import { IconoFlecha } from './iconos'
import type { EstadoGraduado, General, Graduado } from './tipos'
import {
  Atrasado,
  Buscador,
  Campo,
  CampoMonto,
  Carga,
  Dialogo,
  ErrorFormulario,
  Etiqueta,
  Filtro,
  Seccion,
  Vacio,
} from './ui'
import { refrescarDatos, useDato } from './useDato'
import { useEnvio } from './useEnvio'

type Grupo = 'todos' | 'sinCuenta' | 'sinPagos' | 'completos'
type Ventana = 'nuevo' | 'varios' | null

const enGrupo: Record<Grupo, (g: EstadoGraduado) => boolean> = {
  todos: () => true,
  sinCuenta: (g) => !g.registrado,
  sinPagos: (g) => g.pagado <= 0,
  completos: (g) => g.pagado >= g.total,
}

export default function Graduados() {
  const estado = useDato<EstadoGraduado[]>('/api/Graduados/estado')
  const codigos = useDato<Graduado[]>('/api/Graduados')
  const [buscar, setBuscar] = useState('')
  const [grupo, setGrupo] = useState<Grupo>('todos')
  const [ventana, setVentana] = useState<Ventana>(null)
  const [abierto, setAbierto] = useState<number | null>(null)

  const pendientes = (codigos.dato ?? []).filter((g) => !g.applicationUserId).sort(porNombre)
  const detalle = (codigos.dato ?? []).find((g) => g.id === abierto)
  const avance = (estado.dato ?? []).find((g) => g.id === abierto)

  function descargar(lista: EstadoGraduado[]) {
    const codigo = new Map(pendientes.map((g) => [g.id, g.codigoRegistro]))
    descargarCsv(`graduados-${hoyISO()}.csv`, [
      ['Nombre', 'Meta', 'Pagado', 'Falta', 'Cuenta', 'Código'],
      ...[...lista]
        .sort(porNombre)
        .map((g) => [
          g.identificador,
          String(g.total),
          String(g.pagado),
          String(restante(g.total, g.pagado)),
          g.registrado ? 'Creada' : 'Sin crear',
          codigo.get(g.id) ?? '',
        ]),
    ])
  }

  // El detalle y el archivo necesitan los códigos: si no llegan, se avisa
  const sinCodigos = codigos.dato === null

  const agregar = (
    <button type="button" onClick={() => setVentana('nuevo')}>
      Agregar persona
    </button>
  )

  return (
    <Seccion titulo="Lista" accion={agregar}>
      <Carga fuente={estado} lineas={6}>
        {(todos) => {
          if (todos.length === 0) {
            return (
              <Vacio
                accion={
                  <button type="button" className="secundario" onClick={() => setVentana('varios')}>
                    Pegar una lista completa
                  </button>
                }
              >
                Aún no hay nadie en la lista. Agrega a cada persona y se genera su código para que
                cree su cuenta.
              </Vacio>
            )
          }

          const lista = todos
            .filter(enGrupo[grupo])
            .filter((g) => simplificar(g.identificador).includes(simplificar(buscar)))
            .sort(porNombre)
          const contar = (g: Grupo) => todos.filter(enGrupo[g]).length

          return (
            <>
              {sinCodigos && codigos.error && <Atrasado reintentar={codigos.reintentar} />}
              <div className="herramientas">
                <Buscador valor={buscar} onCambiar={setBuscar} que="nombre" />
                <Filtro
                  nombre="Mostrar"
                  activo={grupo}
                  onElegir={setGrupo}
                  opciones={[
                    { id: 'todos', texto: 'Todos', cuantos: todos.length },
                    { id: 'sinCuenta', texto: 'Sin cuenta', cuantos: contar('sinCuenta') },
                    { id: 'sinPagos', texto: 'Sin pagos', cuantos: contar('sinPagos') },
                    { id: 'completos', texto: 'Completos', cuantos: contar('completos') },
                  ]}
                />
              </div>

              {lista.length === 0 ? (
                <Vacio>Nadie coincide con esa búsqueda.</Vacio>
              ) : (
                <table className="con-detalle">
                  <thead>
                    <tr>
                      <th>Nombre</th>
                      <th>Avance</th>
                      <th className="monto">Pagado</th>
                      <th className="monto">Falta</th>
                      <th className="celda-accion">
                        <span className="oculto">Abrir</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {lista.map((g) => {
                      const falta = restante(g.total, g.pagado)
                      return (
                        <tr key={g.id} onClick={() => setAbierto(g.id)}>
                          <td>
                            <button type="button" className="abrir">
                              {g.identificador}
                            </button>
                            {!g.registrado && <Etiqueta>Sin cuenta</Etiqueta>}
                            <small className="solo-cel">
                              {falta > 0 ? `Le faltan ${dineroCorto(falta)}` : 'Meta cubierta'}
                            </small>
                          </td>
                          <td className="no-cel celda-avance">
                            <Cordon
                              fino
                              valor={porcentaje(g.pagado, g.total)}
                              nombre={`Avance de ${g.identificador}`}
                            />
                          </td>
                          <td className="monto">{dinero(g.pagado)}</td>
                          <td className="monto no-cel">{dinero(falta)}</td>
                          <td className="celda-accion flecha">
                            <IconoFlecha />
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )}

              <div className="acciones">
                <button type="button" className="secundario" onClick={() => setVentana('varios')}>
                  Agregar varios a la vez
                </button>
                {pendientes.length > 0 && (
                  <button
                    type="button"
                    className="secundario"
                    onClick={() =>
                      void copiar(
                        pendientes.map((g) => `${g.identificador}: ${g.codigoRegistro}`).join('\n'),
                        'Códigos copiados. Manda a cada quien solo el suyo.',
                      )
                    }
                  >
                    Copiar códigos sin usar ({pendientes.length})
                  </button>
                )}
                <button
                  type="button"
                  className="secundario"
                  onClick={() => descargar(todos)}
                  disabled={sinCodigos}
                >
                  Descargar para Excel
                </button>
              </div>
            </>
          )
        }}
      </Carga>

      {ventana === 'nuevo' && <NuevoGraduado onCerrar={() => setVentana(null)} />}
      {ventana === 'varios' && <CargaMasiva onCerrar={() => setVentana(null)} />}
      {detalle && avance && (
        <GraduadoDetalle graduado={detalle} avance={avance} onCerrar={() => setAbierto(null)} />
      )}
    </Seccion>
  )
}

function NuevoGraduado({ onCerrar }: { onCerrar: () => void }) {
  const general = useDato<General>('/api/Configuracion/general')
  const meta = general.dato?.metaPorAlumno ?? null
  const [nombre, setNombre] = useState('')
  const [total, setTotal] = useState('')
  const [creado, setCreado] = useState<Graduado | null>(null)
  const envio = useEnvio()

  function crear(e: FormEvent) {
    e.preventDefault()
    const cantidad = total.trim() === '' ? null : leerMonto(total)
    if (!nombre.trim()) return envio.setError('Escribe el nombre.')
    if (total.trim() !== '' && cantidad === null) {
      return envio.setError('Escribe una meta válida, por ejemplo 3000.')
    }
    if (cantidad === null && meta === null) {
      return envio.setError('Escribe su meta, o define una para todos en Ajustes.')
    }

    void envio.guardar(async () => {
      const nuevo = await enviar<Graduado>('POST', '/api/Graduados', {
        identificador: nombre.trim(),
        ...(cantidad !== null ? { totalGraduacion: cantidad } : {}),
      })
      setCreado(nuevo)
      refrescarDatos()
    })
  }

  if (creado) {
    return (
      <Dialogo titulo={`${creado.identificador} ya está en la lista`} onCerrar={onCerrar}>
        <p>Mándale su código para que cree su cuenta. Es personal y funciona una sola vez.</p>
        <p className="codigo">{creado.codigoRegistro}</p>
        <div className="dialogo-acciones">
          <button
            type="button"
            className="secundario"
            onClick={() => {
              setCreado(null)
              setNombre('')
              setTotal('')
            }}
          >
            Agregar otra persona
          </button>
          <button
            type="button"
            onClick={() =>
              void mandar(mensajeDeCodigo(creado.identificador, creado.codigoRegistro))
            }
          >
            {puedeCompartir ? 'Enviar código' : 'Copiar mensaje'}
          </button>
        </div>
      </Dialogo>
    )
  }

  return (
    <Dialogo titulo="Agregar persona" onCerrar={onCerrar} bloqueado={envio.enviando}>
      <form noValidate onSubmit={crear}>
        <Campo etiqueta="Nombre" ayuda="Así aparece en las listas de pagos.">
          <input
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            maxLength={50}
            placeholder="Ana Pérez"
            autoComplete="off"
          />
        </Campo>
        <Campo
          etiqueta={meta === null ? 'Meta' : 'Meta (opcional)'}
          ayuda={
            meta === null
              ? 'Cuánto debe aportar en total.'
              : `Si la dejas vacía se usa la de todos: ${dineroCorto(meta)}.`
          }
        >
          <CampoMonto
            valor={total}
            onCambiar={setTotal}
            ejemplo={meta === null ? '3000' : String(meta)}
          />
        </Campo>
        <ErrorFormulario>{envio.error}</ErrorFormulario>
        <div className="dialogo-acciones">
          <button type="button" className="secundario" onClick={onCerrar} disabled={envio.enviando}>
            Cancelar
          </button>
          <button type="submit" disabled={envio.enviando}>
            {envio.enviando ? 'Guardando…' : 'Agregar persona'}
          </button>
        </div>
      </form>
    </Dialogo>
  )
}
