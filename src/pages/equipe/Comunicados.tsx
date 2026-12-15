import { Megaphone, Plus, Send, Siren, Trash2, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CartaoComunicado } from '../../components/equipe/cartoes'
import { Cabecalho, Carregando, Vazio } from '../../components/equipe/ui'
import { useAcessos, useAuth } from '../../lib/auth'
import { carregarComunicados, carregarLidos, carregarMinisterios, marcarLidos } from '../../lib/equipe'
import { NOMES_PUBLICO, supabase, traduzErro, type Comunicado, type Ministerio, type PublicoComunicado } from '../../lib/supabase'

type Filtro = 'todos' | 'urgentes' | 'geral' | 'ministerios' | 'lideres'

export default function Comunicados() {
  const { perfil, servoDe, liderDe } = useAuth()
  const acessos = useAcessos()
  const [params, setParams] = useSearchParams()
  const ctx = useMemo(() => ({ acessos, servoDe, liderDe }), [acessos, servoDe, liderDe])
  const [ministerios, setMinisterios] = useState<Ministerio[]>([])
  const [lista, setLista] = useState<Comunicado[] | null>(null)
  const [lidos, setLidos] = useState<Set<string>>(new Set())
  const [filtro, setFiltro] = useState<Filtro>('todos')
  const escrevendo = acessos.gerir && params.get('novo') === '1'

  const carregar = useCallback(async () => {
    const [m, c, l] = await Promise.all([carregarMinisterios(), carregarComunicados(ctx), carregarLidos(perfil?.id)])
    setMinisterios(m)
    setLista(c)
    setLidos(l)
    // Abriu a tela: o que está aqui passa a contar como lido
    const novos = c.filter((x) => !l.has(x.id)).map((x) => x.id)
    if (novos.length) marcarLidos(novos, perfil?.id)
  }, [ctx, perfil?.id])

  useEffect(() => {
    carregar()
  }, [carregar])

  const filtrados = (lista ?? []).filter((c) => {
    if (filtro === 'urgentes') return c.urgente
    if (filtro === 'geral') return c.publico === 'geral'
    if (filtro === 'ministerios') return c.publico === 'ministerio'
    if (filtro === 'lideres') return c.publico === 'lideres'
    return true
  })

  const filtros: { id: Filtro; nome: string }[] = [
    { id: 'todos', nome: 'Todos' },
    { id: 'urgentes', nome: 'Urgentes' },
    { id: 'geral', nome: 'Gerais' },
    { id: 'ministerios', nome: 'Meus ministérios' },
    ...(acessos.secretaria || liderDe.length ? [{ id: 'lideres' as Filtro, nome: 'Líderes' }] : []),
  ]

  function podeApagar(c: Comunicado) {
    return acessos.secretaria || (c.publico === 'ministerio' && !!c.ministerio_id && liderDe.includes(c.ministerio_id) && c.autor_id === perfil?.id)
  }

  async function apagar(c: Comunicado) {
    if (!confirm(`Apagar o comunicado "${c.titulo}"?`)) return
    await supabase.from('comunicados').delete().eq('id', c.id)
    carregar()
  }

  function abrirForm(abrir: boolean) {
    const p = new URLSearchParams(params)
    if (abrir) p.set('novo', '1')
    else {
      p.delete('novo')
      p.delete('ministerio')
    }
    setParams(p, { replace: true })
  }

  return (
    <div className="eq-pagina">
      <Cabecalho
        titulo="Comunicados"
        subtitulo="Você recebe os comunicados gerais e os dos ministérios em que serve."
        acao={
          acessos.gerir &&
          !escrevendo && (
            <button className="eq-btn eq-btn-principal" onClick={() => abrirForm(true)}>
              <Plus size={18} aria-hidden="true" /> Novo
            </button>
          )
        }
      />
      {escrevendo && (
        <FormComunicado
          ministerios={ministerios}
          inicial={params.get('ministerio') ?? ''}
          onFechar={() => abrirForm(false)}
          onPublicado={() => {
            abrirForm(false)
            carregar()
          }}
        />
      )}
      <div className="eq-chips eq-filtros" role="group" aria-label="Filtrar comunicados">
        {filtros.map((f) => (
          <button key={f.id} className={filtro === f.id ? 'eq-chip ativo' : 'eq-chip'} onClick={() => setFiltro(f.id)} aria-pressed={filtro === f.id}>
            {f.id === 'urgentes' && <Siren size={14} aria-hidden="true" />} {f.nome}
          </button>
        ))}
      </div>
      {!lista ? (
        <Carregando />
      ) : filtrados.length === 0 ? (
        <Vazio icone={Megaphone}>Nenhum comunicado aqui.</Vazio>
      ) : (
        <div className="eq-lista">
          {filtrados.map((c) => (
            <CartaoComunicado
              key={c.id}
              comunicado={c}
              ministerio={ministerios.find((m) => m.id === c.ministerio_id)}
              novo={!lidos.has(c.id)}
              acoes={
                podeApagar(c) && (
                  <button className="eq-btn-icone perigo" onClick={() => apagar(c)} aria-label={`Apagar ${c.titulo}`} title="Apagar">
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                )
              }
            />
          ))}
        </div>
      )}
    </div>
  )
}

