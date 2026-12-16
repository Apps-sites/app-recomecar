import { createClient } from '@supabase/supabase-js'
import { MODO_DEMO, SUPABASE_KEY, SUPABASE_URL } from '../config'
import { criarClienteDemo } from './demo'

export const supabase = MODO_DEMO
  ? criarClienteDemo()
  : createClient(SUPABASE_URL, SUPABASE_KEY, {
      // PKCE: o retorno dos links de e-mail vem como ?code=, compatível com as rotas em #/
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' },
    })

export type Papel = 'admin' | 'servo' | 'membro' | 'pendente' | 'recusado'

/** Pediu para servir e ainda não tem acesso à área da equipe (já usa a área do membro) */
export function aguardaEquipe(p: Pick<Perfil, 'papel' | 'ministerios_solicitados'> | null | undefined): boolean {
  if (!p) return false
  return p.papel === 'pendente' || (p.papel === 'membro' && (p.ministerios_solicitados ?? []).length > 0)
}

export type Perfil = {
  id: string
  nome: string
  email: string | null
  papel: Papel
  criado_em: string
  /** Cadastro de servos (área da equipe) */
  telefone?: string | null
  foto?: string | null
  ministerios_solicitados?: string[]
}

export type StatusVisitante = 'novo' | 'contatado' | 'integrando' | 'arquivado'

export type Visitante = {
  id: string
  nome: string
  whatsapp: string
  bairro: string | null
  como_conheceu: string | null
  primeira_vez: boolean
  deseja_oracao: boolean
  deseja_visita: boolean
  mensagem: string | null
  consentimento: boolean
  consentimento_versao: string
  status: StatusVisitante
  responsavel_id: string | null
  ultimo_contato_em: string | null
  criado_em: string
}

export type TipoContato = 'whatsapp' | 'ligacao' | 'pessoalmente' | 'visita' | 'nota'

export type Contato = {
  id: string
  visitante_id: string
  autor_id: string | null
  tipo: TipoContato
  nota: string | null
  criado_em: string
}

export const NOMES_PAPEL: Record<Papel, string> = {
  admin: 'Administrador',
  servo: 'Servo / Líder',
  membro: 'Membro',
  pendente: 'Aguardando autorização',
  recusado: 'Acesso recusado',
}

/** Nome de quem é da equipe, para as telas de visitantes (sem e-mail nem telefone) */
export type NomeEquipe = { id: string; nome: string; cuida: boolean }

export type Situacao = 'visitante' | 'servo' | 'membro'
export type Parentesco = 'responsavel' | 'conjuge' | 'filho' | 'outro'

export type Pessoa = {
  id: string
  nome: string
  whatsapp: string | null
  email: string | null
  nascimento: string | null // AAAA-MM-DD
  bairro: string | null
  situacao: Situacao
  membro_desde: string | null
  familia_id: string | null
  parentesco: Parentesco | null
  perfil_id: string | null
  visitante_id: string | null
  criado_em: string
}

export type Familia = { id: string; nome: string; criado_em: string }

export type Ministerio = {
  id: string
  nome: string
  descricao: string | null
  icone: string | null
  funcoes: string[]
  ordem: number
  /** Quem serve neste ministério acompanha os visitantes (Acolhimento) */
  cuida_visitantes?: boolean
  /** Tem a aba de músicas (Louvor) */
  tem_musicas?: boolean
}

export type RitmoMusica = 'rapida' | 'lenta'
export type Musica = {
  id: string
  ministerio_id: string
  nome: string
  artista: string | null
  ritmo: RitmoMusica
  tom: string | null
  criado_por: string | null
  criado_em: string
}

export type MembroMinisterio = {
  ministerio_id: string
  pessoa_id: string
  funcao: string | null
  lider: boolean
  desde: string
}

export type LiderMinisterio = { ministerio_id: string; pessoa_id: string; nome: string; whatsapp: string | null }

export const NOMES_SITUACAO: Record<Situacao, string> = {
  visitante: 'Visitante',
  servo: 'Servo',
  membro: 'Membro',
}

export const NOMES_PARENTESCO: Record<Parentesco, string> = {
  responsavel: 'Responsável pela família',
  conjuge: 'Cônjuge',
  filho: 'Filho(a)',
  outro: 'Outro parente',
}

export const NOMES_STATUS: Record<StatusVisitante, string> = {
  novo: 'Novo',
  contatado: 'Contatado',
  integrando: 'Integrando',
  arquivado: 'Arquivado',
}

