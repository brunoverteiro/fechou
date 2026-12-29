import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// caminhos relativos: o site funciona com qualquer nome de repositório
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
})
