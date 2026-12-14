// =====================================================================
// Modo demonstração: imita o Supabase dentro do próprio navegador,
// com dados fictícios guardados no localStorage. Nada sai do aparelho.
// Ligado/desligado em src/config.ts (MODO_DEMO).
// =====================================================================
import type { Session, SupabaseClient } from '@supabase/supabase-js'

type Linha = Record<string, unknown>
type Banco = Record<'perfis' | 'visitantes' | 'contatos' | 'convites', Linha[]>
type Resultado = { data: unknown; error: { message: string } | null }

const CHAVE_BANCO = 'recomecar-demo-banco-v2'
const CHAVE_SESSAO = 'recomecar-demo-sessao-v1'
export const ID_PASTOR_DEMO = 'demo-pastor'

const DIA = 864e5
const atras = (dias: number, horas = 0) => new Date(Date.now() - dias * DIA - horas * 36e5).toISOString()
const novoId = () => (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2))

function dadosIniciais(): Banco {
  const perfis = [
    { id: ID_PASTOR_DEMO, nome: 'Pastor (demonstração)', email: 'pastor@exemplo.com', papel: 'admin', criado_em: atras(60) },
    { id: 'demo-joana', nome: 'Joana Ribeiro', email: 'joana@exemplo.com', papel: 'secretaria', criado_em: atras(50) },
    { id: 'demo-ana', nome: 'Ana Paula Souza', email: 'ana@exemplo.com', papel: 'acolhimento', criado_em: atras(40) },
    { id: 'demo-carlos', nome: 'Carlos Henrique', email: 'carlos@exemplo.com', papel: 'acolhimento', criado_em: atras(30) },
    { id: 'demo-marcos', nome: 'Marcos Vinícius', email: 'marcos@exemplo.com', papel: 'pendente', criado_em: atras(1) },
    { id: 'demo-fernanda', nome: 'Fernanda Lopes', email: 'fernanda@exemplo.com', papel: 'pendente', criado_em: atras(0, 3) },
  ]
  const v = (dados: Linha): Linha => ({
    id: novoId(),
    bairro: 'Lajinha',
    como_conheceu: 'Convite de amigo ou familiar',
    primeira_vez: true,
    deseja_oracao: false,
    deseja_visita: false,
    mensagem: null,
    consentimento: true,
    consentimento_versao: '2026-12-v1',
    status: 'novo',
    responsavel_id: null,
    ultimo_contato_em: null,
    ...dados,
  })
  // Telefones fictícios (31 90000-00xx)
  const visitantes = [
    v({ nome: 'Maria das Graças Oliveira', whatsapp: '31900000001', criado_em: atras(4, 3), deseja_oracao: true, mensagem: 'Orem pela saúde da minha mãe, por favor.' }),
    v({ nome: 'Família Ferreira', whatsapp: '31900000002', criado_em: atras(1, 2), bairro: 'Palmares', como_conheceu: 'Passei em frente', deseja_visita: true }),
    v({ nome: 'João Pedro Santos', whatsapp: '31900000003', criado_em: atras(0, 2), como_conheceu: 'Instagram ou redes sociais', responsavel_id: 'demo-ana' }),
    v({ nome: 'Luciana Prado', whatsapp: '31900000004', criado_em: atras(3, 5), bairro: 'Durval de Barros', responsavel_id: 'demo-carlos', deseja_oracao: true }),
    v({ nome: 'Rafael e Tatiane', whatsapp: '31900000005', criado_em: atras(9), status: 'contatado', ultimo_contato_em: atras(8), responsavel_id: 'demo-ana', primeira_vez: false }),
    v({ nome: 'Dona Cida', whatsapp: '31900000006', criado_em: atras(16), status: 'integrando', ultimo_contato_em: atras(14), responsavel_id: ID_PASTOR_DEMO, deseja_visita: true, como_conheceu: 'Ação social' }),
    v({ nome: 'Pedro Henrique Lima', whatsapp: '31900000007', criado_em: atras(23), status: 'integrando', ultimo_contato_em: atras(20), responsavel_id: 'demo-carlos', como_conheceu: 'Evento da igreja' }),
    v({ nome: 'Sandra Costa', whatsapp: '31900000008', criado_em: atras(40), status: 'arquivado', ultimo_contato_em: atras(38), bairro: 'Ibirité Centro' }),
  ]
  const porNome = (n: string) => visitantes.find((x) => x.nome === n)!.id
  const contatos = [
    { id: novoId(), visitante_id: porNome('Rafael e Tatiane'), autor_id: 'demo-ana', tipo: 'whatsapp', nota: 'Mensagem de boas-vindas', criado_em: atras(8) },
    { id: novoId(), visitante_id: porNome('Rafael e Tatiane'), autor_id: 'demo-ana', tipo: 'nota', nota: 'Têm um filho de 6 anos. Convidar para o ministério infantil.', criado_em: atras(8) },
    { id: novoId(), visitante_id: porNome('Dona Cida'), autor_id: ID_PASTOR_DEMO, tipo: 'visita', nota: 'Visita feita com a irmã Joana. Muito receptiva, pediu oração pelo neto.', criado_em: atras(14) },
    { id: novoId(), visitante_id: porNome('Dona Cida'), autor_id: 'demo-joana', tipo: 'ligacao', nota: 'Confirmou presença no culto de domingo.', criado_em: atras(7) },
    { id: novoId(), visitante_id: porNome('Pedro Henrique Lima'), autor_id: 'demo-carlos', tipo: 'pessoalmente', nota: 'Conversamos depois do culto. Quer participar dos jovens.', criado_em: atras(20) },
    { id: novoId(), visitante_id: porNome('Sandra Costa'), autor_id: 'demo-ana', tipo: 'whatsapp', nota: 'Agradeceu, mas mudou de cidade.', criado_em: atras(38) },
  ]
  const convites = [{ email: 'secretaria2@exemplo.com', papel: 'secretaria', criado_em: atras(2) }]
  return { perfis, visitantes, contatos, convites }
}

