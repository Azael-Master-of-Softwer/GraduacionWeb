import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import BotonTema from './BotonTema'
import { GENERACION } from './formato'
import { IconoBirrete, IconoSalir } from './iconos'
import MiCuenta from './MiCuenta'
import Navegacion from './Navegacion'
import type { ItemNavegacion } from './Navegacion'
import { rango } from './session'
import type { Sesion } from './session'

export type ItemMenu = ItemNavegacion & { descripcion: string }

type Props = {
  sesion: Sesion
  onSalir: () => void
  items: ItemMenu[]
  activo: string
  onElegir: (id: string) => void
  children: ReactNode
}

// Estructura de la página una vez dentro:
// - Computadora: menú lateral fijo + título + contenido.
// - Celular: título compacto + menú inferior.
export default function Layout({ sesion, onSalir, items, activo, onElegir, children }: Props) {
  const [cuenta, setCuenta] = useState(false)
  const actual = items.find((i) => i.id === activo) ?? items[0]
  const quien = sesion.nombre || sesion.email
  const inicial = (quien[0] ?? '?').toUpperCase()

  useEffect(() => {
    document.title = `${actual.texto} | Graduación 2027`
  }, [actual.texto])

  return (
    <div className="app">
      <a
        className="saltar"
        href="#contenido"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('contenido')?.focus()
        }}
      >
        Ir al contenido
      </a>

      <aside className="lateral">
        <div className="marca">
          <IconoBirrete tamano={32} />
          <span>
            <strong>Graduación</strong>
            <small>{GENERACION}</small>
          </span>
        </div>

        <nav className="menu" aria-label="Secciones">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              className={activo === item.id ? 'activo' : ''}
              onClick={() => onElegir(item.id)}
              aria-current={activo === item.id ? 'page' : undefined}
            >
              {item.icono}
              <span>{item.texto}</span>
              {item.insignia ? <span className="insignia">{item.insignia}</span> : null}
            </button>
          ))}
        </nav>

        <div className="lateral-pie">
          <button
            type="button"
            className="perfil"
            onClick={() => setCuenta(true)}
            title="Mi cuenta"
          >
            <span className="avatar" aria-hidden="true">
              {inicial}
            </span>
            <span className="perfil-datos">
              <strong>{quien}</strong>
              <small>{rango(sesion.roles)}</small>
            </span>
          </button>
          <button type="button" className="salir" onClick={onSalir}>
            <IconoSalir />
            Cerrar sesión
          </button>
        </div>
      </aside>

      <div className="principal">
        <header className="titulo-pagina">
          <div>
            <h1>{actual.texto}</h1>
            <p>{actual.descripcion}</p>
          </div>
          <div className="titulo-acciones">
            <BotonTema />
            <button
              type="button"
              className="avatar solo-celular"
              onClick={() => setCuenta(true)}
              aria-label="Mi cuenta"
            >
              {inicial}
            </button>
          </div>
        </header>

        <main id="contenido" tabIndex={-1} className="contenido">
          {children}
        </main>
      </div>

      <Navegacion items={items} activo={activo} onElegir={onElegir} />

      {cuenta && <MiCuenta sesion={sesion} onCerrar={() => setCuenta(false)} onSalir={onSalir} />}
    </div>
  )
}
