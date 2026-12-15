// Registro de alterações administrativas (somente o administrador vê)
import { History } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Cabecalho, Carregando, Vazio } from '../../components/equipe/ui'
import { dataHora } from '../../lib/datas'
import { NOMES_PAPEL, supabase, type Papel, type RegistroAuditoria } from '../../lib/supabase'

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

function descrever(r: RegistroAuditoria): string {
  const a = r.detalhes?.antes ?? {}
  const d = r.detalhes?.depois ?? {}
  const v = { ...a, ...d } as Record<string, unknown>
  if (r.tabela === 'perfis' && r.acao === 'update')
    return `${v.nome || v.email}: ${NOMES_PAPEL[a.papel as Papel] ?? a.papel} → ${NOMES_PAPEL[d.papel as Papel] ?? d.papel}`
  if (r.tabela === 'ministerio_membros') return [v.funcao, v.lider ? 'líder' : null].filter(Boolean).join(' · ') || 'vínculo com ministério'
  if (r.tabela === 'escalas') return `${v.titulo ?? ''} ${v.data ? `· ${String(v.data).split('-').reverse().join('/')}` : ''}`
  return String(v.titulo ?? v.nome ?? v.email ?? v.texto ?? '')
}

export default function Registro() {
  const [lista, setLista] = useState<RegistroAuditoria[] | null>(null)

  useEffect(() => {
    supabase
      .from('auditoria')
      .select('*')
      .order('quando', { ascending: false })
      .limit(200)
      .then(({ data }) => setLista((data as RegistroAuditoria[]) ?? []))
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
                  {r.autor_nome || 'Sistema'} {ACOES[r.acao] ?? r.acao} · {TABELAS[r.tabela] ?? r.tabela}
                </strong>
                <small>{descrever(r)}</small>
                <time className="eq-suave">{dataHora(r.quando)}</time>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
