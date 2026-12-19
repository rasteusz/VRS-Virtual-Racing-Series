import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // GitHub Pages: ustaw VITE_BASE na "/NAZWA-REPOZYTORIUM/" w workflow.
  base: process.env.VITE_BASE || '/',
})
