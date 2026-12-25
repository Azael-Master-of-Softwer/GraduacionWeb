import { useState } from 'react'
import type { FormEvent } from 'react'
import { enviar } from './api'
import { avisar } from './avisar'
import { dineroCorto, leerMonto, porNombre, restante } from './formato'
import type { EstadoGraduado, Pago } from './tipos'
import { Campo, CampoMonto, Carga, Dialogo, ErrorFormulario, Filtro, Vacio } from './ui'
import { refrescarDatos, useDato } from './useDato'
import { useEnvio } from './useEnvio'

type Props = { graduadoId?: number; onCerrar: () => void }

export default function RegistrarPago({ graduadoId, onCerrar }: Props) {
  const estado = useDato<EstadoGraduado[]>('/api/Graduados/estado')
  const pagos = useDato<Pago[]>('/api/Pagos')
  const [id, setId] = useState(graduadoId ? String(graduadoId) : '')
  const [monto, setMonto] = useState('')
  const [concepto, setConcepto] = useState('')
  const [metodo, setMetodo] = useState<'EFECTIVO' | 'TRANSFERENCIA'>('EFECTIVO')
  const [folio, setFolio] = useState('')
  const envio = useEnvio()

  // Conceptos ya usados, para no escribir el mismo de varias formas
  const conceptos = [...new Set((pagos.dato ?? []).map((p) => p.concepto))].slice(0, 12)

  function registrar(e: FormEvent, elegido: EstadoGraduado | undefined, falta: number) {
    e.preventDefault()
    const cantidad = leerMonto(monto)
    if (!elegido) return envio.setError('Elige a la persona que pagó.')
    if (cantidad === null)
      return envio.setError('Escribe un monto válido, por ejemplo 500 o 99.50.')
    if (cantidad > falta) {
      return envio.setError(`A ${elegido.identificador} solo le faltan ${dineroCorto(falta)}.`)
    }
    if (concepto.trim().length < 3)
      return envio.setError('Escribe el concepto, por ejemplo "Primera cuota".')

    void envio.guardar(async () => {
      await enviar('POST', '/api/Pagos', {
        graduadoId: elegido.id,
        monto: cantidad,
        concepto: concepto.trim(),
        metodo,
        folio: metodo === 'TRANSFERENCIA' ? folio.trim() : null,
      })
      avisar(`Pago de ${dineroCorto(cantidad)} registrado a ${elegido.identificador}.`)
      refrescarDatos()
      onCerrar()
    })
  }

  return (
    <Dialogo titulo="Registrar pago" onCerrar={onCerrar} bloqueado={envio.enviando}>
      <Carga fuente={estado}>
        {(lista) => {
          if (lista.length === 0) {
            return <Vacio>Primero agrega a los graduados en la sección Graduados.</Vacio>
          }
          const elegido = lista.find((g) => String(g.id) === id)
          const falta = elegido ? restante(elegido.total, elegido.pagado) : 0

          return (
            <form noValidate onSubmit={(e) => registrar(e, elegido, falta)}>
              <Campo
                etiqueta="¿Quién pagó?"
                ayuda={
                  elegido &&
                  (falta > 0
                    ? `Lleva ${dineroCorto(elegido.pagado)} de ${dineroCorto(elegido.total)}. Le faltan ${dineroCorto(falta)}.`
                    : 'Ya cubrió toda su meta.')
                }
              >
                <select
                  value={id}
                  onChange={(e) => setId(e.target.value)}
                  autoFocus={window.matchMedia('(hover: hover)').matches}
                >
                  <option value="">Elige a una persona</option>
                  {[...lista].sort(porNombre).map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.identificador}
                    </option>
                  ))}
                </select>
              </Campo>

              <div>
                <Campo etiqueta="Monto">
                  <CampoMonto valor={monto} onCambiar={setMonto} ejemplo="500" />
                </Campo>
                {falta > 0 && (
                  <button type="button" className="enlace" onClick={() => setMonto(String(falta))}>
                    Poner todo lo que falta: {dineroCorto(falta)}
                  </button>
                )}
              </div>

              <div className="campo">
                <span className="campo-nombre">Forma de pago</span>
                <Filtro
                  nombre="Forma de pago"
                  activo={metodo}
                  onElegir={setMetodo}
                  opciones={[
                    { id: 'EFECTIVO', texto: 'Efectivo' },
                    { id: 'TRANSFERENCIA', texto: 'Transferencia' },
                  ]}
                />
                <span className="campo-ayuda">
                  Cuenta de inmediato y queda tu nombre como quien lo registró.
                </span>
              </div>
              {metodo === 'TRANSFERENCIA' && (
                <Campo etiqueta="Folio (opcional)">
                  <input
                    value={folio}
                    onChange={(e) => setFolio(e.target.value)}
                    maxLength={60}
                    autoComplete="off"
                  />
                </Campo>
              )}

              <Campo etiqueta="Concepto">
                <input
                  value={concepto}
                  onChange={(e) => setConcepto(e.target.value)}
                  maxLength={200}
                  placeholder="Primera cuota"
                  list="conceptos-usados"
                  autoComplete="off"
                />
              </Campo>
              <datalist id="conceptos-usados">
                {conceptos.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>

              <ErrorFormulario>{envio.error}</ErrorFormulario>
              <div className="dialogo-acciones">
                <button
                  type="button"
                  className="secundario"
                  onClick={onCerrar}
                  disabled={envio.enviando}
                >
                  Cancelar
                </button>
                <button type="submit" disabled={envio.enviando}>
                  {envio.enviando ? 'Guardando…' : 'Registrar pago'}
                </button>
              </div>
            </form>
          )
        }}
      </Carga>
    </Dialogo>
  )
}
