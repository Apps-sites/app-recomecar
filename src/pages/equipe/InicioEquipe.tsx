// Página inicial da área da equipe: um painel para cada nível de acesso
import {
  Bell,
  Cake,
  CalendarDays,
  CalendarPlus,
  ChartColumn,
  Check,
  ClipboardList,
  HandHeart,
  Inbox,
  LayoutGrid,
  Megaphone,
  QrCode,
  ShieldCheck,
  UserPlus,
  Users,
  UsersRound,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CartaoComunicado, CartaoEscala, CartaoEvento } from '../../components/equipe/cartoes'
import { Avatar, Carregando, IconeMinisterio, Indicador, Modulo, Secao, Vazio } from '../../components/equipe/ui'
import { useNotificacoes } from '../../components/Layout'
import { useAcessos, useAuth, type Nivel } from '../../lib/auth'
import { diasParaAniversario, quandoAniversario } from '../../lib/datas'
import {
  avisarNotificacoesMudaram,
  carregarComunicados,
  carregarEscalas,
  carregarEventos,
  carregarIntegrantes,
  carregarLidos,
  carregarMinisterios,
  carregarSolicitacoesServo,
  hojeISO,
  primeiroNome,
  saudacao,
  tempoAtras,
  type Contexto,
  type SolicitacaoServo,
} from '../../lib/equipe'
import {
  supabase,
  type Comunicado,
  type Escala,
  type Evento,
  type Integrante,
  type MembroMinisterio,
  type Ministerio,
  type PedidoEquipe,
  type Perfil,
  type Pessoa,
  type Visitante,
} from '../../lib/supabase'
import { precisaContato } from '../Painel'

const NOME_NIVEL: Record<Nivel, string> = { admin: 'Administrador', lider: 'Líder de ministério', servo: 'Servo' }

type Dados = {
  ministerios: Ministerio[]
  escalas: Escala[]
  integrantes: Integrante[]
  comunicados: Comunicado[]
  lidos: Set<string>
  eventos: Evento[]
}

function useDadosEquipe() {
  const { perfil, servoDe, liderDe } = useAuth()
  const acessos = useAcessos()
  const [dados, setDados] = useState<Dados | null>(null)
  const ctx: Contexto = useMemo(() => ({ acessos, servoDe, liderDe }), [acessos, servoDe, liderDe])

  const carregar = useCallback(async () => {
    const [ministerios, escalas, comunicados, lidos, eventos] = await Promise.all([
      carregarMinisterios(),
      carregarEscalas(ctx, hojeISO()),
      carregarComunicados(ctx, 4),
      carregarLidos(perfil?.id),
      carregarEventos(ctx, hojeISO(), hojeISO(45)),
    ])
    const integrantes = await carregarIntegrantes(escalas.map((e) => e.id))
    setDados({ ministerios, escalas, integrantes, comunicados, lidos, eventos })
  }, [ctx, perfil?.id])

  useEffect(() => {
    carregar()
  }, [carregar])

  return { dados, ctx, recarregar: carregar }
}

function Boas(props: { subtitulo: React.ReactNode; ministerios: Ministerio[]; servoDe: string[] }) {
  const { perfil, pessoa } = useAuth()
  const acessos = useAcessos()
  const nome = pessoa?.nome || perfil?.nome || ''
  const meus = props.ministerios.filter((m) => props.servoDe.includes(m.id))
  return (
    <section className="eq-boas">
      <div className="eq-boas-linha">
        <Avatar nome={nome} foto={perfil?.foto} tamanho="g" />
        <div>
          <p className="eq-boas-ola">{saudacao()},</p>
          <h1>{primeiroNome(nome) || 'bem-vindo(a)'}</h1>
          <span className="eq-nivel">
            <ShieldCheck size={14} aria-hidden="true" /> {NOME_NIVEL[acessos.nivel ?? 'servo']}
          </span>
        </div>
      </div>
      {props.subtitulo && <p className="eq-boas-texto">{props.subtitulo}</p>}
      {meus.length > 0 && (
        <div className="eq-chips">
          {meus.map((m) => (
            <Link key={m.id} to={`/equipe/ministerios/${m.id}`} className="eq-chip claro">
              <IconeMinisterio ministerio={m} tamanho="p" /> {m.nome}
            </Link>
          ))}
        </div>
      )}
    </section>
  )
}

