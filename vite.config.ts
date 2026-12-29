import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages publie ce projet sous /LOKA-DZ/ et non à la racine du domaine.
export default defineConfig({
  base: '/LOKA-DZ/',
  plugins: [react()],
})
