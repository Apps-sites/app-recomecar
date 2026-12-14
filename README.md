# Recomeçar Digital

App da **Igreja Batista Recomeçar** (Lajinha, Ibirité–MG): uma igreja que conhece, acolhe e cuida.

Esta é a **Etapa 1 — Acolhimento de visitantes**:

- **Cartão do visitante** (`#/visitante`): o visitante aponta a câmera para o QR Code da recepção e deixa o contato, com a autorização da LGPD.
- **Painel de acolhimento** (`#/`): lista de visitantes a contatar, com alerta de quem está há 2 dias ou mais sem retorno.
- **Ficha do visitante**: status, responsável, mensagem de boas-vindas pronta para o WhatsApp e histórico de contatos.
- **QR Code para imprimir** (`#/qrcode`).
- **Equipe** (`#/equipe`, só administrador): libera acessos e convida pessoas.

## Quem acessa o quê

| Papel | Pode |
| --- | --- |
| Administrador (pastor) | Tudo, inclusive liberar acessos e excluir dados de visitantes |
| Secretaria | Ver e acompanhar visitantes |
| Acolhimento | Ver e acompanhar visitantes |
| Aguardando liberação | Nada, até o pastor liberar |
| Visitante (sem login) | Só enviar o próprio cartão |

A primeira conta criada no app vira administrador automaticamente. As outras ficam aguardando liberação, a não ser que tenham sido convidadas pela tela **Equipe**.

Essas regras ficam **no banco de dados** (Row Level Security do Supabase), em
[`supabase/migrations/`](supabase/migrations). A chave que aparece em `src/config.ts` é a chave pública
(publishable) e pode ficar no código: sem login de equipe, ela só permite enviar o cartão do visitante.

## Modo demonstração

Enquanto `MODO_DEMO = true` em `src/config.ts`, o app usa dados fictícios guardados só no aparelho de quem testa
(`src/lib/demo.ts`) e não fala com o banco de dados. Para o lançamento: mudar para `false`, liberar os cadastros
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
- **Cores:** início de `src/index.css`.

Mudanças no banco de dados entram como um novo arquivo em `supabase/migrations/`, numerado em sequência
(`0002_...sql`), e são aplicadas no Supabase.

## LGPD

- O visitante só envia o cartão se marcar a autorização. A versão do texto aceito fica registrada.
- Só a equipe liberada vê os dados. Ninguém de fora consegue ler a lista, nem com a chave pública.
- Se a pessoa pedir, o administrador exclui todos os dados dela na ficha do visitante.
- O formulário público aceita no máximo 60 cartões a cada 10 minutos, contra envios em massa.
