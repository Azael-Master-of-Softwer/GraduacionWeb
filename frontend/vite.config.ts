import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Para que los tamaños de pantalla funcionen también en iPhones con iOS 16.0
  build: { cssTarget: 'safari16' },
})
