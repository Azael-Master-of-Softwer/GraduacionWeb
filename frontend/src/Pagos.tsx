import { useState } from 'react'
import { descargarCsv } from './exportar'
import { dineroCorto, enTexto, hoyISO, plural } from './formato'
import PorRevisar from './PorRevisar'
import RegistrarPago from './RegistrarPago'
import TablaPagos from './TablaPagos'
import type { Pago } from './tipos'
import { Seccion } from './ui'
import { useDato } from './useDato'

function descargar(pagos: Pago[]) {
  descargarCsv(`pagos-${hoyISO()}.csv`, [
    ['Fecha', 'Nombre', 'Concepto', 'Monto', 'Estado', 'Forma', 'Folio', 'Registró', 'Revisó'],
    ...pagos.map((p) => [
      new Date(p.fecha).toLocaleDateString('en-CA'),
      p.identificador,
      p.concepto,
      String(p.monto),
      enTexto(p.estado),
      p.metodo ? enTexto(p.metodo) : '',
      p.folio ?? '',
      p.registradoPor ?? '',
      p.revisadoPor ?? '',
    ]),
  ])
}

export default function Pagos() {
  const pagos = useDato<Pago[]>('/api/Pagos')
  const [registrando, setRegistrando] = useState(false)

  const confirmados = (pagos.dato ?? []).filter((p) => p.estado === 'CONFIRMADO')
  const total = confirmados.reduce((suma, p) => suma + p.monto, 0)

  return (
    <>
      <PorRevisar pagos={pagos.dato ?? []} />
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
            <button
              type="button"
              className="secundario"
              onClick={() => descargar(pagos.dato ?? [])}
            >
              Descargar para Excel
            </button>
          }
          puedeCancelar
        />
        {registrando && <RegistrarPago onCerrar={() => setRegistrando(false)} />}
      </Seccion>
    </>
  )
}
