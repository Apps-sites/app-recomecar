// =====================================================================
// Área da equipe: funções de apoio (datas, ícones, visibilidade, dados)
// As regras de verdade ficam no banco (RLS); aqui só organizamos a tela.
// =====================================================================
import {
  Baby,
  BookOpen,
  Camera,
  Car,
  Church,
  Coffee,
  Flame,
  Flower2,
  Gift,
  Globe,
  HandHeart,
  HandHelping,
  Heart,
  HeartHandshake,
  House,
  Megaphone,
  Mic,
  SlidersVertical,
  Music,
  Palette,
  Shield,
  Sparkles,
  Star,
  Tv,
  Users,
  Utensils,
  Wrench,
  type LucideIcon,
} from 'lucide-react'
import type { Acessos } from './auth'
import type { Comunicado, Escala, Evento, Integrante, IntegranteVisivel, Ministerio, Perfil, PedidoEquipe } from './supabase'
import { aguardaEquipe, supabase } from './supabase'

// ---------------------------------------------------------------------
// Ícones dos ministérios: guardamos o emoji (a área do membro continua
// mostrando o emoji) e a área da equipe mostra o ícone minimalista.
// ---------------------------------------------------------------------
export const ICONES_MINISTERIO: { emoji: string; icone: LucideIcon; nome: string }[] = [
  { emoji: '🎵', icone: Music, nome: 'Música' },
  { emoji: '🎤', icone: Mic, nome: 'Microfone' },
  { emoji: '🎚️', icone: SlidersVertical, nome: 'Som' },
  { emoji: '🤝', icone: HandHelping, nome: 'Serviço' },
  { emoji: '🙏', icone: HandHeart, nome: 'Oração' },
  { emoji: '🔥', icone: Flame, nome: 'Chama' },
  { emoji: '🧸', icone: Baby, nome: 'Crianças' },
  { emoji: '🌍', icone: Globe, nome: 'Missões' },
  { emoji: '📷', icone: Camera, nome: 'Câmera' },
  { emoji: '📺', icone: Tv, nome: 'Tela' },
  { emoji: '🌷', icone: Flower2, nome: 'Flor' },
  { emoji: '👋', icone: HeartHandshake, nome: 'Acolhimento' },
  { emoji: '💞', icone: Heart, nome: 'Coração' },
  { emoji: '📖', icone: BookOpen, nome: 'Bíblia' },
  { emoji: '🧺', icone: Gift, nome: 'Doação' },
  { emoji: '🏠', icone: House, nome: 'Casa' },
  { emoji: '🛡️', icone: Shield, nome: 'Escudo' },
  { emoji: '👥', icone: Users, nome: 'Pessoas' },
  { emoji: '⛪', icone: Church, nome: 'Igreja' },
  { emoji: '📣', icone: Megaphone, nome: 'Anúncio' },
  { emoji: '☕', icone: Coffee, nome: 'Café' },
  { emoji: '🍽️', icone: Utensils, nome: 'Cozinha' },
  { emoji: '🚗', icone: Car, nome: 'Transporte' },
  { emoji: '🔧', icone: Wrench, nome: 'Manutenção' },
  { emoji: '🎨', icone: Palette, nome: 'Artes' },
  { emoji: '⭐', icone: Star, nome: 'Estrela' },
]

export function iconeDoMinisterio(m: Pick<Ministerio, 'icone'> | null | undefined): LucideIcon {
  return ICONES_MINISTERIO.find((i) => i.emoji === m?.icone)?.icone ?? Sparkles
}

/** Nome curto: "Louvor e adoração" → "Louvor e adoração"; tira "Ministério " do começo */
export function nomeCurto(nome: string): string {
  return nome.replace(/^Ministério\s+/i, '').replace(/^./, (c) => c.toUpperCase())
}

