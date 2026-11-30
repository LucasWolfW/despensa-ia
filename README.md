# 🥫 Despensa IA

Aplicativo React Native (Expo) para **reduzir o desperdício de alimentos em casa**. O usuário fotografa as compras e a IA cadastra os itens com uma validade estimada. O app avisa antes de cada item vencer e monta planos de refeição usando primeiro o que está para estragar.

Trabalho da disciplina **Programação para Dispositivos Móveis (DM15SW)**, UTFPR Dois Vizinhos, Prof. Dr. Marlon Marcon.
Autor: Lucas Giovane Wolf Wiebbelling.

## Funcionalidades

| Requisito do enunciado | Como foi atendido |
|---|---|
| Mínimo de 5 telas além de login/cadastro | Despensa, Adicionar, Refeições, Perfil, Detalhe do item, Formulário do item, Câmera, Revisão da IA, Plano de refeições (9 telas) |
| Autenticação com sessão persistente | Firebase Auth (e-mail/senha) com persistência no AsyncStorage. As telas privadas só existem na navegação quando há usuário logado |
| Persistência local e remota, CRUD na interface | Firestore (`users/{uid}/items`, `users/{uid}/plans`) + cache e fila offline no AsyncStorage. É possível criar, ler, editar, excluir e consumir itens |
| API externa com erro e carregamento | Open Food Facts (busca por código de barras), com timeout, mensagens de erro e indicador de carregamento |
| Recurso nativo com permissão negada tratada | Câmera (código de barras e foto) e notificações locais de vencimento. Se o usuário negar, o app explica o motivo, oferece abrir as configurações e mostra um caminho alternativo |
| IA generativa útil no fluxo | Gemini: (1) transforma a **foto das compras/nota fiscal** ou um **texto livre** em itens estruturados com validade estimada; (2) gera um **plano de refeições anti-desperdício** com os itens da despensa. Tem fallback sem IA |
| Nenhuma chave no repositório | Chaves no `.env` (ignorado pelo git). Ver `.env.example` |

## Como rodar (a partir de um clone limpo)

Pré-requisitos: Node.js 20+ e o app **Expo Go** no celular (Android ou iOS).

```bash
git clone <url-do-repositorio> despensa-ia
cd despensa-ia
npm install
npx expo install --fix      # alinha as versões das libs com o SDK do seu Expo Go
cp .env.example .env        # preencha as chaves (ver abaixo)
npx expo start -c
```

Em seguida, leia o QR Code exibido no terminal com o Expo Go (Android) ou com a câmera (iOS). O celular e o computador precisam estar na mesma rede. Se não estiverem, use `npx expo start --tunnel`.

### Configurar o Firebase

1. No [console do Firebase](https://console.firebase.google.com), crie um projeto (plano Spark, gratuito).
2. Em **Authentication → Método de login**, ative **E-mail/senha**.
3. Em **Firestore Database**, crie o banco (modo produção) e cole o conteúdo de [`firestore.rules`](firestore.rules) na aba **Regras**. Também é possível publicar com `firebase deploy --only firestore:rules`.
4. Em **Configurações do projeto → Seus apps**, adicione um app **Web** e copie os valores para o `.env` (`EXPO_PUBLIC_FIREBASE_*`).

### Configurar a IA (Gemini)

1. Gere uma chave em <https://aistudio.google.com/apikey> (tier gratuito).
2. Preencha `EXPO_PUBLIC_GEMINI_API_KEY` no `.env`. O modelo padrão é `gemini-3.8-flash` (`EXPO_PUBLIC_GEMINI_MODEL`), com `gemini-3.5-flash-lite` como reserva. Para ver quais modelos estão respondendo: `node --env-file=.env scripts/testar-modelos-gemini.mjs`.

Sem a chave da IA o app continua funcionando: o cadastro manual, o código de barras e o plano em modo "prioridades sem IA" seguem disponíveis.

### Variáveis de ambiente

| Variável | Para quê |
|---|---|
| `EXPO_PUBLIC_FIREBASE_API_KEY`, `_AUTH_DOMAIN`, `_PROJECT_ID`, `_STORAGE_BUCKET`, `_MESSAGING_SENDER_ID`, `_APP_ID` | Configuração do app Web do Firebase |
| `EXPO_PUBLIC_GEMINI_API_KEY` | Chave do Google AI Studio |
| `EXPO_PUBLIC_GEMINI_MODEL` | Modelo do Gemini (opcional) |
| `EXPO_PUBLIC_GEMINI_FALLBACK_MODEL` | Modelo reserva, usado se o principal estiver sobrecarregado (opcional, padrão `gemini-3.5-flash-lite`) |

## Estrutura

```
app/                        rotas do Expo Router (cada arquivo é uma tela)
  _layout.js                layout raiz: verifica o .env e protege as rotas (Stack.Protected)
  login.js, cadastro.js     telas públicas
  (app)/                    grupo privado: só existe com usuário logado
    (tabs)/                 abas Despensa, Adicionar, Refeições e Perfil
    item/[id].js, item/form.js, camera.js, revisao.js, plano.js
firestore.rules             regras de acesso do Firestore
src/config                  env e inicialização do Firebase
src/context                 AuthContext (sessão) e PantryContext (estado da despensa)
src/services                pantryRepository (Firestore + cache/fila offline), localStore (AsyncStorage),
                            gemini (IA), openFoodFacts (API externa), notifications (lembretes),
                            handoff (objetos grandes passados entre rotas, como a foto)
src/components              componentes de UI (botões, campos, estados de carregamento/vazio/erro)
docs/                       PRD, decisões de arquitetura, diário de IA, tutorial, JSON do Firestore, protótipo
```

## Documentação

- [PRD – Documento de requisitos](docs/PRD.md)
- [Decisões de arquitetura (ADRs)](docs/ADRs.md)
- [Tutorial de uso](docs/TUTORIAL.md)
- [Estrutura do Firestore (exemplo em JSON)](docs/estrutura-firestore.json)
- [Diário de bordo de uso de IA](docs/DIARIO_IA.md)
- [Protótipo navegável](docs/prototipo/index.html)

## Créditos

Dados de produtos: [Open Food Facts](https://world.openfoodfacts.org), licença ODbL. IA: Google Gemini.

## Repositório

https://github.com/LucasWolfW/despensa-ia
