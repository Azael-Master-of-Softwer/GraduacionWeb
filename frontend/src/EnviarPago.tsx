import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { enviar } from './api'
import { avisar } from './avisar'
import { copiar } from './exportar'
import {
  alMediodia,
  dineroCorto,
  FECHA_MALA,
  fechaMala,
  hoyISO,
  leerMonto,
  restante,
} from './formato'
import { aDataUrl, reducirFoto } from './foto'
import type { General, Resumen } from './tipos'
import { Campo, CampoFecha, CampoMonto, Dialogo, ErrorFormulario } from './ui'
import { refrescarDatos, useDato } from './useDato'
import { useEnvio } from './useEnvio'

type Props = { resumen: Resumen; onCerrar: () => void }

// El alumno manda su depósito con la foto. Queda en revisión hasta que lo aprueben.
export default function EnviarPago({ resumen, onCerrar }: Props) {
  const general = useDato<General>('/api/Configuracion/general')
  const [monto, setMonto] = useState('')
  const [fecha, setFecha] = useState(hoyISO)
  const [folio, setFolio] = useState('')
  const [concepto, setConcepto] = useState('Aportación')
  const [foto, setFoto] = useState<{ archivo: Blob; vista: string } | null>(null)
  const envio = useEnvio()

  const falta = restante(resumen.totalGraduacion, resumen.totalPagado + resumen.enRevision)
  const datos = general.dato?.datosDeposito

  async function elegirFoto(e: ChangeEvent<HTMLInputElement>) {
    const archivo = e.target.files?.[0]
    e.target.value = '' // para poder elegir la misma foto otra vez
    if (!archivo) return
    envio.setError('')
    try {
      const reducida = await reducirFoto(archivo)
      setFoto({ archivo: reducida, vista: await aDataUrl(reducida) })
    } catch (err) {
      envio.setError(err instanceof Error ? err.message : 'No se pudo leer esa foto.')
    }
  }

  function mandar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const cantidad = leerMonto(monto)
    if (!foto) return envio.setError('Agrega la foto o captura del comprobante.')
    if (cantidad === null)
      return envio.setError('Escribe un monto válido, por ejemplo 500 o 99.50.')
    if (cantidad > falta) return envio.setError(`Solo te faltan ${dineroCorto(falta)}.`)
    if (!fecha || fechaMala(e.currentTarget)) return envio.setError(FECHA_MALA)
    if (folio.trim().length < 3)
      return envio.setError('Escribe el folio que viene en el comprobante.')
    if (concepto.trim().length < 3)
      return envio.setError('Escribe el concepto, por ejemplo "Segunda cuota".')

    void envio.guardar(async () => {
      const cuerpo = new FormData()
      cuerpo.append('monto', String(cantidad))
      cuerpo.append('fecha', alMediodia(fecha))
      cuerpo.append('folio', folio.trim())
      cuerpo.append('concepto', concepto.trim())
      cuerpo.append('foto', foto.archivo, 'comprobante.jpg')
      await enviar('POST', '/api/Pagos/enviar', cuerpo)
      avisar('Comprobante enviado. El comité lo va a revisar.')
      refrescarDatos()
      onCerrar()
    })
  }

  return (
    <Dialogo titulo="Registrar mi pago" onCerrar={onCerrar} bloqueado={envio.enviando}>
      <form noValidate onSubmit={mandar}>
        <div className="nota deposito">
          {datos ? (
            <>
              <p>
                <strong>Deposita aquí</strong>
              </p>
              <p className="mensaje">{datos}</p>
              <button
                type="button"
                className="enlace"
                onClick={() => void copiar(datos, 'Datos copiados.')}
              >
                Copiar datos
              </button>
            </>
          ) : (
            <p>
              Pregunta al comité a qué cuenta depositar. Si pagaste en efectivo, ellos lo registran.
            </p>
          )}
        </div>

        <div className="campo">
          <span className="campo-nombre">Foto del comprobante</span>
          {foto && <img className="foto-vista" src={foto.vista} alt="Así se ve tu comprobante" />}
          <label className="foto-boton">
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => void elegirFoto(e)}
            />
            {foto ? 'Cambiar foto' : 'Elegir foto o captura'}
          </label>
          <span className="campo-ayuda">
            Solo la ven tú y el comité. Que se lean el monto y el folio.
          </span>
        </div>

        <div className="campos-juntos">
          <div>
            <Campo etiqueta="Monto">
              <CampoMonto valor={monto} onCambiar={setMonto} ejemplo="500" />
            </Campo>
            <button type="button" className="enlace" onClick={() => setMonto(String(falta))}>
              Todo lo que falta: {dineroCorto(falta)}
            </button>
          </div>
          <Campo etiqueta="Fecha del depósito">
            <CampoFecha valor={fecha} onCambiar={setFecha} max={hoyISO()} />
          </Campo>
        </div>
        <Campo
          etiqueta="Folio"
          ayuda="Viene en el comprobante como folio, referencia o clave de rastreo."
        >
          <input
            value={folio}
            onChange={(e) => setFolio(e.target.value)}
            maxLength={60}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
          />
        </Campo>
        <Campo etiqueta="Concepto">
          <input
            value={concepto}
            onChange={(e) => setConcepto(e.target.value)}
            maxLength={200}
            autoComplete="off"
          />
        </Campo>

        <ErrorFormulario>{envio.error}</ErrorFormulario>
        <div className="dialogo-acciones">
          <button type="button" className="secundario" onClick={onCerrar} disabled={envio.enviando}>
            Cancelar
          </button>
          <button type="submit" disabled={envio.enviando}>
            {envio.enviando ? 'Enviando…' : 'Enviar a revisión'}
          </button>
        </div>
      </form>
    </Dialogo>
  )
}
