// Solicitações de acesso (cadastros de servos) e pedidos dos líderes
import { Check, Inbox, Mail, MessageCircle, Phone, X } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import EditorAcesso from '../../components/equipe/EditorAcesso'
import { Avatar, Cabecalho, Carregando, IconeMinisterio, Vazio } from '../../components/equipe/ui'
import { useAcessos } from '../../lib/auth'
import { avisarNotificacoesMudaram, carregarMinisterios, tempoAtras } from '../../lib/equipe'
import { NOMES_PEDIDO, supabase, traduzErro, type Ministerio, type PedidoEquipe, type Perfil, type Pessoa } from '../../lib/supabase'
import { formatarTelefone } from '../../lib/whatsapp'

export default function Solicitacoes() {
  const acessos = useAcessos()
  const [pendentes, setPendentes] = useState<Perfil[] | null>(null)
  const [pedidos, setPedidos] = useState<PedidoEquipe[]>([])
  const [ministerios, setMinisterios] = useState<Ministerio[]>([])
  const [autores, setAutores] = useState<Record<string, string>>({})
  const [aberto, setAberto] = useState<string | null>(null)
  const [aviso, setAviso] = useState('')

  const carregar = useCallback(async () => {
    const [m, p, pe] = await Promise.all([
      carregarMinisterios(),
      acessos.admin ? supabase.from('perfis').select('*').eq('papel', 'pendente').order('criado_em', { ascending: false }) : Promise.resolve({ data: [] }),
      supabase.from('pedidos_equipe').select('*').order('criado_em', { ascending: false }),
    ])
    const lista = (pe.data as PedidoEquipe[]) ?? []
    const ids = [...new Set(lista.map((x) => x.autor_id).filter(Boolean))] as string[]
    const nomes: Record<string, string> = {}
    if (ids.length) {
      const r = await supabase.from('pessoas').select('*').in('perfil_id', ids)
      for (const x of (r.data as Pessoa[]) ?? []) if (x.perfil_id) nomes[x.perfil_id] = x.nome
    }
    setMinisterios(m)
    setPendentes((p.data as Perfil[]) ?? [])
    setPedidos(lista)
    setAutores(nomes)
  }, [acessos.admin])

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
      <Cabecalho titulo="Solicitações" voltar="/equipe/admin" subtitulo="Novos servos aguardando aprovação e pedidos dos líderes." />
      {aviso && <p className="eq-ok">{aviso}</p>}

      {acessos.admin && (
        <section className="eq-secao">
          <div className="eq-secao-topo">
            <h2>Solicitações de acesso</h2>
            <span className="eq-contador">{pendentes.length}</span>
          </div>
          {pendentes.length === 0 ? (
            <Vazio icone={Inbox}>Nenhuma conta aguardando aprovação.</Vazio>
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
                      marcados={(p.ministerios_solicitados ?? []).filter((id) => ministerios.some((m) => m.id === id))}
                      lideres={[]}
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
    </div>
  )
}
