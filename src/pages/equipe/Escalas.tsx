import { CalendarDays, CalendarRange, ChevronLeft, ChevronRight, ClipboardList, List, Pencil, Plus } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CartaoEscala } from '../../components/equipe/cartoes'
import { Cabecalho, Carregando, Vazio } from '../../components/equipe/ui'
import { useAcessos, useAuth } from '../../lib/auth'
import { carregarEscalas, carregarIntegrantes, carregarIntegrantesVisiveis, carregarMinisterios, corMinisterio, dataAmigavel, dataLocal, giroMinisterio, hojeISO, horaCurta, isoDe, nomeDoMes } from '../../lib/equipe'
import type { Escala, Integrante, Ministerio } from '../../lib/supabase'

type Aba = 'minhas' | 'equipe'
type Visao = 'lista' | 'semana' | 'calendario'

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
  } else if (visao === 'lista') {
    ini = new Date(d.getFullYear(), d.getMonth(), 1)
    fim = new Date(d.getFullYear(), d.getMonth() + 1, 0)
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
  const aba: Aba = params.get('aba') === 'minhas' ? 'minhas' : 'equipe'
  const filtro = params.get('ministerio') ?? ''
  const pedida = params.get('visao')
  const visao: Visao = pedida === 'semana' ? 'semana' : pedida === 'calendario' || pedida === 'mes' ? 'calendario' : 'lista'
  const ref = params.get('ref') ?? hojeISO()
  const [diaEscolhido, setDiaEscolhido] = useState<string | null>(null)
  const per = useMemo(() => periodo(visao, ref), [visao, ref])
  const [ministerios, setMinisterios] = useState<Ministerio[]>([])
  const [escalas, setEscalas] = useState<Escala[] | null>(null)
  const [integrantes, setIntegrantes] = useState<Integrante[]>([])
  const [nomes, setNomes] = useState<Record<string, string>>({})
  const ctx = useMemo(() => ({ acessos, servoDe, liderDe }), [acessos, servoDe, liderDe])

  useEffect(() => {
    let vivo = true
    setEscalas(null)
    ;(async () => {
      const [m, e, eq] = await Promise.all([carregarMinisterios(), carregarEscalas(ctx, per.inicio, per.fim), carregarIntegrantesVisiveis()])
      const i = await carregarIntegrantes(e.map((x) => x.id))
      if (!vivo) return
      setMinisterios(m)
      setEscalas(e)
      setIntegrantes(i)
      setNomes(Object.fromEntries(eq.map((x) => [x.pessoa_id, x.nome])))
    })()
    return () => {
      vivo = false
    }
  }, [ctx, per])

  const visiveis = useMemo(() => {
    let lista = escalas ?? []
    if (aba === 'minhas') lista = lista.filter((e) => integrantes.some((i) => i.escala_id === e.id && i.pessoa_id === pessoa?.id))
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
    { id: 'equipe', nome: acessos.secretaria ? 'Todas' : 'Dos meus ministérios' },
    { id: 'minhas', nome: 'Minhas' },
  ]

  const minM = (id: string) => ministerios.find((m) => m.id === id)
  const doDia = (dia: string) => visiveis.filter((e) => e.data === dia)
  const mesRef = dataLocal(ref).getMonth()
  const tituloPeriodo =
    visao !== 'semana'
      ? nomeDoMes(ref)
      : `${dataLocal(per.inicio).getDate()} de ${MESES_LONGOS[dataLocal(per.inicio).getMonth()].slice(0, 3)} a ${dataLocal(per.fim).getDate()} de ${MESES_LONGOS[dataLocal(per.fim).getMonth()].slice(0, 3)}`
  const diaAberto = diaEscolhido && per?.dias.includes(diaEscolhido) ? diaEscolhido : (per?.dias.find((d) => d >= hojeISO() && doDia(d).length) ?? null)

  const nomeMes = MESES_LONGOS[mesRef]
  const linkMes = `/equipe/escalas/mes?mes=${ref.slice(0, 7)}${filtro ? `&ministerio=${filtro}` : ''}`

  function navegar(passo: number) {
    const p = new URLSearchParams(params)
    p.set('ref', passo === 0 ? hojeISO() : deslocar(visao, ref, passo))
    setParams(p, { replace: true })
    setDiaEscolhido(null)
  }

  const cartao = (e: Escala) => (
    <div key={e.id} className="eq-com-acoes">
      <CartaoEscala
        escala={e}
        ministerio={minM(e.ministerio_id)}
        integrantes={integrantes.filter((i) => i.escala_id === e.id)}
        eu={integrantes.find((i) => i.escala_id === e.id && i.pessoa_id === pessoa?.id)}
        resumo={aba !== 'minhas'}
        equipe={integrantes
          .filter((i) => i.escala_id === e.id)
          .map((i) => (nomes[i.pessoa_id] ?? '').split(' ')[0])
          .filter(Boolean)
          .join(', ')}
      />
      {giroMinisterio(e.ministerio_id, ctx) && (
        <Link to={`/equipe/escalas/${e.id}/editar`} className="eq-btn-icone" aria-label={`Editar ${e.titulo}`} title="Editar">
          <Pencil size={16} aria-hidden="true" />
        </Link>
      )}
    </div>
  )

  return (
    <div className="eq-pagina">
      <Cabecalho
        titulo="Escalas"
        subtitulo={acessos.gerir ? 'Monte a escala do mês de cada ministério.' : 'Veja quem serve em cada culto dos seus ministérios.'}
        acao={
          acessos.gerir && (
            <Link to={linkMes} className="eq-btn eq-btn-principal">
              <Plus size={18} aria-hidden="true" /> Escala do mês
            </Link>
          )
        }
      />
      {abas.length > 1 && (
        <div className="eq-abas-internas" role="tablist">
          {abas.map((a) => (
            <button key={a.id} role="tab" aria-selected={aba === a.id} className={aba === a.id ? 'ativo' : ''} onClick={() => mudar('aba', a.id)}>
              {a.nome}
            </button>
          ))}
        </div>
      )}
      <div className="eq-visoes" role="group" aria-label="Forma de ver">
        {(
          [
            ['lista', 'Mês', List],
            ['semana', 'Semana', CalendarRange],
            ['calendario', 'Calendário', CalendarDays],
          ] as const
        ).map(([id, nome, Icone]) => (
          <button key={id} className={visao === id ? 'ativo' : ''} aria-pressed={visao === id} onClick={() => mudar('visao', id === 'lista' ? '' : id)}>
            <Icone size={16} aria-hidden="true" /> {nome}
          </button>
        ))}
      </div>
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

      <div className="eq-periodo">
        <button className="eq-btn-icone" onClick={() => navegar(-1)} aria-label={visao !== 'semana' ? 'Mês anterior' : 'Semana anterior'}>
          <ChevronLeft size={20} aria-hidden="true" />
        </button>
        <strong>{tituloPeriodo}</strong>
        <button className="eq-btn eq-btn-suave eq-btn-p" onClick={() => navegar(0)}>
          {visao === 'semana' ? 'Hoje' : 'Este mês'}
        </button>
        <button className="eq-btn-icone" onClick={() => navegar(1)} aria-label={visao !== 'semana' ? 'Próximo mês' : 'Próxima semana'}>
          <ChevronRight size={20} aria-hidden="true" />
        </button>
      </div>

      {!escalas ? (
        <Carregando />
      ) : visao === 'calendario' ? (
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
      ) : visao === 'semana' ? (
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
                      return (
                        <Link key={e.id} to={`/equipe/escalas/${e.id}`} className="eq-semana-item" style={{ '--cor-min': corMinisterio(minM(e.ministerio_id)) } as React.CSSProperties}>
                          <strong>
                            {horaCurta(e.hora)} · {e.titulo}
                          </strong>
                          <small>
                            {minM(e.ministerio_id)?.nome}
                            {eu ? ` · você: ${eu.funcao ?? 'escalado(a)'}` : ''} · {ints.length} escalado{ints.length === 1 ? '' : 's'}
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
          {aba === 'minhas' ? `Você não está escalado(a) em ${nomeMes}.` : `Nenhuma escala em ${nomeMes}.`}
          {acessos.gerir && aba === 'equipe' && (
            <>
              {' '}
              <Link to={linkMes}>Montar a escala de {nomeMes}</Link>
            </>
          )}
        </Vazio>
      ) : (
        grupos.map((g) => (
          <section key={g.data} className="eq-grupo-data">
            <h2>{dataAmigavel(g.data)}</h2>
            <div className="eq-lista">{g.itens.map(cartao)}</div>
          </section>
        ))
      )}
      {acessos.gerir && (
        <p className="eq-suave eq-centro">
          Precisa de uma data fora da escala do mês? <Link to={`/equipe/escalas/nova${filtro ? `?ministerio=${filtro}` : ''}`}>Criar escala avulsa</Link>
        </p>
      )}
    </div>
  )
}
