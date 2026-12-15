import { History, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Cabecalho, Modulo } from '../../components/equipe/ui'
import { useAcessos } from '../../lib/auth'
import { aguardaEquipe, supabase, type PedidoEquipe, type Perfil, type Visitante } from '../../lib/supabase'
import { precisaContato } from '../Painel'
import { ModulosAdmin } from './InicioEquipe'

export default function Administracao() {
  const acessos = useAcessos()
  const [solicitacoes, setSolicitacoes] = useState(0)
  const [visitantes, setVisitantes] = useState(0)

  useEffect(() => {
    Promise.all([
      acessos.admin ? supabase.from('perfis').select('*') : Promise.resolve({ data: [] }),
      supabase.from('pedidos_equipe').select('*').eq('status', 'aberto'),
      supabase.from('visitantes').select('*').limit(2000),
    ]).then(([p, pe, v]) => {
      setSolicitacoes(((p.data as Perfil[]) ?? []).filter(aguardaEquipe).length + ((pe.data as PedidoEquipe[]) ?? []).length)
      setVisitantes(((v.data as Visitante[]) ?? []).filter(precisaContato).length)
    })
  }, [acessos.admin])

  return (
    <div className="eq-pagina">
      <Cabecalho
        titulo="Gestão"
        subtitulo="Todos os módulos da área da equipe."
        acao={
          <Link to="/equipe/ministerios/novo" className="eq-btn eq-btn-suave">
            <Plus size={18} aria-hidden="true" /> Ministério
          </Link>
        }
      />
      <ModulosAdmin solicitacoes={solicitacoes} visitantes={visitantes} />
      {acessos.admin && (
        <section className="eq-secao">
          <div className="eq-modulos">
            <Modulo para="/equipe/registro" icone={History} titulo="Registro de alterações" texto="Quem mudou o quê, e quando" />
          </div>
        </section>
      )}
    </div>
  )
}
