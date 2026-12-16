import { useState, type FormEvent } from 'react'
import { Navigate, useSearchParams } from 'react-router-dom'
import { Voltar } from '../components/Blocos'
import logo from '../assets/logo.png'
import { IGREJA, LOGIN_APPLE, LOGIN_GOOGLE, MODO_DEMO } from '../config'
import { useAuth } from '../lib/auth'
import { supabase, traduzErro } from '../lib/supabase'

type Modo = 'entrar' | 'criar' | 'esqueci'

function urlDoApp(): string {
  return window.location.origin + window.location.pathname
}

export default function Entrar() {
  const { sessao, carregando } = useAuth()
  const [params] = useSearchParams()
  const [modo, setModo] = useState<Modo>(params.get('primeiro') ? 'criar' : 'entrar')
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState(() => {
    const e = sessionStorage.getItem('recomecar-erro-login')
    sessionStorage.removeItem('recomecar-erro-login')
    return e ? traduzErro(e) : ''
  })
  const [aviso, setAviso] = useState('')
  const [ocupado, setOcupado] = useState(false)

  if (!carregando && sessao) return <Navigate to="/" replace />

  async function entrarCom(provedor: 'google' | 'apple') {
    setErro('')
    setAviso('')
    setOcupado(true)
    const { error } = await supabase.auth.signInWithOAuth({
      provider: provedor,
      options: { redirectTo: urlDoApp() },
    })
    // Sem erro, o navegador vai para a página do Google ou da Apple
    if (error) {
      setErro(traduzErro(error.message))
      setOcupado(false)
    }
  }

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setErro('')
    setAviso('')
    setOcupado(true)
    try {
      if (modo === 'entrar') {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: senha })
        if (error) setErro(traduzErro(error.message))
      } else if (modo === 'criar') {
        if (nome.trim().length < 2) {
          setErro('Digite seu nome.')
          return
        }
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password: senha,
          options: { data: { nome: nome.trim() }, emailRedirectTo: urlDoApp() },
        })
        if (error) setErro(traduzErro(error.message))
        else if (!data.session)
          setAviso('Senha criada! Enviamos um link para o seu e-mail. Abra o link para confirmar e depois entre aqui.')
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: urlDoApp(),
        })
        if (error) setErro(traduzErro(error.message))
        else setAviso('Se este e-mail tiver uma conta, enviamos um link para criar uma nova senha.')
      }
    } finally {
      setOcupado(false)
    }
  }

  return (
    <main className="publico">
      <Voltar para="/" texto="Início" />
      <img src={logo} alt={IGREJA.nome} className="publico-logo" />
      <section className="cartao">
        <h1>{modo === 'entrar' ? 'Entrar no app' : modo === 'criar' ? 'Primeiro acesso' : 'Recuperar senha'}</h1>
        <p className="suave">
          {modo === 'criar'
            ? 'Sua conta é criada pelo administrador ou pelo líder do seu ministério. Use o mesmo e-mail que eles cadastraram e crie a sua senha, ou entre com o Google.'
            : 'Para membros e equipe da igreja. A conta é criada pela igreja.'}
        </p>
        {MODO_DEMO && (
          <p className="aviso">Demonstração: qualquer botão entra sem senha, como a pessoa escolhida em "Ver como".</p>
        )}
        {modo !== 'esqueci' && (LOGIN_GOOGLE || LOGIN_APPLE) && (
          <div className="sociais">
            {LOGIN_GOOGLE && (
              <button type="button" className="botao social google" disabled={ocupado} onClick={() => entrarCom('google')}>
                <IconeGoogle />
                Continuar com o Google
              </button>
            )}
            {LOGIN_APPLE && (
              <button type="button" className="botao social apple" disabled={ocupado} onClick={() => entrarCom('apple')}>
                <IconeApple />
                Continuar com a Apple
              </button>
            )}
            <div className="divisor">
              <span>ou com e-mail</span>
            </div>
          </div>
        )}
        <form onSubmit={enviar}>
          {modo === 'criar' && (
            <label>
              Seu nome
              <input value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" required />
            </label>
          )}
          <label>
            E-mail
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
          </label>
          {modo !== 'esqueci' && (
            <label>
              Senha
              <input
                type="password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                autoComplete={modo === 'criar' ? 'new-password' : 'current-password'}
                minLength={6}
                required
              />
            </label>
          )}
          {erro && <p className="erro" role="alert">{erro}</p>}
          {aviso && <p className="aviso" role="status">{aviso}</p>}
          <button className="botao principal grande" disabled={ocupado}>
            {ocupado ? 'Aguarde…' : modo === 'entrar' ? 'Entrar' : modo === 'criar' ? 'Criar minha senha' : 'Enviar link'}
          </button>
        </form>
        <div className="links-modo">
          {modo !== 'entrar' && (
            <button className="link" onClick={() => setModo('entrar')}>
              Já tenho conta
            </button>
          )}
          {modo !== 'criar' && (
            <button className="link" onClick={() => setModo('criar')}>
              Primeiro acesso
            </button>
          )}
          {modo !== 'esqueci' && (
            <button className="link" onClick={() => setModo('esqueci')}>
              Esqueci a senha
            </button>
          )}
        </div>
      </section>
    </main>
  )
}

export function IconeGoogle() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  )
}

function IconeApple() {
  return (
    <svg width="18" height="20" viewBox="0 0 814 1000" aria-hidden>
      <path
        fill="currentColor"
        d="M788.1 340.9c-5.8 4.5-108.2 62.2-108.2 190.5 0 148.4 130.3 200.9 134.2 202.2-.6 3.2-20.7 71.9-68.7 141.9-42.8 61.6-87.5 123.1-155.5 123.1s-85.5-39.5-164-39.5c-76.5 0-103.7 40.8-165.9 40.8s-105.6-57-155.5-127C46.7 790.7 0 663 0 541.8c0-194.4 126.4-297.5 250.8-297.5 66.1 0 121.2 43.4 162.7 43.4 39.5 0 101.1-46 176.3-46 28.5 0 130.9 2.6 198.3 99.2zm-234-181.5c31.1-36.9 53.1-88.1 53.1-139.3 0-7.1-.6-14.3-1.9-20.1-50.6 1.9-110.8 33.7-147.1 75.8-28.5 32.4-55.1 83.6-55.1 135.5 0 7.8 1.3 15.6 1.9 18.1 3.2.6 8.4 1.3 13.6 1.3 45.4 0 102.5-30.4 135.5-71.3z"
      />
    </svg>
  )
}