function lerBanco(): Banco {
  try {
    const salvo = localStorage.getItem(CHAVE_BANCO)
    if (salvo) return JSON.parse(salvo) as Banco
  } catch {
    /* recomeça */
  }
  const novo = dadosIniciais()
  localStorage.setItem(CHAVE_BANCO, JSON.stringify(novo))
  return novo
}

function gravarBanco(b: Banco) {
  localStorage.setItem(CHAVE_BANCO, JSON.stringify(b))
}

export function recomecarDemonstracao() {
  localStorage.removeItem(CHAVE_BANCO)
  localStorage.removeItem(CHAVE_SESSAO)
}

// ---------------------------------------------------------------------
// Consultas no estilo do supabase-js: from('tabela').select().eq()...
// ---------------------------------------------------------------------
class Consulta implements PromiseLike<Resultado> {
  private filtros: ((l: Linha) => boolean)[] = []
  private ordem: { col: string; asc: boolean } | null = null
  private limite: number | null = null
  private umSo = false

  private tabela: keyof Banco
  private operacao: 'select' | 'insert' | 'update' | 'delete'
  private dados?: Linha | Linha[]

  constructor(tabela: keyof Banco, operacao: 'select' | 'insert' | 'update' | 'delete', dados?: Linha | Linha[]) {
    this.tabela = tabela
    this.operacao = operacao
    this.dados = dados
  }

  select() {
    return this
  }
  eq(col: string, valor: unknown) {
    this.filtros.push((l) => l[col] === valor)
    return this
  }
  in(col: string, valores: unknown[]) {
    this.filtros.push((l) => valores.includes(l[col]))
    return this
  }
  order(col: string, opcoes?: { ascending?: boolean }) {
    this.ordem = { col, asc: opcoes?.ascending ?? true }
    return this
  }
  limit(n: number) {
    this.limite = n
    return this
  }
  maybeSingle() {
    this.umSo = true
    return this
  }

  then<A = Resultado, B = never>(
    ok?: ((r: Resultado) => A | PromiseLike<A>) | null,
    falha?: ((e: unknown) => B | PromiseLike<B>) | null,
  ): PromiseLike<A | B> {
    return new Promise<Resultado>((resolve) => setTimeout(() => resolve(this.executar()), 120)).then(ok, falha)
  }

