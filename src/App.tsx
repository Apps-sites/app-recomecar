import type { ReactNode } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import FaixaDemo from './components/FaixaDemo'
import Layout from './components/Layout'
import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { AuthProvider, ehAutorizado, useAcessos, useAuth, type Acessos } from './lib/auth'
import { aguardaEquipe } from './lib/supabase'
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
import Oracao from './pages/publico/Oracao'
import Aniversarios from './pages/equipe/Aniversarios'
import FichaPessoa from './pages/equipe/FichaPessoa'
import InicioEquipe from './pages/equipe/InicioEquipe'
import Ministerio from './pages/equipe/Ministerio'
import Ministerios from './pages/equipe/Ministerios'
import Pessoas from './pages/equipe/Pessoas'
import Administracao from './pages/equipe/Administracao'
import Agenda from './pages/equipe/Agenda'
import { AguardandoEquipe, SemAcessoEquipe } from './pages/equipe/Aguardando'
import CriarConta from './pages/equipe/CriarConta'
import Comunicados from './pages/equipe/Comunicados'
import EntrarEquipe, { CHAVE_IR_PARA } from './pages/equipe/EntrarEquipe'
import Escala from './pages/equipe/Escala'
import EscalaForm from './pages/equipe/EscalaForm'
import EscalaMes from './pages/equipe/EscalaMes'
import Escalas from './pages/equipe/Escalas'
import MinisterioForm from './pages/equipe/MinisterioForm'
import Notificacoes from './pages/equipe/Notificacoes'
import Perfil from './pages/equipe/Perfil'
import Registro from './pages/equipe/Registro'
import Relatorios from './pages/equipe/Relatorios'
import Servos from './pages/equipe/Servos'
import Solicitacoes from './pages/equipe/Solicitacoes'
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
        <p>Sua conta foi criada. Agora o administrador precisa liberar o seu acesso ao app.</p>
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

/** Área da equipe: sem login vai para a entrada da equipe; pendente vê a tela de espera */
function SoEquipe({ children }: { children: ReactNode }) {
  const { carregando, sessao, perfil, recuperandoSenha } = useAuth()
  const acessos = useAcessos()
  if (carregando) return <Carregando />
  if (!sessao) return <Navigate to="/equipe/entrar" replace />
  if (recuperandoSenha) return <Navigate to="/nova-senha" replace />
  if (!perfil) return <Carregando />
  if (!ehAutorizado(perfil)) return <AguardandoEquipe />
  if (!acessos.equipe) return aguardaEquipe(perfil) ? <AguardandoEquipe /> : <SemAcessoEquipe />
  return <>{children}</>
}

/** Só abre a tela se a pessoa tiver aquele acesso; senão volta para o início da equipe */
function Exige({ acesso, children }: { acesso: Exclude<keyof Acessos, 'nivel'>; children: ReactNode }) {
  const acessos = useAcessos()
  if (!acessos[acesso]) return <Navigate to="/equipe" replace />
  return <>{children}</>
}

/** Depois do login pelo Google iniciado na área da equipe, volta para ela */
function VoltarParaEquipe() {
  const { sessao } = useAuth()
  const navegar = useNavigate()
  useEffect(() => {
    const destino = sessionStorage.getItem(CHAVE_IR_PARA)
    if (sessao && destino) {
      sessionStorage.removeItem(CHAVE_IR_PARA)
      navegar(destino, { replace: true })
    }
  }, [sessao, navegar])
  return null
}

export default function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <FaixaDemo />
        <VoltarParaEquipe />
        <Routes>
          <Route path="/" element={<InicioPublico />} />
          <Route path="/igreja" element={<Igreja />} />
          <Route path="/cultos" element={<Cultos />} />
          <Route path="/ministerios" element={<MinisteriosIgreja />} />
          <Route path="/oracao" element={<Oracao />} />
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
          <Route path="/equipe/entrar" element={<EntrarEquipe />} />
          <Route path="/equipe/cadastro" element={<Navigate to="/equipe/entrar" replace />} />
          <Route
            element={
              <SoEquipe>
                <Layout />
              </SoEquipe>
            }
          >
            <Route path="/equipe" element={<InicioEquipe />} />
            <Route path="/equipe/escalas" element={<Escalas />} />
            <Route path="/equipe/escalas/nova" element={<Exige acesso="gerir"><EscalaForm /></Exige>} />
            <Route path="/equipe/escalas/mes" element={<Exige acesso="gerir"><EscalaMes /></Exige>} />
            <Route path="/equipe/escalas/:id" element={<Escala />} />
            <Route path="/equipe/escalas/:id/editar" element={<Exige acesso="gerir"><EscalaForm /></Exige>} />
            <Route path="/equipe/comunicados" element={<Comunicados />} />
            <Route path="/equipe/agenda" element={<Agenda />} />
            <Route path="/equipe/perfil" element={<Perfil />} />
            <Route path="/equipe/notificacoes" element={<Notificacoes />} />
            <Route path="/equipe/ministerios" element={<Exige acesso="ministerios"><Ministerios /></Exige>} />
            <Route path="/equipe/ministerios/novo" element={<Exige acesso="secretaria"><MinisterioForm /></Exige>} />
            <Route path="/equipe/ministerios/:id" element={<Exige acesso="ministerios"><Ministerio /></Exige>} />
            <Route path="/equipe/ministerios/:id/editar" element={<Exige acesso="secretaria"><MinisterioForm /></Exige>} />
            <Route path="/equipe/aniversarios" element={<Exige acesso="aniversarios"><Aniversarios /></Exige>} />
            <Route path="/equipe/visitantes" element={<Exige acesso="visitantes"><Painel /></Exige>} />
            <Route path="/equipe/visitantes/:id" element={<Exige acesso="visitantes"><DetalheVisitante /></Exige>} />
            <Route path="/equipe/qrcode" element={<Exige acesso="visitantes"><QrCode /></Exige>} />
            <Route path="/equipe/pessoas" element={<Exige acesso="secretaria"><Pessoas /></Exige>} />
            <Route path="/equipe/pessoas/:id" element={<Exige acesso="secretaria"><FichaPessoa /></Exige>} />
            <Route path="/equipe/admin" element={<Exige acesso="secretaria"><Administracao /></Exige>} />
            <Route path="/equipe/servos" element={<Exige acesso="secretaria"><Servos /></Exige>} />
            <Route path="/equipe/relatorios" element={<Exige acesso="secretaria"><Relatorios /></Exige>} />
            <Route path="/equipe/contas/nova" element={<Exige acesso="criarContas"><CriarConta /></Exige>} />
            <Route path="/equipe/solicitacoes" element={<Exige acesso="gerir"><Solicitacoes /></Exige>} />
            <Route path="/equipe/registro" element={<Exige acesso="admin"><Registro /></Exige>} />
            <Route path="/equipe/acessos" element={<Exige acesso="admin"><Equipe /></Exige>} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
    </AuthProvider>
  )
}
