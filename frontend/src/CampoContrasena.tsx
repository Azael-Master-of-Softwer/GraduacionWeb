import { useState } from 'react'
import { IconoOjo } from './iconos'

type Props = {
  value: string
  onChange: (valor: string) => void
  autoComplete: 'current-password' | 'new-password'
}

export default function CampoContrasena({ value, onChange, autoComplete }: Props) {
  const [visible, setVisible] = useState(false)
  const texto = visible ? 'Ocultar contraseña' : 'Mostrar contraseña'

  return (
    <span className="campo-contrasena">
      <input
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        maxLength={100}
        required
      />
      <button
        type="button"
        className="ojo"
        onClick={() => setVisible((v) => !v)}
        aria-label={texto}
        title={texto}
      >
        <IconoOjo tachado={visible} />
      </button>
    </span>
  )
}
