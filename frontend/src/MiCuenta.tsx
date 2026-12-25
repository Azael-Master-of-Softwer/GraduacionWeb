import { useState } from 'react'
import CambiarPassword from './CambiarPassword'
import { avisar } from './avisar'
import { rango } from './session'
import type { Sesion } from './session'
import { elegirTema, useTema } from './tema'
import type { Preferencia } from './tema'
import { Dialogo, Etiqueta, Filtro } from './ui'

const TEMAS: { id: Preferencia; texto: string }[] = [
  { id: 'auto', texto: 'Automático' },
  { id: 'claro', texto: 'Claro' },
  { id: 'oscuro', texto: 'Oscuro' },
]

type Props = { sesion: Sesion; onCerrar: () => void; onSalir: () => void }

export default function MiCuenta({ sesion, onCerrar, onSalir }: Props) {
  const [cambiando, setCambiando] = useState(false)
  const { preferencia } = useTema()

  if (cambiando) {
    return (
      <Dialogo titulo="Cambiar mi contraseña" onCerrar={onCerrar}>
        <CambiarPassword
          onCancelar={() => setCambiando(false)}
          onTerminado={() => {
            avisar('Contraseña actualizada. Si tenías otra sesión abierta, se cerró.')
            onCerrar()
          }}
        />
      </Dialogo>
    )
  }

  return (
    <Dialogo titulo="Mi cuenta" onCerrar={onCerrar}>
      <div className="cuenta-datos">
        <div>
          <strong>{sesion.nombre || sesion.email}</strong>
          {sesion.nombre && <span className="suave">{sesion.email}</span>}
        </div>
        <Etiqueta>{rango(sesion.roles)}</Etiqueta>
      </div>

      <div className="campo">
        <span className="campo-nombre">Apariencia</span>
        <Filtro opciones={TEMAS} activo={preferencia} onElegir={elegirTema} nombre="Apariencia" />
      </div>

      <div className="cuenta-acciones">
        <button type="button" className="secundario" onClick={() => setCambiando(true)}>
          Cambiar mi contraseña
        </button>
        <button type="button" className="secundario" onClick={onSalir}>
          Cerrar sesión
        </button>
      </div>
    </Dialogo>
  )
}
