# Diário de bordo de uso de IA – Despensa IA

Ferramentas usadas: **Claude (Anthropic)**, como assistente de produto, arquitetura e código, e **Google Gemini**, como funcionalidade do próprio app.

> Registro honesto: grande parte da documentação e do código desta entrega foi gerada com o Claude a partir das minhas instruções. Revisei as decisões abaixo e sou responsável pelo que foi entregue. Os itens 13 e 14 registram o teste no emulador Android (Expo Go) em 30/11/2026.

| # | Data | O que foi pedido | O que veio | Aceito | Recusado / alterado e por quê |
|---|---|---|---|---|---|
| 1 | 25/11/2026 | Ler o enunciado do trabalho e propor um tema que não repetisse os do fórum (ManaTrade, TechPath, Inventário do Lab, Carona Campus, Finanças, Onde Foi Meu Dinheiro, Treino Possível, Estante de livros, Controle de Rebanho). | Tema "Despensa IA", contra o desperdício de alimentos, com IA lendo foto das compras. | Tema e nome. | Descartada a ideia de "chat de receitas": seria o chatbot genérico que o enunciado proíbe. |
| 2 | 25/11/2026 | Escrever o PRD com requisitos numerados e fora de escopo. | PRD com RF01–RF18. | Quase todo. | A leitura do QR da NFC-e na SEFAZ ficou fora do escopo: cada estado tem um portal diferente e não existe API pública estável. |
| 3 | 25/11/2026 | Propor a modelagem do Firestore. | Subcoleções por usuário; inicialmente validade como `Timestamp`. | Subcoleções. | **Recusei Timestamp** e troquei por string `AAAA-MM-DD`: fuso horário deslocava o dia de vencimento (ADR-01). |
| 4 | 25/11/2026 | Como esconder a chave do Gemini? | Sugestão de Cloud Function como proxy. | `.env` + `.env.example` + `.gitignore`. | **Recusei a Cloud Function** porque exige o plano Blaze (pago). O risco foi documentado no ADR-04. |
| 5 | 25/11/2026 | Gerar o serviço de IA de extração de itens. | Chamada REST ao Gemini com `responseSchema`. | Sim. | Acrescentei a validação campo a campo, o limite de 40 itens e o fallback `naiveParse`: o enunciado exige que a IA continue utilizável quando a API falhar. |
| 6 | 25/11/2026 | A IA deve salvar direto o que identificar na foto? | Opção de salvar automaticamente. | Não. | **Recusado:** criamos a tela "Revisar itens". A IA erra quantidades e confunde produtos parecidos, então o usuário confirma antes de gravar. |
| 7 | 25/11/2026 | Guardar a foto no Firebase Storage? | Sugestão de salvar a foto junto com o item. | Não. | **Recusado** por privacidade e custo, sem ganho para o usuário (ADR-03). |
| 8 | 25/11/2026 | Plano de refeições. | Prompt com a despensa ordenada por validade e saída em JSON. | Sim. | Acrescentado o filtro que descarta "ingredientes" que não existem na despensa (alucinação) e o plano de fallback sem IA. |
| 9 | 25/11/2026 | Proteger telas privadas. | Verificar `user` em cada tela. | Não. | Trocado por duas árvores de navegação (pública/privada), mais seguro (ADR-05). |
| 10 | 25/11/2026 | Gerar as telas, a navegação e os estados de carregamento/vazio/erro. | Componentes `Loading`, `EmptyState`, `ErrorState`, `Banner`. | Sim. | — |
| 11 | 26/11/2026 | Comparar o projeto com os exemplos do professor (repositório da disciplina) e alinhar. | Atualização do Expo SDK 54 para 57 e migração de React Navigation para Expo Router, com `Stack.Protected` como nas aulas. | Sim. | Mantido o Gemini (o enunciado recomenda) em vez do OpenRouter do exemplo, e mantidas as chaves do Firebase no `.env` em vez de fixas no código. Para a foto, que não cabe num parâmetro de URL, criado `handoff.js` (ADR-06). |
| 12 | 26/11/2026 | Teste no simulador com Firebase e Gemini reais. | A IA respondia HTTP 404: o Google desativou o `gemini-2.5-flash` para contas novas. | Troca para `gemini-3.8-flash`. | O fallback sem IA funcionou como planejado (a lista foi separada por vírgulas). Também escondemos o código HTTP da mensagem ao usuário, como no exemplo da disciplina. |
| 13 | 30/11/2026 | Teste no Android (emulador Pixel, Android 16) com Expo Go: login, despensa, cadastro, revisão, câmera e plano de refeições. | Login com a conta de teste, lista com filtros e aviso de itens vencendo, cadastro pela tela "Revisar itens" e permissão de câmera funcionaram. | Fluxos principais funcionando no Android. | Expo Go avisa que push notifications não existem no Android desde o SDK 53 (as notificações locais continuam). Aparece também um aviso do expo-router ("state update" antes de montar) na inicialização, sem efeito visível. A pré-visualização da câmera do emulador ficou preta. Corrigir em um *development build* fica como próximo passo. |
| 14 | 30/11/2026 | Teste da IA: lista em texto livre ("2 caixas de leite, meio kg de patinho, 1 alface, 6 ovos, 1 pacote de arroz"), foto pela câmera e plano de 3 dias. | A API do Gemini respondeu HTTP 503/404 em todos os modelos durante o teste (instabilidade do Google). O app mostrou "O serviço de IA está instável agora" e usou os fallbacks: a lista virou 5 itens, a foto caiu na tela de erro com "Tentar novamente"/"Cadastrar manualmente" e o plano mostrou as prioridades da despensa sem IA. | Fallbacks: o app continuou utilizável sem a IA, como exige o enunciado. | O `naiveParse` mantém a unidade no nome ("caixas de leite", "meio kg de patinho") e coloca tudo na Geladeira (inclusive o arroz), por isso a revisão humana antes de salvar continua necessária. Teste com fotos reais de compras e nota fiscal fica pendente de a API voltar. |

## Uso do Gemini dentro do app

- **Prompt de extração:** está em `src/services/gemini.js` (`EXTRACT_PROMPT`). As regras pedem nomes curtos em português, agrupar itens repetidos, ignorar o que não é alimento e "não inventar itens".
- **Prompt do plano:** usa somente os itens da despensa, prioriza os que vencem antes e ignora os vencidos.
- **Temperatura 0.2:** queremos respostas consistentes, não criativas.

## Lições aprendidas

- Pedir JSON com schema reduz muito as respostas fora do formato, mas não elimina a necessidade de validar.
- A IA é ótima para *estruturar entrada bagunçada* (foto, texto livre) e ruim para *decidir sozinha*, por isso a revisão humana.
