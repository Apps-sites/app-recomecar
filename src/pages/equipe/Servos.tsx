// Servos e líderes: quem serve, em quais ministérios, e o nível de acesso de cada um
import { Search, Star, UsersRound } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import EditorAcesso from '../../components/equipe/EditorAcesso'
import { Avatar, Cabecalho, Carregando, IconeMinisterio, Vazio } from '../../components/equipe/ui'
import { useAcessos } from '../../lib/auth'
import { carregarMinisterios } from '../../lib/equipe'
import { NOMES_PAPEL, supabase, type MembroMinisterio, type Ministerio, type Perfil, type Pessoa } from '../../lib/supabase'
import { formatarTelefone } from '../../lib/whatsapp'
import { semAcento } from './Pessoas'

type Linha = { chave: string; nome: string; pessoa?: Pessoa; perfil?: Perfil; vinculos: MembroMinisterio[] }
type Filtro = 'todos' | 'lideres' | 'servos' | 'sem-ministerio'

const PAPEIS_EQUIPE = ['admin', 'secretaria', 'acolhimento', 'servo']

export default function Servos() {
  const acessos = useAcessos()
  const [linhas, setLinhas] = useState<Linha[] | null>(null)
  const [ministerios, setMinisterios] = useState<Ministerio[]>([])
  const [busca, setBusca] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('todos')
  const [ministerio, setMinisterio] = useState('')
  const [aberto, setAberto] = useState<string | null>(null)
  const [aviso, setAviso] = useState('')

  const carregar = useCallback(async () => {
    const [m, pe, pf, mm] = await Promise.all([
      carregarMinisterios(),
      supabase.from('pessoas').select('*'),
      supabase.from('perfis').select('*'),
      supabase.from('ministerio_membros').select('*'),
    ])
    const pessoas = (pe.data as Pessoa[]) ?? []
    const perfis = (pf.data as Perfil[]) ?? []
    const vinculos = (mm.data as MembroMinisterio[]) ?? []
    const mapa = new Map<string, Linha>()
    for (const v of vinculos) {
      const p = pessoas.find((x) => x.id === v.pessoa_id)
      if (!p) continue
      const l = mapa.get(p.id) ?? { chave: p.id, nome: p.nome, pessoa: p, perfil: perfis.find((x) => x.id === p.perfil_id), vinculos: [] }
      l.vinculos.push(v)
      mapa.set(p.id, l)
    }
    // Contas da equipe que ainda não estão em nenhum ministério
    for (const f of perfis.filter((x) => PAPEIS_EQUIPE.includes(x.papel))) {
      const p = pessoas.find((x) => x.perfil_id === f.id)
      const chave = p?.id ?? f.id
      if (!mapa.has(chave)) mapa.set(chave, { chave, nome: p?.nome ?? (f.nome || f.email || ''), pessoa: p, perfil: f, vinculos: [] })
    }
    setMinisterios(m)
    setLinhas([...mapa.values()].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')))
  }, [])

  useEffect(() => {
    carregar()
  }, [carregar])

  const visiveis = useMemo(() => {
    const termo = semAcento(busca.trim())
    return (linhas ?? []).filter((l) => {
      if (termo && !semAcento(l.nome).includes(termo)) return false
      if (ministerio && !l.vinculos.some((v) => v.ministerio_id === ministerio)) return false
      if (filtro === 'lideres') return l.vinculos.some((v) => v.lider)
      if (filtro === 'servos') return l.vinculos.length > 0 && !l.vinculos.some((v) => v.lider)
      if (filtro === 'sem-ministerio') return l.vinculos.length === 0
      return true
    })
  }, [linhas, busca, filtro, ministerio])

  if (!linhas) return <Carregando />
  const lideres = linhas.filter((l) => l.vinculos.some((v) => v.lider)).length
  const nomeMin = (id: string) => ministerios.find((m) => m.id === id)

  return (
    <div className="eq-pagina">
      <Cabecalho
        titulo="Servos e líderes"
        voltar="/equipe/admin"
        subtitulo={`${linhas.length} pessoas servindo · ${lideres} líderes`}
      />
      {aviso && <p className="eq-ok">{aviso}</p>}
      <div className="eq-barra-filtros">
        <label className="eq-busca">
          <Search size={18} aria-hidden="true" />
          <input type="search" placeholder="Buscar pelo nome" value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar pelo nome" />
        </label>
        <select value={ministerio} onChange={(e) => setMinisterio(e.target.value)} aria-label="Ministério">
          <option value="">Todos os ministérios</option>
          {ministerios.map((m) => (
            <option key={m.id} value={m.id}>
              {m.nome}
            </option>
          ))}
        </select>
      </div>
      <div className="eq-chips eq-filtros" role="group" aria-label="Filtrar">
        {(
          [
            ['todos', 'Todos'],
            ['lideres', 'Líderes'],
            ['servos', 'Servos'],
            ['sem-ministerio', 'Sem ministério'],
          ] as [Filtro, string][]
        ).map(([id, nome]) => (
          <button key={id} className={filtro === id ? 'eq-chip ativo' : 'eq-chip'} onClick={() => setFiltro(id)} aria-pressed={filtro === id}>
            {nome}
          </button>
        ))}
      </div>

      {visiveis.length === 0 ? (
        <Vazio icone={UsersRound}>Ninguém encontrado.</Vazio>
      ) : (
        <ul className="eq-lista">
          {visiveis.map((l) => (
            <li key={l.chave} className="eq-cartao eq-servo">
              <div className="eq-linha">
                <Avatar nome={l.nome} foto={l.perfil?.foto} />
                <span className="eq-linha-texto">
                  <strong>
                    {l.pessoa ? <Link to={`/equipe/pessoas/${l.pessoa.id}`}>{l.nome}</Link> : l.nome}
                  </strong>
                  <small>
                    {l.perfil ? NOMES_PAPEL[l.perfil.papel] : 'Sem conta no app'}
                    {l.pessoa?.whatsapp ? ` · ${formatarTelefone(l.pessoa.whatsapp)}` : ''}
                  </small>
                </span>
                {acessos.admin && l.perfil && aberto !== l.chave && (
                  <button className="eq-btn eq-btn-suave" onClick={() => setAberto(l.chave)}>
                    Acesso
                  </button>
                )}
              </div>
              {l.vinculos.length > 0 && (
                <div className="eq-chips">
                  {l.vinculos.map((v) => (
                    <Link key={v.ministerio_id} to={`/equipe/ministerios/${v.ministerio_id}`} className={v.lider ? 'eq-chip lider' : 'eq-chip'}>
                      {v.lider ? <Star size={13} fill="currentColor" aria-hidden="true" /> : <IconeMinisterio ministerio={nomeMin(v.ministerio_id)} tamanho="p" />}
                      {nomeMin(v.ministerio_id)?.nome}
                      {v.funcao && <small>· {v.funcao}</small>}
                    </Link>
                  ))}
                </div>
              )}
              {aberto === l.chave && l.perfil && (
                <EditorAcesso
                  perfilId={l.perfil.id}
                  papelAtual={l.perfil.papel}
                  ministerios={ministerios}
                  marcados={l.vinculos.map((v) => v.ministerio_id)}
                  lideres={l.vinculos.filter((v) => v.lider).map((v) => v.ministerio_id)}
                  onCancelar={() => setAberto(null)}
                  onSalvo={(msg) => {
                    setAberto(null)
                    setAviso(`${l.nome}: ${msg}`)
                    carregar()
                  }}
                />
              )}
            </li>
          ))}
        </ul>
      )}
      {!acessos.admin && <p className="eq-suave">Somente o administrador muda níveis de acesso. Para incluir alguém num ministério, use a página do ministério.</p>}
    </div>
  )
}
