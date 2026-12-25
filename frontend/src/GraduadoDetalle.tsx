import { useState } from 'react'
import type { FormEvent } from 'react'
import { enviar, textoDeError } from './api'
import { avisar, confirmar } from './avisar'
import Cordon from './Cordon'
import EstadoPago from './EstadoPago'
import { mandar, mensajeDeCodigo, puedeCompartir } from './exportar'
import { dinero, dineroCorto, fechaLocal, leerMonto, porcentaje, restante } from './formato'
import RegistrarPago from './RegistrarPago'
import type { EstadoGraduado, Graduado, Pago } from './tipos'
import { Campo, CampoMonto, Carga, Dialogo, ErrorFormulario, Vacio } from './ui'
import { refrescarDatos, useDato } from './useDato'
import { useEnvio } from './useEnvio'

type Props = { graduado: Graduado; avance: EstadoGraduado; onCerrar: () => void }

export default function GraduadoDetalle({ graduado: g, avance, onCerrar }: Props) {
  const pagos = useDato<Pago[]>('/api/Pagos')
  const [modo, setModo] = useState<'ver' | 'editar' | 'pago'>('ver')
  const falta = restante(avance.total, avance.pagado)

  async function eliminar() {
    const seguro = await confirmar({
      titulo: `Eliminar a ${g.identificador}`,
      texto: 'Se quita de la lista y su código deja de funcionar. No se puede deshacer.',
      accion: 'Sí, eliminar',
      peligro: true,
    })
    if (!seguro) return
    try {
      await enviar('DELETE', `/api/Graduados/${g.id}`)
      avisar(`${g.identificador} ya no está en la lista.`)
      refrescarDatos()
      onCerrar()
    } catch (err) {
      avisar(textoDeError(err), 'error')
    }
  }

  if (modo === 'pago') return <RegistrarPago graduadoId={g.id} onCerrar={() => setModo('ver')} />
  if (modo === 'editar') return <Editar graduado={g} onCerrar={() => setModo('ver')} />

  return (
    <Dialogo titulo={g.identificador} onCerrar={onCerrar}>
      <div className="generacion">
        <p>
          <strong className="cifra">{dineroCorto(avance.pagado)}</strong>
          <span className="suave"> de {dineroCorto(avance.total)}</span>
        </p>
        <Cordon
          fino
          valor={porcentaje(avance.pagado, avance.total)}
          nombre={`Avance de ${g.identificador}`}
        />
        <p className="suave">
          {falta > 0 ? `Le faltan ${dineroCorto(falta)}.` : 'Ya cubrió su meta.'}
        </p>
      </div>

      {!avance.registrado && (
        <div className="nota codigo-caja">
          <p>Todavía no crea su cuenta. Su código es:</p>
          <p className="codigo">{g.codigoRegistro}</p>
          <button
            type="button"
            className="secundario"
            onClick={() => void mandar(mensajeDeCodigo(g.identificador, g.codigoRegistro))}
          >
            {puedeCompartir ? 'Enviar código' : 'Copiar mensaje con el código'}
          </button>
        </div>
      )}

      <h3>Sus pagos</h3>
      <Carga fuente={pagos}>
        {(todos) => {
          const suyos = todos.filter((p) => p.graduadoId === g.id)
          if (suyos.length === 0) return <Vacio>Aún no tiene pagos.</Vacio>
          return (
            <ul className="renglones">
              {suyos.map((p) => (
                <li
                  key={p.id}
                  className={
                    p.estado === 'CANCELADO' || p.estado === 'RECHAZADO' ? 'cancelado' : ''
                  }
                >
                  <span>
                    {p.concepto}
                    <small>{fechaLocal(p.fecha)}</small>
                  </span>
                  <EstadoPago estado={p.estado} />
                  <span className="monto">{dinero(p.monto)}</span>
                </li>
              ))}
            </ul>
          )
        }}
      </Carga>

      <div className="dialogo-acciones">
        {!avance.registrado && avance.pagado <= 0 && (
          <button type="button" className="enlace peligro" onClick={() => void eliminar()}>
            Eliminar
          </button>
        )}
        <button type="button" className="secundario" onClick={() => setModo('editar')}>
          Editar
        </button>
        {falta > 0 && (
          <button type="button" onClick={() => setModo('pago')}>
            Registrar pago
          </button>
        )}
      </div>
    </Dialogo>
  )
}

function Editar({ graduado: g, onCerrar }: { graduado: Graduado; onCerrar: () => void }) {
  const [nombre, setNombre] = useState(g.identificador)
  const [total, setTotal] = useState(String(g.totalGraduacion))
  const envio = useEnvio()

  function guardar(e: FormEvent) {
    e.preventDefault()
    const cantidad = leerMonto(total)
    if (!nombre.trim()) return envio.setError('Escribe el nombre.')
    if (cantidad === null) return envio.setError('Escribe una meta válida, por ejemplo 3000.')

    void envio.guardar(async () => {
      await enviar('PUT', `/api/Graduados/${g.id}`, {
        identificador: nombre.trim(),
        totalGraduacion: cantidad,
      })
      avisar('Cambios guardados.')
      refrescarDatos()
      onCerrar()
    })
  }

  return (
    <Dialogo titulo={`Editar a ${g.identificador}`} onCerrar={onCerrar} bloqueado={envio.enviando}>
      <form noValidate onSubmit={guardar}>
        <Campo etiqueta="Nombre">
          <input
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            maxLength={50}
            autoComplete="off"
          />
        </Campo>
        <Campo
          etiqueta="Meta"
          ayuda="Solo cambia la de esta persona. La de todos se cambia en Ajustes."
        >
          <CampoMonto valor={total} onCambiar={setTotal} />
        </Campo>
        <ErrorFormulario>{envio.error}</ErrorFormulario>
        <div className="dialogo-acciones">
          <button type="button" className="secundario" onClick={onCerrar} disabled={envio.enviando}>
            Cancelar
          </button>
          <button type="submit" disabled={envio.enviando}>
            {envio.enviando ? 'Guardando…' : 'Guardar cambios'}
          </button>
        </div>
      </form>
    </Dialogo>
  )
}
