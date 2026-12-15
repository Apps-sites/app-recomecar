// Registro de alterações administrativas (somente o administrador vê)
import { History } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Cabecalho, Carregando, Vazio } from '../../components/equipe/ui'
import { dataHora } from '../../lib/datas'
import { acao, descrever, TABELAS, type Nomes } from '../../lib/registro'
import { supabase, type Ministerio, type Pessoa, type RegistroAuditoria } from '../../lib/supabase'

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
