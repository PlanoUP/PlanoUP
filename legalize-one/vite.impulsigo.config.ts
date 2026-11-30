import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'

/**
 * Build separado das páginas comerciais da Impulsigo (impulsigo.html → /inicio e /corretores).
 * Roda depois do build principal, na mesma pasta dist, sem apagar nada; o app da Legalize não muda.
 * Ícones agrupados num arquivo só (em vez de dezenas de arquivos minúsculos).
 */
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    emptyOutDir: false,
    rollupOptions: {
      input: fileURLToPath(new URL('./impulsigo.html', import.meta.url)),
      output: {
        advancedChunks: {
          groups: [
            { name: 'ipg-icones', test: /lucide-react/ },
            { name: 'ipg-react', test: /node_modules[\\/](react|react-dom|scheduler|react-router)[\\/]/ },
          ],
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
