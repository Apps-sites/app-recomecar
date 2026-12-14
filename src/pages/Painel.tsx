import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Voltar } from '../components/Blocos'
import { DIAS_PARA_PENDENCIA } from '../config'
import { useAuth } from '../lib/auth'
import { usePedidosDeAcesso } from '../lib/pedidos'
import { diasDesde, quando } from '../lib/datas'
import { NOMES_STATUS, supabase, traduzErro, type Perfil, type Visitante } from '../lib/supabase'
import { linkWhatsapp, mensagemBoasVindas } from '../lib/whatsapp'

type Filtro = 'contatar' | 'acompanhando' | 'todos' | 'arquivados'

const FILTROS: { id: Filtro; nome: string }[] = [
  { id: 'contatar', nome: 'A contatar' },
  { id: 'acompanhando', nome: 'Acompanhando' },
  { id: 'todos', nome: 'Todos' },
  { id: 'arquivados', nome: 'Arquivados' },
]

export function precisaContato(v: Visitante): boolean {
  return v.status !== 'arquivado' && !v.ultimo_contato_em
}

export function atrasado(v: Visitante): boolean {
  return precisaContato(v) && diasDesde(v.criado_em) >= DIAS_PARA_PENDENCIA
}

export default function Painel() {
  const { perfil } = useAuth()
  const pedidos = usePedidosDeAcesso()
  const [visitantes, setVisitantes] = useState<Visitante[]>([])
  const [equipe, setEquipe] = useState<Perfil[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('contatar')
  const [soMeus, setSoMeus] = useState(false)
  const [busca, setBusca] = useState('')

  useEffect(() => {
    let ativo = true
    Promise.all([
      supabase.from('visitantes').select('*').order('criado_em', { ascending: false }).limit(1000),
      supabase.from('perfis').select('*'),
    ]).then(([v, p]) => {
      if (!ativo) return
      if (v.error) setErro(traduzErro(v.error.message))
      setVisitantes((v.data as Visitante[]) ?? [])
      setEquipe((p.data as Perfil[]) ?? [])
      setCarregando(false)
    })
    return () => {
      ativo = false
    }
  }, [])

  const nomeDe = useMemo(() => {
    const m = new Map(equipe.map((p) => [p.id, p.nome || p.email || 'Sem nome']))
    return (id: string | null) => (id ? m.get(id) ?? '—' : null)
  }, [equipe])

  const resumo = useMemo(() => {
    const inicioMes = new Date()
    inicioMes.setDate(1)
    inicioMes.setHours(0, 0, 0, 0)
    return {
      mes: visitantes.filter((v) => new Date(v.criado_em) >= inicioMes).length,
      aguardando: visitantes.filter(precisaContato).length,
      atrasados: visitantes.filter(atrasado).length,
    }
  }, [visitantes])

  const lista = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    return visitantes
      .filter((v) => {
        if (filtro === 'contatar') return precisaContato(v)
        if (filtro === 'acompanhando') return v.status !== 'arquivado' && !precisaContato(v)
        if (filtro === 'arquivados') return v.status === 'arquivado'
        return true
      })
      .filter((v) => !soMeus || v.responsavel_id === perfil?.id)
      .filter((v) => !termo || v.nome.toLowerCase().includes(termo) || v.whatsapp.includes(termo.replace(/\D/g, '') || '§'))
      .sort((a, b) => {
        if (filtro === 'contatar') return a.criado_em.localeCompare(b.criado_em) // mais antigos primeiro
        return b.criado_em.localeCompare(a.criado_em)
      })
  }, [visitantes, filtro, soMeus, busca, perfil])

  return (
    <div className="tela">
      <Voltar para="/equipe" texto="Área da equipe" />
      <h1>Visitantes</h1>
      {pedidos > 0 && (
        <Link to="/equipe/acessos" className="alerta-pedidos">
          <strong>
            {pedidos === 1 ? '1 pessoa pediu' : `${pedidos} pessoas pediram`} acesso ao app
          </strong>
          <span>Toque para autorizar →</span>
        </Link>
      )}
      <section className="resumo">
        <div>
          <strong>{resumo.mes}</strong>
          <span>visitantes no mês</span>
        </div>
        <div>
          <strong>{resumo.aguardando}</strong>
          <span>aguardando contato</span>
        </div>
        <div className={resumo.atrasados ? 'alerta' : ''}>
          <strong>{resumo.atrasados}</strong>
          <span>há {DIAS_PARA_PENDENCIA}+ dias sem retorno</span>
        </div>
      </section>

      <div className="filtros">
        {FILTROS.map((f) => (
          <button key={f.id} className={filtro === f.id ? 'chip ativo' : 'chip'} onClick={() => setFiltro(f.id)}>
            {f.nome}
          </button>
        ))}
      </div>
      <div className="busca">
        <input placeholder="Buscar nome ou telefone" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <label className="check pequeno">
          <input type="checkbox" checked={soMeus} onChange={(e) => setSoMeus(e.target.checked)} />
          Só os meus
        </label>
      </div>

      {erro && <p className="erro">{erro}</p>}
      {carregando && <p className="suave centro">Carregando…</p>}
      {!carregando && lista.length === 0 && (
        <p className="vazio">
          {filtro === 'contatar' ? 'Nenhum visitante aguardando contato. Glória a Deus! 🙌' : 'Nenhum visitante aqui.'}
        </p>
      )}

      <ul className="lista">
        {lista.map((v) => (
          <li key={v.id} className={atrasado(v) ? 'item atrasado' : 'item'}>
            <Link to={`/equipe/visitantes/${v.id}`} className="item-corpo">
              <div className="item-linha">
                <strong>{v.nome}</strong>
                <span className={`status status-${v.status}`}>{NOMES_STATUS[v.status]}</span>
              </div>
              <div className="item-detalhes">
                <span>Visitou {quando(v.criado_em)}</span>
                {v.primeira_vez && <span>1ª vez</span>}
                {v.deseja_oracao && <span>🙏 oração</span>}
                {v.deseja_visita && <span>🏠 visita</span>}
              </div>
              <div className="item-detalhes suave">
                {nomeDe(v.responsavel_id) ? `Responsável: ${nomeDe(v.responsavel_id)}` : 'Sem responsável'}
                {atrasado(v) && <span className="tag-alerta">sem retorno há {diasDesde(v.criado_em)} dias</span>}
              </div>
            </Link>
            <a
              className="botao whatsapp"
              href={linkWhatsapp(v.whatsapp, mensagemBoasVindas(v.nome, perfil?.nome ?? ''))}
              target="_blank"
              rel="noreferrer"
              aria-label={`WhatsApp de ${v.nome}`}
            >
              WhatsApp
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}
