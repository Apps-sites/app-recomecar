import { CalendarPlus, ClipboardList, Megaphone, MessageCircle, Pencil, Plus, Search, Star, Trash2, UserPlus, Users } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { CartaoComunicado, CartaoEscala, CartaoEvento } from '../../components/equipe/cartoes'
import { Avatar, Cabecalho, Carregando, IconeMinisterio, Vazio } from '../../components/equipe/ui'
import { useAcessos, useAuth } from '../../lib/auth'
import { diaEMes, diasParaAniversario } from '../../lib/datas'
import { avisarNotificacoesMudaram, carregarIntegrantes, carregarIntegrantesVisiveis, hojeISO, tempoAtras } from '../../lib/equipe'
import {
  NOMES_PEDIDO,
  supabase,
  traduzErro,
  type Comunicado,
  type Escala,
  type Evento,
  type Integrante,
  type IntegranteVisivel,
  type MembroMinisterio,
  type Ministerio as TMinisterio,
  type PedidoEquipe,
  type Pessoa,
  type TipoPedido,
} from '../../lib/supabase'
import { formatarTelefone, linkWhatsapp, mensagemParaEquipe } from '../../lib/whatsapp'
import { semAcento } from './Pessoas'

type Aba = 'equipe' | 'escalas' | 'comunicados' | 'agenda'
type Membro = { pessoa_id: string; nome: string; funcao: string | null; lider: boolean; foto: string | null; whatsapp?: string | null; nascimento?: string | null }

