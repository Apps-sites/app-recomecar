// Detalhe da escala: quem vai servir em cada culto (sem confirmação)
import { ClipboardList, Clock, MapPin, Pencil, StickyNote, UserCheck } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Avatar, Cabecalho, Carregando, IconeMinisterio, Vazio } from '../../components/equipe/ui'
import { useAcessos, useAuth } from '../../lib/auth'
import { carregarIntegrantes, carregarIntegrantesVisiveis, dataAmigavel, horaCurta } from '../../lib/equipe'
import { supabase, type Escala as TEscala, type Integrante, type IntegranteVisivel, type Ministerio } from '../../lib/supabase'

export default function Escala() {
  const { id } = useParams()
  const { pessoa, liderDe } = useAuth()
  const acessos = useAcessos()
  const [escala, setEscala] = useState<TEscala | null | undefined>(undefined)
  const [ministerio, setMinisterio] = useState<Ministerio | null>(null)
  const [integrantes, setIntegrantes] = useState<Integrante[]>([])
  const [pessoas, setPessoas] = useState<IntegranteVisivel[]>([])

  const carregar = useCallback(async () => {
    const r = await supabase.from('escalas').select('*').eq('id', id!).maybeSingle()
    const e = (r.data as TEscala | null) ?? null
    setEscala(e)
    if (!e) return
    const [m, ints, vis] = await Promise.all([
      supabase.from('ministerios').select('*').eq('id', e.ministerio_id).maybeSingle(),
      carregarIntegrantes([e.id]),
      carregarIntegrantesVisiveis(),
    ])
    setMinisterio((m.data as Ministerio | null) ?? null)
    setIntegrantes(ints)
    setPessoas(vis.filter((v) => v.ministerio_id === e.ministerio_id))
  }, [id])

  useEffect(() => {
    carregar()
  }, [carregar])

  if (escala === undefined) return <Carregando />
  if (!escala ||
    !(acessos.secretaria || pessoas.length || integrantes.length))
    return (
      <div className="eq-pagina">
        <Cabecalho titulo="Escala" voltar="/equipe/escalas" />
        <Vazio icone={ClipboardList}>Escala não encontrada ou sem acesso.</Vazio>
      </div>
    )

  const gerir = acessos.secretaria || liderDe.includes(escala.ministerio_id)
  const eu = integrantes.find((i) => i.pessoa_id === pessoa?.id)
  const nome = (pid: string) => pessoas.find((p) => p.pessoa_id === pid)
  const lista = [...integrantes].sort((a, b) => (nome(a.pessoa_id)?.nome ?? '').localeCompare(nome(b.pessoa_id)?.nome ?? ''))

  return (
    <div className="eq-pagina eq-estreita">
      <Cabecalho
        titulo=""
        voltar="/equipe/escalas"
        acao={
          gerir && (
            <Link to={`/equipe/escalas/${escala.id}/editar`} className="eq-btn eq-btn-suave">
              <Pencil size={16} aria-hidden="true" /> Editar
            </Link>
          )
        }
      />
      <section className="eq-cartao eq-escala-capa">
        <span className="eq-escala-min">
          <IconeMinisterio ministerio={ministerio} tamanho="p" /> {ministerio?.nome}
        </span>
        <h1>{escala.titulo}</h1>
        <p className="eq-meta grande">
          <span>
            <Clock size={18} aria-hidden="true" /> {dataAmigavel(escala.data)}, {horaCurta(escala.hora)}
          </span>
          <span>
            <MapPin size={18} aria-hidden="true" /> {escala.local}
          </span>
        </p>
        {escala.observacoes && (
          <p className="eq-observacao">
            <StickyNote size={16} aria-hidden="true" /> {escala.observacoes}
          </p>
        )}
      </section>

      {eu && (
        <p className="eq-cartao eq-voce-escalado">
          <UserCheck size={18} aria-hidden="true" /> Você está nesta escala{eu.funcao ? ` · ${eu.funcao}` : ''}
        </p>
      )}

      <section className="eq-secao">
        <div className="eq-secao-topo">
          <h2>Equipe escalada</h2>
          <small className="eq-suave">
            {integrantes.length} pessoa{integrantes.length === 1 ? '' : 's'}
          </small>
        </div>
        <ul className="eq-cartao eq-lista-simples">
          {lista.map((i) => {
            const p = nome(i.pessoa_id)
            return (
              <li key={i.pessoa_id} className="eq-linha">
                <Avatar nome={p?.nome ?? '?'} foto={p?.foto} />
                <span className="eq-linha-texto">
                  <strong>
                    {p?.nome ?? 'Integrante'}
                    {i.pessoa_id === pessoa?.id && <span className="eq-suave"> (você)</span>}
                  </strong>
                  <small>{i.funcao || 'Sem função definida'}</small>
                </span>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
