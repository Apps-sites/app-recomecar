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
  MapPin,
  Megaphone,
  Settings,
  UserPlus,
  type LucideIcon,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { IconeFacebook, IconeInstagram, IconeYoutube } from '../components/Icones'
import SeletorLetra from '../components/SeletorLetra'
import { BIBLIA_URL, IGREJA, REDES } from '../config'
import { useAuth } from '../lib/auth'
import { linkComoChegar, proximoCulto } from '../lib/cultos'

type Atalho = { nome: string; icone: LucideIcon; para?: string; externo?: string; emBreve?: boolean }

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
  const { sessao, perfil, pessoa } = useAuth()
  const [ajustes, setAjustes] = useState(false)
  const culto = proximoCulto()
  const nome = pessoa?.nome || perfil?.nome || ''
  const redes = [
    { nome: 'Instagram', url: REDES.instagram, Icone: IconeInstagram },
    { nome: 'Facebook', url: REDES.facebook, Icone: IconeFacebook },
    { nome: 'YouTube', url: REDES.youtube, Icone: IconeYoutube },
  ]

  return (
    <div className="inicio">
      <header className="inicio-topo">
        <button className="inicio-icone" onClick={() => setAjustes(!ajustes)} aria-expanded={ajustes} aria-label="Ajustes: tamanho da letra">
          <Settings size={28} strokeWidth={1.75} aria-hidden="true" />
        </button>
        <Link to={sessao ? '/membro' : '/entrar'} className="inicio-icone" aria-label={sessao ? 'Minha área' : 'Entrar'}>
          {sessao && nome ? <span className="inicio-avatar">{nome.trim()[0]}</span> : <CircleUserRound size={30} strokeWidth={1.75} aria-hidden="true" />}
        </Link>
      </header>
      {ajustes && (
        <div className="inicio-ajustes">
          <SeletorLetra />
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

      <nav className="atalhos" aria-label="Menu">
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
        <Link to="/membro">Área do membro</Link>
        <span aria-hidden="true">·</span>
        <Link to="/equipe">Área da equipe</Link>
      </footer>
    </div>
  )
}
