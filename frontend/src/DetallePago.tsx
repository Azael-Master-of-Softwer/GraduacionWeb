import { useState } from 'react'
import type { FormEvent } from 'react'
import { enviar, textoDeError } from './api'
import { avisar, confirmar } from './avisar'
import Comprobante from './Comprobante'
import EstadoPago from './EstadoPago'
import { dinero, dineroCorto, enTexto, fechaHora, fechaLocal } from './formato'
import type { Pago, PagoPropio } from './tipos'
import { Campo, Dialogo, ErrorFormulario } from './ui'
import { refrescarDatos } from './useDato'
import { useEnvio } from './useEnvio'

type Props = {
  pago: PagoPropio & Partial<Pago> // el alumno recibe menos datos que el comité
  puedeRevisar?: boolean
  puedeCancelar?: boolean
  onCerrar: () => void
}

const MOTIVOS = ['El depósito no aparece en el banco', 'El monto no coincide', 'La foto no se lee']

export default function DetallePago({ pago: p, puedeRevisar, puedeCancelar, onCerrar }: Props) {
  const [rechazando, setRechazando] = useState(false)
  const envio = useEnvio()
  const porRevisar = puedeRevisar && p.estado === 'EN_REVISION'
  const datos: [string, string | null | undefined][] = [
    ['Concepto', p.concepto],
    ['Fecha', fechaLocal(p.fecha)],
    ['Forma de pago', p.metodo && enTexto(p.metodo)],
    ['Folio', p.folio],
    [p.tieneComprobante ? 'Lo envió' : 'Lo registró', p.registradoPor],
    [
      p.estado === 'CONFIRMADO'
        ? 'Lo aprobó'
        : p.estado === 'CANCELADO'
          ? 'Lo canceló'
          : 'Lo rechazó',
      p.revisadoPor && `${p.revisadoPor}${p.revisadoEn ? `, ${fechaHora(p.revisadoEn)}` : ''}`,
    ],
  ]

  function aprobar() {
    void envio.guardar(async () => {
      await enviar('PUT', `/api/Pagos/${p.id}/aprobar`)
      avisar(`Pago de ${p.identificador} aprobado.`)
      refrescarDatos()
      onCerrar()
    })
  }

  async function cancelar() {
    const seguro = await confirmar({
      titulo: 'Cancelar este pago',
      texto: `El pago de ${dineroCorto(p.monto)} de ${p.identificador} (${p.concepto}) deja de contar en su avance. Queda en la lista como cancelado y no se puede reactivar.`,
      accion: 'Sí, cancelar pago',
      peligro: true,
    })
    if (!seguro) return
    try {
      await enviar('PUT', `/api/Pagos/${p.id}/cancelar`)
      avisar('Pago cancelado.')
      refrescarDatos()
      onCerrar()
    } catch (err) {
      avisar(textoDeError(err), 'error')
    }
  }

  return (
    <Dialogo
      titulo={p.identificador ?? 'Mi pago'}
      onCerrar={onCerrar}
      bloqueado={envio.enviando}
      ancho={p.tieneComprobante}
    >
      <div className={p.tieneComprobante ? 'pago-con-foto' : 'pago-datos'}>
        {p.tieneComprobante && <Comprobante pagoId={p.id} />}

        <div className="pago-datos">
          <p className="pago-monto">
            <strong className="cifra">{dinero(p.monto)}</strong>
            <EstadoPago estado={p.estado} />
          </p>
          <dl className="ficha">
            {datos.map(
              ([nombre, valor]) =>
                valor && (
                  <div key={nombre}>
                    <dt>{nombre}</dt>
                    <dd>{valor}</dd>
                  </div>
                ),
            )}
          </dl>
          {p.motivoRechazo && (
            <p className="error">
              <strong>Motivo:</strong> {p.motivoRechazo}
            </p>
          )}
          {p.folioRepetido && (
            <p className="error">
              Hay otro pago con este mismo folio. Revisa que no sea el mismo depósito dos veces.
            </p>
          )}

          {porRevisar && p.esPropio && (
            <p className="nota">Es tu propio pago. Le toca revisarlo a otra persona del comité.</p>
          )}
          {porRevisar && !p.esPropio && !rechazando && (
            <>
              <p className="nota">
                Antes de aprobar, confirma en la app del banco que el dinero llegó. Una foto se
                puede editar. Si tienes duda, consulta la transferencia en{' '}
                <a href="https://www.banxico.org.mx/cep/" target="_blank" rel="noreferrer">
                  Banxico
                </a>
                .
              </p>
              <ErrorFormulario>{envio.error}</ErrorFormulario>
              <div className="dialogo-acciones">
                <button
                  type="button"
                  className="secundario"
                  onClick={() => setRechazando(true)}
                  disabled={envio.enviando}
                >
                  Rechazar
                </button>
                <button type="button" onClick={aprobar} disabled={envio.enviando}>
                  {envio.enviando ? 'Guardando…' : 'El dinero llegó, aprobar'}
                </button>
              </div>
            </>
          )}
          {porRevisar && rechazando && (
            <Rechazar pago={p} onVolver={() => setRechazando(false)} onListo={onCerrar} />
          )}

          {puedeCancelar && p.estado === 'CONFIRMADO' && (
            <div className="dialogo-acciones">
              <button type="button" className="enlace peligro" onClick={() => void cancelar()}>
                Cancelar este pago
              </button>
            </div>
          )}
        </div>
      </div>
    </Dialogo>
  )
}

type RechazarProps = { pago: Props['pago']; onVolver: () => void; onListo: () => void }

function Rechazar({ pago, onVolver, onListo }: RechazarProps) {
  const [motivo, setMotivo] = useState('')
  const envio = useEnvio()

  function rechazar(e: FormEvent) {
    e.preventDefault()
    if (motivo.trim().length < 3)
      return envio.setError('Escribe el motivo, para que sepa qué corregir.')
    void envio.guardar(async () => {
      await enviar('PUT', `/api/Pagos/${pago.id}/rechazar`, { motivo: motivo.trim() })
      avisar(`Pago de ${pago.identificador} rechazado.`)
      refrescarDatos()
      onListo()
    })
  }

  return (
    <form noValidate onSubmit={rechazar}>
      <Campo etiqueta="¿Por qué se rechaza?" ayuda="Lo va a leer quien mandó el comprobante.">
        <textarea
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          maxLength={300}
          rows={2}
        />
      </Campo>
      <div className="filtro">
        {MOTIVOS.map((m) => (
          <button key={m} type="button" onClick={() => setMotivo(`${m}.`)}>
            {m}
          </button>
        ))}
      </div>
      <ErrorFormulario>{envio.error}</ErrorFormulario>
      <div className="dialogo-acciones">
        <button type="button" className="secundario" onClick={onVolver} disabled={envio.enviando}>
          Volver
        </button>
        <button type="submit" className="peligro" disabled={envio.enviando}>
          {envio.enviando ? 'Guardando…' : 'Rechazar pago'}
        </button>
      </div>
    </form>
  )
}
