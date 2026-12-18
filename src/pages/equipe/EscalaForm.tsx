// Criar ou editar uma escala (administração: qualquer ministério; líder: os seus)
import { Check, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Avatar, Cabecalho, Carregando, IconeMinisterio } from '../../components/equipe/ui'
import { useAcessos, useAuth } from '../../lib/auth'
import { avisarNotificacoesMudaram, carregarIntegrantes, carregarIntegrantesVisiveis, carregarMinisterios, giroMinisterio, hojeISO } from '../../lib/equipe'
import { supabase, traduzErro, type Escala, type IntegranteVisivel, type Ministerio } from '../../lib/supabase'

const TITULOS = ['Culto da manhã', 'Culto da noite', 'Culto de quarta', 'Santa Ceia', 'Ensaio', 'Evento especial']

export default function EscalaForm() {
  const { id } = useParams()
  const editando = !!id
  const [params] = useSearchParams()
  const navegar = useNavigate()
  const { servoDe, liderDe } = useAuth()
  const acessos = useAcessos()
  const ctx = useMemo(() => ({ acessos, servoDe, liderDe }), [acessos, servoDe, liderDe])

  const [ministerios, setMinisterios] = useState<Ministerio[]>([])
  const [equipes, setEquipes] = useState<IntegranteVisivel[]>([])
  const [carregando, setCarregando] = useState(true)
  const [ministerioId, setMinisterioId] = useState(params.get('ministerio') ?? '')
  const [titulo, setTitulo] = useState('Culto da noite')
  const [data, setData] = useState(hojeISO(1))
  const [hora, setHora] = useState('19:00')
  const [local, setLocal] = useState('Templo')
  const [observacoes, setObservacoes] = useState('')
  /** pessoa_id → função */
  const [escalados, setEscalados] = useState<Record<string, string>>({})
  const [originais, setOriginais] = useState<Record<string, string>>({})
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

  useEffect(() => {
    let vivo = true
    ;(async () => {
      const [m, eq] = await Promise.all([carregarMinisterios(), carregarIntegrantesVisiveis()])
      if (!vivo) return
      const meus = m.filter((x) => giroMinisterio(x.id, ctx))
      setMinisterios(meus)
      setEquipes(eq)
      if (id) {
        const r = await supabase.from('escalas').select('*').eq('id', id).maybeSingle()
        const e = r.data as Escala | null
        if (e) {
          setMinisterioId(e.ministerio_id)
          setTitulo(e.titulo)
          setData(e.data)
          setHora(e.hora.slice(0, 5))
          setLocal(e.local)
          setObservacoes(e.observacoes ?? '')
          const ints = await carregarIntegrantes([e.id])
          const mapa = Object.fromEntries(ints.map((i) => [i.pessoa_id, i.funcao ?? '']))
          setEscalados(mapa)
          setOriginais(mapa)
        }
      } else if (!params.get('ministerio') && meus.length === 1) setMinisterioId(meus[0].id)
      setCarregando(false)
    })()
    return () => {
      vivo = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const ministerio = ministerios.find((m) => m.id === ministerioId)
  const equipe = equipes.filter((i) => i.ministerio_id === ministerioId)

  function alternar(p: IntegranteVisivel) {
    const novo = { ...escalados }
    if (p.pessoa_id in novo) delete novo[p.pessoa_id]
    else novo[p.pessoa_id] = p.funcao ?? ''
    setEscalados(novo)
  }

  async function salvar(e: React.FormEvent) {
    e.preventDefault()
    setErro('')
    if (!ministerioId) return setErro('Escolha o ministério.')
    if (!data || !hora) return setErro('Informe a data e o horário.')
    if (!Object.keys(escalados).length) return setErro('Escolha pelo menos uma pessoa para a escala.')
    setSalvando(true)
    const dados = { ministerio_id: ministerioId, titulo: titulo.trim() || 'Culto', data, hora, local: local.trim() || 'Templo', observacoes: observacoes.trim() || null }
    let escalaId = id
    if (editando) {
      const r = await supabase.from('escalas').update(dados).eq('id', id!)
      if (r.error) return falhou(r.error.message)
      const sairam = Object.keys(originais).filter((p) => !(p in escalados))
      const entraram = Object.keys(escalados).filter((p) => !(p in originais))
      const mudaram = Object.keys(escalados).filter((p) => p in originais && originais[p] !== escalados[p])
      if (sairam.length) {
        const d = await supabase.from('escala_integrantes').delete().eq('escala_id', id!).in('pessoa_id', sairam)
        if (d.error) return falhou(d.error.message)
      }
      for (const p of mudaram) {
        const u = await supabase.from('escala_integrantes').update({ funcao: escalados[p] || null }).eq('escala_id', id!).eq('pessoa_id', p)
        if (u.error) return falhou(u.error.message)
      }
      if (entraram.length) {
        const i = await supabase.from('escala_integrantes').insert(entraram.map((p) => ({ escala_id: id, pessoa_id: p, funcao: escalados[p] || null })))
        if (i.error) return falhou(i.error.message)
      }
    } else {
      const r = await supabase.from('escalas').insert(dados).select().maybeSingle()
      if (r.error || !r.data) return falhou(r.error?.message)
      escalaId = (r.data as Escala).id
      const i = await supabase
        .from('escala_integrantes')
        .insert(Object.entries(escalados).map(([p, f]) => ({ escala_id: escalaId, pessoa_id: p, funcao: f || null })))
      if (i.error) return falhou(i.error.message)
    }
    avisarNotificacoesMudaram()
    navegar(`/equipe/escalas/${escalaId}`, { replace: true })
  }

  function falhou(msg?: string) {
    setSalvando(false)
    setErro(traduzErro(msg))
  }

  async function excluir() {
    if (!confirm('Excluir esta escala? As pessoas escaladas deixarão de vê-la.')) return
    const { error } = await supabase.from('escalas').delete().eq('id', id!)
    if (error) return setErro(traduzErro(error.message))
    avisarNotificacoesMudaram()
    navegar('/equipe/escalas', { replace: true })
  }

  if (carregando) return <Carregando />
  if (editando && ministerioId && !ministerios.some((m) => m.id === ministerioId))
    return (
      <div className="eq-pagina eq-estreita">
        <Cabecalho titulo="Editar escala" voltar={`/equipe/escalas/${id}`} subtitulo="Somente o administrador e o líder deste ministério editam esta escala." />
      </div>
    )
  if (!ministerios.length)
    return (
      <div className="eq-pagina">
        <Cabecalho titulo="Nova escala" voltar="/equipe/escalas" subtitulo="Somente administradores e líderes criam escalas." />
      </div>
    )

  return (
    <div className="eq-pagina eq-estreita">
      <Cabecalho
        titulo={editando ? 'Editar escala' : 'Escala avulsa'}
        voltar={editando ? `/equipe/escalas/${id}` : '/equipe/escalas'}
        subtitulo={editando ? 'Se mudar data, horário ou local, quem está escalado é avisado no app.' : undefined}
      />
      <form className="eq-cartao eq-form" onSubmit={salvar}>
        {erro && <p className="eq-erro">{erro}</p>}
        <label className="eq-campo">
          <span>Ministério</span>
          <select value={ministerioId} onChange={(e) => setMinisterioId(e.target.value)} disabled={editando} required>
            <option value="">Escolha</option>
            {ministerios.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nome}
              </option>
            ))}
          </select>
        </label>
        <label className="eq-campo">
          <span>Culto ou atividade</span>
          <input list="titulos-escala" value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={80} required />
          <datalist id="titulos-escala">
            {TITULOS.map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
        </label>
        <div className="eq-campos-lado">
          <label className="eq-campo">
            <span>Data</span>
            <input type="date" value={data} onChange={(e) => setData(e.target.value)} required />
          </label>
          <label className="eq-campo">
            <span>Horário</span>
            <input type="time" value={hora} onChange={(e) => setHora(e.target.value)} required />
          </label>
        </div>
        <label className="eq-campo">
          <span>Local</span>
          <input value={local} onChange={(e) => setLocal(e.target.value)} maxLength={80} />
        </label>
        <label className="eq-campo">
          <span>Observações</span>
          <textarea value={observacoes} onChange={(e) => setObservacoes(e.target.value)} maxLength={500} rows={2} placeholder="Ex.: chegar 1 hora antes" />
        </label>

        <fieldset className="eq-campo">
          <legend>
            Quem vai servir {ministerio && <small>· {Object.keys(escalados).length} escolhido(s)</small>}
          </legend>
          {!ministerio ? (
            <p className="eq-suave">Escolha o ministério para ver a equipe.</p>
          ) : equipe.length === 0 ? (
            <p className="eq-suave">Ninguém neste ministério ainda.</p>
          ) : (
            <ul className="eq-escolher-pessoas">
              {equipe.map((p) => {
                const marcado = p.pessoa_id in escalados
                return (
                  <li key={p.pessoa_id} className={marcado ? 'marcado' : ''}>
                    <button type="button" className="eq-escolher" onClick={() => alternar(p)} aria-pressed={marcado}>
                      <span className="eq-check" aria-hidden="true">
                        {marcado && <Check size={16} />}
                      </span>
                      <Avatar nome={p.nome} foto={p.foto} tamanho="p" />
                      <span>{p.nome}</span>
                    </button>
                    {marcado && (
                      <select
                        className="eq-select-mini"
                        value={escalados[p.pessoa_id]}
                        onChange={(e) => setEscalados({ ...escalados, [p.pessoa_id]: e.target.value })}
                        aria-label={`Função de ${p.nome}`}
                      >
                        <option value="">Função…</option>
                        {[...new Set([...ministerio.funcoes, ...(escalados[p.pessoa_id] ? [escalados[p.pessoa_id]] : [])])].map((f) => (
                          <option key={f} value={f}>
                            {f}
                          </option>
                        ))}
                      </select>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </fieldset>

        {ministerio && (
          <p className="eq-resumo-form">
            <IconeMinisterio ministerio={ministerio} tamanho="p" /> As pessoas escolhidas recebem a escala no app e confirmam a presença.
          </p>
        )}
        <button className="eq-btn eq-btn-principal eq-btn-largo" disabled={salvando}>
          {salvando ? 'Salvando…' : editando ? 'Salvar escala' : 'Criar escala'}
        </button>
        {editando && (
          <button type="button" className="eq-btn eq-btn-perigo eq-btn-largo" onClick={excluir}>
            <Trash2 size={16} aria-hidden="true" /> Excluir escala
          </button>
        )}
      </form>
    </div>
  )
}
