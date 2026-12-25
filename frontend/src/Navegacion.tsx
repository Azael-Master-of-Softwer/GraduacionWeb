import { useState } from 'react'
import type { ReactNode } from 'react'
import { IconoMas } from './iconos'
import { Dialogo } from './ui'

export type ItemNavegacion = {
  id: string
  texto: string
  icono: ReactNode
  insignia?: number
}

type Props = {
  items: ItemNavegacion[]
  activo: string
  onElegir: (id: string) => void
}

const ESPACIOS = 5

// Barra inferior del celular. Caben cinco: si hay más secciones, las demás
// quedan en "Más", a la vista, en lugar de esconderse fuera de la pantalla.
// La ventana va fuera del <nav>: al girar el equipo, el menú se oculta y se
// llevaría la ventana abierta.
export default function Navegacion({ items, activo, onElegir }: Props) {
  const [abierto, setAbierto] = useState(false)
  const sobran = items.length > ESPACIOS
  const visibles = sobran ? items.slice(0, ESPACIOS - 1) : items
  const resto = sobran ? items.slice(ESPACIOS - 1) : []
  const enResto = resto.find((i) => i.id === activo)
  const pendientes = resto.reduce((suma, i) => suma + (i.insignia ?? 0), 0)

  return (
    <>
      <nav className="nav-inferior" aria-label="Secciones">
        {visibles.map((item) => (
          <button
            key={item.id}
            type="button"
            className={activo === item.id ? 'activo' : ''}
            onClick={() => onElegir(item.id)}
            aria-current={activo === item.id ? 'page' : undefined}
          >
            <span className="nav-icono">
              {item.icono}
              {item.insignia ? <span className="insignia">{item.insignia}</span> : null}
            </span>
            {item.texto}
          </button>
        ))}

        {sobran && (
          <button
            type="button"
            className={enResto ? 'activo' : ''}
            onClick={() => setAbierto(true)}
            aria-haspopup="dialog"
          >
            <span className="nav-icono">
              {enResto ? enResto.icono : <IconoMas />}
              {pendientes ? <span className="insignia">{pendientes}</span> : null}
            </span>
            {enResto ? enResto.texto : 'Más'}
          </button>
        )}
      </nav>

      {abierto && (
        <Dialogo titulo="Más secciones" onCerrar={() => setAbierto(false)}>
          <div className="nav-resto">
            {resto.map((item) => (
              <button
                key={item.id}
                type="button"
                className={activo === item.id ? 'activo' : ''}
                onClick={() => {
                  setAbierto(false)
                  onElegir(item.id)
                }}
              >
                {item.icono}
                {item.texto}
                {item.insignia ? <span className="insignia">{item.insignia}</span> : null}
              </button>
            ))}
          </div>
        </Dialogo>
      )}
    </>
  )
}
