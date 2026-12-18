// Moldura da área da equipe: barra do topo, menu lateral (computador)
// e barra de abas embaixo (celular), diferente para cada nível de acesso.
import {
  Bell,
  CalendarDays,
  ClipboardList,
  House,
  LayoutGrid,
  LogOut,
  Megaphone,
  Type,
  UserRound,
  Users,
  UsersRound,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAcessos, useAuth, type Nivel } from '../lib/auth'
import { carregarNotificacoes, ouvirNotificacoes, type Notificacao } from '../lib/equipe'
import { Avatar } from './equipe/ui'
import SeletorLetra from './SeletorLetra'

type Item = { para: string; nome: string; icone: LucideIcon; tambem?: string[] }

const ADMIN_TAMBEM = [
  '/equipe/admin',
  '/equipe/solicitacoes',
  '/equipe/servos',
  '/equipe/relatorios',
  '/equipe/registro',
  '/equipe/escalas',
  '/equipe/comunicados',
  '/equipe/ministerios',
  '/equipe/visitantes',
  '/equipe/qrcode',
  '/equipe/aniversarios',
  '/equipe/acessos',
]

export const NAVEGACAO: Record<Nivel, Item[]> = {
  admin: [
    { para: '/equipe', nome: 'Início', icone: House },
    { para: '/equipe/pessoas', nome: 'Pessoas', icone: Users },
    { para: '/equipe/agenda', nome: 'Agenda', icone: CalendarDays },
    { para: '/equipe/admin', nome: 'Gestão', icone: LayoutGrid, tambem: ADMIN_TAMBEM },
  ],
  lider: [
    { para: '/equipe', nome: 'Início', icone: House },
    { para: '/equipe/ministerios', nome: 'Equipe', icone: UsersRound, tambem: ['/equipe/ministerios', '/equipe/aniversarios'] },
    { para: '/equipe/escalas', nome: 'Escalas', icone: ClipboardList },
    { para: '/equipe/agenda', nome: 'Agenda', icone: CalendarDays },
    { para: '/equipe/comunicados', nome: 'Avisos', icone: Megaphone },
  ],
  servo: [
    { para: '/equipe', nome: 'Início', icone: House },
    { para: '/equipe/escalas', nome: 'Escalas', icone: ClipboardList },
    { para: '/equipe/comunicados', nome: 'Comunicados', icone: Megaphone },
    { para: '/equipe/perfil', nome: 'Perfil', icone: UserRound },
  ],
}

const NOME_NIVEL: Record<Nivel, string> = { admin: 'Administrador', lider: 'Líder de ministério', servo: 'Servo' }

function ativo(item: Item, caminho: string): boolean {
  if (item.para === '/equipe') return caminho === '/equipe'
  return [item.para, ...(item.tambem ?? [])].some((p) => caminho === p || caminho.startsWith(p + '/'))
}

