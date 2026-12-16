# Recomeçar Digital

App da **Igreja Batista Recomeçar** (Lajinha, Ibirité–MG): uma igreja que conhece, acolhe e cuida.

A **página inicial** (`#/`) tem o estilo de app de igreja: fundo escuro com o verde da marca, a pomba, o próximo
culto e botões redondos (Igreja, Cultos, Ministérios, Sou visitante, Bíblia, Como chegar e os que chegam nas
próximas etapas). Ela é aberta a todos. Horários, redes sociais e WhatsApp ficam em `src/config.ts`.

Quando o membro entra (ícone de perfil, no canto superior direito), a própria página inicial vira a **área do
membro**: aparecem a saudação e os botões Meus dados, Minha família e Meus ministérios. Quem é da equipe chega à
**área da equipe** pelo menu do perfil ou pelo link discreto no rodapé.

**Área do membro** (página inicial depois de entrar), para todos os autorizados:

- **Meus dados:** a pessoa confere e corrige nome, WhatsApp, nascimento e bairro.
- **Minha família:** quem é da família dela na igreja.
- **Meus ministérios:** onde serve, contato do líder e botão "Quero servir" nos outros ministérios.

**Área da equipe** (`#/equipe`), conforme o acesso:

- **Visitantes** (Etapa 1): painel de acolhimento, ficha do visitante e botão "Cadastrar na igreja".
- **Pessoas e famílias:** cadastro de todos, com situação (visitante, congregado, membro) e família.
- **Ministérios:** os 13 ministérios, com líderes, equipe e funções.
- **Aniversários:** próximos 7 dias e próximo mês, com botão de parabéns pelo WhatsApp.
- **QR Code da recepção** e **Acessos ao app** (autorizar contas).

O cartão do visitante (`#/visitante`) é público, sem login.

Pensado para todas as idades: letra grande, botões altos e o botão **"Aa Letra"**, que deixa a letra
Normal, Grande ou Muito grande (fica salvo no aparelho).

## Quem acessa o quê

| Conta | Pode |
| --- | --- |
| Administrador | Tudo: cria contas de qualquer tipo, painel, pessoas, ministérios, visitantes e exclusão de dados (LGPD) |
| Líder de ministério | Servo com a estrela no ministério: escalas, avisos e contas de servos e membros do próprio ministério |
| Servo | Só acompanha as escalas e os avisos |
| Acolhimento (líder e servos) | Além disso, veem e acompanham os visitantes. Vale para o ministério marcado com "Acompanha os visitantes" (migração `0013`) |
| Membro | Só a área do membro (sem a área da equipe) |
| Visitante (sem login) | Só enviar o próprio cartão |

**Conta própria, só de membro.** Qualquer pessoa pode criar a conta em "Criar conta de membro" (só a área do membro).
Administrador, líder e servo vêm só de "Criar conta" (`#/equipe/contas/nova`): o administrador cria qualquer tipo e o
líder cria servos e membros. A pessoa entra com esse e-mail pelo Google ou criando uma senha com o mesmo e-mail.
A entrada da equipe só tem "Entrar" (migrações `0010`, `0011` e `0012`).
Cadastrar uma pessoa com e-mail (em Pessoas ou no ministério) também libera a entrada dela.
Entrar num ministério torna a conta servo; sair de todos, membro.


A primeira conta criada no app vira administrador automaticamente. As outras ficam aguardando liberação, a não ser que tenham sido convidadas pela tela **Acessos ao app**.

Essas regras ficam **no banco de dados** (Row Level Security do Supabase), em
[`supabase/migrations/`](supabase/migrations). A chave que aparece em `src/config.ts` é a chave pública
(publishable) e pode ficar no código: sem login de equipe, ela só permite enviar o cartão do visitante.

## Modo demonstração

Enquanto `MODO_DEMO = true` em `src/config.ts`, o app usa dados fictícios guardados só no aparelho de quem testa
(`src/lib/demo.ts`) e não fala com o banco de dados. Na faixa amarela, **"Ver como"** mostra o app pelos olhos do
pastor, da secretaria, de um líder ou de um membro. Para o lançamento: mudar para `false`, liberar os cadastros
no Supabase (Authentication → Sign In / Providers → "Allow new users to sign up") e publicar.

