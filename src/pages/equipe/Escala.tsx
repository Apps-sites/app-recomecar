// Detalhe da escala: confirmar presença, avisar indisponibilidade e (para quem organiza) acompanhar
import { Check, ClipboardList, Clock, MapPin, Pencil, StickyNote, X } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Avatar, Barra, Cabecalho, Carregando, IconeMinisterio, Selo, Vazio } from '../../components/equipe/ui'
import { useAcessos, useAuth } from '../../lib/auth'
import { avisarNotificacoesMudaram, carregarIntegrantes, carregarIntegrantesVisiveis, dataAmigavel, horaCurta, tempoAtras } from '../../lib/equipe'
import { supabase, traduzErro, type Escala as TEscala, type Integrante, type IntegranteVisivel, type Ministerio } from '../../lib/supabase'

export default function Escala() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const { pessoa, liderDe } = useAuth()
  const acessos = useAcessos()
  const [escala, setEscala] = useState<TEscala | null | undefined>(undefined)
  const [ministerio, setMinisterio] = useState<Ministerio | null>(null)
  const [integrantes, setIntegrantes] = useState<Integrante[]>([])
  const [pessoas, setPessoas] = useState<IntegranteVisivel[]>([])
  const [respondendoNao, setRespondendoNao] = useState(params.get('responder') === 'nao')
  const [motivo, setMotivo] = useState('')
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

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

  async function responder(status: 'confirmado' | 'indisponivel') {
    if (!pessoa || !escala) return
    if (status === 'indisponivel' && !motivo.trim()) return setErro('Conte rapidamente o motivo, para o líder se organizar.')
    setErro('')
    setSalvando(true)
    const { error } = await supabase
      .from('escala_integrantes')
      .update({ status, motivo: status === 'indisponivel' ? motivo.trim() : null })
      .eq('escala_id', escala.id)
      .eq('pessoa_id', pessoa.id)
    setSalvando(false)
    if (error) return setErro(traduzErro(error.message))
    setRespondendoNao(false)
    setMotivo('')
    avisarNotificacoesMudaram()
    carregar()
  }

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
  const confirmados = integrantes.filter((i) => i.status === 'confirmado').length
  const nome = (pid: string) => pessoas.find((p) => p.pessoa_id === pid)
  const ordem = { confirmado: 0, pendente: 1, indisponivel: 2 }
  const lista = [...integrantes].sort((a, b) => ordem[a.status] - ordem[b.status] || (nome(a.pessoa_id)?.nome ?? '').localeCompare(nome(b.pessoa_id)?.nome ?? ''))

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
        <section className={`eq-cartao eq-minha-resposta status-${eu.status}`}>
          <div className="eq-resposta-topo">
            <div>
              <small>Sua participação{eu.funcao ? ` · ${eu.funcao}` : ''}</small>
              <strong>
                {eu.status === 'confirmado' ? 'Presença confirmada' : eu.status === 'indisponivel' ? 'Você avisou que não poderá' : 'Aguardando sua resposta'}
              </strong>
              {eu.alterada && eu.status === 'pendente' && <span className="eq-tag-alerta">A escala mudou: confirme de novo</span>}
              {eu.motivo && <small>Motivo: {eu.motivo}</small>}
            </div>
            <Selo status={eu.status} />
          </div>
          {erro && <p className="eq-erro">{erro}</p>}
          {respondendoNao ? (
            <div className="eq-form">
              <label className="eq-campo">
                <span>Por que não poderá?</span>
                <textarea rows={2} maxLength={200} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ex.: viagem, trabalho, saúde" autoFocus />
              </label>
              <div className="eq-acoes-rapidas">
                <button className="eq-btn eq-btn-perigo" onClick={() => responder('indisponivel')} disabled={salvando}>
                  <X size={18} aria-hidden="true" /> Avisar indisponibilidade
                </button>
                <button className="eq-btn eq-btn-suave" onClick={() => setRespondendoNao(false)}>
                  Cancelar
                </button>
              </div>
            </div>
          ) : (
            <div className="eq-acoes-rapidas">
              {eu.status !== 'confirmado' && (
                <button className="eq-btn eq-btn-principal" onClick={() => responder('confirmado')} disabled={salvando}>
                  <Check size={18} aria-hidden="true" /> Confirmar presença
                </button>
              )}
              {eu.status !== 'indisponivel' && (
                <button className="eq-btn eq-btn-suave" onClick={() => setRespondendoNao(true)}>
                  Não poderei
                </button>
              )}
            </div>
          )}
        </section>
      )}

      <section className="eq-secao">
        <div className="eq-secao-topo">
          <h2>Equipe escalada</h2>
          <small className="eq-suave">
            {confirmados} de {integrantes.length} confirmados
          </small>
        </div>
        <Barra valor={confirmados} total={integrantes.length} />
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
                  {gerir && i.motivo && <small className="eq-texto-alerta">“{i.motivo}”</small>}
                  {gerir && i.respondido_em && <small className="eq-suave">Respondeu {tempoAtras(i.respondido_em)}</small>}
                </span>
                <Selo status={i.status} />
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
