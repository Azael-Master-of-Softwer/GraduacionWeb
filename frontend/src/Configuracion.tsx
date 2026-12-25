import { useState } from 'react'
import type { FormEvent } from 'react'
import { enviar } from './api'
import { avisar, confirmar } from './avisar'
import { alMediodia, dineroCorto, FECHA_MALA, fechaMala, leerMonto, plural } from './formato'
import type { General } from './tipos'
import { Campo, CampoFecha, CampoMonto, Carga, ErrorFormulario, Seccion } from './ui'
import { refrescarDatos, useDato } from './useDato'
import { useEnvio } from './useEnvio'

export default function Configuracion() {
  const general = useDato<General>('/api/Configuracion/general')

  return (
    <Seccion titulo="Datos de la graduación" className="angosta">
      <Carga fuente={general}>{(g) => <Formulario inicial={g} />}</Carga>
    </Seccion>
  )
}

function Formulario({ inicial }: { inicial: General }) {
  // null: no se ha tocado, así que muestra lo que diga el servidor
  const [fechaNueva, setFecha] = useState<string | null>(null)
  const [metaNueva, setMeta] = useState<string | null>(null)
  const fecha = fechaNueva ?? inicial.fechaGraduacion?.slice(0, 10) ?? ''
  const meta = metaNueva ?? (inicial.metaPorAlumno != null ? String(inicial.metaPorAlumno) : '')
  const [datosNuevos, setDatos] = useState<string | null>(null)
  const datos = datosNuevos ?? inicial.datosDeposito ?? ''
  const envio = useEnvio()

  async function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (fechaMala(e.currentTarget)) return envio.setError(FECHA_MALA)
    const cantidad = meta.trim() === '' ? null : leerMonto(meta)
    if (meta.trim() !== '' && cantidad === null) {
      return envio.setError('Escribe una meta válida, por ejemplo 3000.')
    }

    if (cantidad !== null && cantidad !== inicial.metaPorAlumno && inicial.graduados > 0) {
      const seguro = await confirmar({
        titulo: 'Cambiar la meta de todos',
        texto: `La meta de ${plural(inicial.graduados, 'persona', 'personas')} pasa a ser ${dineroCorto(cantidad)}, también la de quien tenía una distinta.`,
        accion: 'Cambiar la meta',
      })
      if (!seguro) return
    }

    void envio.guardar(async () => {
      const r = await enviar<{ metaAplicadaATodos: boolean }>('PUT', '/api/Configuracion', {
        fechaGraduacion: fecha ? alMediodia(fecha) : null,
        metaPorAlumno: cantidad,
        datosDeposito: datos.trim() || null,
      })
      avisar(
        r.metaAplicadaATodos ? 'Guardado. La meta nueva ya es la de todos.' : 'Cambios guardados.',
      )
      refrescarDatos()
    })
  }

  return (
    <form noValidate onSubmit={(e) => void guardar(e)}>
      <Campo
        etiqueta="Fecha de la graduación"
        ayuda="Con ella se calcula la cuenta regresiva. Déjala vacía si aún no se define."
      >
        <CampoFecha valor={fecha} onCambiar={setFecha} />
      </Campo>
      <Campo
        etiqueta="Meta por persona"
        ayuda="Es igual para todos. Al cambiarla se actualiza la de cada quien."
      >
        <CampoMonto valor={meta} onCambiar={setMeta} ejemplo="3000" />
      </Campo>
      <Campo
        etiqueta="Cuenta para depositar"
        ayuda="Banco, titular y CLABE. Solo lo ven quienes tienen cuenta en la página."
      >
        <textarea
          value={datos}
          onChange={(e) => setDatos(e.target.value)}
          maxLength={300}
          rows={3}
          placeholder={'Banco\nNombre del titular\nCLABE'}
        />
      </Campo>
      <ErrorFormulario>{envio.error}</ErrorFormulario>
      <div>
        <button type="submit" disabled={envio.enviando}>
          {envio.enviando ? 'Guardando…' : 'Guardar cambios'}
        </button>
      </div>
    </form>
  )
}
