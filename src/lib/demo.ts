// =====================================================================
// Modo demonstração: imita o Supabase dentro do próprio navegador,
// com dados fictícios guardados no localStorage. Nada sai do aparelho.
// Ligado/desligado em src/config.ts (MODO_DEMO).
// =====================================================================
import type { Session, SupabaseClient } from '@supabase/supabase-js'

type Linha = Record<string, unknown>
type Tabela = 'perfis' | 'visitantes' | 'contatos' | 'convites' | 'pessoas' | 'familias' | 'ministerios' | 'ministerio_membros'
type Banco = Record<Tabela, Linha[]>
type Resultado = { data: unknown; error: { message: string } | null }

const CHAVE_BANCO = 'recomecar-demo-banco-v3'
const CHAVE_SESSAO = 'recomecar-demo-sessao-v1'
const CHAVE_PERSONA = 'recomecar-demo-persona-v1'
export const ID_PASTOR_DEMO = 'demo-pastor'

/** Pessoas fictícias para ver o app pelos olhos de cada uma */
export const PERSONAS_DEMO = [
  { id: ID_PASTOR_DEMO, nome: 'Pastor (administrador)' },
  { id: 'demo-joana', nome: 'Joana (secretaria)' },
  { id: 'demo-ricardo', nome: 'Ricardo (líder do Louvor)' },
  { id: 'demo-lourdes', nome: 'Dona Lourdes (membro, 74 anos)' },
]

export function personaDemo(): string {
  const id = localStorage.getItem(CHAVE_PERSONA)
  return PERSONAS_DEMO.some((p) => p.id === id) ? id! : ID_PASTOR_DEMO
}

export function trocarPersonaDemo(id: string) {
  localStorage.setItem(CHAVE_PERSONA, id)
  localStorage.setItem(CHAVE_SESSAO, '1')
}

const DIA = 864e5
const atras = (dias: number, horas = 0) => new Date(Date.now() - dias * DIA - horas * 36e5).toISOString()
const novoId = () => (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2))

