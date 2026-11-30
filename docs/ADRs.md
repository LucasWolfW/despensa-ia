# Registro de decisões de arquitetura (ADRs) – Despensa IA

Formato: contexto → decisão → alternativas consideradas → consequências assumidas.

---

## ADR-01 – Modelagem dos dados no Firestore (decisão obrigatória sobre dados)

**Contexto.** Cada usuário tem uma despensa com dezenas de itens e alguns planos de refeição. As consultas principais são "todos os meus itens ordenados por validade" e "meus planos". Não há dados compartilhados entre usuários.

**Decisão.** Subcoleções por usuário:

```
users/{uid}                    { name, email, createdAt }
users/{uid}/items/{itemId}     { name, quantity, unit, location, category, expiresAt: "AAAA-MM-DD",
                                 estimated, barcode, source, notes, createdAt, updatedAt }
users/{uid}/plans/{planId}     { title, meals: [ { day, name, uses[], missing[], steps[], minutes } ],
                                 tips[], source, createdAt }
```

A validade é guardada como **string ISO `AAAA-MM-DD`**, e não como Timestamp.

**Alternativas consideradas.**

1. *Coleção raiz `items` com campo `ownerId`:* exigiria índice composto (`ownerId` + `expiresAt`) e regras mais complexas, com mais risco de vazar dados se uma consulta esquecer o filtro.
2. *Um único documento por usuário com o array de itens:* leitura barata, mas tem o limite de 1 MB e gera conflito de escrita quando dois aparelhos alteram itens ao mesmo tempo.
3. *Validade como Timestamp:* carrega fuso horário. Um item que "vence dia 10" poderia aparecer como dia 9 dependendo do fuso. A validade é uma data de calendário, não um instante.

**Consequências.** As regras de segurança ficam simples (`request.auth.uid == uid`), não precisamos de índice composto, e a ordenação por string ISO equivale à ordenação cronológica. Em troca, uma futura "despensa compartilhada" exigiria migrar para uma coleção `households`. Os planos guardam os nomes dos itens (cópia), não referências, para continuarem legíveis mesmo depois que o item for consumido.

---

## ADR-02 – Persistência local + remota com cache e fila offline

**Contexto.** O enunciado pede persistência local e remota. Na cozinha a conexão costuma ser ruim, e o app precisa abrir instantaneamente.

**Decisão.** Um repositório (`pantryRepository`) grava primeiro no **AsyncStorage** (cache por usuário) e depois no **Firestore**. Se a escrita remota falhar, a operação vai para uma **fila `pending`**, que é reenviada no próximo `sync` (ao abrir o app ou ao puxar a lista para atualizar). As telas só falam com o `PantryContext`.

**Alternativas consideradas.**

1. *Só o cache offline nativo do Firestore:* no SDK JS dentro do React Native, a persistência em IndexedDB não está disponível, então os dados se perdem ao fechar o app.
2. *SQLite (expo-sqlite) como fonte de verdade:* mais poderoso, mas exigiria escrever toda a sincronização e um modelo relacional duplicado. É exagerado para o volume de dados.
3. *Somente remoto:* não atende ao requisito e o app fica inutilizável offline.

**Consequências.** A interface responde na hora e o app funciona offline. O modelo de conflito é *last-write-wins*, aceitável para um único usuário. Ao sair da conta, o cache local é apagado (privacidade). Na Etapa 2 o mesmo repositório existia só com AsyncStorage, o que permitiu trocar a implementação sem mexer nas telas.

---

## ADR-03 – Integração com IA: foto/texto → itens estruturados, com revisão humana e fallback

**Contexto.** O enunciado exige uma funcionalidade de LLM útil dentro do fluxo e que continue utilizável quando a API falhar. Digitar item por item é o principal motivo de abandono de apps de despensa.

**Decisão.** Usar o **Gemini (`gemini-3.8-flash`)** via REST com:

- `responseMimeType: application/json` + `responseSchema` (enums de unidade, local e categoria);
- validação campo a campo no app (`sanitizeItem`), descartando itens inválidos e limitando os valores;
- **tela de revisão obrigatória**: nada que a IA sugere vai para o banco sem confirmação do usuário;
- timeout e mensagens de erro específicas (sem rede, limite de uso, formato inesperado);
- **fallbacks**: o texto livre é separado por vírgulas sem IA; o plano de refeições vira uma lista de "prioridades sem IA"; o cadastro manual está sempre disponível;
- no plano, "usos" que não existem na despensa são descartados (mitigação de alucinação).

A imagem é redimensionada para 1024 px e enviada só para a IA. **Ela não é armazenada.**

**Alternativas consideradas.**

1. *Chatbot genérico numa aba:* proibido pelo enunciado e pouco útil.
2. *OCR on-device + regras:* não funciona para fotos de compras sem rótulo legível e não estima validade.
3. *Guardar a foto no Firebase Storage:* custo, privacidade e nenhum benefício claro para o usuário.

