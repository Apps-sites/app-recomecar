import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './equipe.css'
import App from './App.tsx'
import { aplicarLetra } from './lib/letra'

aplicarLetra()

// Volta do Google com erro (por exemplo, e-mail que a igreja não cadastrou):
// guarda a mensagem e abre a tela de entrar
{
  const busca = new URLSearchParams(window.location.search)
  const hash = new URLSearchParams(window.location.hash.replace(/^#\/?/, ''))
  const erro = busca.get('error_description') || hash.get('error_description')
  if (erro) {
    sessionStorage.setItem('recomecar-erro-login', erro)
    window.history.replaceState(null, '', window.location.pathname + '#/entrar')
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