function dadosIniciais(): Banco {
  const perfis = [
    { id: ID_PASTOR_DEMO, nome: 'Pastor (demonstração)', email: 'pastor@exemplo.com', papel: 'admin', criado_em: atras(60) },
    { id: 'demo-joana', nome: 'Joana Ribeiro', email: 'joana@exemplo.com', papel: 'secretaria', criado_em: atras(50) },
    { id: 'demo-ana', nome: 'Ana Paula Souza', email: 'ana@exemplo.com', papel: 'acolhimento', criado_em: atras(40) },
    { id: 'demo-carlos', nome: 'Carlos Henrique', email: 'carlos@exemplo.com', papel: 'acolhimento', criado_em: atras(30) },
    { id: 'demo-ricardo', nome: 'Ricardo Alves', email: 'ricardo@exemplo.com', papel: 'membro', criado_em: atras(25) },
    { id: 'demo-lourdes', nome: 'Lourdes Mendes', email: 'lourdes@exemplo.com', papel: 'membro', criado_em: atras(20) },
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
  return { perfis, visitantes, contatos, convites, ...pessoasEMinisterios(porNome('Dona Cida')) }
}

/** Data de nascimento de quem faz `idade` anos daqui a `dias` dias */
function nasc(dias: number, idade: number): string {
  const d = new Date(Date.now() + dias * DIA)
  d.setFullYear(d.getFullYear() - idade)
  return d.toISOString().slice(0, 10)
}

const MINISTERIOS: [string, string, string, string[]][] = [
  ['🎵', 'Louvor e adoração', 'Conduz a igreja na adoração com música nos cultos.', ['Ministro(a) de louvor', 'Vocal', 'Violão', 'Guitarra', 'Baixo', 'Teclado', 'Bateria', 'Som']],
  ['🤝', 'Diaconia', 'Serve a igreja na organização dos cultos, da ceia e no cuidado prático.', ['Diácono', 'Diaconisa', 'Auxiliar']],
  ['🙏', 'Intercessão', 'Ora pela igreja, pelas famílias e pelos pedidos de oração.', ['Intercessor(a)']],
  ['🔥', 'Jovens', 'Encontros, discipulado e comunhão da juventude.', ['Coordenação', 'Auxiliar', 'Participante']],
  ['🧸', 'Ministério infantil', 'Ensina a Palavra às crianças durante os cultos.', ['Professor(a)', 'Auxiliar', 'Berçário']],
  ['🌍', 'Evangelismo e missões', 'Leva o evangelho ao bairro e apoia missões.', ['Evangelista', 'Apoio']],
  ['📷', 'Mídia e comunicação', 'Projeção, fotos, transmissão e redes sociais.', ['Projeção', 'Fotografia', 'Transmissão', 'Redes sociais']],
  ['🌷', 'Mulheres', 'Encontros, oração e cuidado entre as irmãs.', ['Coordenação', 'Participante']],
  ['👋', 'Recepção e acolhimento', 'Recebe quem chega e cuida dos visitantes.', ['Recepcionista', 'Acolhimento']],
  ['💞', 'Casais e famílias', 'Fortalece casamentos e famílias, com encontros e aconselhamento.', ['Casal conselheiro', 'Participante']],
  ['📖', 'Ensino / Escola bíblica', 'Classes da Escola bíblica e cursos da igreja.', ['Professor(a)', 'Auxiliar', 'Secretário(a) de classe']],
  ['🧺', 'Ação social', 'Doações, cestas básicas e apoio às famílias do bairro.', ['Coordenação', 'Voluntário(a)']],
  ['🏠', 'Visitação e cuidado pastoral', 'Visita e acompanha quem precisa de cuidado.', ['Visitador(a)']],
]

function pessoasEMinisterios(idDonaCida: unknown) {
  const ministerios = MINISTERIOS.map(([icone, nome, descricao, funcoes], i) => ({ id: `min-${i + 1}`, ordem: i + 1, icone, nome, descricao, funcoes }))
  const min = (nome: string) => ministerios.find((m) => m.nome === nome)!.id

  const familias: Linha[] = []
  const familia = (nome: string) => {
    const id = novoId()
    familias.push({ id, nome, criado_em: atras(90) })
    return id
  }
  const fPastor = familia('Família do Pastor')
  const fRibeiro = familia('Família Ribeiro')
  const fAlves = familia('Família Alves')
  const fMendes = familia('Família Mendes')
  const fSouza = familia('Família Souza')
  const fTeixeira = familia('Família Teixeira')

  const pessoas: Linha[] = []
  let tel = 10
  const pessoa = (nome: string, extra: Linha = {}) => {
    const id = novoId()
    pessoas.push({
      id,
      nome,
      whatsapp: `319000000${tel++}`,
      email: null,
      nascimento: null,
      bairro: 'Lajinha',
      situacao: 'membro',
      membro_desde: null,
      familia_id: null,
      parentesco: null,
      perfil_id: null,
      visitante_id: null,
      criado_em: atras(80),
      ...extra,
    })
    return id
  }
  const pastor = pessoa('Pastor (demonstração)', { perfil_id: ID_PASTOR_DEMO, email: 'pastor@exemplo.com', nascimento: nasc(40, 52), familia_id: fPastor, parentesco: 'responsavel', membro_desde: '2015-03-01' })
  const rute = pessoa('Rute (esposa do pastor)', { nascimento: nasc(120, 49), familia_id: fPastor, parentesco: 'conjuge' })
  const joana = pessoa('Joana Ribeiro', { perfil_id: 'demo-joana', email: 'joana@exemplo.com', nascimento: nasc(200, 45), familia_id: fRibeiro, parentesco: 'responsavel', membro_desde: '2017-08-12' })
  const paulo = pessoa('Paulo Ribeiro', { nascimento: nasc(3, 47), familia_id: fRibeiro, parentesco: 'conjuge' })
  pessoa('Lucas Ribeiro', { nascimento: nasc(60, 12), familia_id: fRibeiro, parentesco: 'filho', whatsapp: null })
  const ricardo = pessoa('Ricardo Alves', { perfil_id: 'demo-ricardo', email: 'ricardo@exemplo.com', nascimento: nasc(90, 34), familia_id: fAlves, parentesco: 'responsavel', bairro: 'Palmares', membro_desde: '2019-05-20' })
  const camila = pessoa('Camila Alves', { nascimento: nasc(150, 32), familia_id: fAlves, parentesco: 'conjuge', bairro: 'Palmares' })
  pessoa('Davi Alves', { nascimento: nasc(0, 8), familia_id: fAlves, parentesco: 'filho', whatsapp: null, bairro: 'Palmares' })
  const lourdes = pessoa('Lourdes Mendes', { perfil_id: 'demo-lourdes', email: 'lourdes@exemplo.com', nascimento: nasc(2, 74), familia_id: fMendes, parentesco: 'responsavel', membro_desde: '2015-03-01' })
  const sebastiao = pessoa('Sebastião Mendes', { nascimento: nasc(70, 78), familia_id: fMendes, parentesco: 'conjuge', membro_desde: '2015-03-01' })
  const ana = pessoa('Ana Paula Souza', { perfil_id: 'demo-ana', email: 'ana@exemplo.com', nascimento: nasc(25, 38), familia_id: fSouza, parentesco: 'responsavel' })
  pessoa('Marcelo Souza', { nascimento: nasc(250, 40), familia_id: fSouza, parentesco: 'conjuge', situacao: 'congregado' })
  const carlos = pessoa('Carlos Henrique', { perfil_id: 'demo-carlos', email: 'carlos@exemplo.com', nascimento: nasc(310, 29), bairro: 'Durval de Barros' })
  const jorge = pessoa('Jorge Teixeira', { nascimento: nasc(180, 55), familia_id: fTeixeira, parentesco: 'responsavel' })
  const marcia = pessoa('Márcia Teixeira', { nascimento: nasc(5, 53), familia_id: fTeixeira, parentesco: 'conjuge' })
  const antonio = pessoa('Antônio Carlos', { nascimento: nasc(14, 66) })
  const beatriz = pessoa('Beatriz Lima', { nascimento: nasc(100, 27) })
  const gustavo = pessoa('Gustavo Martins', { nascimento: nasc(220, 24), bairro: 'Ibirité Centro' })
  const raquel = pessoa('Raquel Nunes', { nascimento: nasc(45, 41) })
  const helena = pessoa('Helena Castro', { nascimento: nasc(270, 58) })
  const tiago = pessoa('Tiago Rocha', { nascimento: nasc(330, 36) })
  const patricia = pessoa('Patrícia Gomes', { nascimento: nasc(20, 44), bairro: 'Palmares' })
  const sergio = pessoa('Sérgio Dias', { nascimento: nasc(130, 61) })
  const vitoria = pessoa('Vitória Santos', { nascimento: nasc(6, 19), situacao: 'congregado' })
  const mateus = pessoa('Mateus Pereira', { nascimento: nasc(5, 22) })
  const debora = pessoa('Débora Cardoso', { nascimento: nasc(160, 30) })
  pessoa('Dona Cida', { nascimento: nasc(240, 69), situacao: 'congregado', visitante_id: idDonaCida, criado_em: atras(10) })

  const ministerio_membros: Linha[] = []
  const serve = (ministerio: string, pessoa_id: string, funcao: string | null, lider = false) =>
    ministerio_membros.push({ ministerio_id: min(ministerio), pessoa_id, funcao, lider, desde: atras(60) })
  serve('Louvor e adoração', ricardo, 'Ministro(a) de louvor', true)
  serve('Louvor e adoração', debora, 'Vocal')
  serve('Louvor e adoração', camila, 'Teclado')
  serve('Louvor e adoração', mateus, 'Bateria')
  serve('Louvor e adoração', vitoria, 'Vocal')
  serve('Diaconia', antonio, 'Diácono', true)
  serve('Diaconia', paulo, 'Diácono')
  serve('Diaconia', sebastiao, 'Diácono')
  serve('Intercessão', rute, 'Intercessor(a)', true)
  serve('Intercessão', lourdes, 'Intercessor(a)')
  serve('Intercessão', sebastiao, 'Intercessor(a)')
  serve('Jovens', ricardo, 'Coordenação', true)
  serve('Jovens', vitoria, 'Participante')
  serve('Jovens', mateus, 'Auxiliar')
  serve('Jovens', gustavo, 'Participante')
  serve('Ministério infantil', beatriz, 'Professor(a)', true)
  serve('Ministério infantil', camila, 'Auxiliar')
  serve('Evangelismo e missões', tiago, 'Evangelista', true)
  serve('Mídia e comunicação', gustavo, 'Transmissão', true)
  serve('Mídia e comunicação', mateus, 'Projeção')
  serve('Mulheres', raquel, 'Coordenação', true)
  serve('Mulheres', lourdes, 'Participante')
  serve('Recepção e acolhimento', ana, 'Acolhimento', true)
  serve('Recepção e acolhimento', carlos, 'Acolhimento')
  serve('Recepção e acolhimento', joana, 'Recepcionista')
  serve('Casais e famílias', jorge, 'Casal conselheiro', true)
  serve('Casais e famílias', marcia, 'Casal conselheiro', true)
  serve('Ensino / Escola bíblica', helena, 'Professor(a)', true)
  serve('Ensino / Escola bíblica', lourdes, 'Professor(a)')
  serve('Ação social', patricia, 'Coordenação', true)
  serve('Visitação e cuidado pastoral', sergio, 'Visitador(a)', true)
  serve('Visitação e cuidado pastoral', pastor, 'Visitador(a)', true)

  return { pessoas, familias, ministerios, ministerio_membros }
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

  private tabela: Tabela
  private operacao: 'select' | 'insert' | 'update' | 'delete'
  private dados?: Linha | Linha[]

  constructor(tabela: Tabela, operacao: 'select' | 'insert' | 'update' | 'delete', dados?: Linha | Linha[]) {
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
  neq(col: string, valor: unknown) {
    this.filtros.push((l) => l[col] !== valor)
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
      return { data: this.umSo ? novos[0] : novos, error: null }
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
      if (this.tabela === 'pessoas') banco.ministerio_membros = banco.ministerio_membros.filter((m) => !apagados.includes(m.pessoa_id))
      if (this.tabela === 'familias') for (const p of banco.pessoas) if (apagados.includes(p.familia_id)) Object.assign(p, { familia_id: null, parentesco: null })
      gravarBanco(banco)
      return { data: null, error: null }
    }

    let resultado = linhas.filter(passa)
    if (this.ordem) {
      const { col, asc } = this.ordem
      const comparar = (a: unknown, b: unknown) =>
        typeof a === 'number' && typeof b === 'number' ? a - b : String(a ?? '').localeCompare(String(b ?? ''), 'pt-BR')
      resultado = [...resultado].sort((a, b) => comparar(a[col], b[col]) * (asc ? 1 : -1))
    }
    if (this.limite != null) resultado = resultado.slice(0, this.limite)
    return { data: this.umSo ? resultado[0] ?? null : resultado, error: null }
  }

  private completar(d: Linha): Linha {
    const agora = new Date().toISOString()
    if (this.tabela === 'visitantes')
      return { id: novoId(), status: 'novo', responsavel_id: null, ultimo_contato_em: null, criado_em: agora, ...d }
    if (this.tabela === 'contatos') return { id: novoId(), criado_em: agora, ...d }
    if (this.tabela === 'pessoas')
      return { id: novoId(), whatsapp: null, email: null, nascimento: null, bairro: null, situacao: 'congregado', membro_desde: null, familia_id: null, parentesco: null, perfil_id: null, visitante_id: null, criado_em: agora, ...d }
    if (this.tabela === 'familias') return { id: novoId(), criado_em: agora, ...d }
    if (this.tabela === 'ministerio_membros') return { funcao: null, lider: false, desde: agora, ...d }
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
// Login de mentira: qualquer forma de entrar abre a conta escolhida em "ver como"
// ---------------------------------------------------------------------
type Ouvinte = (evento: string, sessao: Session | null) => void
const ouvintes = new Set<Ouvinte>()

function sessaoDemo(): Session {
  const id = personaDemo()
  const perfil = lerBanco().perfis.find((p) => p.id === id)
  return {
    access_token: 'demo',
    refresh_token: 'demo',
    token_type: 'bearer',
    expires_in: 3600 * 24,
    expires_at: Math.floor(Date.now() / 1000) + 3600 * 24,
    user: {
      id,
      email: String(perfil?.email ?? 'pastor@exemplo.com'),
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
  const from = (tabela: Tabela) => ({
    select: () => new Consulta(tabela, 'select'),
    insert: (dados: Linha | Linha[]) => new Consulta(tabela, 'insert', dados),
    update: (dados: Linha) => new Consulta(tabela, 'update', dados),
    delete: () => new Consulta(tabela, 'delete'),
  })
  const rpc = (nome: string) => ({
    then<A = Resultado, B = never>(
      ok?: ((r: Resultado) => A | PromiseLike<A>) | null,
      falha?: ((e: unknown) => B | PromiseLike<B>) | null,
    ): PromiseLike<A | B> {
      return new Promise<Resultado>((resolve) => setTimeout(() => resolve(executarRpc(nome)), 120)).then(ok, falha)
    },
  })
  return { auth, from, rpc } as unknown as SupabaseClient
}

// Mesmo comportamento das funções do banco real
function executarRpc(nome: string): Resultado {
  const banco = lerBanco()
  if (nome === 'meu_cadastro') {
    const id = personaDemo()
    const perfil = banco.perfis.find((p) => p.id === id)
    if (!perfil || !['admin', 'secretaria', 'acolhimento', 'membro'].includes(String(perfil.papel))) return { data: [], error: null }
    let p = banco.pessoas.find((x) => x.perfil_id === id)
    if (!p) {
      p = banco.pessoas.find((x) => !x.perfil_id && x.email && x.email === perfil.email)
      if (p) p.perfil_id = id
      else {
        p = { id: novoId(), nome: perfil.nome || 'Sem nome', email: perfil.email, perfil_id: id, situacao: 'membro', whatsapp: null, nascimento: null, bairro: null, membro_desde: null, familia_id: null, parentesco: null, visitante_id: null, criado_em: new Date().toISOString() }
        banco.pessoas.push(p)
      }
      gravarBanco(banco)
    }
    return { data: [p], error: null }
  }
  if (nome === 'lideres_ministerios') {
    const lideres = banco.ministerio_membros
      .filter((m) => m.lider)
      .map((m) => {
        const p = banco.pessoas.find((x) => x.id === m.pessoa_id)
        return { ministerio_id: m.ministerio_id, pessoa_id: m.pessoa_id, nome: p?.nome ?? '', whatsapp: p?.whatsapp ?? null }
      })
    return { data: lideres, error: null }
  }
  return { data: null, error: { message: `Função ${nome} não existe na demonstração.` } }
}
