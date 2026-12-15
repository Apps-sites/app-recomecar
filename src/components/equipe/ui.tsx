// Peças visuais da área da equipe (cartões, avatar, títulos, indicadores)
import { ChevronLeft, ChevronRight, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { iconeDoMinisterio, partesData } from '../../lib/equipe'
import type { Ministerio, StatusEscala } from '../../lib/supabase'
import { NOMES_STATUS_ESCALA } from '../../lib/supabase'

/** Título da página, com botão de voltar e ação opcional à direita */
export function Cabecalho(props: { titulo: string; subtitulo?: ReactNode; voltar?: string; acao?: ReactNode }) {
  if (!props.titulo)
    return (
      <header className="eq-cabecalho eq-cabecalho-curto">
        {props.voltar && (
          <Link to={props.voltar} className="eq-voltar" aria-label="Voltar">
            <ChevronLeft size={22} aria-hidden="true" />
            <span>Voltar</span>
          </Link>
        )}
        {props.acao}
      </header>
    )
  return (
    <header className="eq-cabecalho">
      {props.voltar && (
        <Link to={props.voltar} className="eq-voltar" aria-label="Voltar">
          <ChevronLeft size={22} aria-hidden="true" />
          <span>Voltar</span>
        </Link>
      )}
      <div className="eq-cabecalho-linha">
        <div>
          {props.titulo && <h1>{props.titulo}</h1>}
          {props.subtitulo && <p className="eq-subtitulo">{props.subtitulo}</p>}
        </div>
        {props.acao}
      </div>
    </header>
  )
}

export function Avatar({ nome, foto, tamanho = 'm' }: { nome: string; foto?: string | null; tamanho?: 'p' | 'm' | 'g' | 'gg' }) {
  const iniciais = nome
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^\p{L}\s]/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter((p) => p.length > 2 || /^[A-ZÀ-Ú]/.test(p))
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('')
  return (
    <span className={`eq-avatar eq-avatar-${tamanho}`} aria-hidden="true">
      {foto ? <img src={foto} alt="" /> : iniciais || '?'}
    </span>
  )
}

export function IconeMinisterio({ ministerio, tamanho = 'm' }: { ministerio: Pick<Ministerio, 'icone'> | null | undefined; tamanho?: 'p' | 'm' | 'g' }) {
  const Icone = iconeDoMinisterio(ministerio)
  return (
    <span className={`eq-icone-min eq-icone-min-${tamanho}`} aria-hidden="true">
      <Icone size={tamanho === 'p' ? 16 : tamanho === 'g' ? 28 : 20} strokeWidth={1.8} />
    </span>
  )
}

/** Indicador numérico do painel */
export function Indicador(props: { icone: LucideIcon; valor: ReactNode; rotulo: string; para?: string; destaque?: boolean }) {
  const corpo = (
    <>
      <span className="eq-kpi-icone" aria-hidden="true">
        <props.icone size={20} strokeWidth={1.8} />
      </span>
      <strong className="eq-kpi-valor">{props.valor}</strong>
      <span className="eq-kpi-rotulo">{props.rotulo}</span>
    </>
  )
  const classe = props.destaque ? 'eq-kpi destaque' : 'eq-kpi'
  return props.para ? (
    <Link to={props.para} className={classe}>
      {corpo}
    </Link>
  ) : (
    <div className={classe}>{corpo}</div>
  )
}

/** Cartão de módulo (Administração e painéis) */
export function Modulo(props: { para: string; icone: LucideIcon; titulo: string; texto?: string; contador?: number }) {
  return (
    <Link to={props.para} className="eq-modulo">
      <span className="eq-modulo-icone" aria-hidden="true">
        <props.icone size={22} strokeWidth={1.8} />
      </span>
      <span className="eq-modulo-texto">
        <strong>{props.titulo}</strong>
        {props.texto && <span>{props.texto}</span>}
      </span>
      {!!props.contador && <span className="eq-contador">{props.contador}</span>}
      <ChevronRight className="eq-modulo-seta" size={18} aria-hidden="true" />
    </Link>
  )
}

/** Título de seção com link "ver tudo" */
export function Secao(props: { titulo: string; para?: string; textoLink?: string; children: ReactNode }) {
  return (
    <section className="eq-secao">
      <div className="eq-secao-topo">
        <h2>{props.titulo}</h2>
        {props.para && (
          <Link to={props.para} className="eq-ver-tudo">
            {props.textoLink ?? 'Ver tudo'} <ChevronRight size={16} aria-hidden="true" />
          </Link>
        )}
      </div>
      {props.children}
    </section>
  )
}

export function Vazio({ icone: Icone, children }: { icone: LucideIcon; children: ReactNode }) {
  return (
    <div className="eq-vazio">
      <Icone size={28} strokeWidth={1.5} aria-hidden="true" />
      <p>{children}</p>
    </div>
  )
}

export function Selo({ status }: { status: StatusEscala }) {
  return <span className={`eq-selo eq-selo-${status}`}>{NOMES_STATUS_ESCALA[status]}</span>
}

/** Bloquinho de data (dia grande, mês e dia da semana) */
export function Calendario({ data }: { data: string }) {
  const p = partesData(data)
  return (
    <span className="eq-data" aria-hidden="true">
      <small>{p.mes}</small>
      <strong>{p.dia}</strong>
      <small>{p.semana.slice(0, 3)}</small>
    </span>
  )
}

export function Carregando() {
  return (
    <div className="eq-carregando" role="status">
      <span className="eq-esqueleto" />
      <span className="eq-esqueleto" />
      <span className="eq-esqueleto curto" />
      <span className="visualmente-oculto">Carregando…</span>
    </div>
  )
}

/** Barra de progresso (confirmações, relatórios) */
export function Barra({ valor, total, rotulo }: { valor: number; total: number; rotulo?: string }) {
  const pct = total ? Math.round((valor / total) * 100) : 0
  return (
    <div className="eq-barra" role="img" aria-label={rotulo ?? `${valor} de ${total}`}>
      <span style={{ width: `${pct}%` }} />
    </div>
  )
}
