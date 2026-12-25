// Las mismas reglas que revisa el servidor
export const REGLAS: { texto: string; cumple: (c: string) => boolean }[] = [
  { texto: '8 caracteres o más', cumple: (c) => c.length >= 8 },
  { texto: 'una mayúscula', cumple: (c) => /[A-Z]/.test(c) },
  { texto: 'una minúscula', cumple: (c) => /[a-z]/.test(c) },
  { texto: 'un número', cumple: (c) => /\d/.test(c) },
  { texto: 'un símbolo (! # $ %)', cumple: (c) => /[^A-Za-z0-9]/.test(c) },
]

export const contrasenaValida = (c: string) => REGLAS.every((r) => r.cumple(c))
