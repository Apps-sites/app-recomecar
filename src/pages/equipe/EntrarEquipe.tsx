// Entrada da área da equipe (login) — com link para o cadastro de servos
import { CalendarCheck, LockKeyhole, Megaphone, UsersRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import logo from '../../assets/logo.png'
import { LOGIN_GOOGLE, MODO_DEMO } from '../../config'
import { useAuth } from '../../lib/auth'
import { supabase, traduzErro } from '../../lib/supabase'
import { IconeGoogle } from '../Entrar'

/** Depois do login pelo Google, o app volta para a área da equipe */
export const CHAVE_IR_PARA = 'recomecar-ir-para'

export function MolduraEntrada({ children }: { children: React.ReactNode }) {
  return (
    <div className="eq eq-entrada">
      <aside className="eq-entrada-marca">
        <Link to="/" className="eq-entrada-logo">
          <img src={logo} alt="Igreja Batista Recomeçar" />
        </Link>
        <h1>Área da equipe</h1>
        <p>Escalas, comunicados e ministérios da Igreja Batista Recomeçar em um só lugar.</p>
        <ul>
          <li>
            <CalendarCheck size={20} aria-hidden="true" /> Confirme suas escalas
          </li>
          <li>
            <Megaphone size={20} aria-hidden="true" /> Receba os comunicados do seu ministério
          </li>
          <li>
            <UsersRound size={20} aria-hidden="true" /> Acompanhe a sua equipe
          </li>
        </ul>
      </aside>
      <main className="eq-entrada-conteudo">{children}</main>
    </div>
  )
}

export default function EntrarEquipe() {
  const { sessao, carregando } = useAuth()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)

  if (!carregando && sessao) return <Navigate to="/equipe" replace />

  async function google() {
    setErro('')
    setOcupado(true)
    sessionStorage.setItem(CHAVE_IR_PARA, '/equipe')
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin + window.location.pathname },
    })
    if (error) {
      setErro(traduzErro(error.message))
      setOcupado(false)
    }
  }

  async function entrar(e: FormEvent) {
    e.preventDefault()
    setErro('')
    setOcupado(true)
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: senha })
    setOcupado(false)
    if (error) setErro(traduzErro(error.message))
  }

  return (
    <MolduraEntrada>
      <section className="eq-cartao eq-form eq-entrada-cartao">
        <span className="eq-icone-titulo" aria-hidden="true">
          <LockKeyhole size={22} />
        </span>
        <h2>Entrar</h2>
        <p className="eq-suave">Para servos, líderes e administração.</p>
        {MODO_DEMO && <p className="eq-aviso">Demonstração: qualquer botão entra sem senha, como a pessoa escolhida em "Ver como".</p>}
        {LOGIN_GOOGLE && (
          <>
            <button type="button" className="eq-btn eq-btn-google eq-btn-largo" onClick={google} disabled={ocupado}>
              <IconeGoogle /> Continuar com o Google
            </button>
            <div className="eq-divisor">
              <span>ou com e-mail</span>
            </div>
          </>
        )}
        <form onSubmit={entrar} className="eq-form">
          <label className="eq-campo">
            <span>E-mail</span>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required={!MODO_DEMO} />
          </label>
          <label className="eq-campo">
            <span>Senha</span>
            <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="current-password" required={!MODO_DEMO} />
          </label>
          {erro && (
            <p className="eq-erro" role="alert">
              {erro}
            </p>
          )}
          <button className="eq-btn eq-btn-principal eq-btn-largo" disabled={ocupado}>
            {ocupado ? 'Aguarde…' : 'Entrar'}
          </button>
        </form>
        <Link to="/entrar" className="eq-link">
          Esqueci a senha
        </Link>
        <div className="eq-entrada-cadastro">
          <span>Ainda não tem conta? Peça ao líder do seu ministério ou ao administrador para criar.</span>
          <Link to="/entrar?primeiro=1" className="eq-btn eq-btn-suave eq-btn-largo">
            Primeiro acesso
          </Link>
        </div>
      </section>
      <Link to="/" className="eq-link eq-entrada-voltar">
        ← Voltar para a página inicial
      </Link>
    </MolduraEntrada>
  )
}
