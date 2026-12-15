import {
  BookOpen,
  BookOpenText,
  CalendarDays,
  Church,
  CircleUserRound,
  Clock,
  GraduationCap,
  HandCoins,
  HandHeart,
  HeartHandshake,
  House,
  IdCard,
  LogOut,
  MapPin,
  Megaphone,
  Settings,
  UserPlus,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { IconeFacebook, IconeInstagram, IconeYoutube } from '../components/Icones'
import SeletorLetra from '../components/SeletorLetra'
import { BIBLIA_URL, IGREJA, REDES } from '../config'
import { ehAutorizado, useAcessos, useAuth } from '../lib/auth'
import { diasParaAniversario, idade } from '../lib/datas'
import { usePedidosDeAcesso } from '../lib/pedidos'
import { primeiroNome } from '../lib/whatsapp'
import { linkComoChegar, proximoCulto } from '../lib/cultos'

type Atalho = { nome: string; icone: LucideIcon; para?: string; externo?: string; emBreve?: boolean }

const MINHA_AREA: Atalho[] = [
  { nome: 'Meus dados', icone: IdCard, para: '/membro/dados' },
  { nome: 'Minha família', icone: House, para: '/membro/familia' },
  { nome: 'Meus ministérios', icone: Users, para: '/membro/ministerios' },
]

const ATALHOS: Atalho[] = [
  { nome: 'Igreja', icone: Church, para: '/igreja' },
  { nome: 'Cultos', icone: Clock, para: '/cultos' },
  { nome: 'Ministérios', icone: HeartHandshake, para: '/ministerios' },
  { nome: 'Sou visitante', icone: UserPlus, para: '/visitante' },
  { nome: 'Agenda', icone: CalendarDays, para: '/em-breve/agenda', emBreve: true },
  { nome: 'Avisos', icone: Megaphone, para: '/em-breve/avisos', emBreve: true },
  { nome: 'Pedir oração', icone: HandHeart, para: '/em-breve/oracao', emBreve: true },
  { nome: 'Bíblia', icone: BookOpen, externo: BIBLIA_URL },
  { nome: 'Devocional', icone: BookOpenText, para: '/em-breve/devocional', emBreve: true },
  { nome: 'Escola bíblica', icone: GraduationCap, para: '/em-breve/escola-biblica', emBreve: true },
  { nome: 'Contribuir', icone: HandCoins, para: '/em-breve/contribuir', emBreve: true },
  { nome: 'Como chegar', icone: MapPin, externo: linkComoChegar(IGREJA.endereco) },
]

function Botao({ a }: { a: Atalho }) {
  const Icone = a.icone
  const miolo: ReactNode = (
    <>
      <span className="atalho-circulo">
        <Icone size={30} strokeWidth={1.75} aria-hidden="true" />
      </span>
      <span className="atalho-nome">{a.nome}</span>
      {a.emBreve && <span className="atalho-breve">em breve</span>}
    </>
  )
  if (a.externo)
    return (
      <a className="atalho" href={a.externo} target="_blank" rel="noreferrer">
        {miolo}
      </a>
    )
  return (
    <Link className={a.emBreve ? 'atalho breve' : 'atalho'} to={a.para!}>
      {miolo}
    </Link>
  )
}

export default function Inicio() {
  const { sessao, perfil, pessoa, sair } = useAuth()
  const acessos = useAcessos()
  const pedidos = usePedidosDeAcesso()
  const [painel, setPainel] = useState<'ajustes' | 'perfil' | null>(null)
  const culto = proximoCulto()
  const nome = pessoa?.nome || perfil?.nome || ''
  const autorizado = ehAutorizado(perfil)
  const aguardando = !!sessao && !!perfil && !autorizado
  const aniversario = pessoa?.nascimento && diasParaAniversario(pessoa.nascimento) === 0
  const redes = [
    { nome: 'Instagram', url: REDES.instagram, Icone: IconeInstagram },
    { nome: 'Facebook', url: REDES.facebook, Icone: IconeFacebook },
    { nome: 'YouTube', url: REDES.youtube, Icone: IconeYoutube },
  ]
  const alternar = (p: 'ajustes' | 'perfil') => setPainel(painel === p ? null : p)

  return (
    <div className="inicio">
      <header className="inicio-topo">
        <button className="inicio-icone" onClick={() => alternar('ajustes')} aria-expanded={painel === 'ajustes'} aria-label="Ajustes: tamanho da letra">
          <Settings size={28} strokeWidth={1.75} aria-hidden="true" />
        </button>
        {sessao ? (
          <button className="inicio-icone" onClick={() => alternar('perfil')} aria-expanded={painel === 'perfil'} aria-label="Meu perfil">
            {nome ? <span className="inicio-avatar">{nome.trim()[0]}</span> : <CircleUserRound size={30} strokeWidth={1.75} aria-hidden="true" />}
            {pedidos > 0 && <span className="inicio-ponto" aria-label={`${pedidos} pedidos de acesso`} />}
          </button>
        ) : (
          <Link to="/entrar" className="inicio-icone" aria-label="Entrar">
            <CircleUserRound size={30} strokeWidth={1.75} aria-hidden="true" />
          </Link>
        )}
      </header>
      {painel === 'ajustes' && (
        <div className="inicio-ajustes">
          <SeletorLetra />
        </div>
      )}
      {painel === 'perfil' && sessao && (
        <div className="inicio-menu" role="menu">
          <p>
            <strong>{nome || perfil?.email}</strong>
          </p>
          {autorizado && (
            <Link to="/membro/dados" role="menuitem">
              <IdCard size={22} aria-hidden="true" /> Meus dados
            </Link>
          )}
          {acessos.equipe && (
            <Link to="/equipe" role="menuitem">
              <Users size={22} aria-hidden="true" /> Área da equipe
              {pedidos > 0 && <span className="contador">{pedidos}</span>}
            </Link>
          )}
          <button role="menuitem" onClick={() => sair().then(() => setPainel(null))}>
            <LogOut size={22} aria-hidden="true" /> Sair
          </button>
        </div>
      )}

      <section className="inicio-marca">
        <div className="inicio-logo">
          <img src={`${import.meta.env.BASE_URL}icons/icon-512.png`} alt="" width={132} height={132} />
        </div>
        <p className="inicio-igreja">Igreja Batista</p>
        <h1>Recomeçar</h1>
        <p className="inicio-slogan">{IGREJA.slogan}</p>
        {culto && (
          <Link to="/cultos" className="inicio-culto">
            <span>Próximo culto</span>
            <strong>
              {culto.nome} · {culto.quando}
            </strong>
          </Link>
        )}
      </section>

      {autorizado && (
        <section className="minha-area">
          <h2>Olá{nome ? `, ${primeiroNome(nome)}` : ''}! 👋</h2>
          {aniversario && pessoa?.nascimento && (
            <p className="inicio-parabens">🎉 Feliz aniversário! Hoje você completa {idade(pessoa.nascimento)} anos.</p>
          )}
          <nav className="atalhos" aria-label="Minha área">
            {MINHA_AREA.map((a) => (
              <Botao key={a.nome} a={a} />
            ))}
          </nav>
        </section>
      )}
      {aguardando && (
        <section className="minha-area">
          <p className="inicio-aguardando">
            {perfil?.papel === 'recusado' ? '⛔ Esta conta está sem acesso ao app. Fale com o pastor ou com a secretaria.' : '⏳ Sua conta está sendo preparada. Tente de novo em instantes.'}{' '}
            <Link to="/membro">Ver situação</Link>
          </p>
        </section>
      )}

      <nav className="atalhos" aria-label="Menu da igreja">
        {ATALHOS.map((a) => (
          <Botao key={a.nome} a={a} />
        ))}
      </nav>

      <div className="redes">
        {redes.map(({ nome: n, url, Icone }) =>
          url ? (
            <a key={n} href={url} target="_blank" rel="noreferrer" className="rede" aria-label={n}>
              <Icone size={26} />
            </a>
          ) : (
            <Link key={n} to={`/em-breve/${n.toLowerCase()}`} className="rede breve" aria-label={`${n} (em breve)`}>
              <Icone size={26} />
            </Link>
          ),
        )}
      </div>

      <footer className="inicio-rodape">
        {!sessao && <Link to="/entrar">Entrar (membros)</Link>}
        {!sessao && <span aria-hidden="true">·</span>}
        {(!sessao || acessos.equipe) && <Link to="/equipe">Área da equipe</Link>}
      </footer>
    </div>
  )
}
