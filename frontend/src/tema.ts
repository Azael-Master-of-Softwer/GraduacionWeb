import { useSyncExternalStore } from 'react'

export type Preferencia = 'auto' | 'claro' | 'oscuro'

const CLAVE = 'graduacion_tema'
// Los mismos valores que --papel en index.css
const FONDO = { claro: '#f4f6f5', oscuro: '#0f1513' }

const sistemaOscuro = window.matchMedia('(prefers-color-scheme: dark)')
const oyentes = new Set<() => void>()

let preferencia: Preferencia = leer()

function leer(): Preferencia {
  try {
    const valor = localStorage.getItem(CLAVE)
    return valor === 'claro' || valor === 'oscuro' ? valor : 'auto'
  } catch {
    return 'auto'
  }
}

const esOscuro = () => preferencia === 'oscuro' || (preferencia === 'auto' && sistemaOscuro.matches)

function aplicar() {
  const tema = esOscuro() ? 'oscuro' : 'claro'
  document.documentElement.dataset.tema = tema

  // Color de la barra del navegador en el celular
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', FONDO[tema])

  oyentes.forEach((f) => f())
}

export function elegirTema(nueva: Preferencia) {
  preferencia = nueva
  try {
    if (nueva === 'auto') localStorage.removeItem(CLAVE)
    else localStorage.setItem(CLAVE, nueva)
  } catch {
    // Si el navegador no deja guardar, el cambio vale solo para esta visita
  }
  aplicar()
}

export function iniciarTema() {
  sistemaOscuro.addEventListener('change', aplicar)
  aplicar()
}

function suscribir(f: () => void) {
  oyentes.add(f)
  return () => {
    oyentes.delete(f)
  }
}

export function useTema() {
  const actual = useSyncExternalStore(suscribir, () => preferencia)
  const oscuro = useSyncExternalStore(suscribir, esOscuro)
  return { preferencia: actual, oscuro }
}
