# Chá de Casa Nova — Bia & Jão

Site do chá de casa nova: o convidado vê data, hora e endereço, confirma presença e cai
na lista de presentes, onde o item que ele reserva sai da lista para os outros. O casal
acompanha tudo em `/admin`.

## Como funciona

| Tela | O que faz |
|---|---|
| `/` | Informações do evento + confirmação de presença (nome, WhatsApp, vínculo) |
| `/presentes` | Lista de presentes em tempo real: reservar, liberar e trocar |
| `/admin` | Painel do casal: quem confirmou, o que foi reservado, CRUD dos presentes |

Quem confirma recebe um cookie de sessão assinado (HMAC, `httpOnly`) e é levado para a
lista. Quem abre `/presentes` sem cookie vê a lista em modo somente-leitura.

**Toda escrita acontece no servidor.** O navegador só *lê* a coleção `gifts` (para a lista
atualizar sozinha); reservar, liberar e trocar passam por Server Actions com o Firebase
Admin SDK. Isso deixa as regras do Firestore triviais e é o que torna a autorização real:
o telefone de quem reservou nunca é publicado, então ninguém consegue "provar" que é o
dono de uma reserva alheia lendo a página.

## Stack

Next.js 16 (App Router) + React 19 + TypeScript · Tailwind 4 · Firebase Firestore
(Admin SDK para escrita, client SDK para leitura em tempo real) · deploy na Vercel.

Não usa Firebase Auth — a identidade do convidado é um cookie assinado, e o ID do
convidado é `HMAC(SESSION_SECRET, "convidado:" + whatsapp)`. Determinístico (duas abas do
mesmo número convergem para o mesmo documento, sem risco de cadastro duplicado) e opaco
sem o segredo, que vive só no servidor.

## Variáveis de ambiente

Crie um `.env.local` (o arquivo é ignorado pelo git) com:

```bash
# Config pública do Firebase — Firebase Console > Configurações do projeto >
# Seus apps > SDK setup and configuration
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=

# --- Segredos: SÓ no servidor ---
# NUNCA dê prefixo NEXT_PUBLIC_ a nenhuma destas: o prefixo é o que joga a variável
# para dentro do bundle do navegador, e a service account dá acesso total ao banco.

# Service account em base64. O JSON tem "\n" literal dentro de private_key, o que
# quebra cert(); base64 mata essa classe de bug.
#   base64 -i serviceAccount.json | pbcopy
FIREBASE_SERVICE_ACCOUNT_KEY=

# Assina os cookies de sessão (convidado e admin):
#   openssl rand -base64 32
SESSION_SECRET=

# Senha do painel /admin — use algo longo, que não circule no grupo do WhatsApp.
ADMIN_PASSWORD=
```

## Setup

```bash
npm install

# 1. Crie um projeto no Firebase Console e habilite o Firestore.
#    Não precisa habilitar Authentication.
# 2. Configurações do projeto > Contas de serviço > Gerar nova chave privada.
#    Guarde o JSON fora do repositório e gere o base64 para o .env.local.
# 3. Preencha o .env.local (seção acima).

npm run seed     # cria os presentes de data/gifts.json (idempotente)
npm run dev      # http://localhost:3000
```

Depois de mexer nas regras:

```bash
firebase deploy --only firestore:rules
```

### Testar localmente (emulador)

Dá para rodar o site inteiro — confirmação, reservas, painel `/admin` — **sem nenhuma
credencial do Firebase**. O emulador local faz o papel do Firestore: com
`FIRESTORE_EMULATOR_HOST` definido, `lib/firebase/admin.ts` ignora a service account e fala
com ele.

Crie um `.env.development.local` (também ignorado pelo git):

```bash
# Servidor: em vez da nuvem, o emulador.
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080

# Navegador: idem.
NEXT_PUBLIC_FIREBASE_EMULATOR_HOST=127.0.0.1:8080

# O client e o servidor precisam do MESMO projectId — o emulador guarda os documentos por
# projeto, então um id diferente aqui faz a lista chegar vazia na tela.
NEXT_PUBLIC_FIREBASE_PROJECT_ID=demo-bia-jao
```

Em `npm run dev` o Next carrega `.env.development.local` com precedência sobre o
`.env.local`, então em desenvolvimento tudo vai para o emulador e a nuvem fica intocada.
Em produção (Vercel) esses arquivos não existem e valem as credenciais reais.

