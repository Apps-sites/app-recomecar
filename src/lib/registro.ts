// Texto do registro de alterações (usado na tela de registro e no painel)
import { NOMES_PAPEL, type Papel, type RegistroAuditoria } from './supabase'

export const TABELAS: Record<string, string> = {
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

export const ACOES: Record<string, string> = { insert: 'criou', update: 'alterou', delete: 'apagou' }

export type Nomes = { pessoas: Record<string, string>; ministerios: Record<string, string> }

export function acao(r: RegistroAuditoria): string {
  if (r.tabela === 'ministerio_membros') return r.acao === 'insert' ? 'incluiu' : r.acao === 'delete' ? 'tirou' : 'alterou'
  return ACOES[r.acao] ?? r.acao
}

export function descrever(r: RegistroAuditoria, nomes: Nomes): string {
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
