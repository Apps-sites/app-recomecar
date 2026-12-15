import { CalendarDays, CalendarRange, ChevronLeft, ChevronRight, ClipboardList, List, Plus } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CartaoEscala } from '../../components/equipe/cartoes'
import { Cabecalho, Carregando, Vazio } from '../../components/equipe/ui'
import { useAcessos, useAuth } from '../../lib/auth'
import { carregarEscalas, carregarIntegrantes, carregarMinisterios, corMinisterio, dataAmigavel, dataLocal, giroMinisterio, hojeISO, horaCurta, isoDe } from '../../lib/equipe'
import type { Escala, Integrante, Ministerio } from '../../lib/supabase'

type Aba = 'minhas' | 'equipe' | 'anteriores'
type Visao = 'lista' | 'semana' | 'mes'

const MESES_LONGOS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
const DIAS_CURTOS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']
const DIAS_NOMES = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']

/** Primeiro e último dia mostrados (semana de domingo a sábado; mês inteiro em semanas completas) */
function periodo(visao: Visao, ref: string): { inicio: string; fim: string; dias: string[] } {
  const d = dataLocal(ref)
  let ini: Date
  let fim: Date
  if (visao === 'semana') {
    ini = new Date(d.getFullYear(), d.getMonth(), d.getDate() - d.getDay())
    fim = new Date(ini.getFullYear(), ini.getMonth(), ini.getDate() + 6)
  } else {
    const primeiro = new Date(d.getFullYear(), d.getMonth(), 1)
    const ultimo = new Date(d.getFullYear(), d.getMonth() + 1, 0)
    ini = new Date(primeiro.getFullYear(), primeiro.getMonth(), 1 - primeiro.getDay())
    fim = new Date(ultimo.getFullYear(), ultimo.getMonth(), ultimo.getDate() + (6 - ultimo.getDay()))
  }
  const dias: string[] = []
  for (let x = new Date(ini); x <= fim; x.setDate(x.getDate() + 1)) dias.push(isoDe(x))
  return { inicio: dias[0], fim: dias[dias.length - 1], dias }
}

function deslocar(visao: Visao, ref: string, passo: number): string {
  const d = dataLocal(ref)
  if (visao === 'semana') d.setDate(d.getDate() + 7 * passo)
  else d.setMonth(d.getMonth() + passo, 1)
  return isoDe(d)
}

