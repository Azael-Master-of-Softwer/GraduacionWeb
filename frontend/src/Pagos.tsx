import { useState } from 'react'
import { enviar, textoDeError } from './api'
import { avisar, confirmar } from './avisar'
import { descargarCsv } from './exportar'
import { dineroCorto, enTexto, hoyISO, plural } from './formato'
import RegistrarPago from './RegistrarPago'
import TablaPagos from './TablaPagos'
import type { Pago } from './tipos'
import { Seccion } from './ui'
import { refrescarDatos, useDato } from './useDato'

async function cancelar(p: Pago) {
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
  } catch (err) {
    avisar(textoDeError(err), 'error')
  }
}

function descargar(pagos: Pago[]) {
  descargarCsv(`pagos-${hoyISO()}.csv`, [
    ['Fecha', 'Nombre', 'Concepto', 'Monto', 'Estado'],
    ...pagos.map((p) => [
      new Date(p.fecha).toLocaleDateString('en-CA'),
      p.identificador,
      p.concepto,
      String(p.monto),
      enTexto(p.estado),
    ]),
  ])
}

export default function Pagos() {
  const pagos = useDato<Pago[]>('/api/Pagos')
  const [registrando, setRegistrando] = useState(false)

  const confirmados = (pagos.dato ?? []).filter((p) => p.estado === 'CONFIRMADO')
  const total = confirmados.reduce((suma, p) => suma + p.monto, 0)

  return (
    <Seccion
      titulo="Pagos registrados"
      accion={
        <button type="button" onClick={() => setRegistrando(true)}>
          Registrar pago
        </button>
      }
    >
      {confirmados.length > 0 && (
        <p>
          <strong className="cifra">{dineroCorto(total)}</strong>
          <span className="suave"> en {plural(confirmados.length, 'pago', 'pagos')}</span>
        </p>
      )}
      <TablaPagos
        fuente={pagos}
        extra={
          <button type="button" className="secundario" onClick={() => descargar(pagos.dato ?? [])}>
            Descargar para Excel
          </button>
        }
        accion={(p) =>
          p.estado === 'CONFIRMADO' && (
            <button
              type="button"
              className="enlace peligro"
              onClick={() => void cancelar(p)}
              aria-label={`Cancelar pago de ${p.identificador}`}
            >
              Cancelar
            </button>
          )
        }
      />
      {registrando && <RegistrarPago onCerrar={() => setRegistrando(false)} />}
    </Seccion>
  )
}
