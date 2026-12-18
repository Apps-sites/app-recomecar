// Escala do mês: o líder escolhe o ministério e o mês e monta todos os cultos de uma vez
import { CalendarPlus, ChevronLeft, ChevronRight, Copy, Plus, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Cabecalho, Carregando, IconeMinisterio } from '../../components/equipe/ui'
import { CULTOS } from '../../config'
import { useAcessos, useAuth } from '../../lib/auth'
import { avisarNotificacoesMudaram, carregarEscalas, carregarEventos, carregarIntegrantes, carregarIntegrantesVisiveis, carregarMinisterios, dataAmigavel, dataLocal, giroMinisterio, hojeISO, horaCurta, isoDe, nomeDoMes } from '../../lib/equipe'
import { supabase, traduzErro, type Escala, type IntegranteVisivel, type Ministerio } from '../../lib/supabase'

/** Um culto do mês. Com id, a escala já existe. */
type Vaga = {
  chave: string
  id?: string
  data: string
  hora: string
  titulo: string
  local: string
  /** Veio de um evento da agenda */
  evento?: boolean
  /** pessoa_id → função */
  escalados: Record<string, string>
  originais: Record<string, string>
}

/** "2027-01" do mês atual (a partir do dia 20, já sugere o próximo) */
function mesSugerido(): string {
  const d = new Date()
  if (d.getDate() >= 20) d.setMonth(d.getMonth() + 1, 1)
  return isoDe(d).slice(0, 7)
}

function mudarMes(mes: string, passo: number): string {
  const d = dataLocal(`${mes}-01`)
  d.setMonth(d.getMonth() + passo, 1)
  return isoDe(d).slice(0, 7)
}

/** Os cultos fixos do mês (config.ts), a partir de hoje */
function cultosDoMes(mes: string): Omit<Vaga, 'escalados' | 'originais'>[] {
  const d = dataLocal(`${mes}-01`)
  const lista: Omit<Vaga, 'escalados' | 'originais'>[] = []
  const hoje = hojeISO()
  for (const x = new Date(d); x.getMonth() === d.getMonth(); x.setDate(x.getDate() + 1)) {
    const dia = isoDe(x)
    if (dia < hoje) continue
    for (const c of CULTOS.filter((c) => c.dia === x.getDay())) lista.push({ chave: `${dia} ${c.hora}`, data: dia, hora: c.hora, titulo: c.nome, local: 'Templo' })
  }
  return lista
}

const ordenar = (a: Vaga, b: Vaga) => (a.data + a.hora).localeCompare(b.data + b.hora)

