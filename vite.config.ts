import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// O app é publicado em https://<usuario>.github.io/app-recomecar/
export default defineConfig({
  base: '/app-recomecar/',
  plugins: [react()],
})
