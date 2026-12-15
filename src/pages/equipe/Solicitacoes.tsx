// Solicitações de acesso (cadastros de servos) e pedidos dos líderes
import { Check, Inbox, Mail, MessageCircle, Phone, UserCheck, X } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import EditorAcesso from '../../components/equipe/EditorAcesso'
import { Avatar, Cabecalho, Carregando, IconeMinisterio, Vazio } from '../../components/equipe/ui'
import { useAcessos } from '../../lib/auth'
import { avisarNotificacoesMudaram, carregarMinisterios, carregarSolicitacoesServo, tempoAtras, type SolicitacaoServo } from '../../lib/equipe'
import { aguardaEquipe, NOMES_PEDIDO, supabase, traduzErro, type MembroMinisterio, type Ministerio, type Papel, type PedidoEquipe, type Perfil, type Pessoa } from '../../lib/supabase'
import { formatarTelefone } from '../../lib/whatsapp'

export default function Solicitacoes() {
  const acessos = useAcessos()
  const [pendentes, setPendentes] = useState<Perfil[] | null>(null)
  const [pedidosServir, setPedidosServir] = useState<SolicitacaoServo[]>([])
  // Ministérios em que a pessoa já serve (para a aprovação não tirar ninguém de onde já está)
  const [vinculos, setVinculos] = useState<Record<string, MembroMinisterio[]>>({})
  const [pedidos, setPedidos] = useState<PedidoEquipe[]>([])
  const [ministerios, setMinisterios] = useState<Ministerio[]>([])
  const [autores, setAutores] = useState<Record<string, string>>({})
  const [aberto, setAberto] = useState<string | null>(null)
  const [aviso, setAviso] = useState('')

  const carregar = useCallback(async () => {
    const [m, p, pe, ps] = await Promise.all([
      carregarMinisterios(),
      acessos.admin ? supabase.from('perfis').select('*').order('criado_em', { ascending: false }) : Promise.resolve({ data: [] }),
      acessos.secretaria ? supabase.from('pedidos_equipe').select('*').order('criado_em', { ascending: false }) : Promise.resolve({ data: [] }),
      carregarSolicitacoesServo(acessos.admin),
    ])
    // O administrador aprova as contas novas no bloco de cima; aqui ficam
    // os pedidos de quem já tem conta (ou, para o líder, todos os da equipe dele)
    setPedidosServir(acessos.admin ? ps.filter((x) => !aguardaEquipe({ papel: x.papel as Papel, ministerios_solicitados: x.ministerios })) : ps)
    const lista = (pe.data as PedidoEquipe[]) ?? []
    const ids = [...new Set(lista.map((x) => x.autor_id).filter(Boolean))] as string[]
    const nomes: Record<string, string> = {}
    if (ids.length) {
      const r = await supabase.from('pessoas').select('*').in('perfil_id', ids)
      for (const x of (r.data as Pessoa[]) ?? []) if (x.perfil_id) nomes[x.perfil_id] = x.nome
    }
    setMinisterios(m)
    const aguardando = ((p.data as Perfil[]) ?? []).filter(aguardaEquipe)
    setPendentes(aguardando)
    const mapa: Record<string, MembroMinisterio[]> = {}
    if (aguardando.length) {
      const pe = await supabase.from('pessoas').select('*').in('perfil_id', aguardando.map((x) => x.id))
      const pessoas = (pe.data as Pessoa[]) ?? []
      if (pessoas.length) {
        const mm = await supabase.from('ministerio_membros').select('*').in('pessoa_id', pessoas.map((x) => x.id))
        for (const v of (mm.data as MembroMinisterio[]) ?? []) {
          const dono = pessoas.find((x) => x.id === v.pessoa_id)?.perfil_id
          if (dono) (mapa[dono] ??= []).push(v)
        }
      }
    }
    setVinculos(mapa)
    setPedidos(lista)
    setAutores(nomes)
  }, [acessos.admin, acessos.secretaria])

  useEffect(() => {
    carregar()
  }, [carregar])

  async function resolver(p: PedidoEquipe, status: 'atendido' | 'recusado') {
    const resposta = prompt(status === 'atendido' ? 'Resposta ao líder (opcional):' : 'Por que o pedido foi recusado? (opcional)') ?? ''
    const { error } = await supabase
      .from('pedidos_equipe')
      .update({ status, resposta: resposta.trim() || null, resolvido_em: new Date().toISOString() })
      .eq('id', p.id)
    if (error) return setAviso(traduzErro(error.message))
    avisarNotificacoesMudaram()
    carregar()
  }

  if (!pendentes) return <Carregando />
  const abertos = pedidos.filter((p) => p.status === 'aberto')
  const resolvidos = pedidos.filter((p) => p.status !== 'aberto').slice(0, 10)
  const nomeMin = (id: string) => ministerios.find((m) => m.id === id)

  return (
    <div className="eq-pagina eq-estreita">
      <Cabecalho
        titulo="Solicitações"
        voltar={acessos.admin ? '/equipe/admin' : '/equipe'}
        subtitulo={acessos.admin ? 'Novos servos aguardando aprovação e pedidos dos líderes.' : 'Pessoas que se cadastraram e escolheram servir na sua equipe.'}
      />
      {aviso && <p className="eq-ok">{aviso}</p>}

      {(!acessos.admin || pedidosServir.length > 0) && (
        <section className="eq-secao">
          <div className="eq-secao-topo">
            <h2>{acessos.admin ? 'Pedidos para servir em mais ministérios' : 'Querem servir na sua equipe'}</h2>
            <span className="eq-contador">{pedidosServir.length}</span>
          </div>
          {pedidosServir.length === 0 ? (
            <Vazio icone={Inbox}>Ninguém aguardando por enquanto. Quando alguém se cadastrar escolhendo o seu ministério, aparece aqui.</Vazio>
          ) : (
            <div className="eq-lista">
              {pedidosServir.map((s) => (
                <CartaoPedidoServir
                  key={s.perfil_id}
                  pedido={s}
                  ministerios={ministerios}
                  onFeito={(msg) => {
                    setAviso(msg)
                    avisarNotificacoesMudaram()
                    carregar()
                  }}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {acessos.admin && (
        <section className="eq-secao">
          <div className="eq-secao-topo">
            <h2>Pedidos para a área da equipe</h2>
            <span className="eq-contador">{pendentes.length}</span>
          </div>
          {pendentes.length === 0 ? (
            <Vazio icone={Inbox}>Ninguém aguardando acesso à área da equipe.</Vazio>
          ) : (
            <div className="eq-lista">
              {pendentes.map((p) => (
                <article key={p.id} className="eq-cartao eq-solicitacao">
                  <div className="eq-solicitacao-topo">
                    <Avatar nome={p.nome || p.email || '?'} foto={p.foto} tamanho="g" />
                    <div className="eq-linha-texto">
                      <strong>{p.nome || 'Sem nome'}</strong>
                      {p.email && (
                        <small>
                          <Mail size={14} aria-hidden="true" /> {p.email}
                        </small>
                      )}
                      {p.telefone && (
                        <small>
                          <Phone size={14} aria-hidden="true" /> {formatarTelefone(p.telefone.replace(/\D/g, ''))}
                        </small>
                      )}
                      <small className="eq-suave">Pediu acesso {tempoAtras(p.criado_em)}</small>
                    </div>
                  </div>
                  <div className="eq-solicitacao-mins">
                    <small>Ministérios em que serve:</small>
                    {p.ministerios_solicitados?.length ? (
                      <div className="eq-chips">
                        {p.ministerios_solicitados.map((id) => (
                          <span key={id} className="eq-chip">
                            <IconeMinisterio ministerio={nomeMin(id)} tamanho="p" /> {nomeMin(id)?.nome ?? 'Ministério removido'}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <small className="eq-suave"> nenhum informado</small>
                    )}
                  </div>
                  {aberto === p.id ? (
                    <EditorAcesso
                      aprovar
                      perfilId={p.id}
                      papelAtual={p.papel}
                      ministerios={ministerios}
                      marcados={[...new Set([...(vinculos[p.id] ?? []).map((v) => v.ministerio_id), ...(p.ministerios_solicitados ?? [])])].filter((id) => ministerios.some((m) => m.id === id))}
                      lideres={(vinculos[p.id] ?? []).filter((v) => v.lider).map((v) => v.ministerio_id)}
                      solicitados={p.ministerios_solicitados ?? []}
                      onCancelar={() => setAberto(null)}
                      onSalvo={(msg) => {
                        setAberto(null)
                        setAviso(`${p.nome || p.email}: ${msg}`)
                        carregar()
                      }}
                    />
                  ) : (
                    <div className="eq-acoes-rapidas">
                      <button className="eq-btn eq-btn-principal" onClick={() => setAberto(p.id)}>
                        <Check size={18} aria-hidden="true" /> Analisar e aprovar
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {acessos.secretaria && (
      <section className="eq-secao">
        <div className="eq-secao-topo">
          <h2>Pedidos dos líderes</h2>
          <span className="eq-contador">{abertos.length}</span>
        </div>
        {abertos.length === 0 ? (
          <Vazio icone={MessageCircle}>Nenhum pedido em aberto.</Vazio>
        ) : (
          <div className="eq-lista">
            {abertos.map((p) => (
              <article key={p.id} className="eq-cartao eq-pedido">
                <span className="eq-escala-min">
                  <IconeMinisterio ministerio={nomeMin(p.ministerio_id)} tamanho="p" /> {nomeMin(p.ministerio_id)?.nome}
                </span>
                <strong>{NOMES_PEDIDO[p.tipo]}</strong>
                <p>{p.texto}</p>
                <small className="eq-suave">
                  {autores[p.autor_id ?? ''] ?? 'Líder'} · {tempoAtras(p.criado_em)}
                </small>
                <div className="eq-acoes-rapidas">
                  <Link to={`/equipe/ministerios/${p.ministerio_id}`} className="eq-btn eq-btn-suave">
                    Abrir ministério
                  </Link>
                  <button className="eq-btn eq-btn-principal" onClick={() => resolver(p, 'atendido')}>
                    <Check size={18} aria-hidden="true" /> Atendido
                  </button>
                  <button className="eq-btn eq-btn-perigo" onClick={() => resolver(p, 'recusado')}>
                    <X size={18} aria-hidden="true" /> Recusar
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
        {resolvidos.length > 0 && (
          <details className="eq-detalhes">
            <summary>Pedidos resolvidos recentemente</summary>
            <ul className="eq-cartao eq-lista-simples">
              {resolvidos.map((p) => (
                <li key={p.id} className="eq-linha">
                  <span className="eq-linha-texto">
                    <strong>
                      {NOMES_PEDIDO[p.tipo]} · {nomeMin(p.ministerio_id)?.nome}
                    </strong>
                    <small>{p.texto}</small>
                  </span>
                  <span className={`eq-selo eq-selo-pedido-${p.status}`}>{p.status === 'atendido' ? 'Atendido' : 'Recusado'}</span>
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>
      )}
    </div>
  )
}

/** Aprovar (ou dispensar) quem pediu para servir: só nos ministérios do líder */
function CartaoPedidoServir(props: { pedido: SolicitacaoServo; ministerios: Ministerio[]; onFeito: (msg: string) => void }) {
  const { pedido: s } = props
  const [marcados, setMarcados] = useState<string[]>(s.ministerios)
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const nomeMin = (id: string) => props.ministerios.find((m) => m.id === id)
  const nome = s.nome || s.email || 'Esta pessoa'

  function alternar(id: string) {
    setMarcados((atual) => (atual.includes(id) ? atual.filter((x) => x !== id) : [...atual, id]))
  }

  async function aprovar() {
    if (!marcados.length) return setErro('Marque pelo menos um ministério.')
    setErro('')
    setSalvando(true)
    const { error } = await supabase.rpc('aprovar_servo', { p_perfil: s.perfil_id, p_ministerios: marcados })
    setSalvando(false)
    if (error) return setErro(traduzErro(error.message))
    props.onFeito(`${nome} agora serve em: ${marcados.map((id) => nomeMin(id)?.nome).join(', ')}.`)
  }

  async function dispensar() {
    if (!confirm(`Dispensar o pedido de ${nome}? A pessoa não entra ${s.ministerios.length > 1 ? 'nestes ministérios' : 'neste ministério'}.`)) return
    setSalvando(true)
    for (const m of s.ministerios) {
      const { error } = await supabase.rpc('dispensar_solicitacao', { p_perfil: s.perfil_id, p_ministerio: m })
      if (error) {
        setSalvando(false)
        return setErro(traduzErro(error.message))
      }
    }
    setSalvando(false)
    props.onFeito(`Pedido de ${nome} dispensado.`)
  }

  return (
    <article className="eq-cartao eq-solicitacao">
      <div className="eq-solicitacao-topo">
        <Avatar nome={nome} foto={s.foto} tamanho="g" />
        <div className="eq-linha-texto">
          <strong>{s.nome || 'Sem nome'}</strong>
          {s.email && (
            <small>
              <Mail size={14} aria-hidden="true" /> {s.email}
            </small>
          )}
          {s.telefone && (
            <small>
              <Phone size={14} aria-hidden="true" /> {formatarTelefone(s.telefone.replace(/\D/g, ''))}
            </small>
          )}
          <small className="eq-suave">
            {s.papel === 'pendente' || s.papel === 'membro' ? 'Membro' : 'Já serve na equipe'} · cadastrou-se {tempoAtras(s.criado_em)}
          </small>
        </div>
      </div>
      <div className="eq-solicitacao-mins">
        <small>Aprovar em:</small>
        <div className="eq-chips">
          {s.ministerios.map((id) => (
            <button key={id} type="button" className={`eq-chip${marcados.includes(id) ? ' ativo' : ''}`} aria-pressed={marcados.includes(id)} onClick={() => alternar(id)}>
              <IconeMinisterio ministerio={nomeMin(id)} tamanho="p" /> {nomeMin(id)?.nome ?? 'Ministério removido'}
              {marcados.includes(id) && <Check size={14} aria-hidden="true" />}
            </button>
          ))}
        </div>
      </div>
      {erro && <p className="eq-erro">{erro}</p>}
      <div className="eq-acoes-rapidas">
        <button className="eq-btn eq-btn-principal" onClick={aprovar} disabled={salvando}>
          <UserCheck size={18} aria-hidden="true" /> Aprovar como servo
        </button>
        <button className="eq-btn eq-btn-perigo" onClick={dispensar} disabled={salvando}>
          <X size={18} aria-hidden="true" /> Dispensar
        </button>
      </div>
    </article>
  )
}
