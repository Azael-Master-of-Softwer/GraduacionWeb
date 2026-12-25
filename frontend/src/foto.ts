// Las fotos del celular pesan varios MB. Antes de mandarlas se reducen a un tamaño
// que todavía se lee bien. De paso se quita la ubicación que guarda la cámara.
const LADO_MAXIMO = 1600

export async function reducirFoto(archivo: File): Promise<Blob> {
  let imagen: ImageBitmap
  try {
    imagen = await createImageBitmap(archivo)
  } catch {
    throw new Error('No se pudo leer esa foto. Prueba con una captura de pantalla.')
  }

  const escala = Math.min(1, LADO_MAXIMO / Math.max(imagen.width, imagen.height))
  const lienzo = document.createElement('canvas')
  lienzo.width = Math.round(imagen.width * escala)
  lienzo.height = Math.round(imagen.height * escala)

  const dibujo = lienzo.getContext('2d')
  if (!dibujo) throw new Error('Tu navegador no pudo preparar la foto.')
  dibujo.fillStyle = '#ffffff' // por si es un PNG con fondo transparente
  dibujo.fillRect(0, 0, lienzo.width, lienzo.height)
  dibujo.drawImage(imagen, 0, 0, lienzo.width, lienzo.height)
  imagen.close()

  const lista = await new Promise<Blob | null>((listo) => lienzo.toBlob(listo, 'image/jpeg', 0.8))
  if (!lista) throw new Error('Tu navegador no pudo preparar la foto.')
  return lista
}

// Para mostrar una foto en pantalla sin abrir permisos extra en vercel.json
export function aDataUrl(foto: Blob): Promise<string> {
  return new Promise((listo, fallo) => {
    const lector = new FileReader()
    lector.onload = () => listo(String(lector.result))
    lector.onerror = () => fallo(new Error('No se pudo mostrar la foto.'))
    lector.readAsDataURL(foto)
  })
}
