import { ClipboardList, Plus } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CartaoEscala } from '../../components/equipe/cartoes'
import { Cabecalho, Carregando, Vazio } from '../../components/equipe/ui'
import { useAcessos, useAuth } from '../../lib/auth'
import { carregarEscalas, carregarIntegrantes, carregarMinisterios, dataAmigavel, giroMinisterio, hojeISO } from '../../lib/equipe'
import type { Escala, Integrante, Ministerio } from '../../lib/supabase'

type Aba = 'minhas' | 'equipe' | 'anteriores'

export default function Escalas() {
  const { pessoa, servoDe, liderDe } = useAuth()
  const acessos = useAcessos()
  const [params, setParams] = useSearchParams()
  const aba = (params.get('aba') as Aba) || (acessos.gerir ? 'equipe' : 'minhas')
  const filtro = params.get('ministerio') ?? ''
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
        passadas ? carregarEscalas(ctx, hojeISO(-90), hojeISO(-1)) : carregarEscalas(ctx, hojeISO()),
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
  }, [aba, ctx])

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

      {!escalas ? (
        <Carregando />
      ) : grupos.length === 0 ? (
        <Vazio icone={ClipboardList}>
          {aba === 'minhas' ? 'Você não está escalado(a) nos próximos dias.' : aba === 'anteriores' ? 'Nenhuma escala nos últimos 90 dias.' : 'Nenhuma escala marcada.'}
        </Vazio>
      ) : (
        grupos.map((g) => (
          <section key={g.data} className="eq-grupo-data">
            <h2>{dataAmigavel(g.data)}</h2>
            <div className="eq-lista">
              {g.itens.map((e) => (
                <CartaoEscala
                  key={e.id}
                  escala={e}
                  ministerio={ministerios.find((m) => m.id === e.ministerio_id)}
                  integrantes={integrantes.filter((i) => i.escala_id === e.id)}
                  eu={integrantes.find((i) => i.escala_id === e.id && i.pessoa_id === pessoa?.id)}
                  resumo={aba !== 'minhas' && giroMinisterio(e.ministerio_id, ctx)}
                />
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  )
}
