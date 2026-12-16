import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Carregando, Voltar } from '../../components/Blocos'
import {
  NOMES_SITUACAO,
  supabase,
  type MembroMinisterio,
  type Ministerio,
  type Pessoa,
} from '../../lib/supabase'

type Filtro = 'todos' | 'membro' | 'visitante' | 'servos'

const FILTROS: { id: Filtro; nome: string }[] = [
  { id: 'todos', nome: 'Todos' },
  { id: 'membro', nome: 'Membros' },
  { id: 'visitante', nome: 'Visitantes' },
  { id: 'servos', nome: 'Servos' },
]

/** Tira acentos para a busca achar "Sebastiao" e "Sebastião" */
export function semAcento(t: string): string {
  return t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

export default function Pessoas() {
  const [pessoas, setPessoas] = useState<Pessoa[] | null>(null)
  const [ministerios, setMinisterios] = useState<Ministerio[]>([])
  const [vinculos, setVinculos] = useState<MembroMinisterio[]>([])
  const [filtro, setFiltro] = useState<Filtro>('todos')
  const [busca, setBusca] = useState('')

  useEffect(() => {
    let ativo = true
    Promise.all([
      supabase.from('pessoas').select('*').order('nome'),
      supabase.from('ministerios').select('*').order('ordem'),
      supabase.from('ministerio_membros').select('*'),
    ]).then(([p, m, mm]) => {
      if (!ativo) return
      setPessoas((p.data as Pessoa[]) ?? [])
      setMinisterios((m.data as Ministerio[]) ?? [])
      setVinculos((mm.data as MembroMinisterio[]) ?? [])
    })
    return () => {
      ativo = false
    }
  }, [])

  // Servos: quem está em pelo menos um ministério
  const servos = useMemo(() => new Set(vinculos.map((v) => v.pessoa_id)), [vinculos])
  const passa = (p: Pessoa, f: Filtro) => f === 'todos' || (f === 'servos' ? p.situacao === 'servo' || servos.has(p.id) : p.situacao === f)

  const lista = useMemo(() => {
    const termo = semAcento(busca.trim())
    return (pessoas ?? []).filter((p) => passa(p, filtro) && (!termo || semAcento(p.nome).includes(termo)))
  }, [pessoas, filtro, busca, servos])

  const iconesDe = (id: string) =>
    vinculos
      .filter((v) => v.pessoa_id === id)
      .map((v) => ministerios.find((m) => m.id === v.ministerio_id))
      .filter(Boolean) as Ministerio[]

  return (
    <div className="tela">
      <Voltar para="/equipe" texto="Início" />
      <div className="titulo-com-botao">
        <h1>Pessoas</h1>
        <Link to="/equipe/pessoas/nova" className="botao principal">
          + Cadastrar
        </Link>
      </div>

      <input className="busca-grande" type="search" placeholder="🔍 Buscar por nome" value={busca} onChange={(e) => setBusca(e.target.value)} />
      <div className="filtros">
        {FILTROS.map((f) => (
          <button key={f.id} className={filtro === f.id ? 'chip ativo' : 'chip'} onClick={() => setFiltro(f.id)} aria-pressed={filtro === f.id}>
            {f.nome}
            {pessoas && <span className="chip-numero">{pessoas.filter((p) => passa(p, f.id)).length}</span>}
          </button>
        ))}
      </div>

      {!pessoas && <Carregando />}
      {pessoas && lista.length === 0 && <p className="vazio">Ninguém encontrado.</p>}
      <ul className="cartoes">
        {lista.map((p) => (
          <li key={p.id}>
            <Link to={`/equipe/pessoas/${p.id}`} className="cartao-pessoa link-cartao">
              <span className="avatar" aria-hidden="true">
                {p.nome.trim()[0]}
              </span>
              <div>
                <strong>{p.nome}</strong>
                <span>
                  <span className={`situacao situacao-${p.situacao}`}>{NOMES_SITUACAO[p.situacao]}</span>
                </span>
                {filtro === 'servos' && iconesDe(p.id).length > 0 && (
                  <span className="suave" title={iconesDe(p.id).map((m) => m.nome).join(', ')}>
                    {iconesDe(p.id)
                      .map((m) => `${m.icone} ${m.nome.split(' ')[0]}`)
                      .join('  ')}
                  </span>
                )}
              </div>
              <span className="bloco-seta" aria-hidden="true">
                ›
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