## Como o app funciona

| Parte | Onde |
| --- | --- |
| Telas (React + TypeScript + Vite) | `src/` |
| Banco de dados, login e permissões | Supabase, projeto "Recomeçar Digital Sp" (região sa-east-1, São Paulo) |
| Estrutura do banco | `supabase/migrations/*.sql` |
| Publicação | GitHub Pages, automática a cada mudança na branch `main` (`.github/workflows/publicar.yml`) |

## Manutenção

Rodar no computador:

```bash
npm install
npm run dev
```

Mudanças comuns:

- **Texto da mensagem de boas-vindas:** `src/lib/whatsapp.ts`, função `mensagemBoasVindas`.
- **Opções de "Como conheceu a igreja?":** `src/pages/CartaoVisitante.tsx`, lista `COMO_CONHECEU`.
- **Dias até o alerta de pendência:** `src/config.ts`, `DIAS_PARA_PENDENCIA`.
- **Texto de consentimento (LGPD):** `src/pages/CartaoVisitante.tsx`. Ao mudar o texto, aumente
  `CONSENTIMENTO_VERSAO` em `src/config.ts`, para saber qual versão cada pessoa aceitou.
- **Cores e tamanhos de letra:** início de `src/index.css`.
- **Mensagens de aniversário e "Quero servir":** `src/lib/whatsapp.ts`.
- **Ministérios e funções:** pela tela de ministérios no futuro; hoje, direto na tabela `ministerios` do Supabase.

Mudanças no banco de dados entram como um novo arquivo em `supabase/migrations/`, numerado em sequência
(`0002_...sql`), e são aplicadas no Supabase.

## LGPD

- O visitante só envia o cartão se marcar a autorização. A versão do texto aceito fica registrada.
- O membro vê só os próprios dados e os da família; o líder vê só a equipe dele; a secretaria vê todos.
- O membro não consegue mudar a própria situação, família ou e-mail: isso é da secretaria.
- Só a equipe liberada vê os dados. Ninguém de fora consegue ler a lista, nem com a chave pública.
- Se a pessoa pedir, o administrador exclui todos os dados dela na ficha do visitante.
- O formulário público aceita no máximo 60 cartões a cada 10 minutos, contra envios em massa.

## Área da equipe (reformulação)

Identidade própria (verde petróleo e turquesa), só dentro de `/equipe` — o restante do app não muda.

- **Níveis de acesso:** Administrador, Líder de ministério (marcado com estrela no ministério) e Servo. Cada nível tem seu painel e sua barra de navegação.
- **Aprovação:** `Solicitações` — o administrador aprova ou recusa, ajusta ministérios e define lideranças (`definir_acesso`, só admin).
- **Escalas, comunicados, agenda, relatórios, registro de alterações** e pedidos dos líderes.
- **Segurança no banco:** migração `supabase/migrations/0004_area_equipe.sql` (RLS por ministério, gatilhos de proteção e auditoria). O cadastro deixou de transformar o primeiro usuário em administrador: o papel de admin vem só do convite.

### Três níveis de conta (líder cadastra servos)

- **Administrador** (poucas pessoas): visão geral e controle de tudo. Só ele dá acesso de líder ou de administrador.
- **Líder**: nos ministérios que lidera, aprova quem pediu para servir, inclui pessoas já cadastradas, cadastra servos novos, tira servos (não líderes), muda funções e monta escalas. Migração `0005_lider_cadastra_servos.sql`.
- **Servo**: acompanha escalas (confirma ou avisa que não pode), comunicados, agenda e o próprio perfil.

### Visual dark premium (área da equipe)

Toda a área da equipe usa o tema escuro (verde petróleo + turquesa), definido só em `src/equipe.css` dentro de `.eq`. As outras áreas do app não mudam.
Painel do administrador com indicadores, pendências, acesso rápido e atividades recentes; painel do servo com seus ministérios e escalas;
escalas em lista, semana e mês; central de notificações por categoria, com lidas e não lidas (marcadas por aparelho).