// ---------------------------------------------------------------------
// Datas e horários
// ---------------------------------------------------------------------
export function hojeISO(deslocamentoDias = 0): string {
  const d = new Date()
  d.setDate(d.getDate() + deslocamentoDias)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function dataLocal(iso: string): Date {
  const [a, m, d] = iso.slice(0, 10).split('-').map(Number)
  return new Date(a, m - 1, d)
}

const SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

/** { dia: '20', mes: 'dez', semana: 'domingo' } */
export function partesData(iso: string) {
  const d = dataLocal(iso)
  return { dia: String(d.getDate()), mes: MESES[d.getMonth()], semana: SEMANA[d.getDay()] }
}

/** Cor discreta para diferenciar cada ministério (calendário e cartões de escala) */
const CORES_MINISTERIO = ['#34c3af', '#7aa7f0', '#f0aa5c', '#b99af0', '#ef8fa3', '#86cf78', '#e8c35a', '#5cc8dc', '#d98fd6', '#a9b98c', '#f08a6c', '#8fb3c8']
export function corMinisterio(m: Pick<Ministerio, 'ordem'> | null | undefined): string {
  return CORES_MINISTERIO[Math.abs(m?.ordem ?? 0) % CORES_MINISTERIO.length]
}

/** Data ISO (aaaa-mm-dd) a partir de um Date local */
export function isoDe(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
export { dataLocal }

const MESES_LONGOS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
/** "2027-01" → "Janeiro de 2027" */
export function nomeDoMes(mes: string): string {
  const d = dataLocal(`${mes.slice(0, 7)}-01`)
  return `${MESES_LONGOS[d.getMonth()].replace(/^./, (c) => c.toUpperCase())} de ${d.getFullYear()}`
}

/** "Hoje", "Amanhã", "domingo, 20 de dez" */
export function dataAmigavel(iso: string): string {
  if (iso === hojeISO()) return 'Hoje'
  if (iso === hojeISO(1)) return 'Amanhã'
  const p = partesData(iso)
  return `${p.semana.replace(/^./, (c) => c.toUpperCase())}, ${p.dia} de ${p.mes}`
}

/** "18:00:00" → "18h"; "19:30:00" → "19h30" */
export function horaCurta(hora: string | null | undefined): string {
  if (!hora) return ''
  const [h, m] = hora.split(':')
  return m === '00' ? `${Number(h)}h` : `${Number(h)}h${m}`
}

export function tempoAtras(iso: string): string {
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (min < 1) return 'agora'
  if (min < 60) return `há ${min} min`
  const h = Math.round(min / 60)
  if (h < 24) return `há ${h} h`
  const d = Math.round(h / 24)
  if (d === 1) return 'ontem'
  if (d < 30) return `há ${d} dias`
  return new Date(iso).toLocaleDateString('pt-BR')
}

export function saudacao(): string {
  const h = new Date().getHours()
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'
}

export function primeiroNome(nome: string | null | undefined): string {
  return (nome ?? '').trim().split(/\s+/)[0] ?? ''
}

// ---------------------------------------------------------------------
// Quem vê o quê (espelha as regras do banco; no banco real o RLS decide)
// ---------------------------------------------------------------------
export type Contexto = { acessos: Acessos; servoDe: string[]; liderDe: string[] }

export function vejoComunicado(c: Comunicado, ctx: Contexto): boolean {
  if (ctx.acessos.secretaria) return true
  if (c.publico === 'geral') return true
  if (c.publico === 'ministerio') return !!c.ministerio_id && ctx.servoDe.includes(c.ministerio_id)
  return ctx.liderDe.length > 0
}

export function vejoEvento(e: Evento, ctx: Contexto): boolean {
  return ctx.acessos.secretaria || !e.ministerio_id || ctx.servoDe.includes(e.ministerio_id)
}

export function giroMinisterio(ministerioId: string, ctx: Contexto): boolean {
  return ctx.acessos.secretaria || ctx.liderDe.includes(ministerioId)
}

// ---------------------------------------------------------------------
// Consultas usadas em várias telas
// ---------------------------------------------------------------------
export async function carregarMinisterios(): Promise<Ministerio[]> {
  const { data } = await supabase.from('ministerios').select('*').order('ordem')
  return (data as Ministerio[]) ?? []
}

/** Escalas que posso ver, a partir de uma data (ou todas) */
export async function carregarEscalas(ctx: Contexto, desde?: string, ate?: string): Promise<Escala[]> {
  if (!ctx.acessos.secretaria && !ctx.servoDe.length) return []
  let q = supabase.from('escalas').select('*')
  if (!ctx.acessos.secretaria) q = q.in('ministerio_id', ctx.servoDe)
  if (desde) q = q.gte('data', desde)
  if (ate) q = q.lte('data', ate)
  const { data } = await q.order('data')
  return ((data as Escala[]) ?? []).sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora))
}