export const NOMES_CONTATO: Record<TipoContato, string> = {
  whatsapp: 'WhatsApp',
  ligacao: 'Ligação',
  pessoalmente: 'Pessoalmente',
  visita: 'Visita',
  nota: 'Anotação',
}

export const MSG_NAO_CADASTRADO =
  'Este e-mail não foi cadastrado pela igreja. Peça ao administrador ou ao líder do seu ministério para criar a sua conta.'

export function traduzErro(msg: string | undefined): string {
  if (!msg) return 'Algo deu errado. Tente novamente.'
  if (/Invalid login credentials/i.test(msg)) return 'E-mail ou senha incorretos.'
  if (/Email not confirmed/i.test(msg)) return 'Confirme seu e-mail pelo link que enviamos antes de entrar.'
  if (/User already registered/i.test(msg)) return 'Já existe uma conta com este e-mail. Use "Entrar".'
  if (/Password should be/i.test(msg)) return 'A senha precisa ter pelo menos 6 caracteres.'
  if (/Database error saving new user|conta_nao_cadastrada/i.test(msg)) return MSG_NAO_CADASTRADO
  if (/Signups not allowed/i.test(msg)) return 'Os cadastros ainda não foram abertos. Fale com a secretaria da igreja.'
  if (/rate limit/i.test(msg)) return 'Muitas tentativas. Aguarde alguns minutos e tente de novo.'
  if (/Failed to fetch|NetworkError/i.test(msg)) return 'Sem conexão com a internet. Verifique e tente de novo.'
  return msg
}

// ---------------------------------------------------------------------
// Área da equipe: escalas, comunicados, agenda, pedidos e registro
// ---------------------------------------------------------------------
export type StatusEscala = 'pendente' | 'confirmado' | 'indisponivel'

export type Escala = {
  id: string
  ministerio_id: string
  titulo: string
  data: string // AAAA-MM-DD
  hora: string // HH:MM:SS
  local: string
  observacoes: string | null
  criado_por: string | null
  criado_em: string
  atualizado_em: string
}

export type Integrante = {
  escala_id: string
  pessoa_id: string
  funcao: string | null
  status: StatusEscala
  motivo: string | null
  respondido_em: string | null
  alterada: boolean
}

export type PublicoComunicado = 'geral' | 'ministerio' | 'lideres'

export type Comunicado = {
  id: string
  titulo: string
  texto: string
  publico: PublicoComunicado
  ministerio_id: string | null
  urgente: boolean
  autor_id: string | null
  autor_nome: string | null
  criado_em: string
}

export type Evento = {
  id: string
  titulo: string
  descricao: string | null
  data: string
  hora: string | null
  local: string | null
  ministerio_id: string | null
  criado_por: string | null
  criado_em: string
}

export type TipoPedido = 'incluir' | 'remover' | 'funcao' | 'outro'

export type PedidoEquipe = {
  id: string
  ministerio_id: string
  tipo: TipoPedido
  pessoa_id: string | null
  texto: string
  status: 'aberto' | 'atendido' | 'recusado'
  resposta: string | null
  autor_id: string | null
  criado_em: string
  resolvido_em: string | null
}

export type RegistroAuditoria = {
  id: number
  quando: string
  autor_id: string | null
  autor_nome: string | null
  tabela: string
  acao: 'insert' | 'update' | 'delete'
  registro: string | null
  detalhes: { antes?: Record<string, unknown>; depois?: Record<string, unknown> } | null
}

/** Quem serve nos ministérios que posso ver (rpc integrantes_visiveis) */
export type IntegranteVisivel = {
  ministerio_id: string
  pessoa_id: string
  nome: string
  funcao: string | null
  lider: boolean
  foto: string | null
}

export const NOMES_STATUS_ESCALA: Record<StatusEscala, string> = {
  pendente: 'Aguardando',
  confirmado: 'Confirmado',
  indisponivel: 'Indisponível',
}

export const NOMES_PUBLICO: Record<PublicoComunicado, string> = {
  geral: 'Toda a equipe',
  ministerio: 'Ministério',
  lideres: 'Líderes',
}

export const NOMES_PEDIDO: Record<TipoPedido, string> = {
  incluir: 'Incluir integrante',
  remover: 'Remover integrante',
  funcao: 'Mudar função',
  outro: 'Outro pedido',
}
