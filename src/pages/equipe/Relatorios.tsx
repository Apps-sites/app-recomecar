// Relatórios: números da igreja e da equipe (dados reais do banco)
import { ChartColumn } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Barra, Cabecalho, Carregando, IconeMinisterio, Indicador } from '../../components/equipe/ui'
import { carregarMinisterios, hojeISO } from '../../lib/equipe'
import { CalendarCheck, Megaphone, UserCheck, Users } from 'lucide-react'
import {
  NOMES_SITUACAO,
  NOMES_STATUS,
  supabase,
  type Comunicado,
  type Escala,
  type Integrante,
  type MembroMinisterio,
  type Ministerio,
  type Pessoa,
  type Situacao,
  type StatusVisitante,
  type Visitante,
} from '../../lib/supabase'

type Dados = {
  pessoas: Pessoa[]
  visitantes: Visitante[]
  ministerios: Ministerio[]
  vinculos: MembroMinisterio[]
  escalas: Escala[]
  integrantes: Integrante[]
  comunicados: Comunicado[]
}

function Barras({ itens }: { itens: { nome: string; valor: number; icone?: React.ReactNode }[] }) {
  const max = Math.max(1, ...itens.map((i) => i.valor))
  return (
    <ul className="eq-barras">
      {itens.map((i) => (
        <li key={i.nome}>
          <span className="eq-barras-nome">
            {i.icone} {i.nome}
          </span>
          <Barra valor={i.valor} total={max} rotulo={`${i.nome}: ${i.valor}`} />
          <strong>{i.valor}</strong>
        </li>
      ))}
    </ul>
  )
}

export default function Relatorios() {
  const [d, setD] = useState<Dados | null>(null)

  useEffect(() => {
    ;(async () => {
      const desde = hojeISO(-30)
      const [pe, vi, mi, mm, es, co] = await Promise.all([
        supabase.from('pessoas').select('*'),
        supabase.from('visitantes').select('*').limit(5000),
        carregarMinisterios(),
        supabase.from('ministerio_membros').select('*'),
        supabase.from('escalas').select('*').gte('data', desde).lte('data', hojeISO(30)),
        supabase.from('comunicados').select('*').gte('criado_em', new Date(Date.now() - 30 * 864e5).toISOString()),
      ])
      const escalas = (es.data as Escala[]) ?? []
      const ints = escalas.length ? await supabase.from('escala_integrantes').select('*').in('escala_id', escalas.map((e) => e.id)) : { data: [] }
      setD({
        pessoas: (pe.data as Pessoa[]) ?? [],
        visitantes: (vi.data as Visitante[]) ?? [],
        ministerios: mi,
        vinculos: (mm.data as MembroMinisterio[]) ?? [],
        escalas,
        integrantes: (ints.data as Integrante[]) ?? [],
        comunicados: (co.data as Comunicado[]) ?? [],
      })
    })()
  }, [])

  if (!d) return <Carregando />
  const servos = new Set(d.vinculos.map((v) => v.pessoa_id)).size
  const confirmados = d.integrantes.filter((i) => i.status === 'confirmado').length
  const indisponiveis = d.integrantes.filter((i) => i.status === 'indisponivel').length
  const taxa = d.integrantes.length ? Math.round((confirmados / d.integrantes.length) * 100) : 0
  const visitantesMes = d.visitantes.filter((v) => v.criado_em >= new Date(Date.now() - 30 * 864e5).toISOString()).length

  return (
    <div className="eq-pagina">
      <Cabecalho titulo="Relatórios" voltar="/equipe/admin" subtitulo="Retrato atual da igreja e da equipe. Escalas e comunicados: últimos 30 dias e próximos 30." />
      <div className="eq-kpis">
        <Indicador icone={Users} valor={d.pessoas.length} rotulo="Pessoas cadastradas" />
        <Indicador icone={UserCheck} valor={servos} rotulo={`Servos (${d.pessoas.length ? Math.round((servos / d.pessoas.length) * 100) : 0}% da igreja)`} />
        <Indicador icone={CalendarCheck} valor={`${taxa}%`} rotulo="Presenças confirmadas" />
        <Indicador icone={Megaphone} valor={d.comunicados.length} rotulo="Comunicados em 30 dias" />
        <Indicador icone={ChartColumn} valor={visitantesMes} rotulo="Visitantes em 30 dias" />
      </div>

      <div className="eq-duas-colunas">
        <section className="eq-cartao eq-form">
          <h2>Pessoas por situação</h2>
          <Barras itens={(Object.keys(NOMES_SITUACAO) as Situacao[]).map((s) => ({ nome: NOMES_SITUACAO[s], valor: d.pessoas.filter((p) => p.situacao === s).length }))} />
        </section>
        <section className="eq-cartao eq-form">
          <h2>Visitantes por etapa</h2>
          <Barras itens={(Object.keys(NOMES_STATUS) as StatusVisitante[]).map((s) => ({ nome: NOMES_STATUS[s], valor: d.visitantes.filter((v) => v.status === s).length }))} />
        </section>
        <section className="eq-cartao eq-form">
          <h2>Servos por ministério</h2>
          <Barras
            itens={d.ministerios
              .map((m) => ({ nome: m.nome, valor: d.vinculos.filter((v) => v.ministerio_id === m.id).length, icone: <IconeMinisterio ministerio={m} tamanho="p" /> }))
              .sort((a, b) => b.valor - a.valor)}
          />
        </section>
        <section className="eq-cartao eq-form">
          <h2>Escalas</h2>
          <p className="eq-suave">
            {d.escalas.length} escalas · {d.integrantes.length} participações · {confirmados} confirmadas · {indisponiveis} indisponíveis
          </p>
          <Barras
            itens={d.ministerios
              .map((m) => {
                const es = d.escalas.filter((e) => e.ministerio_id === m.id).map((e) => e.id)
                return { nome: m.nome, valor: es.length, icone: <IconeMinisterio ministerio={m} tamanho="p" /> }
              })
              .filter((x) => x.valor > 0)
              .sort((a, b) => b.valor - a.valor)}
          />
          {d.ministerios.filter((m) => !d.vinculos.some((v) => v.ministerio_id === m.id && v.lider)).length > 0 && (
            <p className="eq-texto-alerta">
              Sem líder: {d.ministerios.filter((m) => !d.vinculos.some((v) => v.ministerio_id === m.id && v.lider)).map((m) => m.nome).join(', ')}
            </p>
          )}
        </section>
      </div>
    </div>
  )
}