```bash
npm run emulators   # aba 1: Firestore em 127.0.0.1:8080, console em http://127.0.0.1:4000
npm run seed        # cria os presentes no emulador
npm run dev         # aba 2: http://localhost:3000
```

O `seed` lê os dois arquivos, então com o `.env.development.local` no lugar ele semeia o
emulador. Para semear **a nuvem** de propósito: `npm run seed:cloud`. Para semear o
emulador sem ter criado esse arquivo:

```bash
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 npm run seed
```

Os dados do emulador vivem só enquanto ele está no ar: reiniciar o `npm run emulators`
começa do zero (e o console em `:4000` mostra e apaga o que existe). Ou seja, nada de
teste encosta no banco de verdade — mas também não espere que uma reserva de teste dure
até amanhã.

O `seed` imprime um aviso do Node (`MODULE_TYPELESS_PACKAGE_JSON`) porque importa
`lib/slug.ts`. É aviso de desempenho, não erro: o script roda certo, e calar a boca dele
exigiria `"type": "module"` no `package.json` — troca que não vale o risco num projeto
Next.

### Testar as regras do Firestore

```bash
npm run test:rules   # sobe o emulador, roda os 14 casos e derruba tudo de novo
```

`tests/regras.test.ts` cobre o que sobra depois que toda escrita foi para o servidor: que
o navegador **lê** `gifts` (é o que o `onSnapshot` faz), que **não escreve** nada ali —
nem para tomar a reserva de outro convidado — e que `guests`, onde mora nome e telefone de
todo mundo, é ilegível e imutável, com ou sem sessão.

### Regras do Firestore

`firestore.rules` é curto de propósito: `gifts` tem leitura pública (é o conteúdo da
página) e escrita negada; `guests` é fechada para leitura *e* escrita; e qualquer coleção
futura nasce fechada. Como nenhuma escrita vem do cliente, não existe regra condicional
para depurar — nada de `request.resource.data` ou `affectedKeys`.

## Manutenção

| Quero mudar | Onde |
|---|---|
| Itens da lista | `data/gifts.json` e depois `npm run seed` (só cria o que falta, não mexe em reserva) |
| Data, hora, endereço, links de mapa/calendário | `lib/event.ts` (tudo lá, inclusive o `.ics`) |
| Limite de presentes por convidado | `MAX_RESERVAS_POR_CONVIDADO` em `lib/config.ts` |
| Nomes/descrições já criados | Painel `/admin`, ou direto no console do Firestore |
| Conferir as regras do Firestore | `npm run test:rules` |

Um presente novo também pode ser adicionado pelo próprio painel. O ID do documento é o
nome "slugificado" (`lib/slug.ts`) — o painel recusa nome repetido em vez de sobrescrever,
porque sobrescrever apagaria a reserva de alguém.

## Aviso

A página publica o **endereço residencial do casal**. Por isso ela sai com
`noindex, nofollow` e um `robots.txt` que bloqueia tudo. Mesmo assim: **não publique o
link** em lugar aberto — mande só para os convidados, por WhatsApp.

`/admin` tem senha justamente porque a lista de confirmados tem nome e telefone de todo
mundo.

## Estrutura

```
app/
  page.tsx                  Tela 1 (server) — evento + confirmação
  RsvpForm.tsx              formulário de confirmação (client)
  presentes/page.tsx        Tela 2 (server) — lê a sessão
  presentes/GiftList.tsx    lista em tempo real (client) + Server Actions
  admin/                    painel: page, login, actions, formulários
  robots.ts, layout.tsx     noindex/nofollow + metadados
  cha-de-casa-nova.ics/      download do convite no calendário
actions/
  rsvp.ts                   cria/atualiza convidado e emite o cookie
  reservas.ts               reservar / liberar / trocar (transação no Admin SDK)
components/                 EventInfo, WhatsappInput
lib/
  firebase/{client,admin}.ts  admin.ts tem `import "server-only"`
  auth/session.ts           cookies HMAC (convidado e admin, chaves separadas)
  validation/rsvp.ts        zod — mesma validação no cliente e no servidor
  phone.ts, event.ts, config.ts, types.ts, slug.ts, dados.ts
data/gifts.json             lista inicial, editável sem tocar em código
scripts/seed-gifts.mts      npm run seed
tests/regras.test.ts        testes das regras contra o emulador (npm run test:rules)
vitest.config.mts           config só desses testes
firestore.rules             as regras
firebase.json               onde estão as regras e em que porta sobe o emulador
```