/** Minhas escalas com o botão de confirmar direto no painel */
function MinhasEscalas({ dados, recarregar }: { dados: Dados; recarregar: () => void }) {
  const { pessoa } = useAuth()
  const minhas = dados.escalas
    .map((e) => ({ e, eu: dados.integrantes.find((i) => i.escala_id === e.id && i.pessoa_id === pessoa?.id) }))
    .filter((x): x is { e: Escala; eu: Integrante } => !!x.eu)
    .slice(0, 4)

  async function confirmar(e: Escala) {
    await supabase.from('escala_integrantes').update({ status: 'confirmado', motivo: null }).eq('escala_id', e.id).eq('pessoa_id', pessoa!.id)
    avisarNotificacoesMudaram()
    recarregar()
  }

  return (
    <Secao titulo="Minhas próximas escalas" para="/equipe/escalas">
      {minhas.length === 0 ? (
        <Vazio icone={ClipboardList}>Você não está escalado(a) nos próximos dias.</Vazio>
      ) : (
        <div className="eq-lista">
          {minhas.map(({ e, eu }) => (
            <div key={e.id} className="eq-escala-com-acao">
              <CartaoEscala escala={e} ministerio={dados.ministerios.find((m) => m.id === e.ministerio_id)} integrantes={[]} eu={eu} />
              {eu.status === 'pendente' && (
                <div className="eq-acoes-rapidas">
                  <button className="eq-btn eq-btn-principal" onClick={() => confirmar(e)}>
                    <Check size={18} aria-hidden="true" /> Confirmar presença
                  </button>
                  <Link to={`/equipe/escalas/${e.id}?responder=nao`} className="eq-btn eq-btn-suave">
                    Não poderei
                  </Link>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </Secao>
  )
}

function ComunicadosRecentes({ dados }: { dados: Dados }) {
  return (
    <Secao titulo="Comunicados recentes" para="/equipe/comunicados">
      {dados.comunicados.length === 0 ? (
        <Vazio icone={Megaphone}>Nenhum comunicado por enquanto.</Vazio>
      ) : (
        <div className="eq-lista">
          {dados.comunicados.slice(0, 3).map((c) => (
            <Link key={c.id} to="/equipe/comunicados" className="eq-link-cartao">
              <CartaoComunicado comunicado={c} ministerio={dados.ministerios.find((m) => m.id === c.ministerio_id)} novo={!dados.lidos.has(c.id)} compacto />
            </Link>
          ))}
        </div>
      )}
    </Secao>
  )
}

function ProximosEventos({ dados, limite = 3 }: { dados: Dados; limite?: number }) {
  return (
    <Secao titulo="Próximos eventos" para="/equipe/agenda" textoLink="Agenda">
      {dados.eventos.length === 0 ? (
        <Vazio icone={CalendarDays}>Nenhum evento nos próximos dias.</Vazio>
      ) : (
        <div className="eq-lista">
          {dados.eventos.slice(0, limite).map((e) => (
            <CartaoEvento key={e.id} evento={e} ministerio={dados.ministerios.find((m) => m.id === e.ministerio_id)} />
          ))}
        </div>
      )}
    </Secao>
  )
}

function Avisos() {
  const notificacoes = useNotificacoes()
  if (!notificacoes?.length) return null
  return (
    <Secao titulo="Notificações" para="/equipe/notificacoes">
      <div className="eq-cartao eq-notificacoes-mini">
        {notificacoes.slice(0, 3).map((n) => (
          <Link key={n.id} to={n.para} className={`eq-notificacao-linha tipo-${n.tipo}`}>
            <span className="eq-notificacao-ponto" aria-hidden="true" />
            <span>
              <strong>{n.titulo}</strong>
              <small>{n.texto}</small>
            </span>
            <time>{tempoAtras(n.quando)}</time>
          </Link>
        ))}
      </div>
    </Secao>
  )
}

// ---------------------------------------------------------------------
// Servo
// ---------------------------------------------------------------------
function PainelServo() {
  const { pessoa, servoDe } = useAuth()
  const acessos = useAcessos()
  const { dados, recarregar } = useDadosEquipe()
  if (!dados) return <Carregando />
  const pendentes = dados.integrantes.filter((i) => i.pessoa_id === pessoa?.id && i.status === 'pendente').length
  return (
    <div className="eq-pagina">
      <Boas
        ministerios={dados.ministerios}
        servoDe={servoDe}
        subtitulo={
          pendentes
            ? `Você tem ${pendentes} escala${pendentes > 1 ? 's' : ''} aguardando confirmação.`
            : servoDe.length
              ? 'Obrigado por servir. Aqui estão as suas próximas atividades.'
              : 'Seu acesso foi liberado. Em breve você será incluído(a) nos ministérios.'
        }
      />
      <Avisos />
      <MinhasEscalas dados={dados} recarregar={recarregar} />
      {acessos.visitantes && (
        <Secao titulo="Recepção">
          <div className="eq-modulos">
            <Modulo para="/equipe/visitantes" icone={HandHeart} titulo="Visitantes" texto="Acompanhar quem nos visitou" />
            <Modulo para="/equipe/qrcode" icone={QrCode} titulo="QR Code da recepção" texto="Para imprimir na entrada" />
          </div>
        </Secao>
      )}
      <ComunicadosRecentes dados={dados} />
      <ProximosEventos dados={dados} />
    </div>
  )
}

// ---------------------------------------------------------------------
// Líder de ministério
// ---------------------------------------------------------------------
function PainelLider() {
  const { liderDe, servoDe } = useAuth()
  const acessos = useAcessos()
  const { dados, recarregar } = useDadosEquipe()
  const [vinculos, setVinculos] = useState<MembroMinisterio[]>([])
  const [querServir, setQuerServir] = useState<SolicitacaoServo[]>([])
  useEffect(() => {
    supabase
      .from('ministerio_membros')
      .select('*')
      .in('ministerio_id', liderDe)
      .then(({ data }) => setVinculos((data as MembroMinisterio[]) ?? []))
    if (!acessos.admin) carregarSolicitacoesServo(false).then(setQuerServir)
  }, [liderDe, acessos.admin])
  if (!dados) return <Carregando />

  const minhasEquipes = dados.ministerios.filter((m) => liderDe.includes(m.id))
  const escalasEquipe = dados.escalas.filter((e) => liderDe.includes(e.ministerio_id))
  const intEquipe = dados.integrantes.filter((i) => escalasEquipe.some((e) => e.id === i.escala_id))
  const confirmados = intEquipe.filter((i) => i.status === 'confirmado').length
  const indisponiveis = intEquipe.filter((i) => i.status === 'indisponivel').length
  const pessoasEquipe = new Set(vinculos.map((v) => v.pessoa_id)).size

  return (
    <div className="eq-pagina">
      <Boas ministerios={dados.ministerios} servoDe={servoDe} subtitulo={`Você lidera: ${minhasEquipes.map((m) => m.nome).join(', ')}.`} />
      <div className="eq-kpis">
        <Indicador icone={UsersRound} valor={pessoasEquipe} rotulo="Integrantes" para="/equipe/ministerios" />
        <Indicador icone={ClipboardList} valor={escalasEquipe.length} rotulo="Escalas próximas" para="/equipe/escalas" />
        <Indicador icone={Check} valor={intEquipe.length ? `${Math.round((confirmados / intEquipe.length) * 100)}%` : '—'} rotulo="Confirmações" />
        <Indicador icone={Bell} valor={indisponiveis} rotulo="Indisponíveis" destaque={indisponiveis > 0} para="/equipe/escalas" />
      </div>
      <div className="eq-atalhos">
        <Link to="/equipe/escalas/nova" className="eq-atalho">
          <CalendarPlus size={22} aria-hidden="true" /> Nova escala
        </Link>
        <Link to="/equipe/comunicados?novo=1" className="eq-atalho">
          <Megaphone size={22} aria-hidden="true" /> Novo comunicado
        </Link>
        <Link to={liderDe.length === 1 ? `/equipe/ministerios/${liderDe[0]}?adicionar=1` : '/equipe/ministerios'} className="eq-atalho">
          <UserPlus size={22} aria-hidden="true" /> Adicionar servo
        </Link>
      </div>
      {querServir.length > 0 && (
        <Link to="/equipe/solicitacoes" className="eq-alerta">
          <Inbox size={22} aria-hidden="true" />
          <span>
            <strong>
              {querServir.length} pessoa{querServir.length > 1 ? 's querem' : ' quer'} servir na sua equipe
            </strong>
            <small>{querServir.map((q) => q.nome || q.email).join(', ')} · toque para aprovar</small>
          </span>
        </Link>
      )}
      <Avisos />
      <Secao titulo="Escalas da minha equipe" para="/equipe/escalas">
        {escalasEquipe.length === 0 ? (
          <Vazio icone={ClipboardList}>
            Nenhuma escala marcada. <Link to="/equipe/escalas/nova">Criar a primeira</Link>
          </Vazio>
        ) : (
          <div className="eq-lista">
            {escalasEquipe.slice(0, 4).map((e) => (
              <CartaoEscala
                key={e.id}
                escala={e}
                ministerio={dados.ministerios.find((m) => m.id === e.ministerio_id)}
                integrantes={dados.integrantes.filter((i) => i.escala_id === e.id)}
                resumo
              />
            ))}
          </div>
        )}
      </Secao>
      <MinhasEscalas dados={dados} recarregar={recarregar} />
      <Secao titulo="Minhas equipes" para="/equipe/ministerios">
        <div className="eq-modulos">
          {minhasEquipes.map((m) => (
            <Link key={m.id} to={`/equipe/ministerios/${m.id}`} className="eq-modulo">
              <IconeMinisterio ministerio={m} />
              <span className="eq-modulo-texto">
                <strong>{m.nome}</strong>
                <span>{vinculos.filter((v) => v.ministerio_id === m.id).length} integrantes</span>
              </span>
            </Link>
          ))}
          <Modulo para="/equipe/aniversarios" icone={Cake} titulo="Aniversários da equipe" />
          {acessos.visitantes && <Modulo para="/equipe/visitantes" icone={HandHeart} titulo="Visitantes" />}
        </div>
      </Secao>
      <ComunicadosRecentes dados={dados} />
      <ProximosEventos dados={dados} />
    </div>
  )
}

// ---------------------------------------------------------------------
// Administrador
// ---------------------------------------------------------------------
type Resumo = {
  solicitacoes: number
  pedidos: number
  pessoas: Pessoa[]
  servos: number
  visitantesAguardando: number
}

export function PainelAdmin() {
  const { servoDe } = useAuth()
  const acessos = useAcessos()
  const { dados } = useDadosEquipe()
  const [resumo, setResumo] = useState<Resumo | null>(null)

  useEffect(() => {
    let vivo = true
    ;(async () => {
      const [perfis, pessoas, membros, visitantes, pedidos] = await Promise.all([
        acessos.admin ? supabase.from('perfis').select('*').eq('papel', 'pendente') : Promise.resolve({ data: [] }),
        supabase.from('pessoas').select('*'),
        supabase.from('ministerio_membros').select('*'),
        supabase.from('visitantes').select('*').limit(2000),
        supabase.from('pedidos_equipe').select('*').eq('status', 'aberto'),
      ])
      if (!vivo) return
      setResumo({
        solicitacoes: ((perfis.data as Perfil[]) ?? []).length,
        pedidos: ((pedidos.data as PedidoEquipe[]) ?? []).length,
        pessoas: (pessoas.data as Pessoa[]) ?? [],
        servos: new Set(((membros.data as MembroMinisterio[]) ?? []).map((m) => m.pessoa_id)).size,
        visitantesAguardando: ((visitantes.data as Visitante[]) ?? []).filter(precisaContato).length,
      })
    })()
    return () => {
      vivo = false
    }
  }, [acessos.admin])

  if (!dados || !resumo) return <Carregando />
  const aniversariantes = resumo.pessoas
    .filter((p) => p.nascimento && diasParaAniversario(p.nascimento) <= 30)
    .sort((a, b) => diasParaAniversario(a.nascimento!) - diasParaAniversario(b.nascimento!))
  const semana = aniversariantes.filter((p) => diasParaAniversario(p.nascimento!) <= 7).length
  const pedidosTotal = resumo.solicitacoes + resumo.pedidos

  return (
    <div className="eq-pagina">
      <Boas ministerios={dados.ministerios} servoDe={servoDe} subtitulo="Visão geral da igreja e da equipe." />

      {pedidosTotal > 0 && (
        <Link to="/equipe/solicitacoes" className="eq-alerta">
          <Inbox size={22} aria-hidden="true" />
          <span>
            <strong>
              {resumo.solicitacoes > 0 && `${resumo.solicitacoes} solicitaç${resumo.solicitacoes > 1 ? 'ões' : 'ão'} de acesso`}
              {resumo.solicitacoes > 0 && resumo.pedidos > 0 && ' · '}
              {resumo.pedidos > 0 && `${resumo.pedidos} pedido${resumo.pedidos > 1 ? 's' : ''} de líderes`}
            </strong>
            <small>Toque para analisar</small>
          </span>
        </Link>
      )}

      <div className="eq-kpis">
        {acessos.admin && <Indicador icone={UserPlus} valor={resumo.solicitacoes} rotulo="Solicitações de acesso" para="/equipe/solicitacoes" destaque={resumo.solicitacoes > 0} />}
        <Indicador icone={Users} valor={resumo.pessoas.length} rotulo="Pessoas cadastradas" para="/equipe/pessoas" />
        <Indicador icone={UsersRound} valor={resumo.servos} rotulo="Servos" para="/equipe/servos" />
        <Indicador icone={LayoutGrid} valor={dados.ministerios.length} rotulo="Ministérios" para="/equipe/ministerios" />
        <Indicador icone={HandHeart} valor={resumo.visitantesAguardando} rotulo="Visitantes aguardando contato" para="/equipe/visitantes" destaque={resumo.visitantesAguardando > 0} />
        <Indicador icone={Cake} valor={semana} rotulo="Aniversários em 7 dias" para="/equipe/aniversarios" />
        <Indicador icone={CalendarDays} valor={dados.eventos.length} rotulo="Eventos próximos" para="/equipe/agenda" />
      </div>

      <Secao titulo="Módulos" para="/equipe/admin" textoLink="Administração">
        <ModulosAdmin solicitacoes={resumo.solicitacoes + resumo.pedidos} visitantes={resumo.visitantesAguardando} />
      </Secao>

      <div className="eq-duas-colunas">
        <Secao titulo="Próximos aniversários" para="/equipe/aniversarios">
          {aniversariantes.length === 0 ? (
            <Vazio icone={Cake}>Ninguém faz aniversário nos próximos 30 dias.</Vazio>
          ) : (
            <div className="eq-cartao eq-lista-simples">
              {aniversariantes.slice(0, 5).map((p) => (
                <Link key={p.id} to={`/equipe/pessoas/${p.id}`} className="eq-linha">
                  <Avatar nome={p.nome} tamanho="p" />
                  <span className="eq-linha-texto">
                    <strong>{p.nome}</strong>
                    <small>{quandoAniversario(p.nascimento!)}</small>
                  </span>
                  {diasParaAniversario(p.nascimento!) === 0 && <span className="eq-tag-novo">Hoje</span>}
                </Link>
              ))}
            </div>
          )}
        </Secao>
        <ProximosEventos dados={dados} limite={4} />
      </div>
    </div>
  )
}

export function ModulosAdmin({ solicitacoes = 0, visitantes = 0 }: { solicitacoes?: number; visitantes?: number }) {
  const acessos = useAcessos()
  return (
    <div className="eq-modulos">
      <Modulo para="/equipe/visitantes" icone={HandHeart} titulo="Visitantes" texto="Acolhimento e contatos" contador={visitantes} />
      <Modulo para="/equipe/pessoas" icone={Users} titulo="Pessoas e famílias" texto="Cadastro da igreja" />
      <Modulo para="/equipe/ministerios" icone={LayoutGrid} titulo="Ministérios" texto="Criar, editar e equipes" />
      <Modulo para="/equipe/servos" icone={UsersRound} titulo="Servos e líderes" texto="Quem serve e onde" />
      <Modulo para="/equipe/escalas" icone={ClipboardList} titulo="Escalas" texto="Todas as escalas" />
      <Modulo para="/equipe/agenda" icone={CalendarDays} titulo="Agenda" texto="Eventos da equipe" />
      <Modulo para="/equipe/comunicados" icone={Megaphone} titulo="Comunicados" texto="Gerais, ministérios, líderes" />
      <Modulo para="/equipe/aniversarios" icone={Cake} titulo="Aniversários" texto="Do mês e da semana" />
      <Modulo para="/equipe/relatorios" icone={ChartColumn} titulo="Relatórios" texto="Números da igreja" />
      <Modulo para="/equipe/qrcode" icone={QrCode} titulo="QR Code da recepção" texto="Para imprimir" />
      {acessos.admin && <Modulo para="/equipe/solicitacoes" icone={Inbox} titulo="Solicitações" texto="Aprovar acessos e pedidos" contador={solicitacoes} />}
      {acessos.admin && <Modulo para="/equipe/acessos" icone={ShieldCheck} titulo="Permissões" texto="Convites e níveis de acesso" />}
    </div>
  )
}

export default function InicioEquipe() {
  const { nivel } = useAcessos()
  if (nivel === 'admin') return <PainelAdmin />
  if (nivel === 'lider') return <PainelLider />
  return <PainelServo />
}
