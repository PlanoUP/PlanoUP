import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  // React + biblioteca do Supabase somam ~150 KB comprimidos; a área do gerente já é separada.
  build: { chunkSizeWarningLimit: 600 },
})
