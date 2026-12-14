import { createClient } from '@supabase/supabase-js'
import { MODO_DEMO, SUPABASE_KEY, SUPABASE_URL } from '../config'
import { criarClienteDemo } from './demo'

export const supabase = MODO_DEMO
  ? criarClienteDemo()
  : createClient(SUPABASE_URL, SUPABASE_KEY, {
      // PKCE: o retorno dos links de e-mail vem como ?code=, compatível com as rotas em #/
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' },
    })

export type Papel = 'admin' | 'secretaria' | 'acolhimento' | 'membro' | 'pendente' | 'recusado'

export type Perfil = {
  id: string
  nome: string
  email: string | null
  papel: Papel
  criado_em: string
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
  admin: 'Administrador (pastor)',
  secretaria: 'Secretaria',
  acolhimento: 'Acolhimento',
  membro: 'Membro',
  pendente: 'Aguardando autorização',
  recusado: 'Acesso recusado',
}

export type Situacao = 'visitante' | 'congregado' | 'membro'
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
  congregado: 'Congregado',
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

export function traduzErro(msg: string | undefined): string {
  if (!msg) return 'Algo deu errado. Tente novamente.'
  if (/Invalid login credentials/i.test(msg)) return 'E-mail ou senha incorretos.'
  if (/Email not confirmed/i.test(msg)) return 'Confirme seu e-mail pelo link que enviamos antes de entrar.'
  if (/User already registered/i.test(msg)) return 'Já existe uma conta com este e-mail. Use "Entrar".'
  if (/Password should be/i.test(msg)) return 'A senha precisa ter pelo menos 6 caracteres.'
  if (/rate limit/i.test(msg)) return 'Muitas tentativas. Aguarde alguns minutos e tente de novo.'
  if (/Failed to fetch|NetworkError/i.test(msg)) return 'Sem conexão com a internet. Verifique e tente de novo.'
  return msg
}