**Consequências.** O cadastro fica muito mais rápido. Validades estimadas aparecem marcadas como "(estimada)". O app depende de uma API externa com cota gratuita e lida com o erro 429.

---

## ADR-04 – Gerenciamento de chaves e segredos

**Contexto.** É proibido versionar chaves. O app usa o Firebase (config Web) e o Gemini.

**Decisão.** As chaves ficam em `.env` (no `.gitignore`), lidas via `EXPO_PUBLIC_*`, com `.env.example` documentado. O app mostra uma tela "Configuração ausente" se o `.env` não existir.

**Alternativas consideradas.**

1. *Proxy próprio (Cloud Function) para o Gemini:* esconderia totalmente a chave, mas exige o plano Blaze (pago) do Firebase e um back-end, que estão fora do escopo da disciplina.
2. *Chave no código:* proibido.

**Consequências.** Nenhuma chave vai para o repositório. **Risco assumido:** variáveis `EXPO_PUBLIC_` são embutidas no bundle, então alguém pode extrair a chave do Gemini de um APK distribuído. Mitigações: chave restrita no Google Cloud (só a API Generative Language, com cota baixa), uso apenas acadêmico via Expo Go e plano de migrar para um proxy se o app for publicado. A config do Firebase Web não é segredo; a proteção dos dados vem das **regras do Firestore** (ADR-05).

---

## ADR-05 – Proteção de telas e dados

**Contexto.** Telas privadas não podem ser alcançáveis sem login, e um usuário não pode ler dados de outro.

**Decisão.** No cliente, o layout raiz (`app/_layout.js`) usa `Stack.Protected` do Expo Router: com `guard` falso, a rota deixa de existir. Sem usuário só existem `login` e `cadastro`; o grupo `(app)` não está registrado, então não há como chegar a ele nem digitando o endereço (`/item/abc`). No servidor, as **regras do Firestore** (`firestore.rules`) liberam `users/{uid}/**` apenas para `request.auth.uid == uid`, validam o formato dos itens e negam todo o resto.

**Alternativas consideradas.** *Checar `user` dentro de cada tela e redirecionar:* frágil, porque basta esquecer em uma tela, e causa um "flash" do conteúdo privado.

**Consequências.** A segurança não depende do cliente. As regras precisam ser publicadas no console (passo descrito no README).

---

## ADR-06 – Navegação: Expo Router (revisado na Etapa 3)

**Contexto.** Nas Etapas 2 e 3 o app usava React Navigation 7 (Native Stack + Bottom Tabs) no Expo SDK 54. Os exemplos da disciplina usam Expo Router no SDK 57, e o enunciado exige que o app rode no Expo Go do celular, que só abre projetos da versão atual do SDK.

**Decisão.** Atualizamos para o Expo SDK 57 e migramos para o Expo Router, seguindo a estrutura das aulas práticas: `app/_layout.js` com `Stack.Protected`, grupo `(app)` para as telas privadas e grupo `(tabs)` para as abas.

**Alternativas.** *Manter React Navigation:* o enunciado aceita, mas o código ficaria diferente do visto em aula e o SDK 54 não abre no Expo Go atual.

**Consequências.** Rotas baseadas em arquivos e deep links automáticos. Os parâmetros de rota viram texto na URL, então a foto em base64 e o plano inteiro não cabem neles: esses objetos passam por `src/services/handoff.js` (memória), e a rota recebe só uma chave. Se o app for recarregado nessas telas, elas mostram "não encontrado".

---

## ADR-07 – Modelo reserva do Gemini (Etapa 3, teste no celular)

**Contexto.** No teste no celular (30/11/2026), o `gemini-3.8-flash` respondeu 503 *"high demand"* em todas as tentativas, e o app caía sempre no fallback sem IA. O script `scripts/testar-modelos-gemini.mjs` mostrou que outros modelos da mesma chave respondiam em cerca de 1 s (`gemini-3.5-flash-lite`, `gemini-flash-lite-latest`), enquanto os 2.5 já não existem para contas novas (404) e os Pro estão fora da cota grátis (429).

**Decisão.** `callGemini` tenta o modelo principal (`EXPO_PUBLIC_GEMINI_MODEL`) com metade do prazo e, se ele falhar por sobrecarga, modelo indisponível, cota ou demora, tenta o reserva (`EXPO_PUBLIC_GEMINI_FALLBACK_MODEL`, padrão `gemini-3.5-flash-lite`, que também lê imagem). Erros de chave (401/403) não tentam o reserva, porque valem para todos os modelos. Só se os dois falharem a tela usa o fallback sem IA.

**Alternativas.** *Trocar de vez para o modelo lite:* mais rápido, mas lê fotos com menos precisão. *Repetir o mesmo modelo várias vezes:* em sobrecarga prolongada só aumenta a espera.

**Consequências.** A IA continua funcionando quando um modelo fica sobrecarregado, com no máximo o tempo de duas chamadas. O nome dos modelos fica no `.env`, então dá para trocar sem mudar código.
