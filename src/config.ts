// Modo demonstração: dados fictícios, guardados só no aparelho de quem testa.
// Mude para false quando o banco de dados real estiver pronto para o lançamento.
export const MODO_DEMO = true

// Configuração pública do app.
// A chave "publishable" é pública por definição: a segurança dos dados
// fica nas regras de acesso (RLS) do banco, em supabase/migrations.
export const SUPABASE_URL = 'https://ihjozrpjbwivoxzixutd.supabase.co' // projeto em São Paulo (sa-east-1)
export const SUPABASE_KEY = 'sb_publishable_MiiNC_7UKV7ot1l3s2Elug_TqFy8xY4'

export const IGREJA = {
  nome: 'Igreja Batista Recomeçar',
  endereco: 'Rua Padre Eustáquio, 111 — Lajinha, Ibirité–MG',
  slogan: 'Uma igreja que conhece, acolhe e cuida.',
  // WhatsApp da secretaria, só números com DDD (ex.: '31999999999'). Vazio = não mostra.
  whatsapp: '',
}

// Horários dos cultos (página inicial e tela "Cultos").
// dia: 0 = domingo, 1 = segunda ... 6 = sábado. hora no formato 'HH:MM'.
// ATENÇÃO: horários de EXEMPLO — trocar pelos horários reais antes do lançamento.
export const HORARIOS_DE_EXEMPLO = true
export const CULTOS: { dia: number; hora: string; nome: string }[] = [
  { dia: 0, hora: '09:00', nome: 'Escola bíblica' },
  { dia: 0, hora: '18:00', nome: 'Culto da família' },
  { dia: 3, hora: '19:30', nome: 'Culto de oração' },
  { dia: 6, hora: '19:00', nome: 'Culto de jovens' },
]

// Redes sociais da igreja (endereço completo). Vazio = o ícone aparece como "em breve".
export const REDES = {
  instagram: '',
  facebook: '',
  youtube: '',
}

// Bíblia on-line aberta pelo botão "Bíblia"
export const BIBLIA_URL = 'https://www.bibliaonline.com.br/'

// Versão do texto de consentimento exibido no cartão do visitante.
// Mude a versão sempre que o texto mudar.
export const CONSENTIMENTO_VERSAO = '2026-12-v1'

// Dias sem contato a partir dos quais o visitante aparece como pendente.
export const DIAS_PARA_PENDENCIA = 2

// Formas de login da equipe (além de e-mail e senha).
// Cada uma só funciona depois de configurada no Supabase (Authentication → Providers).
export const LOGIN_GOOGLE = true
export const LOGIN_APPLE = false // ligar quando a igreja tiver conta no Apple Developer Program
