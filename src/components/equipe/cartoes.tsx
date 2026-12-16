// Cartões usados em várias telas da equipe: escala, comunicado, evento
import { CalendarDays, Clock, MapPin, Siren } from 'lucide-react'
import { Link } from 'react-router-dom'
import { corMinisterio, dataAmigavel, horaCurta, tempoAtras } from '../../lib/equipe'
import type { Comunicado, Escala, Evento, Integrante, Ministerio } from '../../lib/supabase'
import { NOMES_PUBLICO } from '../../lib/supabase'
import { Calendario, IconeMinisterio } from './ui'

export function CartaoEscala(props: {
  escala: Escala
  ministerio?: Ministerio
  integrantes: Integrante[]
  /** Minha participação (mostra o meu status) */
  eu?: Integrante
  /** Mostra quantas pessoas estão escaladas (para quem organiza) */
  resumo?: boolean
  /** Primeiros nomes de quem serve ("Ana, Carlos, Joana") */
  equipe?: string
}) {
  const { escala: e, ministerio: m, integrantes, eu } = props
  return (
    <Link to={`/equipe/escalas/${e.id}`} className="eq-cartao eq-escala" style={{ '--cor-min': corMinisterio(m) } as React.CSSProperties}>
      <Calendario data={e.data} />
      <span className="eq-escala-corpo">
        <span className="eq-escala-min">
          <IconeMinisterio ministerio={m} tamanho="p" /> {m?.nome ?? 'Ministério'}
        </span>
        <strong>{e.titulo}</strong>
        <span className="eq-meta">
          <span>
            <Clock size={14} aria-hidden="true" /> {dataAmigavel(e.data)}, {horaCurta(e.hora)}
          </span>
          <span>
            <MapPin size={14} aria-hidden="true" /> {e.local}
          </span>
        </span>
        {props.equipe && <span className="eq-escala-equipe">Equipe: {props.equipe}</span>}
        {eu && (
          <span className="eq-escala-eu">
            <span className="eq-funcao">Você{eu.funcao ? `: ${eu.funcao}` : ' está escalado(a)'}</span>
          </span>
        )}
        {props.resumo && !props.equipe && <small className="eq-escala-equipe">{integrantes.length} pessoa{integrantes.length === 1 ? '' : 's'} escalada{integrantes.length === 1 ? '' : 's'}</small>}
      </span>
    </Link>
  )
}

export function CartaoComunicado(props: { comunicado: Comunicado; ministerio?: Ministerio; novo?: boolean; compacto?: boolean; acoes?: React.ReactNode }) {
  const { comunicado: c, ministerio: m } = props
  return (
    <article className={`eq-cartao eq-comunicado${c.urgente ? ' urgente' : ''}${props.novo ? ' novo' : ''}`}>
      <div className="eq-comunicado-topo">
        {c.urgente ? (
          <span className="eq-tag-urgente">
            <Siren size={14} aria-hidden="true" /> Urgente
          </span>
        ) : (
          <span className="eq-tag-publico">
            {c.publico === 'ministerio' && m ? (
              <>
                <IconeMinisterio ministerio={m} tamanho="p" /> {m.nome}
              </>
            ) : (
              NOMES_PUBLICO[c.publico]
            )}
          </span>
        )}
        {c.urgente && c.publico !== 'geral' && <span className="eq-tag-publico">{c.publico === 'ministerio' ? m?.nome : NOMES_PUBLICO[c.publico]}</span>}
        {props.novo && <span className="eq-tag-novo">Novo</span>}
      </div>
      <h3>{c.titulo}</h3>
      <p className={props.compacto ? 'eq-comunicado-texto compacto' : 'eq-comunicado-texto'}>{c.texto}</p>
      <footer>
        <span>
          {c.autor_nome ?? 'Equipe'} · {tempoAtras(c.criado_em)}
        </span>
        {props.acoes}
      </footer>
    </article>
  )
}

export function CartaoEvento({ evento: e, ministerio: m, acoes }: { evento: Evento; ministerio?: Ministerio; acoes?: React.ReactNode }) {
  return (
    <div className="eq-cartao eq-evento">
      <Calendario data={e.data} />
      <span className="eq-escala-corpo">
        <span className="eq-escala-min">
          {m ? (
            <>
              <IconeMinisterio ministerio={m} tamanho="p" /> {m.nome}
            </>
          ) : (
            <>
              <CalendarDays size={14} aria-hidden="true" /> Toda a equipe
            </>
          )}
        </span>
        <strong>{e.titulo}</strong>
        <span className="eq-meta">
          <span>
            <Clock size={14} aria-hidden="true" /> {dataAmigavel(e.data)}
            {e.hora ? `, ${horaCurta(e.hora)}` : ''}
          </span>
          {e.local && (
            <span>
              <MapPin size={14} aria-hidden="true" /> {e.local}
            </span>
          )}
        </span>
        {e.descricao && <span className="eq-evento-desc">{e.descricao}</span>}
      </span>
      {acoes}
    </div>
  )
}
