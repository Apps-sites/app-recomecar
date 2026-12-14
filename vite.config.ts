import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// O app é publicado em https://<usuario>.github.io/recomecar-digital/
export default defineConfig({
  base: '/recomecar-digital/',
  plugins: [react()],
})
