import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Chemins relatifs : fonctionne sur GitHub Pages dans /LOKA-DZ/ et en aperçu.
export default defineConfig({
  base: './',
  plugins: [react()],
})
