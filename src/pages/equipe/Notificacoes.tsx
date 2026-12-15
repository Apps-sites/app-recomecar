// Central de notificações: por categoria, com lidas e não lidas
import { Bell, CalendarClock, CalendarDays, Check, CheckCheck, CircleAlert, ClipboardList, Inbox, Megaphone, MessageCircle, Siren } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Cabecalho, Carregando, Vazio } from '../../components/equipe/ui'
import { useNotificacoes } from '../../components/Layout'
import { useAuth } from '../../lib/auth'
import { dataHora } from '../../lib/datas'
import {
  CATEGORIAS_NOTIFICACAO,
  categoriaDe,
  marcarNotificacoesLidas,
  tempoAtras,
  type CategoriaNotificacao,
  type Notificacao,
} from '../../lib/equipe'

const ICONES: Record<Notificacao['tipo'], typeof Bell> = {
  escala: ClipboardList,
  alteracao: CalendarClock,
  comunicado: Megaphone,
  urgente: Siren,
  solicitacao: Inbox,
  pedido: MessageCircle,
  indisponivel: CircleAlert,
  evento: CalendarDays,
}

/** Prioridade: alta (urgente, escala mudou, alguém não pode), média (responder), normal */
function prioridade(n: Notificacao): 'alta' | 'media' | 'normal' {
  if (n.tipo === 'urgente' || n.tipo === 'alteracao' || n.tipo === 'indisponivel') return 'alta'
  if (n.tipo === 'escala' || n.tipo === 'solicitacao' || n.tipo === 'pedido') return 'media'
  return 'normal'
}
const NOME_PRIORIDADE = { alta: 'Prioridade alta', media: 'Precisa de resposta', normal: 'Informativo' }

type Filtro = 'todas' | CategoriaNotificacao

export default function Notificacoes() {
  const lista = useNotificacoes()
  const { perfil } = useAuth()
  const [filtro, setFiltro] = useState<Filtro>('todas')
  const [soNovas, setSoNovas] = useState(false)

  if (!lista)
    return (
      <div className="eq-pagina eq-estreita">
        <Cabecalho titulo="Notificações" voltar="/equipe" />
        <Carregando />
      </div>
    )

  const naoLidas = lista.filter((n) => !n.lida)
  const categorias = (Object.keys(CATEGORIAS_NOTIFICACAO) as CategoriaNotificacao[]).filter((c) => lista.some((n) => categoriaDe(n) === c))
  const visiveis = lista.filter((n) => (filtro === 'todas' || categoriaDe(n) === filtro) && (!soNovas || !n.lida))
  const novas = visiveis.filter((n) => !n.lida)
  const lidas = visiveis.filter((n) => n.lida)

  const marcar = (itens: Notificacao[]) => marcarNotificacoesLidas(itens, perfil?.id)

  const item = (n: Notificacao) => {
    const Icone = ICONES[n.tipo]
    const p = prioridade(n)
    return (
      <li key={n.id} className={`eq-notif prioridade-${p}${n.lida ? ' lida' : ''}`}>
        <Link to={n.para} className="eq-notif-corpo" onClick={() => !n.lida && marcar([n])}>
          <span className="eq-notif-icone" aria-hidden="true">
            <Icone size={20} strokeWidth={1.8} />
          </span>
          <span className="eq-notif-texto">
            <span className="eq-notif-meta">
              <span className="eq-notif-categoria">{CATEGORIAS_NOTIFICACAO[categoriaDe(n)]}</span>
              {!n.lida && p !== 'normal' && <span className={`eq-notif-prioridade ${p}`}>{NOME_PRIORIDADE[p]}</span>}
            </span>
            <strong>{n.titulo}</strong>
            <small>{n.texto}</small>
            <time dateTime={n.quando} title={dataHora(n.quando)}>
              {tempoAtras(n.quando)} · {dataHora(n.quando)}
            </time>
          </span>
          {!n.lida && <span className="eq-notif-novo" aria-label="Não lida" />}
        </Link>
        {!n.lida && (
          <button className="eq-notif-marcar" onClick={() => marcar([n])} aria-label={`Marcar como lida: ${n.titulo}`} title="Marcar como lida">
            <Check size={18} aria-hidden="true" />
          </button>
        )}
      </li>
    )
  }

  return (
    <div className="eq-pagina eq-estreita">
      <Cabecalho
        titulo="Notificações"
        voltar="/equipe"
        subtitulo={naoLidas.length ? `Você tem ${naoLidas.length} ${naoLidas.length === 1 ? 'notificação nova' : 'notificações novas'}.` : 'Tudo em dia por aqui.'}
        acao={
          naoLidas.length > 0 && (
            <button className="eq-btn eq-btn-suave" onClick={() => marcar(naoLidas)}>
              <CheckCheck size={18} aria-hidden="true" /> Marcar todas
            </button>
          )
        }
      />

      {lista.length > 0 && (
        <div className="eq-filtros-rolagem" role="group" aria-label="Categorias">
          <button className={filtro === 'todas' ? 'eq-chip ativo' : 'eq-chip'} aria-pressed={filtro === 'todas'} onClick={() => setFiltro('todas')}>
            Todas <small>{naoLidas.length || ''}</small>
          </button>
          {categorias.map((c) => {
            const n = naoLidas.filter((x) => categoriaDe(x) === c).length
            return (
              <button key={c} className={filtro === c ? 'eq-chip ativo' : 'eq-chip'} aria-pressed={filtro === c} onClick={() => setFiltro(c)}>
                {CATEGORIAS_NOTIFICACAO[c]} {n > 0 && <small>{n}</small>}
              </button>
            )
          })}
          <label className="eq-alternar">
            <input type="checkbox" checked={soNovas} onChange={(e) => setSoNovas(e.target.checked)} /> Só não lidas
          </label>
        </div>
      )}

      {visiveis.length === 0 ? (
        <Vazio icone={Bell}>{lista.length === 0 ? 'Tudo em dia. Nenhuma notificação por enquanto.' : 'Nada nesta categoria.'}</Vazio>
      ) : (
        <>
          {novas.length > 0 && (
            <section className="eq-secao">
              <div className="eq-secao-topo">
                <h2>Não lidas</h2>
                <span className="eq-contador">{novas.length}</span>
              </div>
              <ul className="eq-lista eq-notifs">{novas.map(item)}</ul>
            </section>
          )}
          {lidas.length > 0 && (
            <section className="eq-secao">
              <div className="eq-secao-topo">
                <h2>Lidas</h2>
              </div>
              <ul className="eq-lista eq-notifs">{lidas.map(item)}</ul>
            </section>
          )}
        </>
      )}
    </div>
  )
}
