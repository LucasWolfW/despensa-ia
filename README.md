# 🥫 Despensa IA — Etapa 2 (codificação das telas)

> **Etapa 2:** telas, navegação com parâmetros e persistência **local** (AsyncStorage). Autenticação, Firestore e regras de acesso entram na Etapa 3, como previsto no enunciado.

Aplicativo React Native (Expo) para **reduzir o desperdício de alimentos em casa**. O usuário fotografa as compras e a IA cadastra os itens com uma validade estimada. O app avisa antes de cada item vencer e monta planos de refeição usando primeiro o que está para estragar.

Trabalho da disciplina **Programação para Dispositivos Móveis (DM15SW)**, UTFPR Dois Vizinhos, Prof. Dr. Marlon Marcon.
Autor: Lucas Giovane Wolf Wiebbelling.

## Funcionalidades

| Requisito do enunciado | Como foi atendido |
|---|---|
| Mínimo de 5 telas além de login/cadastro | Despensa, Adicionar, Refeições, Perfil, Detalhe do item, Formulário do item, Câmera, Revisão da IA, Plano de refeições (9 telas) |
| Autenticação | Prevista para a Etapa 3 |
| Persistência local, CRUD na interface | AsyncStorage (`src/services/localStore.js` + `pantryRepository.js`) com criar, ler, editar, excluir e consumir itens |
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
cp .env.example .env        # (opcional) chave do Gemini
npx expo start -c
```

Em seguida, leia o QR Code exibido no terminal com o Expo Go (Android) ou com a câmera (iOS). O celular e o computador precisam estar na mesma rede. Se não estiverem, use `npx expo start --tunnel`.

### Configurar a IA (Gemini)

1. Gere uma chave em <https://aistudio.google.com/apikey> (tier gratuito).
2. Preencha `EXPO_PUBLIC_GEMINI_API_KEY` no `.env`. O modelo padrão é `gemini-2.5-flash` (`EXPO_PUBLIC_GEMINI_MODEL`).

Sem a chave da IA o app continua funcionando: o cadastro manual, o código de barras e o plano em modo "prioridades sem IA" seguem disponíveis.

## Estrutura

```
App.js                      ponto de entrada
src/config                  variáveis de ambiente
src/context                 AuthContext (usuário local nesta etapa) e PantryContext
src/services                pantryRepository (local), localStore (AsyncStorage),
                            gemini (IA), openFoodFacts (API externa), notifications (lembretes)
src/screens                 telas
src/components              componentes de UI (botões, campos, estados de carregamento/vazio/erro)
docs/                       PRD, decisões de arquitetura, diário de IA, tutorial, JSON do Firestore, protótipo
```

## Documentação

- [PRD – Documento de requisitos](docs/PRD.md)
- [Decisões de arquitetura (ADRs)](docs/ADRs.md)
- [Tutorial de uso](docs/TUTORIAL.md)

- [Diário de bordo de uso de IA](docs/DIARIO_IA.md)
- [Protótipo navegável](docs/prototipo/index.html)

## Créditos

Dados de produtos: [Open Food Facts](https://world.openfoodfacts.org), licença ODbL. IA: Google Gemini.