  private executar(): Resultado {
    const banco = lerBanco()
    const linhas = banco[this.tabela]
    const passa = (l: Linha) => this.filtros.every((f) => f(l))

    if (this.operacao === 'insert') {
      const novos = (Array.isArray(this.dados) ? this.dados : [this.dados!]).map((d) => this.completar(d))
      if (this.tabela === 'convites' && novos.some((n) => [...banco.perfis, ...banco.convites].some((p) => p.email === n.email)))
        return { data: null, error: { message: 'Este e-mail já tem conta ou convite.' } }
      linhas.push(...novos)
      if (this.tabela === 'contatos') for (const c of novos) aposContato(banco, c)
      gravarBanco(banco)
      return { data: null, error: null }
    }
    if (this.operacao === 'update') {
      for (const l of linhas) if (passa(l)) Object.assign(l, this.dados)
      gravarBanco(banco)
      return { data: null, error: null }
    }
    if (this.operacao === 'delete') {
      const apagados = linhas.filter(passa).map((l) => l.id)
      banco[this.tabela] = linhas.filter((l) => !passa(l))
      if (this.tabela === 'visitantes') banco.contatos = banco.contatos.filter((c) => !apagados.includes(c.visitante_id))
      gravarBanco(banco)
      return { data: null, error: null }
    }

    let resultado = linhas.filter(passa)
    if (this.ordem) {
      const { col, asc } = this.ordem
      resultado = [...resultado].sort((a, b) => String(a[col] ?? '').localeCompare(String(b[col] ?? '')) * (asc ? 1 : -1))
    }
    if (this.limite != null) resultado = resultado.slice(0, this.limite)
    return { data: this.umSo ? resultado[0] ?? null : resultado, error: null }
  }

  private completar(d: Linha): Linha {
    const agora = new Date().toISOString()
    if (this.tabela === 'visitantes')
      return { id: novoId(), status: 'novo', responsavel_id: null, ultimo_contato_em: null, criado_em: agora, ...d }
    if (this.tabela === 'contatos') return { id: novoId(), criado_em: agora, ...d }
    return { criado_em: agora, ...d }
  }
}

// Mesmo comportamento do gatilho do banco real (apos_contato)
function aposContato(banco: Banco, c: Linha) {
  if (c.tipo === 'nota') return
  const v = banco.visitantes.find((x) => x.id === c.visitante_id)
  if (!v) return
  v.ultimo_contato_em = c.criado_em
  if (v.status === 'novo') v.status = 'contatado'
}

// ---------------------------------------------------------------------
// Login de mentira: qualquer forma de entrar abre a conta do pastor
// ---------------------------------------------------------------------
type Ouvinte = (evento: string, sessao: Session | null) => void
const ouvintes = new Set<Ouvinte>()

function sessaoDemo(): Session {
  return {
    access_token: 'demo',
    refresh_token: 'demo',
    token_type: 'bearer',
    expires_in: 3600 * 24,
    expires_at: Math.floor(Date.now() / 1000) + 3600 * 24,
    user: {
      id: ID_PASTOR_DEMO,
      email: 'pastor@exemplo.com',
      aud: 'authenticated',
      app_metadata: {},
      user_metadata: {},
      created_at: atras(60),
    },
  } as Session
}

function lerSessao(): Session | null {
  return localStorage.getItem(CHAVE_SESSAO) ? sessaoDemo() : null
}

function entrar() {
  localStorage.setItem(CHAVE_SESSAO, '1')
  const s = sessaoDemo()
  setTimeout(() => ouvintes.forEach((f) => f('SIGNED_IN', s)), 0)
  return { data: { session: s, user: s.user }, error: null }
}

export function criarClienteDemo(): SupabaseClient {
  const auth = {
    getSession: async () => ({ data: { session: lerSessao() }, error: null }),
    onAuthStateChange: (f: Ouvinte) => {
      ouvintes.add(f)
      return { data: { subscription: { unsubscribe: () => ouvintes.delete(f) } } }
    },
    signInWithPassword: async () => entrar(),
    signUp: async () => entrar(),
    signInWithOAuth: async () => entrar(),
    resetPasswordForEmail: async () => ({ data: {}, error: null }),
    updateUser: async () => ({ data: {}, error: null }),
    signOut: async () => {
      localStorage.removeItem(CHAVE_SESSAO)
      ouvintes.forEach((f) => f('SIGNED_OUT', null))
      return { error: null }
    },
  }
  const from = (tabela: keyof Banco) => ({
    select: () => new Consulta(tabela, 'select'),
    insert: (dados: Linha | Linha[]) => new Consulta(tabela, 'insert', dados),
    update: (dados: Linha) => new Consulta(tabela, 'update', dados),
    delete: () => new Consulta(tabela, 'delete'),
  })
  return { auth, from } as unknown as SupabaseClient
}
