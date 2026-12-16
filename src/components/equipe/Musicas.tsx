// Músicas do ministério (Louvor): nome, rápida ou lenta e o tom (opcional).
// Quem serve vê e cadastra; edita e apaga as suas. O líder e o administrador mexem em todas.
import { Music, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../lib/auth'
import { supabase, traduzErro, type Musica, type RitmoMusica } from '../../lib/supabase'
import { Vazio } from './ui'

const TONS = ['C', 'C#', 'Db', 'D', 'D#', 'Eb', 'E', 'F', 'F#', 'Gb', 'G', 'G#', 'Ab', 'A', 'A#', 'Bb', 'B']
const NOMES_RITMO: Record<RitmoMusica, string> = { rapida: 'Rápida', lenta: 'Lenta' }

type Rascunho = { id?: string; nome: string; artista: string; ritmo: RitmoMusica | ''; tom: string }
const VAZIO: Rascunho = { nome: '', artista: '', ritmo: '', tom: '' }

export default function Musicas({ ministerioId, gerir, sirvo }: { ministerioId: string; gerir: boolean; sirvo: boolean }) {
  const { perfil } = useAuth()
  const podeAdicionar = gerir || sirvo
  const podeMexer = (m: Musica) => gerir || (sirvo && !!perfil && m.criado_por === perfil.id)
  const [musicas, setMusicas] = useState<Musica[] | null>(null)
  const [filtro, setFiltro] = useState<RitmoMusica | ''>('')
  const [busca, setBusca] = useState('')
  const [form, setForm] = useState<Rascunho | null>(null)
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

  const carregar = useCallback(async () => {
    const { data } = await supabase.from('musicas').select('*').eq('ministerio_id', ministerioId).order('nome')
    setMusicas(((data as Musica[]) ?? []).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')))
  }, [ministerioId])

  useEffect(() => {
    carregar()
  }, [carregar])

  async function salvar(e: React.FormEvent) {
    e.preventDefault()
    if (!form) return
    if (form.nome.trim().length < 1) return setErro('Escreva o nome da música.')
    if (!form.ritmo) return setErro('Marque se a música é rápida ou lenta.')
    setErro('')
    setSalvando(true)
    const dados = { nome: form.nome.trim(), artista: form.artista.trim() || null, ritmo: form.ritmo, tom: form.tom || null }
    const r = form.id
      ? await supabase.from('musicas').update(dados).eq('id', form.id)
      : await supabase.from('musicas').insert({ ...dados, ministerio_id: ministerioId })
    setSalvando(false)
    if (r.error) return setErro(traduzErro(r.error.message))
    setForm(null)
    carregar()
  }

  async function apagar(m: Musica) {
    if (!confirm(`Apagar a música "${m.nome}"?`)) return
    const { error } = await supabase.from('musicas').delete().eq('id', m.id)
    if (error) return setErro(traduzErro(error.message))
    carregar()
  }

  const termo = busca.trim().toLowerCase()
  const lista = (musicas ?? []).filter((m) => (!filtro || m.ritmo === filtro) && (!termo || `${m.nome} ${m.artista ?? ''}`.toLowerCase().includes(termo)))
  const conta = (r: RitmoMusica) => (musicas ?? []).filter((m) => m.ritmo === r).length

  return (
    <div className="eq-musicas">
      {podeAdicionar && !form && (
        <button className="eq-btn eq-btn-principal eq-btn-largo" onClick={() => setForm(VAZIO)}>
          <Plus size={18} aria-hidden="true" /> Adicionar música
        </button>
      )}

      {form && (
        <form className="eq-cartao eq-form" onSubmit={salvar}>
          <strong>{form.id ? 'Editar música' : 'Nova música'}</strong>
          <label className="eq-campo">
            <span>Nome da música</span>
            <input value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} maxLength={120} autoFocus required />
          </label>
          <label className="eq-campo">
            <span>
              Cantor ou banda <small className="eq-suave">(opcional)</small>
            </span>
            <input value={form.artista} onChange={(e) => setForm({ ...form, artista: e.target.value })} maxLength={80} />
          </label>
          <fieldset className="eq-campo">
            <legend>A música é</legend>
            <div className="eq-ritmo-opcoes">
              {(['rapida', 'lenta'] as RitmoMusica[]).map((r) => (
                <button key={r} type="button" className={`eq-btn ${form.ritmo === r ? 'eq-btn-principal' : 'eq-btn-suave'}`} aria-pressed={form.ritmo === r} onClick={() => setForm({ ...form, ritmo: r })}>
                  {NOMES_RITMO[r]}
                </button>
              ))}
            </div>
          </fieldset>
          <label className="eq-campo">
            <span>
              Tom <small className="eq-suave">(opcional)</small>
            </span>
            <select value={form.tom} onChange={(e) => setForm({ ...form, tom: e.target.value })}>
              <option value="">Sem tom</option>
              {[...new Set([...TONS, ...TONS.map((t) => `${t}m`), ...(form.tom ? [form.tom] : [])])].map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          {erro && (
            <p className="eq-erro" role="alert">
              {erro}
            </p>
          )}
          <div className="eq-campos-lado">
            <button
              type="button"
              className="eq-btn eq-btn-suave"
              onClick={() => {
                setForm(null)
                setErro('')
              }}
            >
              Cancelar
            </button>
            <button className="eq-btn eq-btn-principal" disabled={salvando}>
              {salvando ? 'Salvando…' : 'Salvar'}
            </button>
          </div>
        </form>
      )}

      {musicas && musicas.length > 0 && (
        <>
          <div className="eq-chips" role="group" aria-label="Filtrar músicas">
            {(
              [
                ['', `Todas (${musicas.length})`],
                ['rapida', `Rápidas (${conta('rapida')})`],
                ['lenta', `Lentas (${conta('lenta')})`],
              ] as const
            ).map(([id, nome]) => (
              <button key={id} type="button" className={`eq-chip${filtro === id ? ' ativo' : ''}`} aria-pressed={filtro === id} onClick={() => setFiltro(id)}>
                {nome}
              </button>
            ))}
          </div>
          {musicas.length > 6 && (
            <label className="eq-busca">
              <Search size={18} aria-hidden="true" />
              <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Procurar música" aria-label="Procurar música" />
            </label>
          )}
        </>
      )}

      {!musicas ? null : lista.length === 0 ? (
        <Vazio icone={Music}>{musicas.length === 0 ? (podeAdicionar ? 'Nenhuma música ainda. Toque em "Adicionar música".' : 'Nenhuma música cadastrada ainda.') : 'Nenhuma música encontrada.'}</Vazio>
      ) : (
        <ul className="eq-cartao eq-lista-simples">
          {lista.map((m) => (
            <li key={m.id} className="eq-linha eq-musica">
              <span className={`eq-musica-icone ${m.ritmo}`} aria-hidden="true">
                <Music size={18} />
              </span>
              <span className="eq-linha-texto">
                <strong>{m.nome}</strong>
                {m.artista && <small>{m.artista}</small>}
              </span>
              <span className="eq-musica-tags">
                <span className={`eq-tag-ritmo ${m.ritmo}`}>{NOMES_RITMO[m.ritmo]}</span>
                {m.tom && <span className="eq-tag-tom">Tom {m.tom}</span>}
              </span>
              {podeMexer(m) && (
                <span className="eq-musica-acoes">
                  <button className="eq-btn-icone" onClick={() => setForm({ id: m.id, nome: m.nome, artista: m.artista ?? '', ritmo: m.ritmo, tom: m.tom ?? '' })} aria-label={`Editar ${m.nome}`}>
                    <Pencil size={16} aria-hidden="true" />
                  </button>
                  <button className="eq-btn-icone" onClick={() => apagar(m)} aria-label={`Apagar ${m.nome}`}>
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