export default function Ministerio() {
  const { id } = useParams()
  const [params, setParams] = useSearchParams()
  const { liderDe, servoDe, pessoa: eu } = useAuth()
  const acessos = useAcessos()
  const lidero = !!id && liderDe.includes(id)
  const gerir = acessos.secretaria || lidero
  const podeVer = acessos.secretaria || (!!id && servoDe.includes(id))
  const aba = (params.get('aba') as Aba) || 'equipe'

  const [ministerio, setMinisterio] = useState<TMinisterio | null>(null)
  const [membros, setMembros] = useState<Membro[]>([])
  const [escalas, setEscalas] = useState<Escala[]>([])
  const [integrantes, setIntegrantes] = useState<Integrante[]>([])
  const [comunicados, setComunicados] = useState<Comunicado[]>([])
  const [eventos, setEventos] = useState<Evento[]>([])
  const [pedidos, setPedidos] = useState<PedidoEquipe[]>([])
  const [todas, setTodas] = useState<Pessoa[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [ok, setOk] = useState('')

  const carregar = useCallback(async () => {
    if (!id || !podeVer) return setCarregando(false)
    const [m, es, co, ev] = await Promise.all([
      supabase.from('ministerios').select('*').eq('id', id).maybeSingle(),
      supabase.from('escalas').select('*').eq('ministerio_id', id).gte('data', hojeISO()).order('data'),
      supabase.from('comunicados').select('*').eq('ministerio_id', id).order('criado_em', { ascending: false }),
      supabase.from('eventos').select('*').eq('ministerio_id', id).gte('data', hojeISO()).order('data'),
    ])
    setMinisterio((m.data as TMinisterio | null) ?? null)
    const listaEscalas = ((es.data as Escala[]) ?? []).sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora))
    setEscalas(listaEscalas)
    setIntegrantes(await carregarIntegrantes(listaEscalas.map((e) => e.id)))
    setComunicados((co.data as Comunicado[]) ?? [])
    setEventos((ev.data as Evento[]) ?? [])

    if (gerir) {
      // Quem organiza vê telefone e aniversário da equipe
      const mm = await supabase.from('ministerio_membros').select('*').eq('ministerio_id', id)
      const vs = (mm.data as MembroMinisterio[]) ?? []
      const ids = vs.map((v) => v.pessoa_id)
      const [p, vis, pe] = await Promise.all([
        ids.length ? supabase.from('pessoas').select('*').in('id', ids) : Promise.resolve({ data: [] }),
        carregarIntegrantesVisiveis(),
        supabase.from('pedidos_equipe').select('*').eq('ministerio_id', id).order('criado_em', { ascending: false }),
      ])
      const pessoas = (p.data as Pessoa[]) ?? []
      setMembros(
        vs
          .map((v): Membro | null => {
            const pessoa = pessoas.find((x) => x.id === v.pessoa_id)
            if (!pessoa) return null
            const foto = vis.find((x) => x.pessoa_id === v.pessoa_id)?.foto ?? null
            return { pessoa_id: v.pessoa_id, nome: pessoa.nome, funcao: v.funcao, lider: v.lider, foto, whatsapp: pessoa.whatsapp, nascimento: pessoa.nascimento }
          })
          .filter((x): x is Membro => !!x),
      )
      setPedidos((pe.data as PedidoEquipe[]) ?? [])
      if (acessos.secretaria) {
        const t = await supabase.from('pessoas').select('*').order('nome')
        setTodas((t.data as Pessoa[]) ?? [])
      }
    } else {
      const vis: IntegranteVisivel[] = await carregarIntegrantesVisiveis()
      setMembros(vis.filter((v) => v.ministerio_id === id))
    }
    setCarregando(false)
  }, [id, podeVer, gerir, acessos.secretaria])

  useEffect(() => {
    carregar()
  }, [carregar])

  const equipe = useMemo(
    () => [...membros].sort((a, b) => Number(b.lider) - Number(a.lider) || a.nome.localeCompare(b.nome, 'pt-BR')),
    [membros],
  )

  function mudarAba(a: Aba) {
    const p = new URLSearchParams(params)
    p.set('aba', a)
    p.delete('pedido')
    setParams(p, { replace: true })
  }

  async function mudarFuncao(m: Membro, funcao: string) {
    setErro('')
    const { error } = await supabase.from('ministerio_membros').update({ funcao: funcao || null }).eq('ministerio_id', id!).eq('pessoa_id', m.pessoa_id)
    if (error) return setErro(traduzErro(error.message))
    carregar()
  }

  async function alternarLider(m: Membro) {
    if (!confirm(m.lider ? `Tirar a liderança de ${m.nome}?` : `Tornar ${m.nome} líder de ${ministerio?.nome}?`)) return
    const { error } = await supabase.from('ministerio_membros').update({ lider: !m.lider }).eq('ministerio_id', id!).eq('pessoa_id', m.pessoa_id)
    if (error) return setErro(traduzErro(error.message))
    carregar()
  }

  async function tirar(m: Membro) {
    if (!confirm(`Tirar ${m.nome} do ministério ${ministerio?.nome}?`)) return
    const { error } = await supabase.from('ministerio_membros').delete().eq('ministerio_id', id!).eq('pessoa_id', m.pessoa_id)
    if (error) return setErro(traduzErro(error.message))
    carregar()
  }

  if (!podeVer)
    return (
      <div className="eq-pagina">
        <Cabecalho titulo="Sem acesso" voltar="/equipe" />
        <Vazio icone={Users}>Você não tem acesso a este ministério.</Vazio>
      </div>
    )
  if (carregando) return <Carregando />
  if (!ministerio)
    return (
      <div className="eq-pagina">
        <Cabecalho titulo="Ministério não encontrado" voltar="/equipe/ministerios" />
      </div>
    )

  const lideres = equipe.filter((m) => m.lider)
  const abas: { id: Aba; nome: string; n: number }[] = [
    { id: 'equipe', nome: 'Integrantes', n: equipe.length },
    { id: 'escalas', nome: 'Escalas', n: escalas.length },
    { id: 'comunicados', nome: 'Comunicados', n: comunicados.length },
    { id: 'agenda', nome: 'Agenda', n: eventos.length },
  ]

  return (
    <div className="eq-pagina">
      <Cabecalho titulo="" voltar="/equipe/ministerios" />
      <section className="eq-cartao eq-ministerio-capa">
        <IconeMinisterio ministerio={ministerio} tamanho="g" />
        <div>
          <h1>{ministerio.nome}</h1>
          {ministerio.descricao && <p className="eq-subtitulo">{ministerio.descricao}</p>}
          <p className="eq-ministerio-info">
            {lideres.length ? (
              <>
                <Star size={14} aria-hidden="true" /> Líder: {lideres.map((l) => l.nome).join(' e ')}
              </>
            ) : (
              <span className="eq-texto-alerta">Sem líder definido</span>
            )}
          </p>
        </div>
        {acessos.secretaria && (
          <Link to={`/equipe/ministerios/${ministerio.id}/editar`} className="eq-btn eq-btn-suave">
            <Pencil size={16} aria-hidden="true" /> Editar
          </Link>
        )}
      </section>

      {gerir && (
        <div className="eq-atalhos">
          <Link to={`/equipe/escalas/nova?ministerio=${ministerio.id}`} className="eq-atalho">
            <CalendarPlus size={20} aria-hidden="true" /> Nova escala
          </Link>
          <Link to={`/equipe/comunicados?novo=1&ministerio=${ministerio.id}`} className="eq-atalho">
            <Megaphone size={20} aria-hidden="true" /> Comunicado
          </Link>
          {lidero && !acessos.secretaria && (
            <button className="eq-atalho" onClick={() => setParams({ aba: 'equipe', pedido: '1' }, { replace: true })}>
              <MessageCircle size={20} aria-hidden="true" /> Pedir alteração
            </button>
          )}
        </div>
      )}

      {erro && <p className="eq-erro">{erro}</p>}
      {ok && <p className="eq-ok">{ok}</p>}

      <div className="eq-abas-internas" role="tablist">
        {abas.map((a) => (
          <button key={a.id} role="tab" aria-selected={aba === a.id} className={aba === a.id ? 'ativo' : ''} onClick={() => mudarAba(a.id)}>
            {a.nome} <span>{a.n}</span>
          </button>
        ))}
      </div>

      {aba === 'equipe' && (
        <>
          {lidero && !acessos.secretaria && params.get('pedido') && (
            <FormPedido
              ministerio={ministerio}
              equipe={equipe}
              onEnviado={() => {
                setOk('Pedido enviado ao administrador.')
                setParams({ aba: 'equipe' }, { replace: true })
                carregar()
              }}
            />
          )}
          {equipe.length === 0 ? (
            <Vazio icone={Users}>Ninguém neste ministério ainda.</Vazio>
          ) : (
            <ul className="eq-cartao eq-lista-simples">
              {equipe.map((m) => {
                const niver = m.nascimento ? diasParaAniversario(m.nascimento) : null
                return (
                  <li key={m.pessoa_id} className="eq-linha eq-membro">
                    <Avatar nome={m.nome} foto={m.foto} />
                    <span className="eq-linha-texto">
                      <strong>
                        {acessos.secretaria ? <Link to={`/equipe/pessoas/${m.pessoa_id}`}>{m.nome}</Link> : m.nome}
                        {m.pessoa_id === eu?.id && <span className="eq-suave"> (você)</span>}
                        {m.lider && (
                          <span className="eq-tag-lider">
                            <Star size={12} aria-hidden="true" /> Líder
                          </span>
                        )}
                      </strong>
                      {gerir ? (
                        <select className="eq-select-mini" value={m.funcao ?? ''} onChange={(e) => mudarFuncao(m, e.target.value)} aria-label={`Função de ${m.nome}`}>
                          <option value="">Sem função definida</option>
                          {[...new Set([...ministerio.funcoes, ...(m.funcao ? [m.funcao] : [])])].map((f) => (
                            <option key={f} value={f}>
                              {f}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <small>{m.funcao || 'Sem função definida'}</small>
                      )}
                      {gerir && m.whatsapp && <small className="eq-suave">{formatarTelefone(m.whatsapp)}</small>}
                      {m.nascimento && niver !== null && niver <= 7 && (
                        <small className="eq-tag-niver">{niver === 0 ? 'Aniversário hoje!' : `Aniversário ${diaEMes(m.nascimento)}`}</small>
                      )}
                    </span>
                    <span className="eq-linha-acoes">
                      {gerir && m.whatsapp && m.pessoa_id !== eu?.id && (
                        <a className="eq-btn eq-btn-whatsapp" href={linkWhatsapp(m.whatsapp, mensagemParaEquipe(m.nome, ministerio.nome, eu?.nome ?? ''))} target="_blank" rel="noreferrer">
                          WhatsApp
                        </a>
                      )}
                      {acessos.secretaria && (
                        <>
                          <button className="eq-btn-icone" onClick={() => alternarLider(m)} aria-label={m.lider ? `Tirar liderança de ${m.nome}` : `Tornar ${m.nome} líder`} title={m.lider ? 'Tirar liderança' : 'Tornar líder'}>
                            <Star size={18} fill={m.lider ? 'currentColor' : 'none'} aria-hidden="true" />
                          </button>
                          <button className="eq-btn-icone perigo" onClick={() => tirar(m)} aria-label={`Tirar ${m.nome} do ministério`} title="Tirar do ministério">
                            <Trash2 size={18} aria-hidden="true" />
                          </button>
                        </>
                      )}
                    </span>
                  </li>
                )
              })}
            </ul>
          )}
          {acessos.secretaria && <AdicionarMembro ministerio={ministerio} todas={todas} jaNaEquipe={equipe.map((m) => m.pessoa_id)} onAdicionado={carregar} />}
          {gerir && pedidos.length > 0 && (
            <section className="eq-secao">
              <div className="eq-secao-topo">
                <h2>Pedidos de alteração</h2>
              </div>
              <ul className="eq-cartao eq-lista-simples">
                {pedidos.map((p) => (
                  <li key={p.id} className="eq-linha">
                    <span className="eq-linha-texto">
                      <strong>{NOMES_PEDIDO[p.tipo]}</strong>
                      <small>{p.texto}</small>
                      {p.resposta && <small className="eq-suave">Resposta: {p.resposta}</small>}
                    </span>
                    <span className={`eq-selo eq-selo-pedido-${p.status}`}>{p.status === 'aberto' ? 'Aguardando' : p.status === 'atendido' ? 'Atendido' : 'Recusado'}</span>
                    <time className="eq-suave">{tempoAtras(p.criado_em)}</time>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      {aba === 'escalas' &&
        (escalas.length === 0 ? (
          <Vazio icone={ClipboardList}>
            Nenhuma escala marcada.{' '}
            {gerir && <Link to={`/equipe/escalas/nova?ministerio=${ministerio.id}`}>Criar escala</Link>}
          </Vazio>
        ) : (
          <div className="eq-lista">
            {escalas.map((e) => (
              <CartaoEscala
                key={e.id}
                escala={e}
                ministerio={ministerio}
                integrantes={integrantes.filter((i) => i.escala_id === e.id)}
                eu={integrantes.find((i) => i.escala_id === e.id && i.pessoa_id === eu?.id)}
                resumo={gerir}
              />
            ))}
          </div>
        ))}

      {aba === 'comunicados' &&
        (comunicados.length === 0 ? (
          <Vazio icone={Megaphone}>Nenhum comunicado deste ministério.</Vazio>
        ) : (
          <div className="eq-lista">
            {comunicados.map((c) => (
              <CartaoComunicado key={c.id} comunicado={c} ministerio={ministerio} />
            ))}
          </div>
        ))}

      {aba === 'agenda' &&
        (eventos.length === 0 && escalas.length === 0 ? (
          <Vazio icone={CalendarPlus}>Nada na agenda deste ministério.</Vazio>
        ) : (
          <div className="eq-lista">
            {eventos.map((e) => (
              <CartaoEvento key={e.id} evento={e} ministerio={ministerio} />
            ))}
            {gerir && (
              <Link to={`/equipe/agenda?novo=1&ministerio=${ministerio.id}`} className="eq-btn eq-btn-suave">
                <Plus size={16} aria-hidden="true" /> Adicionar evento
              </Link>
            )}
          </div>
        ))}
    </div>
  )
}

function AdicionarMembro(props: { ministerio: TMinisterio; todas: Pessoa[]; jaNaEquipe: string[]; onAdicionado: () => void }) {
  const [busca, setBusca] = useState('')
  const [escolhida, setEscolhida] = useState<Pessoa | null>(null)
  const [funcao, setFuncao] = useState('')
  const [erro, setErro] = useState('')

  const sugestoes = useMemo(() => {
    const termo = semAcento(busca.trim())
    if (termo.length < 2) return []
    return props.todas.filter((p) => !props.jaNaEquipe.includes(p.id) && semAcento(p.nome).includes(termo)).slice(0, 6)
  }, [busca, props.todas, props.jaNaEquipe])

  async function adicionar() {
    if (!escolhida) return
    setErro('')
    const { error } = await supabase.from('ministerio_membros').insert({ ministerio_id: props.ministerio.id, pessoa_id: escolhida.id, funcao: funcao || null, lider: false })
    if (error) return setErro(traduzErro(error.message))
    setEscolhida(null)
    setBusca('')
    setFuncao('')
    props.onAdicionado()
  }

  return (
    <section className="eq-cartao eq-form">
      <h2>
        <UserPlus size={18} aria-hidden="true" /> Adicionar pessoa ao ministério
      </h2>
      {erro && <p className="eq-erro">{erro}</p>}
      {!escolhida ? (
        <>
          <label className="eq-busca">
            <Search size={18} aria-hidden="true" />
            <input type="search" placeholder="Digite o nome" value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar pessoa" />
          </label>
          {sugestoes.length > 0 && (
            <ul className="eq-sugestoes">
              {sugestoes.map((p) => (
                <li key={p.id}>
                  <button onClick={() => setEscolhida(p)}>
                    <Avatar nome={p.nome} tamanho="p" /> {p.nome}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {busca.trim().length >= 2 && sugestoes.length === 0 && (
            <p className="eq-suave">
              Ninguém encontrado. <Link to="/equipe/pessoas/nova">Cadastrar pessoa nova</Link>
            </p>
          )}
        </>
      ) : (
        <>
          <p>
            <strong>{escolhida.nome}</strong>{' '}
            <button className="eq-link" onClick={() => setEscolhida(null)}>
              trocar
            </button>
          </p>
          <label className="eq-campo">
            <span>Função</span>
            <select value={funcao} onChange={(e) => setFuncao(e.target.value)}>
              <option value="">— opcional —</option>
              {props.ministerio.funcoes.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </label>
          <button className="eq-btn eq-btn-principal eq-btn-largo" onClick={adicionar}>
            Adicionar ao ministério
          </button>
        </>
      )}
    </section>
  )
}

function FormPedido(props: { ministerio: TMinisterio; equipe: Membro[]; onEnviado: () => void }) {
  const { perfil } = useAuth()
  const [tipo, setTipo] = useState<TipoPedido>('incluir')
  const [pessoaId, setPessoaId] = useState('')
  const [texto, setTexto] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function enviar(e: React.FormEvent) {
    e.preventDefault()
    if (texto.trim().length < 2) return setErro('Explique o pedido.')
    setEnviando(true)
    const { error } = await supabase.from('pedidos_equipe').insert({
      ministerio_id: props.ministerio.id,
      tipo,
      pessoa_id: tipo === 'incluir' || tipo === 'outro' ? null : pessoaId || null,
      texto: texto.trim(),
      autor_id: perfil?.id,
    })
    setEnviando(false)
    if (error) return setErro(traduzErro(error.message))
    avisarNotificacoesMudaram()
    props.onEnviado()
  }

  return (
    <form className="eq-cartao eq-form" onSubmit={enviar}>
      <h2>
        <MessageCircle size={18} aria-hidden="true" /> Pedir alteração ao administrador
      </h2>
      <p className="eq-suave">Inclusões, saídas e mudanças de função passam pela administração.</p>
      {erro && <p className="eq-erro">{erro}</p>}
      <label className="eq-campo">
        <span>O que você precisa?</span>
        <select value={tipo} onChange={(e) => setTipo(e.target.value as TipoPedido)}>
          {(Object.keys(NOMES_PEDIDO) as TipoPedido[]).map((t) => (
            <option key={t} value={t}>
              {NOMES_PEDIDO[t]}
            </option>
          ))}
        </select>
      </label>
      {(tipo === 'remover' || tipo === 'funcao') && (
        <label className="eq-campo">
          <span>Quem?</span>
          <select value={pessoaId} onChange={(e) => setPessoaId(e.target.value)} required>
            <option value="">Escolha</option>
            {props.equipe.map((m) => (
              <option key={m.pessoa_id} value={m.pessoa_id}>
                {m.nome}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="eq-campo">
        <span>Detalhes</span>
        <textarea rows={3} maxLength={500} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder={tipo === 'incluir' ? 'Nome da pessoa e como ela vai servir' : 'Explique o pedido'} />
      </label>
      <button className="eq-btn eq-btn-principal eq-btn-largo" disabled={enviando}>
        {enviando ? 'Enviando…' : 'Enviar pedido'}
      </button>
    </form>
  )
}