export async function carregarIntegrantes(escalas: string[]): Promise<Integrante[]> {
  if (!escalas.length) return []
  const { data } = await supabase.from('escala_integrantes').select('*').in('escala_id', escalas)
  return (data as Integrante[]) ?? []
}

export async function carregarIntegrantesVisiveis(): Promise<IntegranteVisivel[]> {
  const { data } = await supabase.rpc('integrantes_visiveis')
  return (data as IntegranteVisivel[]) ?? []
}

export async function carregarComunicados(ctx: Contexto, limite?: number): Promise<Comunicado[]> {
  let q = supabase.from('comunicados').select('*').order('criado_em', { ascending: false })
  if (limite) q = q.limit(limite * 4)
  const { data } = await q
  const lista = ((data as Comunicado[]) ?? []).filter((c) => vejoComunicado(c, ctx))
  return limite ? lista.slice(0, limite) : lista
}

export async function carregarLidos(perfilId: string | undefined): Promise<Set<string>> {
  if (!perfilId) return new Set()
  const { data } = await supabase.from('comunicado_leituras').select('*').eq('perfil_id', perfilId)
  return new Set(((data as { comunicado_id: string }[]) ?? []).map((l) => l.comunicado_id))
}

export async function marcarLidos(ids: string[], perfilId: string | undefined) {
  if (!ids.length || !perfilId) return
  await supabase
    .from('comunicado_leituras')
    .upsert(
      ids.map((comunicado_id) => ({ comunicado_id, perfil_id: perfilId })),
      { onConflict: 'comunicado_id,perfil_id', ignoreDuplicates: true },
    )
  avisarNotificacoesMudaram()
}

export async function carregarEventos(ctx: Contexto, desde: string, ate?: string): Promise<Evento[]> {
  let q = supabase.from('eventos').select('*').gte('data', desde)
  if (ate) q = q.lte('data', ate)
  const { data } = await q.order('data')
  return ((data as Evento[]) ?? []).filter((e) => vejoEvento(e, ctx)).sort((a, b) => (a.data + (a.hora ?? '')).localeCompare(b.data + (b.hora ?? '')))
}

// ---------------------------------------------------------------------
// Notificações (calculadas a partir dos dados reais)
// ---------------------------------------------------------------------
export type Notificacao = {
  id: string
  tipo: 'escala' | 'alteracao' | 'comunicado' | 'urgente' | 'solicitacao' | 'pedido' | 'indisponivel' | 'evento'
  titulo: string
  texto: string
  para: string
  quando: string
  /** Já foi vista (comunicado lido no banco ou marcada como lida neste aparelho) */
  lida?: boolean
}

export type CategoriaNotificacao = 'escalas' | 'comunicados' | 'eventos' | 'solicitacoes' | 'importantes'
export const CATEGORIAS_NOTIFICACAO: Record<CategoriaNotificacao, string> = {
  escalas: 'Escalas',
  comunicados: 'Comunicados',
  eventos: 'Eventos',
  solicitacoes: 'Solicitações',
  importantes: 'Avisos importantes',
}
export function categoriaDe(n: Notificacao): CategoriaNotificacao {
  if (n.tipo === 'urgente') return 'importantes'
  if (n.tipo === 'comunicado') return 'comunicados'
  if (n.tipo === 'evento') return 'eventos'
  if (n.tipo === 'solicitacao' || n.tipo === 'pedido') return 'solicitacoes'
  return 'escalas'
}

