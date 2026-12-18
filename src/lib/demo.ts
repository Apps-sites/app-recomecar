// =====================================================================
// Modo demonstração: imita o Supabase dentro do próprio navegador,
// com dados fictícios guardados no localStorage. Nada sai do aparelho.
// Ligado/desligado em src/config.ts (MODO_DEMO).
// =====================================================================
import type { Session, SupabaseClient } from '@supabase/supabase-js'

type Linha = Record<string, unknown>
type Tabela =
  | 'perfis' | 'visitantes' | 'contatos' | 'convites' | 'pessoas' | 'familias' | 'ministerios' | 'ministerio_membros'
  | 'escalas' | 'escala_integrantes' | 'comunicados' | 'comunicado_leituras' | 'eventos' | 'pedidos_equipe' | 'auditoria' | 'musicas'
  | 'pedidos_oracao' | 'oracoes'
type Banco = Record<Tabela, Linha[]>
type Resultado = { data: unknown; error: { message: string } | null }

const CHAVE_BANCO = 'recomecar-demo-banco-v12'
const CHAVE_SESSAO = 'recomecar-demo-sessao-v1'
const CHAVE_PERSONA = 'recomecar-demo-persona-v1'
export const ID_PASTOR_DEMO = 'demo-pastor'

/** Pessoas fictícias para ver o app pelos olhos de cada uma */
export const PERSONAS_DEMO = [
  { id: ID_PASTOR_DEMO, nome: 'Pastor (administrador)' },
  { id: 'demo-ricardo', nome: 'Ricardo (líder do Louvor)' },
  { id: 'demo-ana', nome: 'Ana (líder do Acolhimento)' },
  { id: 'demo-lourdes', nome: 'Dona Lourdes (membro, 74 anos)' },
  { id: 'demo-mateus', nome: 'Mateus (servo)' },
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
    { id: 'demo-joana', nome: 'Joana Ribeiro', email: 'joana@exemplo.com', papel: 'servo', criado_em: atras(50) },
    { id: 'demo-ana', nome: 'Ana Paula Souza', email: 'ana@exemplo.com', papel: 'servo', criado_em: atras(40) },
    { id: 'demo-carlos', nome: 'Carlos Henrique', email: 'carlos@exemplo.com', papel: 'servo', criado_em: atras(30) },
    { id: 'demo-ricardo', nome: 'Ricardo Alves', email: 'ricardo@exemplo.com', papel: 'servo', criado_em: atras(25) },
    { id: 'demo-lourdes', nome: 'Lourdes Mendes', email: 'lourdes@exemplo.com', papel: 'membro', criado_em: atras(20) },
    { id: 'demo-mateus', nome: 'Mateus Pereira', email: 'mateus@exemplo.com', papel: 'servo', telefone: '(31) 90000-0034', criado_em: atras(15) },
    { id: 'demo-marcos', nome: 'Marcos Vinícius', email: 'marcos@exemplo.com', papel: 'membro', telefone: '(31) 90000-0091', ministerios_solicitados: ['min-5', 'min-1'], criado_em: atras(1) },
    { id: 'demo-fernanda', nome: 'Fernanda Lopes', email: 'fernanda@exemplo.com', papel: 'membro', telefone: '(31) 90000-0092', ministerios_solicitados: ['min-4', 'min-6', 'min-7'], criado_em: atras(0, 3) },
  ].map((p) => ({ foto: null, telefone: null, ministerios_solicitados: [], ...p }))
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
  const convites = [{ email: 'gabriel@exemplo.com', papel: 'servo', nome: 'Gabriel Costa', criado_por: ID_PASTOR_DEMO, criado_em: atras(2) }]
  return { perfis, visitantes, contatos, convites, ...pessoasEMinisterios(porNome('Dona Cida')) }
}

/** Data de nascimento de quem faz `idade` anos daqui a `dias` dias */
function nasc(dias: number, idade: number): string {
  const d = new Date(Date.now() + dias * DIA)
  d.setFullYear(d.getFullYear() - idade)
  return d.toISOString().slice(0, 10)
}

const MINISTERIOS: [string, string, string, string[]][] = [
  ['🎵', 'Louvor', 'Conduz a igreja na adoração com música nos cultos.', ['Ministro(a) de louvor', 'Vocal', 'Violão', 'Guitarra', 'Baixo', 'Teclado', 'Bateria']],
  ['🤝', 'Diaconia', 'Serve a igreja na organização dos cultos, da ceia e no cuidado prático.', ['Diácono', 'Diaconisa', 'Auxiliar']],
  ['🔥', 'Jovens', 'Encontros, discipulado e comunhão da juventude.', ['Coordenação', 'Auxiliar', 'Participante']],
  ['🧸', 'Ministério infantil', 'Ensina a Palavra às crianças durante os cultos.', ['Professor(a)', 'Auxiliar', 'Berçário']],
  ['📷', 'Mídia', 'Gravação dos cultos.', ['Gravação']],
  ['🎚️', 'Sonoplastia', 'Cuida do som, do projetor e da luz dos cultos.', ['Som', 'Projetor', 'Luz']],
  ['👋', 'Acolhimento', 'Recebe quem chega e cuida dos visitantes.', ['Recepcionista', 'Acolhimento']],
]