export default function Escalas() {
  const { pessoa, servoDe, liderDe } = useAuth()
  const acessos = useAcessos()
  const [params, setParams] = useSearchParams()
  const aba = (params.get('aba') as Aba) || (acessos.gerir ? 'equipe' : 'minhas')
  const filtro = params.get('ministerio') ?? ''
  const visao: Visao = aba === 'anteriores' ? 'lista' : ((params.get('visao') as Visao) || 'lista')
  const ref = params.get('ref') ?? hojeISO()
  const [diaEscolhido, setDiaEscolhido] = useState<string | null>(null)
  const per = useMemo(() => (visao === 'lista' ? null : periodo(visao, ref)), [visao, ref])
  const [ministerios, setMinisterios] = useState<Ministerio[]>([])
  const [escalas, setEscalas] = useState<Escala[] | null>(null)
  const [integrantes, setIntegrantes] = useState<Integrante[]>([])
  const ctx = useMemo(() => ({ acessos, servoDe, liderDe }), [acessos, servoDe, liderDe])

  useEffect(() => {
    let vivo = true
    setEscalas(null)
    ;(async () => {
      const passadas = aba === 'anteriores'
      const [m, e] = await Promise.all([
        carregarMinisterios(),
        passadas ? carregarEscalas(ctx, hojeISO(-90), hojeISO(-1)) : per ? carregarEscalas(ctx, per.inicio, per.fim) : carregarEscalas(ctx, hojeISO()),
      ])
      const i = await carregarIntegrantes(e.map((x) => x.id))
      if (!vivo) return
      setMinisterios(m)
      setEscalas(passadas ? e.reverse() : e)
      setIntegrantes(i)
    })()
    return () => {
      vivo = false
    }
  }, [aba, ctx, per])

  const visiveis = useMemo(() => {
    let lista = escalas ?? []
    if (aba === 'minhas') lista = lista.filter((e) => integrantes.some((i) => i.escala_id === e.id && i.pessoa_id === pessoa?.id))
    if (aba === 'equipe' && !acessos.secretaria) lista = lista.filter((e) => liderDe.includes(e.ministerio_id))
    if (filtro) lista = lista.filter((e) => e.ministerio_id === filtro)
    return lista
  }, [escalas, integrantes, aba, filtro, pessoa?.id, acessos.secretaria, liderDe])

  const grupos = useMemo(() => {
    const g: { data: string; itens: Escala[] }[] = []
    for (const e of visiveis) {
      const ult = g[g.length - 1]
      if (ult?.data === e.data) ult.itens.push(e)
      else g.push({ data: e.data, itens: [e] })
    }
    return g
  }, [visiveis])

  const opcoesMinisterio = ministerios.filter((m) => (aba === 'equipe' ? giroMinisterio(m.id, ctx) : acessos.secretaria || servoDe.includes(m.id)))

  function mudar(chave: string, valor: string) {
    const p = new URLSearchParams(params)
    if (valor) p.set(chave, valor)
    else p.delete(chave)
    setParams(p, { replace: true })
  }

  const abas: { id: Aba; nome: string }[] = [
    ...(acessos.gerir ? [{ id: 'equipe' as Aba, nome: acessos.secretaria ? 'Todas' : 'Da minha equipe' }] : []),
    { id: 'minhas', nome: 'Minhas' },
    { id: 'anteriores', nome: 'Anteriores' },
  ]

  const minM = (id: string) => ministerios.find((m) => m.id === id)
  const doDia = (dia: string) => visiveis.filter((e) => e.data === dia)
  const mesRef = dataLocal(ref).getMonth()
  const tituloPeriodo = !per
    ? ''
    : visao === 'mes'
      ? `${MESES_LONGOS[mesRef].replace(/^./, (c) => c.toUpperCase())} de ${dataLocal(ref).getFullYear()}`
      : `${dataLocal(per.inicio).getDate()} de ${MESES_LONGOS[dataLocal(per.inicio).getMonth()].slice(0, 3)} a ${dataLocal(per.fim).getDate()} de ${MESES_LONGOS[dataLocal(per.fim).getMonth()].slice(0, 3)}`
  const diaAberto = diaEscolhido && per?.dias.includes(diaEscolhido) ? diaEscolhido : (per?.dias.find((d) => d >= hojeISO() && doDia(d).length) ?? null)

  function navegar(passo: number) {
    const p = new URLSearchParams(params)
    p.set('ref', passo === 0 ? hojeISO() : deslocar(visao, ref, passo))
    setParams(p, { replace: true })
    setDiaEscolhido(null)
  }

  const cartao = (e: Escala) => (
    <CartaoEscala
      key={e.id}
      escala={e}
      ministerio={minM(e.ministerio_id)}
      integrantes={integrantes.filter((i) => i.escala_id === e.id)}
      eu={integrantes.find((i) => i.escala_id === e.id && i.pessoa_id === pessoa?.id)}
      resumo={aba !== 'minhas' && giroMinisterio(e.ministerio_id, ctx)}
    />
  )

  return (
    <div className="eq-pagina">
      <Cabecalho
        titulo="Escalas"
        subtitulo={acessos.gerir ? 'Monte as escalas e acompanhe as confirmações.' : 'Confirme sua presença ou avise se não puder.'}
        acao={
          acessos.gerir && (
            <Link to={`/equipe/escalas/nova${filtro ? `?ministerio=${filtro}` : ''}`} className="eq-btn eq-btn-principal">
              <Plus size={18} aria-hidden="true" /> Nova escala
            </Link>
          )
        }
      />
      <div className="eq-abas-internas" role="tablist">
        {abas.map((a) => (
          <button key={a.id} role="tab" aria-selected={aba === a.id} className={aba === a.id ? 'ativo' : ''} onClick={() => mudar('aba', a.id)}>
            {a.nome}
          </button>
        ))}
      </div>
      {aba !== 'anteriores' && (
        <div className="eq-visoes" role="group" aria-label="Forma de ver">
          {(
            [
              ['lista', 'Lista', List],
              ['semana', 'Semana', CalendarRange],
              ['mes', 'Mês', CalendarDays],
            ] as const
          ).map(([id, nome, Icone]) => (
            <button key={id} className={visao === id ? 'ativo' : ''} aria-pressed={visao === id} onClick={() => mudar('visao', id === 'lista' ? '' : id)}>
              <Icone size={16} aria-hidden="true" /> {nome}
            </button>
          ))}
        </div>
      )}
      {opcoesMinisterio.length > 1 && (
        <label className="eq-filtro">
          <span>Ministério</span>
          <select value={filtro} onChange={(e) => mudar('ministerio', e.target.value)}>
            <option value="">Todos</option>
            {opcoesMinisterio.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nome}
              </option>
            ))}
          </select>
        </label>
      )}

      {per && (
        <div className="eq-periodo">
          <button className="eq-btn-icone" onClick={() => navegar(-1)} aria-label={visao === 'mes' ? 'Mês anterior' : 'Semana anterior'}>
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
          <strong>{tituloPeriodo}</strong>
          <button className="eq-btn eq-btn-suave eq-btn-p" onClick={() => navegar(0)}>
            Hoje
          </button>
          <button className="eq-btn-icone" onClick={() => navegar(1)} aria-label={visao === 'mes' ? 'Próximo mês' : 'Próxima semana'}>
            <ChevronRight size={20} aria-hidden="true" />
          </button>
        </div>
      )}

      {!escalas ? (
        <Carregando />
      ) : visao === 'mes' && per ? (
        <>
          <div className="eq-cartao eq-mes" role="grid" aria-label={tituloPeriodo}>
            {DIAS_CURTOS.map((d, i) => (
              <span key={i} className="eq-mes-cab" aria-hidden="true">
                {d}
              </span>
            ))}
            {per.dias.map((dia) => {
              const itens = doDia(dia)
              const fora = dataLocal(dia).getMonth() !== mesRef
              const classes = ['eq-mes-dia', fora && 'fora', dia === hojeISO() && 'hoje', dia === diaAberto && 'ativo', itens.length > 0 && 'tem'].filter(Boolean).join(' ')
              return (
                <button key={dia} className={classes} onClick={() => setDiaEscolhido(dia)} aria-label={`${dataAmigavel(dia)}: ${itens.length ? `${itens.length} escala${itens.length > 1 ? 's' : ''}` : 'nenhuma escala'}`}>
                  <span>{dataLocal(dia).getDate()}</span>
                  <span className="eq-mes-pontos" aria-hidden="true">
                    {itens.slice(0, 3).map((e) => (
                      <i key={e.id} style={{ background: corMinisterio(minM(e.ministerio_id)) }} />
                    ))}
                  </span>
                </button>
              )
            })}
          </div>
          <section className="eq-grupo-data">
            <h2>{diaAberto ? dataAmigavel(diaAberto) : 'Escolha um dia'}</h2>
            {diaAberto && doDia(diaAberto).length > 0 ? (
              <div className="eq-lista">{doDia(diaAberto).map(cartao)}</div>
            ) : (
              <Vazio icone={CalendarDays}>{diaAberto ? 'Nenhuma escala neste dia.' : 'Toque em um dia com pontinho para ver as escalas.'}</Vazio>
            )}
          </section>
        </>
      ) : visao === 'semana' && per ? (
        <ol className="eq-semana">
          {per.dias.map((dia) => {
            const itens = doDia(dia)
            const d = dataLocal(dia)
            return (
              <li key={dia} className={dia === hojeISO() ? 'hoje' : ''}>
                <span className="eq-semana-dia">
                  <small>{DIAS_NOMES[d.getDay()].slice(0, 3)}</small>
                  <strong>{d.getDate()}</strong>
                </span>
                <div className="eq-semana-itens">
                  {itens.length === 0 ? (
                    <span className="eq-suave eq-semana-livre">Sem escalas</span>
                  ) : (
                    itens.map((e) => {
                      const ints = integrantes.filter((i) => i.escala_id === e.id)
                      const eu = ints.find((i) => i.pessoa_id === pessoa?.id)
                      const ok = ints.filter((i) => i.status === 'confirmado').length
                      return (
                        <Link key={e.id} to={`/equipe/escalas/${e.id}`} className="eq-semana-item" style={{ '--cor-min': corMinisterio(minM(e.ministerio_id)) } as React.CSSProperties}>
                          <strong>
                            {horaCurta(e.hora)} · {e.titulo}
                          </strong>
                          <small>
                            {minM(e.ministerio_id)?.nome}
                            {eu ? ` · você: ${eu.funcao ?? 'escalado(a)'}` : ''} · {ok}/{ints.length} confirmados
                          </small>
                        </Link>
                      )
                    })
                  )}
                </div>
              </li>
            )
          })}
        </ol>
      ) : grupos.length === 0 ? (
        <Vazio icone={ClipboardList}>
          {aba === 'minhas' ? 'Você não está escalado(a) nos próximos dias.' : aba === 'anteriores' ? 'Nenhuma escala nos últimos 90 dias.' : 'Nenhuma escala marcada.'}
        </Vazio>
      ) : (
        grupos.map((g) => (
          <section key={g.data} className="eq-grupo-data">
            <h2>{dataAmigavel(g.data)}</h2>
            <div className="eq-lista">{g.itens.map(cartao)}</div>
          </section>
        ))
      )}
    </div>
  )
}
