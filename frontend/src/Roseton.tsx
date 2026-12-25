// Rosetón de líneas finas, como el grabado de los diplomas y títulos.
// Son curvas r = R·(1 + a·cos(n·t + fase)) repetidas con distinta fase.
function curva(radio: number, onda: number, lobulos: number, fase: number): string {
  const pasos = lobulos * 22
  let d = ''
  for (let i = 0; i <= pasos; i++) {
    const t = (i / pasos) * Math.PI * 2
    const r = radio * (1 + onda * Math.cos(lobulos * t + fase))
    d += `${i ? 'L' : 'M'}${(100 + r * Math.cos(t)).toFixed(1)} ${(100 + r * Math.sin(t)).toFixed(1)}`
  }
  return d + 'Z'
}

const CURVAS: string[] = [
  ...[0, 1, 2, 3, 4, 5].map((i) => curva(80, 0.16, 12, (i * Math.PI) / 3)),
  ...[0, 1, 2, 3].map((i) => curva(50, 0.24, 9, (i * Math.PI) / 2)),
  ...[0, 1, 2].map((i) => curva(25, 0.34, 6, (i * Math.PI * 2) / 3)),
]

export default function Roseton() {
  return (
    <svg className="roseton" viewBox="0 0 200 200" aria-hidden="true">
      {CURVAS.map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  )
}
