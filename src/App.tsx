import type { ReactNode } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import FaixaDemo from './components/FaixaDemo'
import Layout from './components/Layout'
import { AuthProvider, ehAutorizado, useAcessos, useAuth, type Acessos } from './lib/auth'
import CartaoVisitante from './pages/CartaoVisitante'
import DetalheVisitante from './pages/DetalheVisitante'
import Entrar from './pages/Entrar'
import Equipe from './pages/Equipe'
import NovaSenha from './pages/NovaSenha'
import Painel from './pages/Painel'
import QrCode from './pages/QrCode'
import InicioPublico from './pages/Inicio'
import Cultos from './pages/publico/Cultos'
import EmBreve from './pages/publico/EmBreve'
import Igreja from './pages/publico/Igreja'
import MinisteriosIgreja from './pages/publico/MinisteriosIgreja'
import Aniversarios from './pages/equipe/Aniversarios'
import FichaPessoa from './pages/equipe/FichaPessoa'
import InicioEquipe from './pages/equipe/InicioEquipe'
import Ministerio from './pages/equipe/Ministerio'
import Ministerios from './pages/equipe/Ministerios'
import Pessoas from './pages/equipe/Pessoas'
import MeusDados from './pages/membro/MeusDados'
import MeusMinisterios from './pages/membro/MeusMinisterios'
import MinhaFamilia from './pages/membro/MinhaFamilia'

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
          <p>O administrador não autorizou esta conta no app.</p>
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
        <p>Sua conta foi criada. Agora o pastor ou a secretaria precisa autorizar o seu acesso ao app.</p>
        <p className="suave">Assim que autorizarem, toque em "Verificar de novo".</p>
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

function SoAutorizado({ children }: { children: ReactNode }) {
  const { carregando, sessao, perfil, recuperandoSenha } = useAuth()
  if (carregando) return <Carregando />
  if (!sessao) return <Navigate to="/entrar" replace />
  if (recuperandoSenha) return <Navigate to="/nova-senha" replace />
  if (!perfil) return <Carregando />
  if (!ehAutorizado(perfil)) return <AguardandoLiberacao />
  return <>{children}</>
}

/** Só abre a tela se a pessoa tiver aquele acesso; senão volta para o início */
function Exige({ acesso, children }: { acesso: keyof Acessos; children: ReactNode }) {
  const acessos = useAcessos()
  if (!acessos[acesso]) return <Navigate to="/" replace />
  return <>{children}</>
}

export default function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <FaixaDemo />
        <Routes>
          <Route path="/" element={<InicioPublico />} />
          <Route path="/igreja" element={<Igreja />} />
          <Route path="/cultos" element={<Cultos />} />
          <Route path="/ministerios" element={<MinisteriosIgreja />} />
          <Route path="/em-breve/:id" element={<EmBreve />} />
          <Route path="/visitante" element={<CartaoVisitante />} />
          <Route path="/entrar" element={<Entrar />} />
          <Route path="/nova-senha" element={<NovaSenha />} />
          {/* Área do membro: a página inicial escura + estas telas */}
          <Route path="/membro" element={<SoAutorizado><Navigate to="/" replace /></SoAutorizado>} />
          <Route path="/membro/dados" element={<SoAutorizado><MeusDados /></SoAutorizado>} />
          <Route path="/membro/familia" element={<SoAutorizado><MinhaFamilia /></SoAutorizado>} />
          <Route path="/membro/ministerios" element={<SoAutorizado><MeusMinisterios /></SoAutorizado>} />
          {/* Área da equipe */}
          <Route
            element={
              <SoAutorizado>
                <Layout />
              </SoAutorizado>
            }
          >
            <Route path="/equipe" element={<Exige acesso="equipe"><InicioEquipe /></Exige>} />
            <Route path="/equipe/visitantes" element={<Exige acesso="visitantes"><Painel /></Exige>} />
            <Route path="/equipe/visitantes/:id" element={<Exige acesso="visitantes"><DetalheVisitante /></Exige>} />
            <Route path="/equipe/qrcode" element={<Exige acesso="visitantes"><QrCode /></Exige>} />
            <Route path="/equipe/pessoas" element={<Exige acesso="secretaria"><Pessoas /></Exige>} />
            <Route path="/equipe/pessoas/:id" element={<Exige acesso="secretaria"><FichaPessoa /></Exige>} />
            <Route path="/equipe/ministerios" element={<Exige acesso="ministerios"><Ministerios /></Exige>} />
            <Route path="/equipe/ministerios/:id" element={<Exige acesso="ministerios"><Ministerio /></Exige>} />
            <Route path="/equipe/aniversarios" element={<Exige acesso="ministerios"><Aniversarios /></Exige>} />
            <Route path="/equipe/acessos" element={<Exige acesso="admin"><Equipe /></Exige>} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
    </AuthProvider>
  )
}
