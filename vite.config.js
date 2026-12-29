import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// base = nome do repositório, porque o GitHub Pages publica em /controle-de-gastos/
export default defineConfig({
  base: '/controle-de-gastos/',
  plugins: [react(), tailwindcss()],
})
