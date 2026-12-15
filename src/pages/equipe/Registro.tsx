// Registro de alterações administrativas (somente o administrador vê)
import { History } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Cabecalho, Carregando, Vazio } from '../../components/equipe/ui'
import { dataHora } from '../../lib/datas'
import { NOMES_PAPEL, supabase, type Ministerio, type Papel, type Pessoa, type RegistroAuditoria } from '../../lib/supabase'

const TABELAS: Record<string, string> = {
  perfis: 'Acesso',
  ministerios: 'Ministério',
  ministerio_membros: 'Integrante de ministério',
  escalas: 'Escala',
  comunicados: 'Comunicado',
  eventos: 'Evento da agenda',
  convites: 'Convite',
  pedidos_equipe: 'Pedido de líder',
  pessoas: 'Pessoa',
  familias: 'Família',
  visitantes: 'Visitante',
}

const ACOES: Record<string, string> = { insert: 'criou', update: 'alterou', delete: 'apagou' }

type Nomes = { pessoas: Record<string, string>; ministerios: Record<string, string> }

function acao(r: RegistroAuditoria): string {
  if (r.tabela === 'ministerio_membros') return r.acao === 'insert' ? 'incluiu' : r.acao === 'delete' ? 'tirou' : 'alterou'
  return ACOES[r.acao] ?? r.acao
}

function descrever(r: RegistroAuditoria, nomes: Nomes): string {
  const a = r.detalhes?.antes ?? {}
  const d = r.detalhes?.depois ?? {}
  const v = { ...a, ...d } as Record<string, unknown>
  if (r.tabela === 'perfis' && r.acao === 'update')
    return `${v.nome || v.email}: ${NOMES_PAPEL[a.papel as Papel] ?? a.papel} → ${NOMES_PAPEL[d.papel as Papel] ?? d.papel}`
  if (r.tabela === 'ministerio_membros') {
    const quem = nomes.pessoas[String(v.pessoa_id)] ?? 'Pessoa'
    const onde = nomes.ministerios[String(v.ministerio_id)] ?? 'ministério'
    const extra = r.acao === 'update' ? [d.funcao ?? 'sem função', d.lider ? 'líder' : null] : [v.funcao, v.lider ? 'líder' : null]
    return [`${quem} ${r.acao === 'delete' ? 'saiu de' : 'em'} ${onde}`, ...extra].filter(Boolean).join(' · ')
  }
  if (r.tabela === 'pessoas' && r.acao === 'insert' && v.ministerio_id)
    return `${v.nome} (cadastrado em ${nomes.ministerios[String(v.ministerio_id)] ?? 'um ministério'})`
  if (r.tabela === 'escalas') return `${v.titulo ?? ''} ${v.data ? `· ${String(v.data).split('-').reverse().join('/')}` : ''}`
  return String(v.titulo ?? v.nome ?? v.email ?? v.texto ?? '')
}

export default function Registro() {
  const [lista, setLista] = useState<RegistroAuditoria[] | null>(null)
  const [nomes, setNomes] = useState<Nomes>({ pessoas: {}, ministerios: {} })

  useEffect(() => {
    Promise.all([
      supabase.from('auditoria').select('*').order('quando', { ascending: false }).limit(200),
      supabase.from('pessoas').select('*'),
      supabase.from('ministerios').select('*'),
    ]).then(([a, p, m]) => {
      setNomes({
        pessoas: Object.fromEntries(((p.data as Pessoa[]) ?? []).map((x) => [x.id, x.nome])),
        ministerios: Object.fromEntries(((m.data as Ministerio[]) ?? []).map((x) => [x.id, x.nome])),
      })
      setLista((a.data as RegistroAuditoria[]) ?? [])
    })
  }, [])

  return (
    <div className="eq-pagina eq-estreita">
      <Cabecalho titulo="Registro de alterações" voltar="/equipe/admin" subtitulo="As 200 alterações mais recentes. Ninguém consegue apagar este registro pelo app." />
      {!lista ? (
        <Carregando />
      ) : lista.length === 0 ? (
        <Vazio icone={History}>Nenhuma alteração registrada ainda.</Vazio>
      ) : (
        <ol className="eq-cartao eq-linha-tempo">
          {lista.map((r) => (
            <li key={r.id}>
              <span className={`eq-ponto-tempo acao-${r.acao}`} aria-hidden="true" />
              <div>
                <strong>
                  {r.autor_nome || 'Sistema'} {acao(r)} · {TABELAS[r.tabela] ?? r.tabela}
                </strong>
                <small>{descrever(r, nomes)}</small>
                <time className="eq-suave">{dataHora(r.quando)}</time>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