export default function EscalaMes() {
  const [params, setParams] = useSearchParams()
  const navegar = useNavigate()
  const { servoDe, liderDe } = useAuth()
  const acessos = useAcessos()
  const ctx = useMemo(() => ({ acessos, servoDe, liderDe }), [acessos, servoDe, liderDe])
  const mes = /^\d{4}-\d{2}$/.test(params.get('mes') ?? '') ? params.get('mes')! : mesSugerido()

  const [ministerios, setMinisterios] = useState<Ministerio[] | null>(null)
  const [equipes, setEquipes] = useState<IntegranteVisivel[]>([])
  const [ministerioId, setMinisterioId] = useState(params.get('ministerio') ?? '')
  const [vagas, setVagas] = useState<Vaga[] | null>(null)
  const [apagar, setApagar] = useState<string[]>([])
  /** Cultos fixos que este ministério não serve (guardado neste aparelho) */
  const [semTipos, setSemTipos] = useState<string[]>([])
  const [nova, setNova] = useState<{ data: string; hora: string; titulo: string } | null>(null)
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
      if (!meus.some((x) => x.id === ministerioId)) setMinisterioId(meus[0]?.id ?? '')
    })()
    return () => {
      vivo = false
    }
  }, [ctx])

  useEffect(() => {
    try {
      setSemTipos(JSON.parse(localStorage.getItem(`recomecar-cultos-escala-${ministerioId}`) ?? '[]'))
    } catch {
      setSemTipos([])
    }
  }, [ministerioId])

  function alternarTipo(nome: string) {
    const novo = semTipos.includes(nome) ? semTipos.filter((t) => t !== nome) : [...semTipos, nome]
    setSemTipos(novo)
    localStorage.setItem(`recomecar-cultos-escala-${ministerioId}`, JSON.stringify(novo))
  }

  // Carrega o que já existe no mês e completa com os cultos fixos
  useEffect(() => {
    if (!ministerioId) return setVagas([])
    let vivo = true
    setVagas(null)
    setApagar([])
    setNova(null)
    setErro('')
    ;(async () => {
      const fim = isoDe(new Date(dataLocal(`${mes}-01`).getFullYear(), dataLocal(`${mes}-01`).getMonth() + 1, 0))
      const inicio = `${mes}-01` < hojeISO() ? hojeISO() : `${mes}-01`
      const [todas, eventos] = await Promise.all([carregarEscalas(ctx, `${mes}-01`, fim), carregarEventos(ctx, inicio, fim)])
      const existentes = todas.filter((e) => e.ministerio_id === ministerioId)
      const ints = await carregarIntegrantes(existentes.map((e) => e.id))
      if (!vivo) return
      const lista: Vaga[] = existentes.map((e) => {
        const mapa = Object.fromEntries(ints.filter((i) => i.escala_id === e.id).map((i) => [i.pessoa_id, i.funcao ?? '']))
        return { chave: e.id, id: e.id, data: e.data, hora: e.hora.slice(0, 5), titulo: e.titulo, local: e.local, escalados: mapa, originais: { ...mapa } }
      })
      for (const c of cultosDoMes(mes)) if (!lista.some((v) => v.data === c.data && v.hora === c.hora)) lista.push({ ...c, escalados: {}, originais: {} })
      // Eventos da agenda (de toda a equipe ou deste ministério) também entram para escalar
      for (const ev of eventos.filter((e) => !e.ministerio_id || e.ministerio_id === ministerioId)) {
        const hora = (ev.hora ?? '19:00').slice(0, 5)
        const ja = lista.find((v) => v.data === ev.data && v.hora === hora)
        if (ja) ja.evento = ja.evento || ja.titulo === ev.titulo
        else lista.push({ chave: `ev-${ev.id}`, data: ev.data, hora, titulo: ev.titulo, local: ev.local || 'Templo', evento: true, escalados: {}, originais: {} })
      }
      setVagas(lista.sort(ordenar))
    })()
    return () => {
      vivo = false
    }
  }, [ministerioId, mes, ctx])

  const ministerio = ministerios?.find((m) => m.id === ministerioId)
  const equipe = equipes.filter((i) => i.ministerio_id === ministerioId)
  const nomeDe = (id: string) => equipe.find((p) => p.pessoa_id === id)?.nome ?? 'Pessoa'

  function mudar(chave: string, valor: string) {
    const p = new URLSearchParams(params)
    p.set(chave, valor)
    setParams(p, { replace: true })
  }

  function trocarMinisterio(id: string) {
    setMinisterioId(id)
    mudar('ministerio', id)
  }

  function alterarVaga(chave: string, f: (v: Vaga) => Vaga) {
    setVagas((vs) => vs?.map((v) => (v.chave === chave ? f(v) : v)) ?? vs)
  }

  function alternar(v: Vaga, p: IntegranteVisivel) {
    alterarVaga(v.chave, (x) => {
      const e = { ...x.escalados }
      if (p.pessoa_id in e) delete e[p.pessoa_id]
      else e[p.pessoa_id] = p.funcao ?? ''
      return { ...x, escalados: e }
    })
  }

  function repetirAnterior(lista: Vaga[], i: number) {
    const anterior = lista[i - 1]
    alterarVaga(lista[i].chave, (x) => ({ ...x, escalados: { ...anterior.escalados } }))
  }

  function tirarData(v: Vaga) {
    if (v.id) setApagar((a) => [...a, v.id!])
    setVagas((vs) => vs?.filter((x) => x.chave !== v.chave) ?? vs)
  }

  function adicionarData() {
    if (!nova) return
    if (!nova.data.startsWith(mes)) return setErro(`Escolha um dia de ${nomeDoMes(mes).toLowerCase()}.`)
    if (vagas?.some((v) => v.data === nova.data && v.hora === nova.hora)) return setErro('Esta data e horário já estão na escala.')
    setErro('')
    setVagas((vs) => [...(vs ?? []), { chave: `${nova.data} ${nova.hora}`, data: nova.data, hora: nova.hora, titulo: nova.titulo.trim() || 'Culto', local: 'Templo', escalados: {}, originais: {} }].sort(ordenar))
    setNova(null)
  }

  async function salvar() {
    if (!vagas) return
    setErro('')
    const comGente = vagas.filter((v) => Object.keys(v.escalados).length > 0)
    const esvaziadas = vagas.filter((v) => v.id && Object.keys(v.escalados).length === 0)
    if (!comGente.length && !esvaziadas.length && !apagar.length) return setErro('Escolha quem vai servir em pelo menos uma data.')
    setSalvando(true)
    const falhou = (msg?: string) => {
      setSalvando(false)
      setErro(traduzErro(msg))
    }
    const excluir = [...apagar, ...esvaziadas.map((v) => v.id!)]
    if (excluir.length) {
      const d = await supabase.from('escalas').delete().in('id', excluir)
      if (d.error) return falhou(d.error.message)
    }
    for (const v of comGente) {
      if (!v.id) {
        const r = await supabase
          .from('escalas')
          .insert({ ministerio_id: ministerioId, titulo: v.titulo, data: v.data, hora: v.hora, local: v.local })
          .select()
          .maybeSingle()
        if (r.error || !r.data) return falhou(r.error?.message)
        const id = (r.data as Escala).id
        const i = await supabase.from('escala_integrantes').insert(Object.entries(v.escalados).map(([p, f]) => ({ escala_id: id, pessoa_id: p, funcao: f || null })))
        if (i.error) return falhou(i.error.message)
        continue
      }
      const sairam = Object.keys(v.originais).filter((p) => !(p in v.escalados))
      const entraram = Object.keys(v.escalados).filter((p) => !(p in v.originais))
      const mudaram = Object.keys(v.escalados).filter((p) => p in v.originais && v.originais[p] !== v.escalados[p])
      if (sairam.length) {
        const d = await supabase.from('escala_integrantes').delete().eq('escala_id', v.id).in('pessoa_id', sairam)
        if (d.error) return falhou(d.error.message)
      }
      for (const p of mudaram) {
        const u = await supabase.from('escala_integrantes').update({ funcao: v.escalados[p] || null }).eq('escala_id', v.id).eq('pessoa_id', p)
        if (u.error) return falhou(u.error.message)
      }
      if (entraram.length) {
        const i = await supabase.from('escala_integrantes').insert(entraram.map((p) => ({ escala_id: v.id, pessoa_id: p, funcao: v.escalados[p] || null })))
        if (i.error) return falhou(i.error.message)
      }
    }
    avisarNotificacoesMudaram()
    navegar(`/equipe/escalas?ministerio=${ministerioId}&ref=${mes}-01`, { replace: true })
  }

  if (!ministerios) return <Carregando />
  if (!ministerios.length)
    return (
      <div className="eq-pagina">
        <Cabecalho titulo="Escala do mês" voltar="/equipe/escalas" subtitulo="Somente administradores e líderes montam escalas." />
      </div>
    )

  const tipos = [...new Set(CULTOS.map((c) => c.nome))]
  /** Escalas já salvas aparecem sempre; os cultos fixos só se o tipo estiver marcado */
  const mostradas = vagas?.filter((v) => v.id || Object.keys(v.escalados).length > 0 || !semTipos.includes(v.titulo) || !tipos.includes(v.titulo)) ?? null
  const preenchidas = vagas?.filter((v) => Object.keys(v.escalados).length > 0).length ?? 0

  return (
    <div className="eq-pagina eq-estreita">
      <Cabecalho titulo="Escala do mês" voltar="/equipe/escalas" subtitulo="Marque quem serve em cada culto e evento do mês. Cada pessoa vê as suas datas no app." />

      <div className="eq-cartao eq-form">
        {ministerios.length > 1 && (
          <label className="eq-campo">
            <span>Ministério</span>
            <select value={ministerioId} onChange={(e) => trocarMinisterio(e.target.value)}>
              <option value="">Escolha</option>
              {ministerios.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nome}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="eq-periodo">
          <button type="button" className="eq-btn-icone" onClick={() => mudar('mes', mudarMes(mes, -1))} aria-label="Mês anterior">
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
          <strong className="eq-centro">{nomeDoMes(mes)}</strong>
          <button type="button" className="eq-btn-icone" onClick={() => mudar('mes', mudarMes(mes, 1))} aria-label="Próximo mês">
            <ChevronRight size={20} aria-hidden="true" />
          </button>
        </div>
        {ministerio && (
          <p className="eq-resumo-form">
            <IconeMinisterio ministerio={ministerio} tamanho="p" /> {ministerio.nome} · {equipe.length} pessoa{equipe.length === 1 ? '' : 's'} na equipe
          </p>
        )}
      </div>

      {!ministerioId ? (
        <p className="eq-suave eq-centro">Escolha o ministério para montar a escala.</p>
      ) : !vagas ? (
        <Carregando />
      ) : (
        <>
          {equipe.length === 0 && <p className="eq-suave eq-centro">Ninguém neste ministério ainda. Adicione servos na página do ministério.</p>}
          <fieldset className="eq-campo">
            <legend>Cultos que este ministério serve</legend>
            <div className="eq-chips">
              {tipos.map((t) => {
                const ativo = !semTipos.includes(t)
                return (
                  <button key={t} type="button" className={`eq-chip${ativo ? ' ativo' : ''}`} aria-pressed={ativo} onClick={() => alternarTipo(t)}>
                    {t}
                  </button>
                )
              })}
            </div>
          </fieldset>
          {mostradas!.length === 0 && <p className="eq-suave eq-centro">Nenhum culto restante neste mês. Adicione uma data abaixo.</p>}
          <ol className="eq-mes-vagas">
            {mostradas!.map((v, i) => {
              const marcados = Object.keys(v.escalados)
              return (
                <li key={v.chave} className={`eq-cartao eq-vaga${marcados.length ? ' preenchida' : ''}`}>
                  <div className="eq-vaga-topo">
                    <div>
                      <strong>{dataAmigavel(v.data)}</strong>
                      <span className="eq-suave">
                        {' '}
                        · {horaCurta(v.hora)} · {v.titulo}
                      </span>
                      {v.evento && <span className="eq-tag-evento">Evento da agenda</span>}
                    </div>
                    <button type="button" className="eq-btn-icone" onClick={() => tirarData(v)} aria-label={`Tirar ${dataAmigavel(v.data)} da escala`}>
                      <X size={18} aria-hidden="true" />
                    </button>
                  </div>
                  <div className="eq-chips" role="group" aria-label={`Quem serve em ${dataAmigavel(v.data)}`}>
                    {equipe.map((p) => {
                      const ativo = p.pessoa_id in v.escalados
                      return (
                        <button key={p.pessoa_id} type="button" className={`eq-chip${ativo ? ' ativo' : ''}`} aria-pressed={ativo} onClick={() => alternar(v, p)}>
                          {p.nome.split(' ')[0]}
                          {p.nome.split(' ').length > 1 && <small>{p.nome.split(' ').slice(-1)[0]}</small>}
                        </button>
                      )
                    })}
                  </div>
                  {marcados.length > 0 && ministerio && ministerio.funcoes.length > 0 && (
                    <ul className="eq-vaga-funcoes">
                      {marcados.map((p) => (
                        <li key={p}>
                          <span>{nomeDe(p)}</span>
                          <select
                            className="eq-select-mini"
                            value={v.escalados[p]}
                            onChange={(e) => alterarVaga(v.chave, (x) => ({ ...x, escalados: { ...x.escalados, [p]: e.target.value } }))}
                            aria-label={`Função de ${nomeDe(p)} em ${dataAmigavel(v.data)}`}
                          >
                            <option value="">Função…</option>
                            {[...new Set([...ministerio.funcoes, ...(v.escalados[p] ? [v.escalados[p]] : [])])].map((f) => (
                              <option key={f} value={f}>
                                {f}
                              </option>
                            ))}
                          </select>
                        </li>
                      ))}
                    </ul>
                  )}
                  {i > 0 && Object.keys(mostradas![i - 1].escalados).length > 0 && marcados.length === 0 && (
                    <button type="button" className="eq-btn eq-btn-suave eq-btn-p" onClick={() => repetirAnterior(mostradas!, i)}>
                      <Copy size={15} aria-hidden="true" /> Mesma equipe da data anterior
                    </button>
                  )}
                </li>
              )
            })}
          </ol>

          {nova ? (
            <div className="eq-cartao eq-form">
              <strong>Outra data</strong>
              <div className="eq-campos-lado">
                <label className="eq-campo">
                  <span>Data</span>
                  <input type="date" value={nova.data} min={`${mes}-01`} onChange={(e) => setNova({ ...nova, data: e.target.value })} />
                </label>
                <label className="eq-campo">
                  <span>Horário</span>
                  <input type="time" value={nova.hora} onChange={(e) => setNova({ ...nova, hora: e.target.value })} />
                </label>
              </div>
              <label className="eq-campo">
                <span>Culto ou atividade</span>
                <input value={nova.titulo} onChange={(e) => setNova({ ...nova, titulo: e.target.value })} maxLength={80} placeholder="Ex.: Santa Ceia, Ensaio" />
              </label>
              <div className="eq-campos-lado">
                <button type="button" className="eq-btn eq-btn-suave" onClick={() => setNova(null)}>
                  Cancelar
                </button>
                <button type="button" className="eq-btn eq-btn-principal" onClick={adicionarData}>
                  <Plus size={16} aria-hidden="true" /> Adicionar
                </button>
              </div>
            </div>
          ) : (
            <button type="button" className="eq-btn eq-btn-suave eq-btn-largo" onClick={() => setNova({ data: `${mes}-01` < hojeISO() ? hojeISO() : `${mes}-01`, hora: '19:00', titulo: '' })}>
              <CalendarPlus size={18} aria-hidden="true" /> Adicionar outra data
            </button>
          )}

          {erro && (
            <p className="eq-erro" role="alert">
              {erro}
            </p>
          )}
          <p className="eq-suave eq-centro">
            {preenchidas} de {mostradas!.length} data{mostradas!.length === 1 ? '' : 's'} com equipe. Datas sem ninguém ficam fora da escala.
          </p>
          <button className="eq-btn eq-btn-principal eq-btn-largo" disabled={salvando} onClick={salvar}>
            {salvando ? 'Salvando…' : `Salvar escala de ${nomeDoMes(mes).split(' ')[0].toLowerCase()}`}
          </button>
        </>
      )}
    </div>
  )
}
