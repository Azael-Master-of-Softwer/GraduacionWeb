import { useEffect, useRef, useSyncExternalStore } from 'react'
import { leerMensajes, suscribir } from './avisar'
import { Dialogo } from './ui'

export default function Mensajes() {
  const { avisos, pregunta } = useSyncExternalStore(suscribir, leerMensajes)

  const caja = useRef<HTMLDivElement>(null)

  // Como "popover" se dibuja encima de cualquier ventana abierta. Se vuelve a
  // mostrar con cada aviso para quedar siempre hasta arriba.
  useEffect(() => {
    const d = caja.current
    if (!d?.showPopover) return // navegadores viejos: se ve como un bloque normal
    if (d.matches(':popover-open')) d.hidePopover()
    if (avisos.length > 0) d.showPopover()
  }, [avisos])

  return (
    <>
      <div ref={caja} popover="manual" className="avisos-breves" role="status" aria-live="polite">
        {avisos.map((a) => (
          <div key={a.id} className={`aviso-breve ${a.tono}`}>
            {a.texto}
          </div>
        ))}
      </div>

      {pregunta && (
        <Dialogo titulo={pregunta.titulo} onCerrar={() => pregunta.responder(false)}>
          <p>{pregunta.texto}</p>
          <div className="dialogo-acciones">
            <button type="button" className="secundario" onClick={() => pregunta.responder(false)}>
              No, volver
            </button>
            <button
              type="button"
              className={pregunta.peligro ? 'peligro' : ''}
              onClick={() => pregunta.responder(true)}
            >
              {pregunta.accion}
            </button>
          </div>
        </Dialogo>
      )}
    </>
  )
}