// Notificações marcadas como lidas ficam guardadas neste aparelho (por conta).
// Se a mesma notificação voltar com outra data (ex.: a escala mudou de novo), volta a ser nova.
const CHAVE_LIDAS = 'recomecar-notificacoes-lidas:'
function lerLidasLocais(perfilId: string | undefined): Record<string, string> {
  if (!perfilId) return {}
  try {
    return JSON.parse(localStorage.getItem(CHAVE_LIDAS + perfilId) ?? '{}') as Record<string, string>
  } catch {
    return {}
  }
}
export async function marcarNotificacoesLidas(lista: Notificacao[], perfilId: string | undefined) {
  if (!perfilId || !lista.length) return
  const lidas = lerLidasLocais(perfilId)
  for (const n of lista) lidas[n.id] = n.quando
  // Guarda só as 300 mais recentes
  const ordenadas = Object.entries(lidas).sort((a, b) => b[1].localeCompare(a[1])).slice(0, 300)
  localStorage.setItem(CHAVE_LIDAS + perfilId, JSON.stringify(Object.fromEntries(ordenadas)))
  const comunicados = lista.filter((n) => n.id.startsWith('com-')).map((n) => n.id.slice(4))
  if (comunicados.length) await marcarLidos(comunicados, perfilId)
  else avisarNotificacoesMudaram()
}

const EVENTO_NOTIFICACOES = 'recomecar:notificacoes-mudaram'
export function avisarNotificacoesMudaram() {
  window.dispatchEvent(new Event(EVENTO_NOTIFICACOES))
}
export function ouvirNotificacoes(f: () => void) {
  window.addEventListener(EVENTO_NOTIFICACOES, f)
  return () => window.removeEventListener(EVENTO_NOTIFICACOES, f)
}

// ---------------------------------------------------------------------
// Pedidos para servir: contas que escolheram ministérios no cadastro.
// Administrador vê todos; líder vê só os dos ministérios que lidera.
// ---------------------------------------------------------------------
export type SolicitacaoServo = {
  perfil_id: string
  nome: string
  email: string | null
  telefone: string | null
  foto: string | null
  papel: string
  criado_em: string
  ministerios: string[]
}

export async function carregarSolicitacoesServo(admin: boolean): Promise<SolicitacaoServo[]> {
  if (admin) {
    const { data } = await supabase.from('perfis').select('*').order('criado_em', { ascending: false })
    return ((data as Perfil[]) ?? [])
      .filter((p) => ['pendente', 'servo', 'membro'].includes(p.papel) && (p.ministerios_solicitados ?? []).length > 0)
      .map((p) => ({ perfil_id: p.id, nome: p.nome ?? '', email: p.email, telefone: p.telefone ?? null, foto: p.foto ?? null, papel: p.papel, criado_em: p.criado_em, ministerios: p.ministerios_solicitados ?? [] }))
  }
  const { data } = await supabase.rpc('solicitacoes_do_lider')
  return (data as SolicitacaoServo[]) ?? []
}

