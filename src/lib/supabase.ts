import { createClient } from '@supabase/supabase-js'
import { MODO_DEMO, SUPABASE_KEY, SUPABASE_URL } from '../config'
import { criarClienteDemo } from './demo'

export const supabase = MODO_DEMO
  ? criarClienteDemo()
  : createClient(SUPABASE_URL, SUPABASE_KEY, {
      // PKCE: o retorno dos links de e-mail vem como ?code=, compatível com as rotas em #/
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' },
    })

export type Papel = 'admin' | 'secretaria' | 'acolhimento' | 'pendente' | 'recusado'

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
  pendente: 'Aguardando autorização',
  recusado: 'Acesso recusado',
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
