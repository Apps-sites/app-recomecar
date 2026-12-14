import type { ReactNode } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import FaixaDemo from './components/FaixaDemo'
import Layout from './components/Layout'
import { AuthProvider, ehEquipe, useAuth } from './lib/auth'
import CartaoVisitante from './pages/CartaoVisitante'
import DetalheVisitante from './pages/DetalheVisitante'
import Entrar from './pages/Entrar'
import Equipe from './pages/Equipe'
import NovaSenha from './pages/NovaSenha'
import Painel from './pages/Painel'
import QrCode from './pages/QrCode'

function Carregando() {
  return <p className="suave centro tela-cheia">Carregando…</p>
}

function AguardandoLiberacao() {
  const { perfil, sair, recarregarPerfil } = useAuth()
  const primeiro = perfil?.nome ? `, ${perfil.nome.split(' ')[0]}` : ''
  if (perfil?.papel === 'recusado')
    return (
      <main className="publico">
        <section className="cartao">
          <h1>Acesso não autorizado</h1>
          <p>O administrador não autorizou esta conta na área da equipe.</p>
          <p className="suave">Se achar que foi um engano, fale com o pastor ou com a secretaria.</p>
          <button className="link" onClick={sair}>
            Sair
          </button>
        </section>
      </main>
    )
  return (
    <main className="publico">
      <section className="cartao">
        <h1>Quase lá{primeiro}!</h1>
        <p>Sua conta foi criada. Agora o administrador precisa autorizar o seu acesso à área da equipe.</p>
        <p className="suave">Assim que ele autorizar, toque em "Verificar de novo".</p>
        <button className="botao principal grande" onClick={recarregarPerfil}>
          Verificar de novo
        </button>
        <button className="link" onClick={sair}>
          Sair
        </button>
      </section>
    </main>
  )
}

function SoEquipe({ children }: { children: ReactNode }) {
  const { carregando, sessao, perfil, recuperandoSenha } = useAuth()
  if (carregando) return <Carregando />
  if (!sessao) return <Navigate to="/entrar" replace />
  if (recuperandoSenha) return <Navigate to="/nova-senha" replace />
  if (!perfil) return <Carregando />
  if (!ehEquipe(perfil)) return <AguardandoLiberacao />
  return <>{children}</>
}

function SoAdmin({ children }: { children: ReactNode }) {
  const { perfil } = useAuth()
  if (perfil?.papel !== 'admin') return <Navigate to="/" replace />
  return <>{children}</>
}

export default function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <FaixaDemo />
        <Routes>
          <Route path="/visitante" element={<CartaoVisitante />} />
          <Route path="/entrar" element={<Entrar />} />
          <Route path="/nova-senha" element={<NovaSenha />} />
          <Route
            element={
              <SoEquipe>
                <Layout />
              </SoEquipe>
            }
          >
            <Route path="/" element={<Painel />} />
            <Route path="/visitante/:id" element={<DetalheVisitante />} />
            <Route path="/qrcode" element={<QrCode />} />
            <Route
              path="/equipe"
              element={
                <SoAdmin>
                  <Equipe />
                </SoAdmin>
              }
            />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
    </AuthProvider>
  )
}
