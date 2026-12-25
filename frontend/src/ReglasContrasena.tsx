import { IconoListo } from './iconos'
import { REGLAS } from './contrasena'

// Se van marcando conforme la persona escribe
export default function ReglasContrasena({ valor }: { valor: string }) {
  return (
    <ul className="reglas" aria-label="La contraseña necesita">
      {REGLAS.map((r) => {
        const listo = r.cumple(valor)
        return (
          <li key={r.texto} className={listo ? 'listo' : ''}>
            <IconoListo />
            {r.texto}
            <span className="oculto">{listo ? ': listo' : ': falta'}</span>
          </li>
        )
      })}
    </ul>
  )
}
