import { IconoLuna, IconoSol } from './iconos'
import { elegirTema, useTema } from './tema'

export default function BotonTema() {
  const { oscuro } = useTema()
  const texto = oscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'

  return (
    <button
      type="button"
      className="solo-icono tema"
      onClick={() => elegirTema(oscuro ? 'claro' : 'oscuro')}
      aria-label={texto}
      title={texto}
    >
      {oscuro ? <IconoSol /> : <IconoLuna />}
    </button>
  )
}
