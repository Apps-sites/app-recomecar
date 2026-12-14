import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Carregando, Voltar } from '../../components/Blocos'
import { useAcessos, useAuth } from '../../lib/auth'
import { diaEMes, diasParaAniversario } from '../../lib/datas'
import { supabase, traduzErro, type MembroMinisterio, type Ministerio as TMinisterio, type Pessoa } from '../../lib/supabase'
import { formatarTelefone, linkWhatsapp, mensagemParaEquipe } from '../../lib/whatsapp'
import { semAcento } from './Pessoas'

export default function Ministerio() {
  const { id } = useParams()
  const { liderDe, pessoa: eu } = useAuth()
  const acessos = useAcessos()
  const pode = acessos.secretaria || (!!id && liderDe.includes(id))
  const [ministerio, setMinisterio] = useState<TMinisterio | null>(null)
  const [vinculos, setVinculos] = useState<MembroMinisterio[]>([])
  const [pessoas, setPessoas] = useState<Pessoa[]>([])
  const [todas, setTodas] = useState<Pessoa[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [busca, setBusca] = useState('')
  const [escolhida, setEscolhida] = useState<Pessoa | null>(null)
  const [funcao, setFuncao] = useState('')

  const carregar = useCallback(async () => {
    if (!id || !pode) return setCarregando(false)
    const [m, mm] = await Promise.all([
      supabase.from('ministerios').select('*').eq('id', id).maybeSingle(),
      supabase.from('ministerio_membros').select('*').eq('ministerio_id', id),
    ])
    const vs = (mm.data as MembroMinisterio[]) ?? []
    const ids = vs.map((v) => v.pessoa_id)
    const p = ids.length ? await supabase.from('pessoas').select('*').in('id', ids) : { data: [] }
    setMinisterio((m.data as TMinisterio | null) ?? null)
    setVinculos(vs)
    setPessoas((p.data as Pessoa[]) ?? [])
    if (acessos.secretaria) {
      const t = await supabase.from('pessoas').select('*').order('nome')
      setTodas((t.data as Pessoa[]) ?? [])
    }
    setCarregando(false)
  }, [id, pode, acessos.secretaria])

  useEffect(() => {
    carregar()
  }, [carregar])

  const equipe = useMemo(
    () =>
      vinculos
        .map((v) => ({ v, p: pessoas.find((x) => x.id === v.pessoa_id) }))
        .filter((x): x is { v: MembroMinisterio; p: Pessoa } => !!x.p)
        .sort((a, b) => Number(b.v.lider) - Number(a.v.lider) || (a.v.funcao ?? '~').localeCompare(b.v.funcao ?? '~') || a.p.nome.localeCompare(b.p.nome)),
    [vinculos, pessoas],
  )

  const sugestoes = useMemo(() => {
    const termo = semAcento(busca.trim())
    if (termo.length < 2) return []
    return todas.filter((p) => !vinculos.some((v) => v.pessoa_id === p.id) && semAcento(p.nome).includes(termo)).slice(0, 6)
  }, [busca, todas, vinculos])

  async function adicionar() {
    if (!escolhida || !id) return
    setErro('')
    const { error } = await supabase.from('ministerio_membros').insert({ ministerio_id: id, pessoa_id: escolhida.id, funcao: funcao || null, lider: false })
    if (error) return setErro(traduzErro(error.message))
    setEscolhida(null)
    setBusca('')
    setFuncao('')
    carregar()
  }

  async function tirar(p: Pessoa) {
    if (!confirm(`Tirar ${p.nome} do ministério ${ministerio?.nome}?`)) return
    const { error } = await supabase.from('ministerio_membros').delete().eq('ministerio_id', id!).eq('pessoa_id', p.id)
    if (error) return setErro(traduzErro(error.message))
    carregar()
  }

  const voltarPara = acessos.secretaria || liderDe.length > 1 ? '/equipe/ministerios' : '/equipe'

  if (!pode)
    return (
      <div className="tela">
        <Voltar para="/equipe" texto="Área da equipe" />
        <p className="vazio">Você não tem acesso a este ministério.</p>
      </div>
    )
  if (carregando) return <Carregando />
  if (!ministerio)
    return (
      <div className="tela">
        <Voltar para={voltarPara} />
        <p className="vazio">Ministério não encontrado.</p>
      </div>
    )

  return (
    <div className="tela">
      <Voltar para={voltarPara} texto={voltarPara === '/equipe' ? 'Área da equipe' : 'Ministérios'} />
      <div className="ministerio-titulo">
        <span className="ministerio-icone grande" aria-hidden="true">
          {ministerio.icone}
        </span>
        <div>
          <h1>{ministerio.nome}</h1>
          {ministerio.descricao && <p className="suave">{ministerio.descricao}</p>}
        </div>
      </div>
      {erro && <p className="erro bloco-aviso">{erro}</p>}

      <h2 className="titulo-secao">
        Equipe · {equipe.length} {equipe.length === 1 ? 'pessoa' : 'pessoas'}
      </h2>
      {equipe.length === 0 && <p className="vazio pequeno-vazio">Ninguém neste ministério ainda.</p>}
      <ul className="cartoes">
        {equipe.map(({ v, p }) => {
          const niver = p.nascimento ? diasParaAniversario(p.nascimento) : null
          return (
            <li key={p.id} className="cartao-pessoa">
              <span className="avatar" aria-hidden="true">
                {v.lider ? '⭐' : p.nome.trim()[0]}
              </span>
              <div>
                <strong>
                  {acessos.secretaria ? <Link to={`/equipe/pessoas/${p.id}`}>{p.nome}</Link> : p.nome}
                  {p.id === eu?.id && <span className="suave"> (você)</span>}
                </strong>
                <span>{[v.lider && 'Líder', v.funcao].filter(Boolean).join(' · ') || 'Sem função definida'}</span>
                {p.whatsapp && <span className="suave telefone">{formatarTelefone(p.whatsapp)}</span>}
                {p.nascimento && niver !== null && niver <= 7 && (
                  <span className="tag-niver">🎂 {niver === 0 ? 'Aniversário hoje!' : `Aniversário ${diaEMes(p.nascimento)}`}</span>
                )}
              </div>
              <div className="cartao-acoes">
                {p.whatsapp && p.id !== eu?.id && (
                  <a className="botao whatsapp" href={linkWhatsapp(p.whatsapp, mensagemParaEquipe(p.nome, ministerio.nome, eu?.nome ?? ''))} target="_blank" rel="noreferrer">
                    WhatsApp
                  </a>
                )}
                {acessos.secretaria && (
                  <button className="link perigo-link" onClick={() => tirar(p)}>
                    Tirar
                  </button>
                )}
              </div>
            </li>
          )
        })}
      </ul>

      {acessos.secretaria && (
        <section className="painel-bloco adicionar">
          <h2>Adicionar pessoa à equipe</h2>
          {!escolhida ? (
            <>
              <input type="search" className="busca-grande" placeholder="🔍 Digite o nome" value={busca} onChange={(e) => setBusca(e.target.value)} />
              {sugestoes.length > 0 && (
                <ul className="sugestoes">
                  {sugestoes.map((p) => (
                    <li key={p.id}>
                      <button onClick={() => setEscolhida(p)}>{p.nome}</button>
                    </li>
                  ))}
                </ul>
              )}
              {busca.trim().length >= 2 && sugestoes.length === 0 && (
                <p className="suave">
                  Ninguém encontrado. <Link to="/equipe/pessoas/nova">Cadastrar pessoa nova</Link>
                </p>
              )}
              <p className="suave pequeno">Para escolher um líder, abra o cadastro da pessoa e marque "Líder".</p>
            </>
          ) : (
            <>
              <p>
                <strong>{escolhida.nome}</strong>{' '}
                <button className="link" onClick={() => setEscolhida(null)}>
                  trocar
                </button>
              </p>
              <select value={funcao} onChange={(e) => setFuncao(e.target.value)} aria-label="Função">
                <option value="">— Função (opcional) —</option>
                {ministerio.funcoes.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
              <button className="botao principal grande" onClick={adicionar}>
                Adicionar à equipe
              </button>
            </>
          )}
        </section>
      )}
    </div>
  )
}