function FormComunicado(props: { ministerios: Ministerio[]; inicial: string; onFechar: () => void; onPublicado: () => void }) {
  const { liderDe } = useAuth()
  const acessos = useAcessos()
  const meus = props.ministerios.filter((m) => acessos.secretaria || liderDe.includes(m.id))
  const publicos: PublicoComunicado[] = acessos.secretaria ? ['geral', 'ministerio', 'lideres'] : ['ministerio']
  const [publico, setPublico] = useState<PublicoComunicado>(props.inicial || !acessos.secretaria ? 'ministerio' : 'geral')
  const [ministerioId, setMinisterioId] = useState(props.inicial || (meus.length === 1 ? meus[0].id : ''))
  const [titulo, setTitulo] = useState('')
  const [texto, setTexto] = useState('')
  const [urgente, setUrgente] = useState(false)
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function publicar(e: React.FormEvent) {
    e.preventDefault()
    setErro('')
    if (titulo.trim().length < 2 || !texto.trim()) return setErro('Preencha o título e a mensagem.')
    if (publico === 'ministerio' && !ministerioId) return setErro('Escolha o ministério.')
    setEnviando(true)
    const { error } = await supabase.from('comunicados').insert({
      titulo: titulo.trim(),
      texto: texto.trim(),
      publico,
      ministerio_id: publico === 'ministerio' ? ministerioId : null,
      urgente,
    })
    setEnviando(false)
    if (error) return setErro(traduzErro(error.message))
    props.onPublicado()
  }

  return (
    <form className="eq-cartao eq-form eq-aparecer" onSubmit={publicar}>
      <div className="eq-form-topo">
        <h2>Novo comunicado</h2>
        <button type="button" className="eq-btn-icone" onClick={props.onFechar} aria-label="Fechar">
          <X size={18} aria-hidden="true" />
        </button>
      </div>
      {erro && <p className="eq-erro">{erro}</p>}
      {publicos.length > 1 && (
        <fieldset className="eq-campo">
          <legend>Para quem?</legend>
          <div className="eq-segmentos">
            {publicos.map((p) => (
              <button type="button" key={p} className={publico === p ? 'ativo' : ''} onClick={() => setPublico(p)} aria-pressed={publico === p}>
                {NOMES_PUBLICO[p]}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      {publico === 'ministerio' && (
        <label className="eq-campo">
          <span>Ministério</span>
          <select value={ministerioId} onChange={(e) => setMinisterioId(e.target.value)} required>
            <option value="">Escolha</option>
            {meus.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nome}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="eq-campo">
        <span>Título</span>
        <input value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={100} required />
      </label>
      <label className="eq-campo">
        <span>Mensagem</span>
        <textarea value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={2000} rows={4} required />
      </label>
      <label className="eq-interruptor">
        <input type="checkbox" checked={urgente} onChange={(e) => setUrgente(e.target.checked)} />
        <span className="eq-interruptor-trilho" aria-hidden="true" />
        <span>
          <strong>Urgente</strong>
          <small>Aparece em destaque para quem recebe</small>
        </span>
      </label>
      <button className="eq-btn eq-btn-principal eq-btn-largo" disabled={enviando}>
        <Send size={18} aria-hidden="true" /> {enviando ? 'Publicando…' : 'Publicar comunicado'}
      </button>
    </form>
  )
}
