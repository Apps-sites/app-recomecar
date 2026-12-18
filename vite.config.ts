import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Na Vercel o app fica na raiz (https://recomecar.vercel.app/);
// no GitHub Pages, em https://apps-sites.github.io/app-recomecar/
export default defineConfig({
  base: process.env.VERCEL ? '/' : '/app-recomecar/',
  plugins: [react()],
})
