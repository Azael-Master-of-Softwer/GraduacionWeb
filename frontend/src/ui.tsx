import { useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { IconoBuscar, IconoCerrar } from './iconos'
import type { Fuente } from './useDato'

// Piezas que se repiten en todas las pantallas

type SeccionProps = {
  titulo: string
  accion?: ReactNode
  className?: string
  children: ReactNode
}

export function Seccion({ titulo, accion, className, children }: SeccionProps) {
  return (
    <section className={`hoja ${className ?? ''}`}>
      <header className="hoja-cabecera">
        <h2>{titulo}</h2>
        {accion}
      </header>
      {children}
    </section>
  )
}

// El servidor gratuito se duerme si nadie entra: si tarda, se explica por qué
function Cargando({ lineas }: { lineas: number }) {
  const [tarda, setTarda] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setTarda(true), 5000)
    return () => clearTimeout(t)
  }, [])

  return (
    <div className="cargando" role="status">
      <span className="oculto">Cargando…</span>
      {Array.from({ length: lineas }, (_, i) => (
        <span key={i} className="esqueleto" />
      ))}
      {tarda && (
        <p className="suave">
          El servidor está despertando. La primera visita del día puede tardar hasta un minuto.
        </p>
      )}
    </div>
  )
}

type CargaProps<T> = {
  fuente: Fuente<T>
  lineas?: number
  children: (dato: T) => ReactNode
}

// Lo que se ve puede no estar al día porque falló la última actualización
export function Atrasado({ reintentar }: { reintentar: () => void }) {
  return (
    <p className="nota atrasado" role="alert">
      No se pudo actualizar. Esto puede estar atrasado.
      <button type="button" className="enlace" onClick={reintentar}>
        Reintentar
      </button>
    </p>
  )
}

// Muestra el contenido cuando llega; mientras tanto, esqueleto o error con reintento
export function Carga<T>({ fuente, lineas = 3, children }: CargaProps<T>) {
  if (fuente.dato !== null) {
    return (
      <>
        {fuente.error && <Atrasado reintentar={fuente.reintentar} />}
        {children(fuente.dato)}
      </>
    )
  }
  if (fuente.error) {
    return (
      <div className="fallo" role="alert">
        <p>{fuente.error}</p>
        <button type="button" className="secundario" onClick={fuente.reintentar}>
          Reintentar
        </button>
      </div>
    )
  }
  return <Cargando lineas={lineas} />
}

export function Vacio({ children, accion }: { children: ReactNode; accion?: ReactNode }) {
  return (
    <div className="vacio">
      <p>{children}</p>
      {accion}
    </div>
  )
}

export type Tono = 'neutro' | 'verde' | 'oro' | 'rojo'

export function Etiqueta({ tono = 'neutro', children }: { tono?: Tono; children: ReactNode }) {
  return <span className={`etiqueta ${tono}`}>{children}</span>
}

type CampoProps = { etiqueta: string; ayuda?: ReactNode; children: ReactNode }

export function Campo({ etiqueta, ayuda, children }: CampoProps) {
  return (
    <label className="campo">
      <span className="campo-nombre">{etiqueta}</span>
      {children}
      {ayuda && <span className="campo-ayuda">{ayuda}</span>}
    </label>
  )
}

type MontoProps = {
  valor: string
  onCambiar: (v: string) => void
  requerido?: boolean
  ejemplo?: string
}

// Acepta 1500, 1,500 o $1,500.50; se revisa con leerMonto() al guardar
export function CampoMonto({ valor, onCambiar, requerido, ejemplo }: MontoProps) {
  return (
    <span className="campo-monto">
      <span aria-hidden="true">$</span>
      <input
        inputMode="decimal"
        value={valor}
        onChange={(e) => onCambiar(e.target.value)}
        placeholder={ejemplo}
        maxLength={14}
        autoComplete="off"
        required={requerido}
      />
    </span>
  )
}

type FechaProps = { valor: string; onCambiar: (v: string) => void; max?: string }

// Los límites atrapan un año escrito con dos cifras (0027)
export function CampoFecha({ valor, onCambiar, max = '2100-12-31' }: FechaProps) {
  return (
    <input
      type="date"
      min="2020-01-01"
      max={max}
      value={valor}
      onChange={(e) => onCambiar(e.target.value)}
    />
  )
}

export function ErrorFormulario({ children }: { children: string }) {
  if (!children) return null
  return (
    <p className="error" role="alert">
      {children}
    </p>
  )
}

type BuscadorProps = { valor: string; onCambiar: (v: string) => void; que: string }

export function Buscador({ valor, onCambiar, que }: BuscadorProps) {
  return (
    <div className="buscador">
      <IconoBuscar />
      <input
        type="search"
        value={valor}
        onChange={(e) => onCambiar(e.target.value)}
        placeholder={`Buscar ${que}`}
        aria-label={`Buscar por ${que}`}
      />
    </div>
  )
}

type Opcion<T extends string> = { id: T; texto: string; cuantos?: number }

type FiltroProps<T extends string> = {
  opciones: Opcion<T>[]
  activo: T
  onElegir: (id: T) => void
  nombre: string
}

export function Filtro<T extends string>({ opciones, activo, onElegir, nombre }: FiltroProps<T>) {
  return (
    <div className="filtro" role="group" aria-label={nombre}>
      {opciones.map((o) => (
        <button
          key={o.id}
          type="button"
          className={o.id === activo ? 'activo' : ''}
          aria-pressed={o.id === activo}
          onClick={() => onElegir(o.id)}
        >
          {o.texto}
          {o.cuantos !== undefined && <span className="filtro-cuantos">{o.cuantos}</span>}
        </button>
      ))}
    </div>
  )
}

type DialogoProps = {
  titulo: string
  onCerrar: () => void
  children: ReactNode
  bloqueado?: boolean // mientras se guarda algo que no conviene interrumpir
  ancho?: boolean // dos columnas en computadora
  fijo?: boolean // no se cierra al tocar fuera: muestra algo que no se repite
}

// Ventana sobre la página. En el celular sube desde abajo.
export function Dialogo({ titulo, onCerrar, children, bloqueado, ancho, fijo }: DialogoProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()

  useEffect(() => {
    const d = ref.current
    if (!d) return
    d.showModal()
    // En computadora el cursor va directo al primer campo; en el celular no,
    // para que el teclado no tape la ventana antes de leerla.
    const campo = d.querySelector<HTMLElement>('input, select, textarea')
    const destino =
      window.matchMedia('(hover: hover)').matches && campo ? campo : d.querySelector('h2')
    destino?.focus()
    return () => d.close()
  }, [])

  return (
    <dialog
      ref={ref}
      className={`dialogo ${ancho ? 'ancho' : ''}`}
      aria-labelledby={id}
      onCancel={(e) => {
        if (bloqueado) e.preventDefault()
      }}
      onClose={() => {
        const d = ref.current
        if (!d || d.open) return
        if (bloqueado) d.showModal()
        else onCerrar()
      }}
      onClick={(e) => {
        // Tocar fuera cierra, salvo que haya un formulario a medio llenar
        const d = ref.current
        if (e.target === d && !bloqueado && !fijo && !d.querySelector('form')) onCerrar()
      }}
    >
      <header className="dialogo-cabecera">
        <h2 id={id} tabIndex={-1}>
          {titulo}
        </h2>
        <button
          type="button"
          className="solo-icono"
          onClick={onCerrar}
          disabled={bloqueado}
          aria-label="Cerrar"
        >
          <IconoCerrar />
        </button>
      </header>
      <div className="dialogo-cuerpo">{children}</div>
    </dialog>
  )
}
