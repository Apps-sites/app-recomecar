import { Bell, CalendarClock, CircleAlert, ClipboardList, Inbox, Megaphone, MessageCircle, Siren } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Cabecalho, Carregando, Vazio } from '../../components/equipe/ui'
import { useNotificacoes } from '../../components/Layout'
import { tempoAtras, type Notificacao } from '../../lib/equipe'

const ICONES: Record<Notificacao['tipo'], typeof Bell> = {
  escala: ClipboardList,
  alteracao: CalendarClock,
  comunicado: Megaphone,
  urgente: Siren,
  solicitacao: Inbox,
  pedido: MessageCircle,
  indisponivel: CircleAlert,
}

export default function Notificacoes() {
  const lista = useNotificacoes()
  return (
    <div className="eq-pagina eq-estreita">
      <Cabecalho titulo="Notificações" voltar="/equipe" subtitulo="Escalas para confirmar, mudanças, comunicados novos e pedidos." />
      {!lista ? (
        <Carregando />
      ) : lista.length === 0 ? (
        <Vazio icone={Bell}>Tudo em dia. Nenhuma notificação nova.</Vazio>
      ) : (
        <ul className="eq-cartao eq-lista-simples">
          {lista.map((n) => {
            const Icone = ICONES[n.tipo]
            return (
              <li key={n.id}>
                <Link to={n.para} className={`eq-linha eq-notificacao tipo-${n.tipo}`}>
                  <span className="eq-notificacao-icone" aria-hidden="true">
                    <Icone size={20} strokeWidth={1.8} />
                  </span>
                  <span className="eq-linha-texto">
                    <strong>{n.titulo}</strong>
                    <small>{n.texto}</small>
                  </span>
                  <time className="eq-suave">{tempoAtras(n.quando)}</time>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
