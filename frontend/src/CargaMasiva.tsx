import { useState } from 'react'
import { ApiError, enviar, textoDeError } from './api'
import { copiar, descargarCsv } from './exportar'
import { leerMonto, plural, simplificar } from './formato'
import { Campo, Dialogo, Etiqueta } from './ui'
import type { Tono } from './ui'
import { refrescarDatos } from './useDato'

type Entrada = { linea: number; nombre: string; total: number | null; error?: string }

type Resultado = {
  linea: number
  nombre: string
  estado: 'creado' | 'existia' | 'error'
  detalle: string
  codigo?: string
}

const TONOS: Record<Resultado['estado'], Tono> = {
  creado: 'verde',
  existia: 'neutro',
  error: 'rojo',
}

// Cada línea: el nombre y, si se quiere, la meta separada por tabulador o ;
function interpretar(texto: string): Entrada[] {
  const entradas: Entrada[] = []
  const vistos = new Set<string>()

  texto.split(/\r?\n/).forEach((crudo, indice) => {
    const linea = crudo.trim()
    if (!linea) return

    const [nombre = '', totalTexto = ''] = linea.split(/[\t;]/).map((p) => p.trim())
    const clave = simplificar(nombre)
    if (indice === 0 && (clave === 'nombre' || clave === 'identificador')) return // encabezado de Excel

    const entrada: Entrada = { linea: indice + 1, nombre, total: null }
    if (!nombre) entrada.error = 'Falta el nombre.'
    else if (nombre.length > 50) entrada.error = 'El nombre pasa de 50 letras.'
    else if (vistos.has(clave)) entrada.error = 'Está repetido en la lista.'
    else if (totalTexto) {
      entrada.total = leerMonto(totalTexto)
      if (entrada.total === null) entrada.error = 'La meta no es un número válido.'
    }

    vistos.add(clave)
    entradas.push(entrada)
  })

  return entradas
}

export default function CargaMasiva({ onCerrar }: { onCerrar: () => void }) {
  const [texto, setTexto] = useState('')
  const [progreso, setProgreso] = useState<number | null>(null)
  const [resultados, setResultados] = useState<Resultado[] | null>(null)

  const entradas = interpretar(texto)
  const procesando = progreso !== null

  async function crear() {
    const salida: Resultado[] = []

    for (const [i, e] of entradas.entries()) {
      setProgreso(i + 1)
      const base = { linea: e.linea, nombre: e.nombre || '(vacío)' }
      if (e.error) {
        salida.push({ ...base, estado: 'error', detalle: e.error })
        continue
      }
      try {
        const r = await enviar<{ codigoRegistro: string }>('POST', '/api/Graduados', {
          identificador: e.nombre,
          ...(e.total !== null ? { totalGraduacion: e.total } : {}),
        })
        salida.push({ ...base, estado: 'creado', detalle: 'Agregado', codigo: r.codigoRegistro })
      } catch (err) {
        if (err instanceof ApiError && err.status === 409) {
          salida.push({ ...base, estado: 'existia', detalle: 'Ya estaba en la lista' })
          continue
        }
        salida.push({ ...base, estado: 'error', detalle: textoDeError(err) })
        // Sin conexión o sin sesión no tiene caso seguir con los demás
        if (err instanceof ApiError && (err.status === 0 || err.status === 401)) break
      }
    }

    setProgreso(null)
    setResultados(salida)
    refrescarDatos()
  }

  if (resultados) {
    const creados = resultados.filter((r) => r.estado === 'creado')
    const existian = resultados.filter((r) => r.estado === 'existia').length
    const errores = resultados.filter((r) => r.estado === 'error').length
    const sinProcesar = entradas.length - resultados.length

    return (
      <Dialogo titulo="Resultado" onCerrar={onCerrar}>
        <p>
          Agregadas: {creados.length}. Ya estaban: {existian}. Con error: {errores}.
          {sinProcesar > 0 && ` Sin procesar: ${sinProcesar}.`}
        </p>
        <ul className="renglones">
          {resultados.map((r) => (
            <li key={r.linea}>
              <span>
                {r.nombre}
                {r.estado !== 'creado' && <small>{r.detalle}</small>}
              </span>
              {r.codigo ? (
                <code>{r.codigo}</code>
              ) : (
                <Etiqueta tono={TONOS[r.estado]}>
                  {r.estado === 'error' ? 'Error' : 'Ya estaba'}
                </Etiqueta>
              )}
            </li>
          ))}
        </ul>
        <div className="dialogo-acciones">
          {(errores > 0 || sinProcesar > 0) && (
            <button type="button" className="secundario" onClick={() => setResultados(null)}>
              Corregir la lista
            </button>
          )}
          {creados.length > 0 && (
            <>
              <button
                type="button"
                className="secundario"
                onClick={() =>
                  descargarCsv('codigos-nuevos.csv', [
                    ['Nombre', 'Código'],
                    ...creados.map((r) => [r.nombre, r.codigo ?? '']),
                  ])
                }
              >
                Descargar para Excel
              </button>
              <button
                type="button"
                onClick={() =>
                  void copiar(
                    creados.map((r) => `${r.nombre}: ${r.codigo}`).join('\n'),
                    'Códigos copiados. Manda a cada quien solo el suyo.',
                  )
                }
              >
                Copiar códigos
              </button>
            </>
          )}
        </div>
      </Dialogo>
    )
  }

  return (
    <Dialogo titulo="Agregar varios a la vez" onCerrar={onCerrar} bloqueado={procesando}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void crear()
        }}
      >
        <Campo
          etiqueta="Una persona por línea"
          ayuda="Puedes pegar la columna de nombres desde Excel. Si alguien tiene otra meta, pégala en la segunda columna o escríbela después de un punto y coma."
        >
          <textarea
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            rows={8}
            placeholder={'Ana Pérez\nLuis Gómez\nMaría López;3500'}
            disabled={procesando}
          />
        </Campo>
        <div className="dialogo-acciones">
          <button type="button" className="secundario" onClick={onCerrar} disabled={procesando}>
            Cancelar
          </button>
          <button type="submit" disabled={procesando || entradas.length === 0}>
            {procesando
              ? `Agregando ${progreso} de ${entradas.length}…`
              : entradas.length === 0
                ? 'Agregar'
                : `Agregar ${plural(entradas.length, 'persona', 'personas')}`}
          </button>
        </div>
      </form>
    </Dialogo>
  )
}
