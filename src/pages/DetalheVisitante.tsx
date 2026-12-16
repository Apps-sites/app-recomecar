import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Voltar } from '../components/Blocos'
import { useAcessos, useAuth } from '../lib/auth'
import { dataHora, quando } from '../lib/datas'
import {
  NOMES_CONTATO,
  NOMES_STATUS,
  supabase,
  traduzErro,
  type Contato,
  type NomeEquipe,
  type Pessoa,
  type StatusVisitante,
  type TipoContato,
  type Visitante,
} from '../lib/supabase'
import { formatarTelefone, linkWhatsapp, mensagemBoasVindas, numeroWhatsapp } from '../lib/whatsapp'

export default function DetalheVisitante() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { perfil } = useAuth()
  const acessos = useAcessos()
  const [cadastro, setCadastro] = useState<Pessoa | null>(null)
  const [situacaoNova, setSituacaoNova] = useState<'servo' | 'membro' | 'visitante'>('membro')
  const [v, setV] = useState<Visitante | null>(null)
  const [contatos, setContatos] = useState<Contato[]>([])
  const [equipe, setEquipe] = useState<NomeEquipe[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [texto, setTexto] = useState('')
  const [abriuWhats, setAbriuWhats] = useState(false)
  const [tipo, setTipo] = useState<TipoContato>('ligacao')
  const [nota, setNota] = useState('')
  const [salvando, setSalvando] = useState(false)

  const carregar = useCallback(async () => {
    if (!id) return
    const [rv, rc, rp] = await Promise.all([
      supabase.from('visitantes').select('*').eq('id', id).maybeSingle(),
      supabase.from('contatos').select('*').eq('visitante_id', id).order('criado_em', { ascending: false }),
      supabase.rpc('equipe_visitantes'),
    ])
    if (rv.error) setErro(traduzErro(rv.error.message))
    setV((rv.data as Visitante | null) ?? null)
    setContatos((rc.data as Contato[]) ?? [])
    setEquipe((rp.data as NomeEquipe[]) ?? [])
    if (acessos.secretaria) {
      const rpe = await supabase.from('pessoas').select('*').eq('visitante_id', id).maybeSingle()
      setCadastro((rpe.data as Pessoa | null) ?? null)
    }
    setCarregando(false)
  }, [id, acessos.secretaria])

  useEffect(() => {
    carregar()
  }, [carregar])

  useEffect(() => {
    if (v && !texto) setTexto(mensagemBoasVindas(v.nome, perfil?.nome ?? ''))
  }, [v, perfil, texto])

  async function alterar(campos: Partial<Visitante>) {
    if (!v) return
    setErro('')
    const { error } = await supabase.from('visitantes').update(campos).eq('id', v.id)
    if (error) return setErro(traduzErro(error.message))
    setV({ ...v, ...campos })
  }

  async function registrar(t: TipoContato, n: string) {
    if (!v || !perfil) return
    setSalvando(true)
    setErro('')
    const { error } = await supabase
      .from('contatos')
      .insert({ visitante_id: v.id, tipo: t, nota: n.trim() || null, autor_id: perfil.id })
    setSalvando(false)
    if (error) return setErro(traduzErro(error.message))
    setNota('')
    setAbriuWhats(false)
    await carregar()
  }

  async function registrarManual(e: FormEvent) {
    e.preventDefault()
    if (tipo === 'nota' && !nota.trim()) return setErro('Escreva a anotação.')
    await registrar(tipo, nota)
  }

  async function cadastrarNaIgreja() {
    if (!v) return
    setErro('')
    const r = await supabase
      .from('pessoas')
      .insert({ nome: v.nome, whatsapp: v.whatsapp, bairro: v.bairro, situacao: situacaoNova, visitante_id: v.id })
      .select()
      .maybeSingle()
    if (r.error || !r.data) return setErro(traduzErro(r.error?.message))
    if (v.status !== 'arquivado') await alterar({ status: 'integrando' })
    navigate(`/equipe/pessoas/${(r.data as Pessoa).id}`)
  }

  async function excluir() {
    if (!v) return
    if (!confirm(`Excluir definitivamente os dados de ${v.nome}? Isso não pode ser desfeito.`)) return
    const { error } = await supabase.from('visitantes').delete().eq('id', v.id)
    if (error) return setErro(traduzErro(error.message))
    navigate('/equipe/visitantes', { replace: true })
  }

  if (carregando) return <p className="suave centro">Carregando…</p>
  if (!v)
    return (
      <div>
        <p className="vazio">Visitante não encontrado.</p>
        <Link to="/equipe/visitantes">← Voltar</Link>
      </div>
    )

  const nomeDe = (uid: string | null) => equipe.find((p) => p.id === uid)?.nome || 'Alguém da equipe'

  return (
    <div className="tela detalhe">
      <Voltar para="/equipe/visitantes" texto="Visitantes" />

      <section className="painel-bloco">
        <h1>{v.nome}</h1>
        <p className="suave">
          Visitou {quando(v.criado_em)} · {dataHora(v.criado_em)}
        </p>
        <dl className="dados">
          <dt>WhatsApp</dt>
          <dd>
            <a href={`tel:+${numeroWhatsapp(v.whatsapp)}`}>{formatarTelefone(v.whatsapp)}</a>
          </dd>
          {v.bairro && (
            <>
              <dt>Bairro</dt>
              <dd>{v.bairro}</dd>
            </>
          )}
          {v.como_conheceu && (
            <>
              <dt>Conheceu por</dt>
              <dd>{v.como_conheceu}</dd>
            </>
          )}
          <dt>Deseja</dt>
          <dd>
            {[v.primeira_vez && 'primeira visita', v.deseja_oracao && 'oração', v.deseja_visita && 'receber visita']
              .filter(Boolean)
              .join(' · ') || '—'}
          </dd>
        </dl>
        {v.mensagem && <blockquote className="recado">“{v.mensagem}”</blockquote>}
      </section>

      <section className="painel-bloco">
        <h2>Acompanhamento</h2>
        <div className="campos-lado">
          <label>
            Status
            <select value={v.status} onChange={(e) => alterar({ status: e.target.value as StatusVisitante })}>
              {(Object.keys(NOMES_STATUS) as StatusVisitante[]).map((s) => (
                <option key={s} value={s}>
                  {NOMES_STATUS[s]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Responsável
            <select
              value={v.responsavel_id ?? ''}
              onChange={(e) => alterar({ responsavel_id: e.target.value || null })}
            >
              <option value="">Sem responsável</option>
              {equipe
                .filter((p) => p.cuida || p.id === v.responsavel_id)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nome}
                  </option>
                ))}
            </select>
          </label>
        </div>
        {perfil && v.responsavel_id !== perfil.id && (
          <button className="botao secundario" onClick={() => alterar({ responsavel_id: perfil.id })}>
            Eu cuido desta pessoa
          </button>
        )}
      </section>

      <section className="painel-bloco">
        <h2>Mensagem de boas-vindas</h2>
        <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={7} />
        <a
          className="botao whatsapp grande"
          href={linkWhatsapp(v.whatsapp, texto)}
          target="_blank"
          rel="noreferrer"
          onClick={() => setAbriuWhats(true)}
        >
          Abrir no WhatsApp
        </a>
        {abriuWhats && (
          <div className="confirmar">
            <span>Você enviou a mensagem?</span>
            <button className="botao principal" disabled={salvando} onClick={() => registrar('whatsapp', 'Mensagem de boas-vindas')}>
              Sim, registrar contato
            </button>
            <button className="link" onClick={() => setAbriuWhats(false)}>
              Não
            </button>
          </div>
        )}
      </section>

      <section className="painel-bloco">
        <h2>Registrar contato</h2>
        <form onSubmit={registrarManual} className="form-contato">
          <select value={tipo} onChange={(e) => setTipo(e.target.value as TipoContato)}>
            {(Object.keys(NOMES_CONTATO) as TipoContato[]).map((t) => (
              <option key={t} value={t}>
                {NOMES_CONTATO[t]}
              </option>
            ))}
          </select>
          <textarea
            placeholder="Como foi? (opcional)"
            value={nota}
            onChange={(e) => setNota(e.target.value)}
            rows={2}
            maxLength={1000}
          />
          <button className="botao principal" disabled={salvando}>
            Registrar
          </button>
        </form>
        {erro && <p className="erro">{erro}</p>}

        <h3>Histórico</h3>
        {contatos.length === 0 ? (
          <p className="suave">Nenhum contato registrado ainda.</p>
        ) : (
          <ul className="historico">
            {contatos.map((c) => (
              <li key={c.id}>
                <div>
                  <strong>{NOMES_CONTATO[c.tipo]}</strong> · {nomeDe(c.autor_id)}
                  <span className="suave"> · {dataHora(c.criado_em)}</span>
                </div>
                {c.nota && <p>{c.nota}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>

      {acessos.secretaria && (
        <section className="painel-bloco destaque-suave">
          <h2>Cadastro na igreja</h2>
          {cadastro ? (
            <>
              <p>✓ {v.nome} já tem cadastro na igreja.</p>
              <Link to={`/equipe/pessoas/${cadastro.id}`} className="botao secundario grande">
                Abrir o cadastro
              </Link>
            </>
          ) : (
            <>
              <p className="suave">Quando a pessoa começar a frequentar, crie o cadastro dela com um toque, sem digitar tudo de novo.</p>
              <label>
                Cadastrar como
                <select value={situacaoNova} onChange={(e) => setSituacaoNova(e.target.value as typeof situacaoNova)}>
                  <option value="visitante">Visitante</option>
                  <option value="servo">Servo</option>
                  <option value="membro">Membro</option>
                </select>
              </label>
              <button className="botao principal grande" onClick={cadastrarNaIgreja}>
                Cadastrar na igreja
              </button>
            </>
          )}
        </section>
      )}

      {perfil?.papel === 'admin' && (
        <section className="painel-bloco perigo">
          <h2>Dados pessoais (LGPD)</h2>
          <p className="suave">
            Se a pessoa pedir, exclua todos os dados dela. Consentimento registrado na versão {v.consentimento_versao}.
          </p>
          <button className="botao perigo" onClick={excluir}>
            Excluir dados de {v.nome}
          </button>
        </section>
      )}
    </div>
  )
}
