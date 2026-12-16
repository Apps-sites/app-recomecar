// Criar, editar e excluir ministérios (administração)
import { Plus, Trash2, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Cabecalho, Carregando } from '../../components/equipe/ui'
import { ICONES_MINISTERIO } from '../../lib/equipe'
import { supabase, traduzErro, type Ministerio } from '../../lib/supabase'

export default function MinisterioForm() {
  const { id } = useParams()
  const editando = !!id
  const navegar = useNavigate()
  const [carregando, setCarregando] = useState(editando)
  const [nome, setNome] = useState('')
  const [descricao, setDescricao] = useState('')
  const [icone, setIcone] = useState(ICONES_MINISTERIO[0].emoji)
  const [funcoes, setFuncoes] = useState<string[]>([])
  const [cuidaVisitantes, setCuidaVisitantes] = useState(false)
  const [temMusicas, setTemMusicas] = useState(false)
  const [novaFuncao, setNovaFuncao] = useState('')
  const [ordem, setOrdem] = useState(99)
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

  useEffect(() => {
    if (!id) {
      supabase
        .from('ministerios')
        .select('*')
        .then(({ data }) => setOrdem(Math.max(0, ...((data as Ministerio[]) ?? []).map((m) => m.ordem)) + 1))
      return
    }
    supabase
      .from('ministerios')
      .select('*')
      .eq('id', id)
      .maybeSingle()
      .then(({ data }) => {
        const m = data as Ministerio | null
        if (m) {
          setNome(m.nome)
          setDescricao(m.descricao ?? '')
          setIcone(m.icone ?? ICONES_MINISTERIO[0].emoji)
          setFuncoes(m.funcoes ?? [])
          setCuidaVisitantes(!!m.cuida_visitantes)
          setTemMusicas(!!m.tem_musicas)
          setOrdem(m.ordem)
        }
        setCarregando(false)
      })
  }, [id])

  function addFuncao() {
    const f = novaFuncao.trim()
    if (f && !funcoes.includes(f)) setFuncoes([...funcoes, f.slice(0, 40)])
    setNovaFuncao('')
  }

  async function salvar(e: React.FormEvent) {
    e.preventDefault()
    setErro('')
    if (nome.trim().length < 2) return setErro('Digite o nome do ministério.')
    setSalvando(true)
    const dados = { nome: nome.trim(), descricao: descricao.trim() || null, icone, funcoes, ordem, cuida_visitantes: cuidaVisitantes, tem_musicas: temMusicas }
    const r = editando
      ? await supabase.from('ministerios').update(dados).eq('id', id!)
      : await supabase.from('ministerios').insert(dados).select().maybeSingle()
    setSalvando(false)
    if (r.error) return setErro(/duplicate|unique/i.test(r.error.message) ? 'Já existe um ministério com esse nome.' : traduzErro(r.error.message))
    const novoId = editando ? id : (r.data as Ministerio | null)?.id
    navegar(novoId ? `/equipe/ministerios/${novoId}` : '/equipe/ministerios', { replace: true })
  }

  async function excluir() {
    if (
      !confirm(
        `Excluir o ministério "${nome}"?\n\nAs escalas, comunicados e eventos deste ministério também serão apagados. As pessoas continuam cadastradas na igreja.`,
      )
    )
      return
    const { error } = await supabase.from('ministerios').delete().eq('id', id!)
    if (error) return setErro(traduzErro(error.message))
    navegar('/equipe/ministerios', { replace: true })
  }

  if (carregando) return <Carregando />

  return (
    <div className="eq-pagina eq-estreita">
      <Cabecalho titulo={editando ? 'Editar ministério' : 'Novo ministério'} voltar={editando ? `/equipe/ministerios/${id}` : '/equipe/ministerios'} />
      <form className="eq-cartao eq-form" onSubmit={salvar}>
        {erro && <p className="eq-erro">{erro}</p>}
        <label className="eq-campo">
          <span>Nome</span>
          <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={60} required placeholder="Ex.: Homens" />
        </label>
        <label className="eq-campo">
          <span>Descrição</span>
          <textarea value={descricao} onChange={(e) => setDescricao(e.target.value)} maxLength={300} rows={3} placeholder="O que este ministério faz" />
        </label>
        <fieldset className="eq-campo">
          <legend>Ícone</legend>
          <div className="eq-grade-icones">
            {ICONES_MINISTERIO.map((i) => (
              <button
                type="button"
                key={i.emoji}
                className={icone === i.emoji ? 'ativo' : ''}
                onClick={() => setIcone(i.emoji)}
                aria-label={i.nome}
                aria-pressed={icone === i.emoji}
                title={i.nome}
              >
                <i.icone size={22} strokeWidth={1.8} aria-hidden="true" />
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className="eq-campo">
          <legend>Funções</legend>
          <div className="eq-chips">
            {funcoes.map((f) => (
              <span key={f} className="eq-chip">
                {f}
                <button type="button" onClick={() => setFuncoes(funcoes.filter((x) => x !== f))} aria-label={`Tirar ${f}`}>
                  <X size={14} aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>
          <div className="eq-linha-form">
            <input
              value={novaFuncao}
              onChange={(e) => setNovaFuncao(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  addFuncao()
                }
              }}
              maxLength={40}
              placeholder="Ex.: Vocal, Recepcionista"
              aria-label="Nova função"
            />
            <button type="button" className="eq-btn eq-btn-suave" onClick={addFuncao}>
              <Plus size={16} aria-hidden="true" /> Incluir
            </button>
          </div>
        </fieldset>
        <label className="eq-aceite">
          <input type="checkbox" checked={cuidaVisitantes} onChange={(e) => setCuidaVisitantes(e.target.checked)} />
          <span>Acompanha os visitantes: o líder e os servos deste ministério veem e cuidam dos visitantes.</span>
        </label>
        <label className="eq-aceite">
          <input type="checkbox" checked={temMusicas} onChange={(e) => setTemMusicas(e.target.checked)} />
          <span>Tem lista de músicas: aparece a aba "Músicas" na página do ministério.</span>
        </label>
        <p className="eq-suave">Líderes e integrantes são escolhidos na página do ministério ou em "Servos e líderes".</p>
        <button className="eq-btn eq-btn-principal eq-btn-largo" disabled={salvando}>
          {salvando ? 'Salvando…' : editando ? 'Salvar alterações' : 'Criar ministério'}
        </button>
        {editando && (
          <button type="button" className="eq-btn eq-btn-perigo eq-btn-largo" onClick={excluir}>
            <Trash2 size={16} aria-hidden="true" /> Excluir ministério
          </button>
        )}
      </form>
    </div>
  )
}