function pessoasEMinisterios(idDonaCida: unknown) {
  const ministerios = MINISTERIOS.map(([icone, nome, descricao, funcoes], i) => ({ id: `min-${i + 1}`, ordem: i + 1, icone, nome, descricao, funcoes, cuida_visitantes: nome === 'Acolhimento', tem_musicas: nome === 'Louvor' }))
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
  pessoa('Pastor (demonstração)', { perfil_id: ID_PASTOR_DEMO, email: 'pastor@exemplo.com', nascimento: nasc(40, 52), familia_id: fPastor, parentesco: 'responsavel', membro_desde: '2015-03-01' })
  pessoa('Rute (esposa do pastor)', { nascimento: nasc(120, 49), familia_id: fPastor, parentesco: 'conjuge' })
  const joana = pessoa('Joana Ribeiro', { perfil_id: 'demo-joana', email: 'joana@exemplo.com', nascimento: nasc(200, 45), familia_id: fRibeiro, parentesco: 'responsavel', membro_desde: '2017-08-12' })
  const paulo = pessoa('Paulo Ribeiro', { nascimento: nasc(3, 47), familia_id: fRibeiro, parentesco: 'conjuge' })
  pessoa('Lucas Ribeiro', { nascimento: nasc(60, 12), familia_id: fRibeiro, parentesco: 'filho', whatsapp: null })
  const ricardo = pessoa('Ricardo Alves', { perfil_id: 'demo-ricardo', email: 'ricardo@exemplo.com', nascimento: nasc(90, 34), familia_id: fAlves, parentesco: 'responsavel', bairro: 'Palmares', membro_desde: '2019-05-20' })
  const camila = pessoa('Camila Alves', { nascimento: nasc(150, 32), familia_id: fAlves, parentesco: 'conjuge', bairro: 'Palmares' })
  pessoa('Davi Alves', { nascimento: nasc(0, 8), familia_id: fAlves, parentesco: 'filho', whatsapp: null, bairro: 'Palmares' })
  pessoa('Lourdes Mendes', { perfil_id: 'demo-lourdes', email: 'lourdes@exemplo.com', nascimento: nasc(2, 74), familia_id: fMendes, parentesco: 'responsavel', membro_desde: '2015-03-01' })
  const sebastiao = pessoa('Sebastião Mendes', { nascimento: nasc(70, 78), familia_id: fMendes, parentesco: 'conjuge', membro_desde: '2015-03-01' })
  const ana = pessoa('Ana Paula Souza', { perfil_id: 'demo-ana', email: 'ana@exemplo.com', nascimento: nasc(25, 38), familia_id: fSouza, parentesco: 'responsavel' })
  pessoa('Marcelo Souza', { nascimento: nasc(250, 40), familia_id: fSouza, parentesco: 'conjuge', situacao: 'membro' })
  const carlos = pessoa('Carlos Henrique', { perfil_id: 'demo-carlos', email: 'carlos@exemplo.com', nascimento: nasc(310, 29), bairro: 'Durval de Barros' })
  pessoa('Jorge Teixeira', { nascimento: nasc(180, 55), familia_id: fTeixeira, parentesco: 'responsavel' })
  pessoa('Márcia Teixeira', { nascimento: nasc(5, 53), familia_id: fTeixeira, parentesco: 'conjuge' })
  const antonio = pessoa('Antônio Carlos', { nascimento: nasc(14, 66) })
  const beatriz = pessoa('Beatriz Lima', { nascimento: nasc(100, 27) })
  const gustavo = pessoa('Gustavo Martins', { nascimento: nasc(220, 24), bairro: 'Ibirité Centro' })
  pessoa('Raquel Nunes', { nascimento: nasc(45, 41) })
  pessoa('Helena Castro', { nascimento: nasc(270, 58) })
  const tiago = pessoa('Tiago Rocha', { nascimento: nasc(330, 36) })
  pessoa('Patrícia Gomes', { nascimento: nasc(20, 44), bairro: 'Palmares' })
  const sergio = pessoa('Sérgio Dias', { nascimento: nasc(130, 61) })
  const vitoria = pessoa('Vitória Santos', { nascimento: nasc(6, 19), situacao: 'servo' })
  const mateus = pessoa('Mateus Pereira', { perfil_id: 'demo-mateus', email: 'mateus@exemplo.com', nascimento: nasc(5, 22) })
  const debora = pessoa('Débora Cardoso', { nascimento: nasc(160, 30) })
  pessoa('Dona Cida', { nascimento: nasc(240, 69), situacao: 'membro', visitante_id: idDonaCida, criado_em: atras(10) })

  const ministerio_membros: Linha[] = []
  const serve = (ministerio: string, pessoa_id: string, funcao: string | null, lider = false) =>
    ministerio_membros.push({ ministerio_id: min(ministerio), pessoa_id, funcao, lider, desde: atras(60) })
  serve('Louvor', ricardo, 'Ministro(a) de louvor', true)
  serve('Louvor', debora, 'Vocal')
  serve('Louvor', camila, 'Teclado')
  serve('Louvor', mateus, 'Bateria')
  serve('Louvor', vitoria, 'Vocal')
  serve('Diaconia', antonio, 'Diácono', true)
  serve('Diaconia', paulo, 'Diácono')
  serve('Diaconia', sebastiao, 'Diácono')
  serve('Jovens', ricardo, 'Coordenação', true)
  serve('Jovens', vitoria, 'Participante')
  serve('Jovens', mateus, 'Auxiliar')
  serve('Jovens', gustavo, 'Participante')
  serve('Ministério infantil', beatriz, 'Professor(a)', true)
  serve('Ministério infantil', camila, 'Auxiliar')
  serve('Mídia', gustavo, 'Gravação', true)
  serve('Mídia', mateus, 'Gravação')
  serve('Sonoplastia', tiago, 'Som', true)
  serve('Sonoplastia', sergio, 'Projetor')
  serve('Acolhimento', ana, 'Acolhimento', true)
  serve('Acolhimento', carlos, 'Acolhimento')
  serve('Acolhimento', joana, 'Recepcionista')

  // ----- Área da equipe: escalas, comunicados, agenda, pedidos, registro -----
  const escalas: Linha[] = []
  const escala_integrantes: Linha[] = []
  const escala = (ministerio: string, titulo: string, data: string, hora: string, integrantes: [string, string, string?, string?, boolean?][], obs: string | null = null, local = 'Templo') => {
    const id = novoId()
    escalas.push({ id, ministerio_id: min(ministerio), titulo, data, hora, local, observacoes: obs, criado_por: ID_PASTOR_DEMO, criado_em: atras(6), atualizado_em: atras(6) })
    for (const [pessoa_id, funcao, status = 'pendente', motivo, alterada = false] of integrantes)
      escala_integrantes.push({ escala_id: id, pessoa_id, funcao, status, motivo: motivo ?? null, respondido_em: status === 'pendente' ? null : atras(1), alterada })
    return id
  }
  const domingo = diaDaSemana(0)
  const quarta = diaDaSemana(3)
  const sabado = diaDaSemana(6)
  escala('Louvor', 'Culto da noite', domingo, '19:00:00', [[ricardo, 'Ministro(a) de louvor', 'confirmado'], [debora, 'Vocal', 'confirmado'], [camila, 'Teclado', 'confirmado'], [mateus, 'Bateria'], [vitoria, 'Vocal', 'indisponivel', 'Vou viajar com a família']], 'Chegar 1 hora antes para a passagem de som.')
  escala('Louvor', 'Culto de quarta', quarta, '19:30:00', [[debora, 'Vocal', 'confirmado'], [camila, 'Teclado']])
  escala('Mídia', 'Culto da noite', domingo, '19:00:00', [[gustavo, 'Gravação', 'confirmado'], [mateus, 'Gravação', 'pendente', undefined, true]], 'Conferir o cartão de memória da câmera antes do culto.')
  escala('Jovens', 'Culto da manhã', domingo, '09:00:00', [[ricardo, 'Coordenação', 'confirmado'], [mateus, 'Auxiliar', 'confirmado'], [gustavo, 'Participante']])
  escala('Diaconia', 'Culto da noite', domingo, '19:00:00', [[antonio, 'Diácono', 'confirmado'], [paulo, 'Diácono', 'confirmado'], [sebastiao, 'Diácono', 'indisponivel', 'Consulta médica']], 'Domingo de Santa Ceia.')
  escala('Sonoplastia', 'Culto da noite', domingo, '19:00:00', [[tiago, 'Som', 'confirmado'], [sergio, 'Projetor']], 'Testar os microfones sem fio e o projetor antes do culto.')
  escala('Acolhimento', 'Culto da noite', domingo, '19:00:00', [[ana, 'Acolhimento', 'confirmado'], [carlos, 'Acolhimento'], [joana, 'Recepcionista', 'confirmado']])
  escala('Louvor', 'Culto da noite', diaDaSemana(0, -7), '19:00:00', [[ricardo, 'Ministro(a) de louvor', 'confirmado'], [debora, 'Vocal', 'confirmado'], [mateus, 'Bateria', 'confirmado'], [vitoria, 'Vocal', 'confirmado']])
  escala('Diaconia', 'Culto da noite', diaDaSemana(0, -7), '19:00:00', [[antonio, 'Diácono', 'confirmado'], [paulo, 'Diácono', 'indisponivel', 'Trabalho']])

  const comunicados: Linha[] = []
  const comunicado = (titulo: string, texto: string, publico: string, ministerio: string | null, autor_id: string, autor_nome: string, dias: number, urgente = false) =>
    comunicados.push({ id: novoId(), titulo, texto, publico, ministerio_id: ministerio ? min(ministerio) : null, urgente, autor_id, autor_nome, criado_em: atras(dias, 2) })
  comunicado('Santa Ceia neste domingo', 'Neste domingo teremos a Santa Ceia. Diáconos, cheguem às 17h para a preparação. Toda a equipe: venham de coração preparado.', 'geral', null, ID_PASTOR_DEMO, 'Pastor (demonstração)', 0, true)
  comunicado('Reunião geral de servos', 'No próximo sábado, às 9h, teremos a reunião geral de servos com café da manhã. Contamos com todos!', 'geral', null, ID_PASTOR_DEMO, 'Pastor (demonstração)', 2)
  comunicado('Ensaio no sábado', 'Ensaio às 15h no templo. Vamos passar as músicas novas da Ceia.', 'ministerio', 'Louvor', 'demo-ricardo', 'Ricardo Alves', 1)
  comunicado('Câmera nova', 'A câmera nova já está instalada. Quem estiver na gravação, chegue 30 minutos antes para testar.', 'ministerio', 'Mídia', 'demo-joana', 'Joana Ribeiro', 3)
  comunicado('Reunião de líderes', 'Líderes: reunião na quinta-feira, às 20h, para o planejamento do próximo trimestre.', 'lideres', null, ID_PASTOR_DEMO, 'Pastor (demonstração)', 4)
  comunicado('Escala da Ceia', 'A escala da Ceia já está no app. Confiram as suas datas.', 'ministerio', 'Diaconia', 'demo-joana', 'Joana Ribeiro', 5)

  const eventos: Linha[] = []
  const evento = (titulo: string, data: string, hora: string | null, local: string | null, ministerio: string | null, descricao: string | null = null) =>
    eventos.push({ id: novoId(), titulo, descricao, data, hora, local, ministerio_id: ministerio ? min(ministerio) : null, criado_por: ID_PASTOR_DEMO, criado_em: atras(10) })
  evento('Reunião geral de servos', sabado, '09:00:00', 'Templo', null, 'Café da manhã e alinhamento do semestre.')
  evento('Ensaio do louvor', sabado, '15:00:00', 'Templo', 'Louvor')
  evento('Santa Ceia', domingo, '18:00:00', 'Templo', null)
  evento('Retiro de jovens', diaDaSemana(5, 14), '19:00:00', 'Sítio Esperança', 'Jovens', 'Saída sexta à noite, volta domingo.')
  evento('Treinamento da recepção', diaDaSemana(2, 7), '19:30:00', 'Sala 2', 'Acolhimento')
  evento('Culto de ação de graças', diaDaSemana(0, 21), '18:00:00', 'Templo', null)

  const pedidos_equipe: Linha[] = [
    { id: novoId(), ministerio_id: min('Louvor'), tipo: 'incluir', pessoa_id: null, texto: 'O irmão Gabriel toca violão e quer servir no louvor. Podem incluir?', status: 'aberto', resposta: null, autor_id: 'demo-ricardo', criado_em: atras(1, 4), resolvido_em: null },
  ]
  const auditoria: Linha[] = [
    { id: 3, quando: atras(2), autor_id: ID_PASTOR_DEMO, autor_nome: 'Pastor (demonstração)', tabela: 'comunicados', acao: 'insert', registro: null, detalhes: { depois: { titulo: 'Reunião geral de servos' } } },
    { id: 2, quando: atras(15), autor_id: ID_PASTOR_DEMO, autor_nome: 'Pastor (demonstração)', tabela: 'perfis', acao: 'update', registro: 'demo-mateus', detalhes: { antes: { nome: 'Mateus Pereira', papel: 'pendente' }, depois: { nome: 'Mateus Pereira', papel: 'servo' } } },
    { id: 1, quando: atras(30), autor_id: 'demo-joana', autor_nome: 'Joana Ribeiro', tabela: 'ministerio_membros', acao: 'insert', registro: null, detalhes: { depois: { funcao: 'Bateria' } } },
  ]

  const musicas: Linha[] = (
    [
      ['Grande é o Senhor', 'Adhemar de Campos', 'rapida', 'G'],
      ['Ressuscita-me', 'Aline Barros', 'lenta', 'D'],
      ['Faz chover', 'Fernandinho', 'rapida', 'A'],
      ['Lugar secreto', 'Gabriela Rocha', 'lenta', null],
      ['Deus de promessas', 'Davi Sacer', 'lenta', 'E'],
      ['Aclame ao Senhor', 'Diante do Trono', 'rapida', 'C'],
    ] as [string, string, string, string | null][]
  ).map(([nome, artista, ritmo, tom], i) => ({ id: novoId(), ministerio_id: min('Louvor'), nome, artista, ritmo, tom, criado_por: 'demo-ricardo', criado_em: atras(20 - i) }))

  const pedidos_oracao: Linha[] = [
    { id: 'or-1', autor: 'demo-lourdes', nome: 'Lourdes Mendes', contato: null, anonimo: false, texto: 'Pela saúde do meu marido, que vai fazer uma cirurgia no joelho na semana que vem.', para: 'igreja', respondido: false, testemunho: null, oculto: false, criado_em: atras(1, 3) },
    { id: 'or-2', autor: 'demo-mateus', nome: 'Mateus Pereira', contato: null, anonimo: false, texto: 'Pela minha prova do Enem e pela direção de Deus na escolha do curso.', para: 'igreja', respondido: true, testemunho: 'Passei! Muito obrigado a todos que oraram. Deus é fiel! 🙌', oculto: false, criado_em: atras(12) },
    { id: 'or-3', autor: 'demo-ana', nome: 'Ana Paula Souza', contato: null, anonimo: true, texto: 'Pela restauração de uma família muito querida.', para: 'igreja', respondido: false, testemunho: null, oculto: false, criado_em: atras(3) },
    { id: 'or-4', autor: null, nome: 'Cláudia (visitante)', contato: '31988887777', anonimo: false, texto: 'Estou passando por um momento difícil no trabalho e gostaria de conversar com o pastor.', para: 'pastor', respondido: false, testemunho: null, oculto: false, criado_em: atras(0, 5) },
  ]
  const oracoes: Linha[] = [
    ...['demo-ricardo', 'demo-ana', 'demo-mateus'].map((perfil_id) => ({ pedido_id: 'or-1', perfil_id, criado_em: atras(1) })),
    ...['demo-ricardo', 'demo-lourdes', 'demo-ana', ID_PASTOR_DEMO].map((perfil_id) => ({ pedido_id: 'or-2', perfil_id, criado_em: atras(10) })),
    { pedido_id: 'or-3', perfil_id: 'demo-lourdes', criado_em: atras(2) },
  ]

  return { pessoas, familias, ministerios, ministerio_membros, escalas, escala_integrantes, comunicados, comunicado_leituras: [], eventos, pedidos_equipe, auditoria, musicas, pedidos_oracao, oracoes }
}

