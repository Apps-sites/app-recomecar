import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import logo from '../assets/logo.png'
import { IGREJA } from '../config'
import { useAuth } from '../lib/auth'
import { supabase, traduzErro } from '../lib/supabase'

type Modo = 'entrar' | 'criar' | 'esqueci'

function urlDoApp(): string {
  return window.location.origin + window.location.pathname
}

export default function Entrar() {
  const { sessao, carregando } = useAuth()
  const [modo, setModo] = useState<Modo>('entrar')
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')
  const [ocupado, setOcupado] = useState(false)

  if (!carregando && sessao) return <Navigate to="/" replace />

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
          setAviso('Conta criada! Enviamos um link para o seu e-mail. Abra o link para confirmar e depois entre aqui.')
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
      <img src={logo} alt={IGREJA.nome} className="publico-logo" />
      <section className="cartao">
        <h1>{modo === 'entrar' ? 'Área da equipe' : modo === 'criar' ? 'Criar conta' : 'Recuperar senha'}</h1>
        <p className="suave">
          {modo === 'criar'
            ? 'Depois de criar a conta, o pastor libera o seu acesso.'
            : 'Para pastor, secretaria e equipe de acolhimento.'}
        </p>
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
            {ocupado ? 'Aguarde…' : modo === 'entrar' ? 'Entrar' : modo === 'criar' ? 'Criar conta' : 'Enviar link'}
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
              Criar conta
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