export async function carregarNotificacoes(ctx: Contexto, perfil: Perfil | null, pessoaId: string | undefined): Promise<Notificacao[]> {
  const lista: Notificacao[] = []
  const ministerios = await carregarMinisterios()
  const nomeMin = (id: string | null) => ministerios.find((m) => m.id === id)?.nome ?? ''

  // Minhas escalas aguardando resposta
  const escalas = await carregarEscalas(ctx, hojeISO())
  const integrantes = await carregarIntegrantes(escalas.map((e) => e.id))
  for (const i of integrantes) {
    const e = escalas.find((x) => x.id === i.escala_id)
    if (!e) continue
    if (i.pessoa_id === pessoaId && i.status === 'pendente')
      lista.push({
        id: `esc-${e.id}`,
        tipo: i.alterada ? 'alteracao' : 'escala',
        titulo: i.alterada ? 'A escala mudou' : 'Você foi escalado(a)',
        texto: `${nomeMin(e.ministerio_id)} · ${dataAmigavel(e.data)}, ${horaCurta(e.hora)}${i.alterada ? ' — confirme de novo' : ''}`,
        para: `/equipe/escalas/${e.id}`,
        quando: e.atualizado_em,
      })
    // Para quem organiza: alguém avisou que não pode
    if (i.status === 'indisponivel' && i.pessoa_id !== pessoaId && giroMinisterio(e.ministerio_id, ctx) && !ctx.acessos.secretaria)
      lista.push({
        id: `ind-${e.id}-${i.pessoa_id}`,
        tipo: 'indisponivel',
        titulo: 'Alguém não poderá servir',
        texto: `${nomeMin(e.ministerio_id)} · ${dataAmigavel(e.data)}${i.motivo ? ` — "${i.motivo}"` : ''}`,
        para: `/equipe/escalas/${e.id}`,
        quando: i.respondido_em ?? e.atualizado_em,
      })
  }

  // Comunicados das últimas 2 semanas (os já lidos aparecem como lidos)
  const [comunicados, lidos, eventos] = await Promise.all([carregarComunicados(ctx, 30), carregarLidos(perfil?.id), carregarEventos(ctx, hojeISO(), hojeISO(3))])
  const limite = new Date(Date.now() - 14 * 864e5).toISOString()
  for (const c of comunicados)
    if (!lidos.has(c.id) || c.criado_em >= limite)
      lista.push({
        id: `com-${c.id}`,
        tipo: c.urgente ? 'urgente' : 'comunicado',
        titulo: c.urgente ? `Urgente: ${c.titulo}` : c.titulo,
        texto: `${c.autor_nome ?? 'Equipe'}${c.ministerio_id ? ` · ${nomeMin(c.ministerio_id)}` : ''}`,
        para: '/equipe/comunicados',
        quando: c.criado_em,
        lida: lidos.has(c.id),
      })

  // Eventos dos próximos 3 dias
  for (const e of eventos)
    lista.push({
      id: `eve-${e.id}`,
      tipo: 'evento',
      titulo: `${e.data === hojeISO() ? 'Hoje' : 'Em breve'}: ${e.titulo}`,
      texto: `${dataAmigavel(e.data)}${e.hora ? `, ${horaCurta(e.hora)}` : ''}${e.local ? ` · ${e.local}` : ''}`,
      para: '/equipe/agenda',
      quando: e.criado_em,
    })

  // Administrador: contas aguardando aprovação e pedidos dos líderes
  if (ctx.acessos.admin) {
    const { data } = await supabase.from('perfis').select('*')
    for (const p of ((data as Perfil[]) ?? []).filter(aguardaEquipe))
      lista.push({
        id: `sol-${p.id}`,
        tipo: 'solicitacao',
        titulo: 'Quer servir na equipe',
        texto: p.nome || p.email || '',
        para: '/equipe/solicitacoes',
        quando: p.criado_em,
      })
  }
  // Líder: gente que pediu para servir nos ministérios dele
  if (!ctx.acessos.admin && ctx.liderDe.length) {
    for (const s of await carregarSolicitacoesServo(false))
      lista.push({
        id: `sol-${s.perfil_id}`,
        tipo: 'solicitacao',
        titulo: 'Quer servir na sua equipe',
        texto: `${s.nome || s.email || ''} · ${s.ministerios.map(nomeMin).join(', ')}`,
        para: '/equipe/solicitacoes',
        quando: s.criado_em,
      })
  }
  if (ctx.acessos.secretaria) {
    const { data } = await supabase.from('pedidos_equipe').select('*').eq('status', 'aberto')
    for (const p of (data as PedidoEquipe[]) ?? [])
      lista.push({
        id: `ped-${p.id}`,
        tipo: 'pedido',
        titulo: 'Pedido de líder',
        texto: `${nomeMin(p.ministerio_id)} · ${p.texto}`,
        para: '/equipe/solicitacoes',
        quando: p.criado_em,
      })
  }
  const locais = lerLidasLocais(perfil?.id)
  for (const n of lista) if (locais[n.id] === n.quando) n.lida = true
  return lista.sort((a, b) => b.quando.localeCompare(a.quando))
}

// ---------------------------------------------------------------------
// Foto de perfil: reduz para 320px em JPEG (fica leve para o banco)
// ---------------------------------------------------------------------
export function reduzirFoto(arquivo: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!arquivo.type.startsWith('image/')) return reject(new Error('Escolha uma imagem.'))
    const url = URL.createObjectURL(arquivo)
    const img = new Image()
    img.onload = () => {
      const lado = 320
      const escala = Math.max(lado / img.width, lado / img.height)
      const c = document.createElement('canvas')
      c.width = lado
      c.height = lado
      const g = c.getContext('2d')!
      const w = img.width * escala
      const h = img.height * escala
      g.drawImage(img, (lado - w) / 2, (lado - h) / 2, w, h)
      URL.revokeObjectURL(url)
      resolve(c.toDataURL('image/jpeg', 0.82))
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Não foi possível ler esta imagem.'))
    }
    img.src = url
  })
}