/** Próximo dia da semana (0 = domingo) a partir de hoje, mais `extra` dias, em AAAA-MM-DD */
function diaDaSemana(dia: number, extra = 0): string {
  const d = new Date()
  d.setDate(d.getDate() + ((dia - d.getDay() + 7) % 7) + extra)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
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
  private ignorarRepetidos = false

  constructor(tabela: Tabela, operacao: 'select' | 'insert' | 'update' | 'delete', dados?: Linha | Linha[], ignorarRepetidos = false) {
    this.tabela = tabela
    this.operacao = operacao
    this.dados = dados
    this.ignorarRepetidos = ignorarRepetidos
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
  gte(col: string, valor: unknown) {
    this.filtros.push((l) => String(l[col] ?? '') >= String(valor))
    return this
  }
  lte(col: string, valor: unknown) {
    this.filtros.push((l) => String(l[col] ?? '') <= String(valor))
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
    for (const t of Object.keys(dadosVazios) as Tabela[]) banco[t] ??= []
    const linhas = banco[this.tabela]
    const passa = (l: Linha) => this.filtros.every((f) => f(l))

    if (this.operacao === 'insert') {
      let novos = (Array.isArray(this.dados) ? this.dados : [this.dados!]).map((d) => this.completar(d, banco))
      if (this.tabela === 'convites' && novos.some((n) => [...banco.perfis, ...banco.convites].some((p) => p.email === n.email)))
        return { data: null, error: { message: 'Este e-mail já tem conta ou convite.' } }
      if (this.tabela === 'escala_integrantes') {
        for (const n of novos) {
          const e = banco.escalas.find((x) => x.id === n.escala_id)
          if (!banco.ministerio_membros.some((m) => m.pessoa_id === n.pessoa_id && m.ministerio_id === e?.ministerio_id))
            return { data: null, error: { message: 'Esta pessoa não serve neste ministério.' } }
        }
      }
      const chave = CHAVES[this.tabela]
      if (chave) {
        const igual = (a: Linha, b: Linha) => chave.every((k) => a[k] === b[k])
        const repetido = novos.some((n) => linhas.some((l) => igual(l, n)))
        if (repetido && !this.ignorarRepetidos) return { data: null, error: { message: 'Já cadastrado.' } }
        novos = novos.filter((n) => !linhas.some((l) => igual(l, n)))
      }
      linhas.push(...novos)
      if (this.tabela === 'contatos') for (const c of novos) aposContato(banco, c)
      if (this.tabela === 'ministerio_membros') for (const n of novos) papelPeloMinisterio(banco, n.pessoa_id)
      if (this.tabela === 'pessoas') for (const n of novos) conviteDoCadastro(banco, n)
      for (const n of novos) auditarDemo(banco, this.tabela, 'insert', null, n)
      gravarBanco(banco)
      return { data: this.umSo ? novos[0] : novos, error: null }
    }
    if (this.operacao === 'update') {
      for (const l of linhas)
        if (passa(l)) {
          const antes = { ...l }
          Object.assign(l, this.dados)
          if (this.tabela === 'escalas') {
            l.atualizado_em = new Date().toISOString()
            if (antes.data !== l.data || antes.hora !== l.hora || antes.local !== l.local)
              for (const i of banco.escala_integrantes)
                if (i.escala_id === l.id) Object.assign(i, { status: 'pendente', motivo: null, respondido_em: null, alterada: true })
          }
          if (this.tabela === 'escala_integrantes' && (antes.status !== l.status || antes.motivo !== l.motivo)) {
            l.respondido_em = new Date().toISOString()
            l.alterada = false
            if (l.status !== 'indisponivel') l.motivo = null
          }
          if (this.tabela === 'comunicados') l.autor_nome = antes.autor_nome
          auditarDemo(banco, this.tabela, 'update', antes, l)
        }
      gravarBanco(banco)
      return { data: null, error: null }
    }
    if (this.operacao === 'delete') {
      const removidas = linhas.filter(passa)
      const apagados = removidas.map((l) => l.id)
      for (const l of removidas) auditarDemo(banco, this.tabela, 'delete', l, null)
      banco[this.tabela] = linhas.filter((l) => !passa(l))
      if (this.tabela === 'ministerio_membros') for (const l of removidas) papelPeloMinisterio(banco, l.pessoa_id)
      if (this.tabela === 'escalas') banco.escala_integrantes = banco.escala_integrantes.filter((i) => !apagados.includes(i.escala_id))
      if (this.tabela === 'comunicados') banco.comunicado_leituras = banco.comunicado_leituras.filter((i) => !apagados.includes(i.comunicado_id))
      if (this.tabela === 'ministerios') {
        banco.ministerio_membros = banco.ministerio_membros.filter((m) => !apagados.includes(m.ministerio_id))
        const escalasFora = banco.escalas.filter((e) => apagados.includes(e.ministerio_id)).map((e) => e.id)
        banco.escalas = banco.escalas.filter((e) => !apagados.includes(e.ministerio_id))
        banco.escala_integrantes = banco.escala_integrantes.filter((i) => !escalasFora.includes(i.escala_id))
        banco.comunicados = banco.comunicados.filter((c) => !apagados.includes(c.ministerio_id))
        banco.eventos = banco.eventos.filter((c) => !apagados.includes(c.ministerio_id))
        banco.pedidos_equipe = banco.pedidos_equipe.filter((c) => !apagados.includes(c.ministerio_id))
      }
      if (this.tabela === 'pessoas') banco.escala_integrantes = banco.escala_integrantes.filter((m) => !apagados.includes(m.pessoa_id))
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

  private completar(d: Linha, banco: Banco): Linha {
    const agora = new Date().toISOString()
    const eu = personaDemo()
    if (this.tabela === 'escalas')
      return { id: novoId(), titulo: 'Culto', local: 'Templo', observacoes: null, criado_por: eu, criado_em: agora, atualizado_em: agora, ...d }
    if (this.tabela === 'escala_integrantes') return { funcao: null, status: 'pendente', motivo: null, respondido_em: null, alterada: false, ...d }
    if (this.tabela === 'comunicados')
      return { id: novoId(), publico: 'geral', ministerio_id: null, urgente: false, ...d, autor_id: eu, autor_nome: nomeDemo(banco, eu), criado_em: agora }
    if (this.tabela === 'comunicado_leituras') return { perfil_id: eu, lido_em: agora, ...d }
    if (this.tabela === 'eventos') return { id: novoId(), descricao: null, hora: null, local: null, ministerio_id: null, criado_por: eu, criado_em: agora, ...d }
    if (this.tabela === 'pedidos_equipe')
      return { id: novoId(), pessoa_id: null, status: 'aberto', resposta: null, autor_id: eu, criado_em: agora, resolvido_em: null, ...d }
    if (this.tabela === 'ministerios') return { id: novoId(), descricao: null, icone: null, funcoes: [], ordem: 99, ...d }
    if (this.tabela === 'visitantes')
      return { id: novoId(), status: 'novo', responsavel_id: null, ultimo_contato_em: null, criado_em: agora, ...d }
    if (this.tabela === 'contatos') return { id: novoId(), criado_em: agora, ...d }
    if (this.tabela === 'pessoas')
      return { id: novoId(), whatsapp: null, email: null, nascimento: null, bairro: null, situacao: 'membro', membro_desde: null, familia_id: null, parentesco: null, perfil_id: null, visitante_id: null, criado_em: agora, ...d }
    if (this.tabela === 'familias') return { id: novoId(), criado_em: agora, ...d }
    if (this.tabela === 'musicas') return { id: novoId(), artista: null, tom: null, criado_por: eu, criado_em: agora, ...d }
    if (this.tabela === 'ministerio_membros') return { funcao: null, lider: false, desde: agora, ...d }
    return { criado_em: agora, ...d }
  }
}

const dadosVazios: Record<Tabela, true> = {
  perfis: true, visitantes: true, contatos: true, convites: true, pessoas: true, familias: true, ministerios: true,
  ministerio_membros: true, escalas: true, escala_integrantes: true, comunicados: true, comunicado_leituras: true,
  eventos: true, pedidos_equipe: true, auditoria: true, musicas: true, pedidos_oracao: true, oracoes: true,
}

/** Chaves primárias compostas (para recusar repetidos, como o banco real) */
const CHAVES: Partial<Record<Tabela, string[]>> = {
  ministerio_membros: ['ministerio_id', 'pessoa_id'],
  escala_integrantes: ['escala_id', 'pessoa_id'],
  comunicado_leituras: ['comunicado_id', 'perfil_id'],
}

function nomeDemo(banco: Banco, perfilId: string): string {
  const pessoa = banco.pessoas.find((p) => p.perfil_id === perfilId)
  const perfil = banco.perfis.find((p) => p.id === perfilId)
  return String(pessoa?.nome ?? perfil?.nome ?? perfil?.email ?? '')
}

// Mesmo comportamento do registro de alterações do banco real
const AUDITADAS: Tabela[] = ['ministerios', 'ministerio_membros', 'escalas', 'comunicados', 'eventos', 'convites', 'pedidos_equipe']
function auditarDemo(banco: Banco, tabela: Tabela, acao: string, antes: Linha | null, depois: Linha | null, forcar = false) {
  const apagar = acao === 'delete' && ['pessoas', 'familias', 'visitantes', 'perfis'].includes(tabela)
  const papel = tabela === 'perfis' && acao === 'update' && antes?.papel !== depois?.papel
  if (!forcar && !AUDITADAS.includes(tabela) && !apagar && !papel) return
  const tirarFoto = (l: Linha | null) => {
    if (!l) return undefined
    const { foto: _foto, ...resto } = l
    void _foto
    return resto
  }
  const v = depois ?? antes ?? {}
  const id = Math.max(0, ...banco.auditoria.map((a) => Number(a.id))) + 1
  banco.auditoria.push({
    id,
    quando: new Date().toISOString(),
    autor_id: personaDemo(),
    autor_nome: nomeDemo(banco, personaDemo()),
    tabela,
    acao,
    registro: String(v.id ?? v.email ?? [v.ministerio_id, v.escala_id, v.pessoa_id].filter(Boolean).join(':')),
    detalhes: { antes: tirarFoto(antes), depois: tirarFoto(depois) },
  })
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

/** Como o gatilho do banco: entrar num ministério vira servo; sair de todos, membro */
function papelPeloMinisterio(banco: Banco, pessoaId: unknown) {
  const pessoa = banco.pessoas.find((x) => x.id === pessoaId)
  const perfil = banco.perfis.find((x) => x.id === pessoa?.perfil_id)
  if (!pessoa || !perfil) return
  const serve = banco.ministerio_membros.some((v) => v.pessoa_id === pessoa.id)
  if (serve && ['membro', 'pendente'].includes(String(perfil.papel))) perfil.papel = 'servo'
  if (!serve && perfil.papel === 'servo') perfil.papel = 'membro'
}

/** Como o gatilho do banco: cadastro com e-mail vira convite para entrar no app */
function conviteDoCadastro(banco: Banco, p: Linha) {
  const email = p.email ? String(p.email).toLowerCase() : ''
  if (!email || p.perfil_id || p.situacao === 'visitante') return
  if (banco.perfis.some((x) => x.email === email) || banco.convites.some((x) => x.email === email)) return
  banco.convites.push({ email, papel: 'membro', nome: p.nome, criado_por: null, criado_em: new Date().toISOString() })
}

export function criarClienteDemo(): SupabaseClient {
  const auth = {
    getSession: async () => ({ data: { session: lerSessao() }, error: null }),
    onAuthStateChange: (f: Ouvinte) => {
      ouvintes.add(f)
      return { data: { subscription: { unsubscribe: () => ouvintes.delete(f) } } }
    },
    signInWithPassword: async () => entrar(),
    signUp: async (dados: { email: string; options?: { data?: Linha } }) => {
      // Criar conta: pede a confirmação do e-mail (não entra).
      const meta = dados.options?.data ?? {}
      const banco = lerBanco()
      const email = String(dados.email).trim().toLowerCase()
      if (banco.perfis.some((p) => p.email === email)) return { data: { user: null, session: null }, error: { message: 'User already registered' } }
      // Sem convite: conta de membro. Com convite: o tipo que o administrador ou o líder escolheu.
      const convite = banco.convites.find((c) => c.email === email)
      const id = novoId()
      const pessoa = convite ? banco.pessoas.find((x) => x.email === email && !x.perfil_id) : undefined
      const serve = !!pessoa && banco.ministerio_membros.some((v) => v.pessoa_id === pessoa.id)
      const papel = !convite ? 'membro' : convite.papel === 'membro' && serve ? 'servo' : convite.papel
      banco.perfis.push({ id, nome: String(meta.nome || convite?.nome || ''), email, papel, telefone: null, foto: null, ministerios_solicitados: [], criado_em: new Date().toISOString() })
      if (pessoa) pessoa.perfil_id = id
      banco.convites = banco.convites.filter((c) => c.email !== email)
      gravarBanco(banco)
      return { data: { user: { id, email }, session: null }, error: null }
    },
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
    upsert: (dados: Linha | Linha[], opcoes?: { ignoreDuplicates?: boolean }) => new Consulta(tabela, 'insert', dados, opcoes?.ignoreDuplicates ?? false),
    insert: (dados: Linha | Linha[]) => new Consulta(tabela, 'insert', dados),
    update: (dados: Linha) => new Consulta(tabela, 'update', dados),
    delete: () => new Consulta(tabela, 'delete'),
  })
  const rpc = (nome: string, args?: Linha) => ({
    then<A = Resultado, B = never>(
      ok?: ((r: Resultado) => A | PromiseLike<A>) | null,
      falha?: ((e: unknown) => B | PromiseLike<B>) | null,
    ): PromiseLike<A | B> {
      return new Promise<Resultado>((resolve) => setTimeout(() => resolve(executarRpc(nome, args ?? {})), 120)).then(ok, falha)
    },
  })
  return { auth, from, rpc } as unknown as SupabaseClient
}

// Mesmo comportamento das funções do banco real
function executarRpc(nome: string, args: Linha): Resultado {
  const banco = lerBanco()
  for (const t of Object.keys(dadosVazios) as Tabela[]) banco[t] ??= []
  const eu = personaDemo()
  const euPerfil = banco.perfis.find((p) => p.id === eu)
  if (nome.endsWith('oracao') || nome === 'orar_por' || nome === 'mural_oracao') return rpcOracao(banco, nome, args, euPerfil)
  if (nome === 'definir_minha_foto') {
    if (euPerfil) euPerfil.foto = args.p_foto ?? null
    gravarBanco(banco)
    return { data: null, error: null }
  }
  if (nome === 'atualizar_meu_perfil') {
    const nomeNovo = String(args.p_nome ?? '').trim()
    if (nomeNovo.length < 2) return { data: null, error: { message: 'Digite o seu nome.' } }
    if (euPerfil) Object.assign(euPerfil, { nome: nomeNovo, telefone: args.p_telefone || null })
    const p = banco.pessoas.find((x) => x.perfil_id === eu)
    const digitos = String(args.p_telefone ?? '').replace(/\D/g, '')
    if (p) Object.assign(p, { nome: nomeNovo, whatsapp: digitos || p.whatsapp })
    gravarBanco(banco)
    return { data: null, error: null }
  }
  if (nome === 'definir_acesso') {
    if (euPerfil?.papel !== 'admin') return { data: null, error: { message: 'Somente o administrador pode aprovar e definir acessos.' } }
    const alvo = banco.perfis.find((p) => p.id === args.p_perfil)
    if (!alvo) return { data: null, error: { message: 'Conta não encontrada.' } }
    if (alvo.id === eu && args.p_papel !== 'admin') return { data: null, error: { message: 'Você não pode tirar o seu próprio acesso de administrador.' } }
    const antes = { ...alvo }
    alvo.papel = args.p_papel
    auditarDemo(banco, 'perfis', 'update', antes, alvo)
    if (args.p_papel !== 'recusado') {
      let p = banco.pessoas.find((x) => x.perfil_id === alvo.id) ?? banco.pessoas.find((x) => !x.perfil_id && x.email && x.email === alvo.email)
      if (!p) {
        p = { id: novoId(), nome: alvo.nome || String(alvo.email).split('@')[0], email: alvo.email, whatsapp: String(alvo.telefone ?? '').replace(/\D/g, '') || null, perfil_id: alvo.id, situacao: 'membro', nascimento: null, bairro: null, membro_desde: null, familia_id: null, parentesco: null, visitante_id: null, criado_em: new Date().toISOString() }
        banco.pessoas.push(p)
      }
      p.perfil_id = alvo.id
      const ehMembro = args.p_papel === 'membro'
      const lider = ehMembro ? [] : ((args.p_lider_de as string[] | null) ?? [])
      const mins = ehMembro ? [] : [...new Set([...((args.p_ministerios as string[] | null) ?? []), ...lider])]
      const pid = p.id
      const fora = banco.ministerio_membros.filter((m) => m.pessoa_id === pid && !mins.includes(String(m.ministerio_id)))
      for (const f of fora) auditarDemo(banco, 'ministerio_membros', 'delete', f, null)
      banco.ministerio_membros = banco.ministerio_membros.filter((m) => !(m.pessoa_id === pid && !mins.includes(String(m.ministerio_id))))
      for (const m of mins) {
        const v = banco.ministerio_membros.find((x) => x.pessoa_id === pid && x.ministerio_id === m)
        if (v) v.lider = lider.includes(m)
        else {
          const novo = { ministerio_id: m, pessoa_id: pid, funcao: null, lider: lider.includes(m), desde: new Date().toISOString() }
          banco.ministerio_membros.push(novo)
          auditarDemo(banco, 'ministerio_membros', 'insert', null, novo)
        }
      }
      alvo.ministerios_solicitados = []
    }
    gravarBanco(banco)
    return { data: null, error: null }
  }
  if (nome === 'equipe_visitantes') {
    const minha = (id: unknown) => banco.pessoas.find((x) => x.perfil_id === id)
    const cuidaIds = banco.ministerios.filter((m) => m.cuida_visitantes).map((m) => m.id)
    const cuida = (pf: Linha) => pf.papel === 'admin' || banco.ministerio_membros.some((v) => v.pessoa_id === minha(pf.id)?.id && cuidaIds.includes(v.ministerio_id))
    const euCuido = !!euPerfil && cuida(euPerfil)
    if (!euCuido) return { data: [], error: null }
    const linhas = banco.perfis
      .filter((pf) => ['admin', 'servo'].includes(String(pf.papel)))
      .map((pf) => ({ id: pf.id, nome: pf.nome || 'Sem nome', cuida: cuida(pf) }))
      .sort((x, y) => String(x.nome).localeCompare(String(y.nome), 'pt-BR'))
    return { data: linhas, error: null }
  }
  if (nome === 'integrantes_visiveis') {
    const minha = banco.pessoas.find((x) => x.perfil_id === eu)
    const admin = euPerfil?.papel === 'admin'
    const meus = banco.ministerio_membros.filter((m) => m.pessoa_id === minha?.id).map((m) => m.ministerio_id)
    const linhas = banco.ministerio_membros
      .filter((m) => admin || meus.includes(m.ministerio_id))
      .map((m) => {
        const p = banco.pessoas.find((x) => x.id === m.pessoa_id)
        const pf = banco.perfis.find((x) => x.id === p?.perfil_id)
        return { ministerio_id: m.ministerio_id, pessoa_id: m.pessoa_id, nome: p?.nome ?? '', funcao: m.funcao, lider: m.lider, foto: pf?.foto ?? null }
      })
      .sort((a, b) => String(a.nome).localeCompare(String(b.nome), 'pt-BR'))
    return { data: linhas, error: null }
  }
  if (nome === 'meu_cadastro') {
    const id = personaDemo()
    const perfil = banco.perfis.find((p) => p.id === id)
    if (!perfil || !['admin', 'servo', 'membro'].includes(String(perfil.papel))) return { data: [], error: null }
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
        const equipe = ['admin', 'servo'].includes(String(euPerfil?.papel)) || banco.ministerio_membros.some((v) => v.lider && banco.pessoas.find((x) => x.id === v.pessoa_id)?.perfil_id === eu)
        return { ministerio_id: m.ministerio_id, pessoa_id: m.pessoa_id, nome: p?.nome ?? '', whatsapp: equipe ? (p?.whatsapp ?? null) : null }
      })
    return { data: lideres, error: null }
  }
  // ---- Líder cadastra e aprova servos (0005) ----
  const minhaPessoa = banco.pessoas.find((x) => x.perfil_id === eu)
  const ehAdmin = euPerfil?.papel === 'admin'
  const lidero = (m: unknown) => banco.ministerio_membros.some((v) => v.pessoa_id === minhaPessoa?.id && v.ministerio_id === m && v.lider)
  const podeGerir = (m: unknown) => euPerfil?.papel === 'admin' || lidero(m)
  const negar = { data: null, error: { message: 'Você não organiza este ministério.' } }
  const agora = () => new Date().toISOString()
  if (nome === 'buscar_pessoas_para_ministerio') {
    if (!podeGerir(args.p_ministerio)) return negar
    const termo = String(args.p_termo ?? '').trim()
    const tira = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    const lista = banco.pessoas
      .filter((p) => p.situacao !== 'visitante' && tira(String(p.nome)).includes(tira(termo)))
      .filter((p) => !banco.ministerio_membros.some((v) => v.ministerio_id === args.p_ministerio && v.pessoa_id === p.id))
      .sort((a, b) => String(a.nome).localeCompare(String(b.nome), 'pt-BR'))
      .slice(0, 60)
      .map((p) => ({
        pessoa_id: p.id,
        nome: p.nome,
        tem_conta: banco.perfis.some((x) => x.id === p.perfil_id && ['admin', 'servo', 'membro', 'pendente'].includes(String(x.papel))),
        tem_email: !!p.email,
      }))
    return { data: lista, error: null }
  }
  if (nome === 'criar_conta') {
    const ehAdmin = euPerfil?.papel === 'admin'
    const souLider = banco.ministerio_membros.some((v) => v.lider && v.pessoa_id === minhaPessoa?.id)
    const cuidaIds = banco.ministerios.filter((m) => m.cuida_visitantes).map((m) => m.id)
    const acolhimento = ehAdmin || (euPerfil?.papel === 'servo' && banco.ministerio_membros.some((v) => v.pessoa_id === minhaPessoa?.id && cuidaIds.includes(v.ministerio_id)))
    const erro = (message: string) => ({ data: null, error: { message } })
    if (!ehAdmin && !souLider && !acolhimento) return erro('Somente o administrador, os líderes e o Acolhimento podem criar contas.')
    const tipo = String(args.p_tipo)
    if (!['admin', 'lider', 'servo', 'membro'].includes(tipo)) return erro('Tipo de conta inválido.')
    if (['admin', 'lider'].includes(tipo) && !ehAdmin) return erro('Somente o administrador cria contas de administrador e de líder.')
    if (tipo === 'membro' && !acolhimento) return erro('Contas de membro são criadas pelo administrador ou pelo Acolhimento.')
    const nomeNovo = String(args.p_nome ?? '').trim().slice(0, 120)
    if (nomeNovo.length < 2) return erro('Digite o nome da pessoa.')
    const email = String(args.p_email ?? '').trim().toLowerCase()
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return erro('Confira o e-mail.')
    const mins = tipo === 'membro' ? [] : ((args.p_ministerios as string[] | null) ?? []).filter((m) => banco.ministerios.some((x) => x.id === m))
    if (['servo', 'lider'].includes(tipo) && !mins.length) return erro('Escolha o ministério.')
    if (!ehAdmin && mins.some((m) => !lidero(m))) return erro('Você só pode cadastrar servos nos ministérios que lidera.')
    const papel = tipo === 'admin' ? 'admin' : tipo === 'membro' ? 'membro' : 'servo'
    const conta = banco.perfis.find((x) => x.email === email)
    if (conta && !ehAdmin) {
      if (!['membro', 'servo'].includes(String(conta.papel))) return erro('Esta pessoa já tem outro tipo de conta. Fale com o administrador.')
      if (tipo === 'membro') return erro('Esta pessoa já tem conta no app.')
    }
    let p = (conta && banco.pessoas.find((x) => x.perfil_id === conta.id)) || banco.pessoas.find((x) => x.email === email)
    if (!p) {
      p = { id: novoId(), nome: nomeNovo, email, whatsapp: String(args.p_whatsapp ?? '').replace(/\D/g, '') || null, perfil_id: conta?.id ?? null, situacao: mins.length ? 'servo' : 'membro', nascimento: null, bairro: null, membro_desde: null, familia_id: null, parentesco: null, visitante_id: null, criado_em: agora() }
      banco.pessoas.push(p)
      auditarDemo(banco, 'pessoas', 'insert', null, { id: p.id, nome: p.nome }, true)
    }
    const pid = p.id
    for (const m of mins) {
      const v = banco.ministerio_membros.find((x) => x.pessoa_id === pid && x.ministerio_id === m)
      if (v) v.lider = v.lider || tipo === 'lider'
      else {
        const novo = { ministerio_id: m, pessoa_id: pid, funcao: null, lider: tipo === 'lider', desde: agora() }
        banco.ministerio_membros.push(novo)
        auditarDemo(banco, 'ministerio_membros', 'insert', null, novo)
      }
    }
    papelPeloMinisterio(banco, pid)
    if (conta) {
      if (ehAdmin) Object.assign(conta, { papel, ministerios_solicitados: [] })
      gravarBanco(banco)
      return { data: 'atualizada', error: null }
    }
    const c = banco.convites.find((x) => x.email === email)
    if (c) {
      if (!(c.papel === 'admin' && !ehAdmin) && !(c.papel === 'servo' && papel === 'membro')) c.papel = papel
      c.nome = nomeNovo
    } else banco.convites.push({ email, papel, nome: nomeNovo, criado_por: eu, criado_em: agora() })
    auditarDemo(banco, 'convites', 'insert', null, { email, papel })
    gravarBanco(banco)
    return { data: 'nova', error: null }
  }
  if (nome === 'cadastrar_servo') {
    if (!podeGerir(args.p_ministerio)) return negar
    const nomeNovo = String(args.p_nome ?? '').trim()
    if (nomeNovo.length < 2) return { data: null, error: { message: 'Digite o nome do servo.' } }
    const email = String(args.p_email ?? '').trim().toLowerCase() || null
    let p = email ? banco.pessoas.find((x) => x.email === email) : undefined
    if (!p) {
      p = { id: novoId(), nome: nomeNovo.slice(0, 120), email, whatsapp: String(args.p_whatsapp ?? '').replace(/\D/g, '') || null, perfil_id: null, situacao: 'membro', nascimento: null, bairro: null, membro_desde: null, familia_id: null, parentesco: null, visitante_id: null, criado_em: agora() }
      banco.pessoas.push(p)
      auditarDemo(banco, 'pessoas', 'insert', null, { id: p.id, nome: p.nome, ministerio_id: args.p_ministerio }, true)
      conviteDoCadastro(banco, p)
    }
    const pid = p.id
    if (!banco.ministerio_membros.some((v) => v.ministerio_id === args.p_ministerio && v.pessoa_id === pid)) {
      const v = { ministerio_id: args.p_ministerio, pessoa_id: pid, funcao: String(args.p_funcao ?? '').trim() || null, lider: false, desde: agora() }
      banco.ministerio_membros.push(v)
      auditarDemo(banco, 'ministerio_membros', 'insert', null, v)
      papelPeloMinisterio(banco, pid)
    }
    gravarBanco(banco)
    return { data: pid, error: null }
  }
  if (nome === 'solicitacoes_do_lider') {
    const lista = banco.perfis
      .filter((pf) => ['pendente', 'servo', 'membro'].includes(String(pf.papel)))
      .map((pf) => ({ perfil_id: pf.id, nome: pf.nome, email: pf.email, telefone: pf.telefone ?? null, foto: pf.foto ?? null, papel: pf.papel, criado_em: pf.criado_em, ministerios: ((pf.ministerios_solicitados as string[]) ?? []).filter(lidero) }))
      .filter((x) => x.ministerios.length > 0)
      .sort((a, b) => String(b.criado_em).localeCompare(String(a.criado_em)))
    return { data: lista, error: null }
  }
  if (nome === 'aprovar_servo') {
    const alvo = banco.perfis.find((x) => x.id === args.p_perfil)
    const mins = (args.p_ministerios as string[] | null) ?? []
    if (!alvo) return { data: null, error: { message: 'Conta não encontrada.' } }
    if (!mins.length) return { data: null, error: { message: 'Escolha pelo menos um ministério.' } }
    if (!['pendente', 'servo', 'membro'].includes(String(alvo.papel))) return { data: null, error: { message: 'Esta conta não pode ser aprovada por aqui.' } }
    for (const m of mins) {
      if (!ehAdmin && !lidero(m)) return negar
      if (!ehAdmin && !((alvo.ministerios_solicitados as string[]) ?? []).includes(m)) return { data: null, error: { message: 'Esta pessoa não pediu para servir neste ministério.' } }
    }
    const antes = { ...alvo }
    if (alvo.papel === 'pendente' || alvo.papel === 'membro') {
      alvo.papel = 'servo'
      auditarDemo(banco, 'perfis', 'update', antes, alvo)
    }
    let p = banco.pessoas.find((x) => x.perfil_id === alvo.id) ?? banco.pessoas.find((x) => !x.perfil_id && x.email && x.email === alvo.email)
    if (!p) {
      p = { id: novoId(), nome: alvo.nome || String(alvo.email).split('@')[0], email: alvo.email, whatsapp: String(alvo.telefone ?? '').replace(/\D/g, '') || null, perfil_id: alvo.id, situacao: 'membro', nascimento: null, bairro: null, membro_desde: null, familia_id: null, parentesco: null, visitante_id: null, criado_em: agora() }
      banco.pessoas.push(p)
    }
    p.perfil_id = alvo.id
    const pid = p.id
    for (const m of mins)
      if (!banco.ministerio_membros.some((v) => v.ministerio_id === m && v.pessoa_id === pid)) {
        const v = { ministerio_id: m, pessoa_id: pid, funcao: null, lider: false, desde: agora() }
        banco.ministerio_membros.push(v)
        auditarDemo(banco, 'ministerio_membros', 'insert', null, v)
      }
    alvo.ministerios_solicitados = ((alvo.ministerios_solicitados as string[]) ?? []).filter((m) => !mins.includes(m))
    gravarBanco(banco)
    return { data: null, error: null }
  }
  if (nome === 'pedir_para_servir') {
    if (!euPerfil || !['membro', 'servo'].includes(String(euPerfil.papel))) return { data: null, error: { message: 'Esta conta não pode fazer este pedido.' } }
    const ja = banco.ministerio_membros.filter((v) => v.pessoa_id === minhaPessoa?.id).map((v) => v.ministerio_id)
    const novos = ((args.p_ministerios as string[] | null) ?? []).filter((m) => banco.ministerios.some((x) => x.id === m) && !ja.includes(m))
    if (!novos.length) return { data: null, error: { message: 'Escolha pelo menos um ministério em que você ainda não serve.' } }
    euPerfil.ministerios_solicitados = [...new Set([...((euPerfil.ministerios_solicitados as string[]) ?? []), ...novos])]
    gravarBanco(banco)
    return { data: null, error: null }
  }
  if (nome === 'dispensar_solicitacao') {
    if (!podeGerir(args.p_ministerio)) return negar
    const alvo = banco.perfis.find((x) => x.id === args.p_perfil)
    if (alvo) alvo.ministerios_solicitados = ((alvo.ministerios_solicitados as string[]) ?? []).filter((m) => m !== args.p_ministerio)
    gravarBanco(banco)
    return { data: null, error: null }
  }
  return { data: null, error: { message: `Função ${nome} não existe na demonstração.` } }
}

// Pedidos de oração (mesmas regras de supabase/migrations/0020_pedidos_de_oracao.sql)
function rpcOracao(banco: Banco, nome: string, args: Linha, euPerfil: Linha | undefined): Resultado {
  const logado = !!lerSessao() && !!euPerfil && ['admin', 'servo', 'membro'].includes(String(euPerfil.papel))
  const eu = logado ? String(euPerfil!.id) : null
  const admin = logado && euPerfil!.papel === 'admin'
  const erro = (message: string): Resultado => ({ data: null, error: { message } })
  const visivel = (p: Linha) => admin || (eu && p.autor === eu) || (p.para === 'igreja' && !p.oculto)
  const pedido = banco.pedidos_oracao.find((p) => p.id === args.p_pedido)
  if (nome === 'mural_oracao') {
    if (!logado) return erro('Entre no app para ver o mural.')
    const lista = banco.pedidos_oracao
      .filter(visivel)
      .sort((a, b) => String(b.criado_em).localeCompare(String(a.criado_em)))
      .map((p) => ({
        ...p,
        autor: undefined,
        nome: p.anonimo && !admin ? null : p.nome,
        contato: admin ? p.contato : null,
        meu: p.autor === eu,
        orando: banco.oracoes.filter((o) => o.pedido_id === p.id).length,
        eu_orei: banco.oracoes.some((o) => o.pedido_id === p.id && o.perfil_id === eu),
      }))
    return { data: lista, error: null }
  }
  if (nome === 'pedir_oracao') {
    const texto = String(args.p_texto ?? '').trim()
    if (texto.length < 3) return erro('Escreva o seu pedido de oração.')
    let para = String(args.p_para ?? 'igreja')
    let anonimo = !!args.p_anonimo
    let quem = String(args.p_nome ?? '').trim()
    if (logado) quem ||= nomeDemo(banco, eu!)
    else {
      if (quem.length < 2) return erro('Escreva o seu nome.')
      para = 'pastor'
      anonimo = false
    }
    const id = novoId()
    banco.pedidos_oracao.push({ id, autor: eu, nome: quem.slice(0, 80), contato: String(args.p_contato ?? '').trim() || null, anonimo: anonimo && para === 'igreja', texto: texto.slice(0, 1000), para, respondido: false, testemunho: null, oculto: false, criado_em: new Date().toISOString() })
    gravarBanco(banco)
    return { data: id, error: null }
  }
  if (!logado) return erro('Entre no app para continuar.')
  if (!pedido || !visivel(pedido)) return erro('Pedido não encontrado.')
  if (nome === 'orar_por') {
    const ja = banco.oracoes.some((o) => o.pedido_id === pedido.id && o.perfil_id === eu)
    banco.oracoes = ja ? banco.oracoes.filter((o) => !(o.pedido_id === pedido.id && o.perfil_id === eu)) : [...banco.oracoes, { pedido_id: pedido.id, perfil_id: eu, criado_em: new Date().toISOString() }]
    gravarBanco(banco)
    return { data: !ja, error: null }
  }
  if (nome === 'oracao_respondida') {
    if (pedido.autor !== eu && !admin) return erro('Só quem fez o pedido pode marcar.')
    pedido.respondido = !!args.p_respondido
    pedido.testemunho = pedido.respondido ? String(args.p_testemunho ?? '').trim().slice(0, 600) || null : null
    gravarBanco(banco)
    return { data: null, error: null }
  }
  if (nome === 'ocultar_pedido_oracao') {
    if (!admin) return erro('Somente o administrador.')
    pedido.oculto = args.p_oculto ?? true
    gravarBanco(banco)
    return { data: null, error: null }
  }
  if (nome === 'apagar_pedido_oracao') {
    if (pedido.autor !== eu && !admin) return erro('Só quem fez o pedido pode apagar.')
    banco.pedidos_oracao = banco.pedidos_oracao.filter((p) => p.id !== pedido.id)
    banco.oracoes = banco.oracoes.filter((o) => o.pedido_id !== pedido.id)
    gravarBanco(banco)
    return { data: null, error: null }
  }
  return erro('Função desconhecida.')
}