/** Notificações da pessoa (recalcula ao trocar de tela ou quando algo muda) */
export function useNotificacoes(): Notificacao[] | null {
  const { perfil, pessoa, servoDe, liderDe } = useAuth()
  const acessos = useAcessos()
  const local = useLocation()
  const [lista, setLista] = useState<Notificacao[] | null>(null)
  const [versao, setVersao] = useState(0)
  useEffect(() => ouvirNotificacoes(() => setVersao((v) => v + 1)), [])
  useEffect(() => {
    let vivo = true
    if (!acessos.equipe) return
    carregarNotificacoes({ acessos, servoDe, liderDe }, perfil, pessoa?.id).then((n) => vivo && setLista(n))
    return () => {
      vivo = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [local.pathname, versao, perfil?.id, pessoa?.id, servoDe.join(), liderDe.join(), acessos.nivel])
  return lista
}

export default function Layout() {
  const { perfil, pessoa, sair } = useAuth()
  const acessos = useAcessos()
  const local = useLocation()
  const [mostrarLetra, setMostrarLetra] = useState(false)
  const notificacoes = useNotificacoes()
  const nivel = acessos.nivel ?? 'servo'
  const itens = NAVEGACAO[nivel]
  const nome = pessoa?.nome || perfil?.nome || perfil?.email || ''
  const quantas = notificacoes?.filter((n) => !n.lida).length ?? 0

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [local.pathname])

  return (
    <div className="eq">
      <aside className="eq-lateral" aria-label="Menu da equipe">
        <Link to="/equipe" className="eq-marca">
          <img src={`${import.meta.env.BASE_URL}icons/icon-192.png`} alt="" width={40} height={40} />
          <span>
            <strong>Recomeçar</strong>
            <small>Área da equipe</small>
          </span>
        </Link>
        <nav className="eq-lateral-nav">
          {itens.map((i) => (
            <NavLink key={i.para} to={i.para} end className={() => (ativo(i, local.pathname) ? 'ativo' : '')}>
              <i.icone size={20} strokeWidth={1.8} aria-hidden="true" />
              {i.nome}
            </NavLink>
          ))}
          <NavLink to="/equipe/notificacoes" className={({ isActive }) => (isActive ? 'ativo' : '')}>
            <Bell size={20} strokeWidth={1.8} aria-hidden="true" />
            Notificações
            {quantas > 0 && <span className="eq-contador">{quantas}</span>}
          </NavLink>
          {nivel !== 'servo' && (
            <NavLink to="/equipe/perfil" className={({ isActive }) => (isActive ? 'ativo' : '')}>
              <UserRound size={20} strokeWidth={1.8} aria-hidden="true" />
              Meu perfil
            </NavLink>
          )}
        </nav>
        <div className="eq-lateral-pe">
          <Link to="/equipe/perfil" className="eq-eu">
            <Avatar nome={nome} foto={perfil?.foto} tamanho="p" />
            <span>
              <strong>{nome}</strong>
              <small>{NOME_NIVEL[nivel]}</small>
            </span>
          </Link>
          <Link to="/" className="eq-lateral-link">
            <House size={18} aria-hidden="true" /> Página inicial do app
          </Link>
          <button className="eq-lateral-link" onClick={sair}>
            <LogOut size={18} aria-hidden="true" /> Sair
          </button>
        </div>
      </aside>

      <div className="eq-principal">
        <header className="eq-topo">
          <Link to="/equipe" className="eq-marca eq-marca-topo">
            <img src={`${import.meta.env.BASE_URL}icons/icon-192.png`} alt="" width={36} height={36} />
            <span>
              <strong>Igreja Batista Recomeçar</strong>
              <small>Área da equipe</small>
            </span>
          </Link>
          <div className="eq-topo-acoes">
            <button
              className={mostrarLetra ? 'eq-botao-icone ativo' : 'eq-botao-icone'}
              onClick={() => setMostrarLetra(!mostrarLetra)}
              aria-expanded={mostrarLetra}
              aria-label="Tamanho da letra"
              title="Tamanho da letra"
            >
              <Type size={20} aria-hidden="true" />
            </button>
            <Link to="/equipe/notificacoes" className="eq-botao-icone" aria-label={`Notificações${quantas ? `: ${quantas} novas` : ''}`}>
              <Bell size={20} aria-hidden="true" />
              {quantas > 0 && <span className="eq-ponto">{quantas > 9 ? '9+' : quantas}</span>}
            </Link>
            <Link to="/equipe/perfil" className="eq-topo-avatar" aria-label="Meu perfil">
              <Avatar nome={nome} foto={perfil?.foto} tamanho="p" />
            </Link>
          </div>
        </header>

        {mostrarLetra && (
          <div className="eq-letra">
            <SeletorLetra />
          </div>
        )}

        <main className="eq-conteudo" key={local.pathname}>
          <Outlet />
        </main>
      </div>

      <nav className="eq-abas" aria-label="Navegação">
        {itens.map((i) => (
          <NavLink key={i.para} to={i.para} end className={() => (ativo(i, local.pathname) ? 'ativo' : '')}>
            <i.icone size={22} strokeWidth={1.8} aria-hidden="true" />
            <span>{i.nome}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
