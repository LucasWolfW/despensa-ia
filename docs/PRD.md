# PRD – Despensa IA

**Disciplina:** Programação para Dispositivos Móveis (DM15SW) – UTFPR Dois Vizinhos · **Autor:** Lucas Giovane Wolf Wiebbelling · **Versão:** 1.1 (revisada na Etapa 3)

## 1. Problema

Uma parte grande dos alimentos comprados para casa vai para o lixo porque **as pessoas esquecem o que têm e quando vence**. Iogurtes no fundo da geladeira, carne esquecida, verdura que murcha. Isso acontece principalmente com estudantes e famílias que fazem compras grandes. Os apps de lista de compras existentes exigem digitar item por item, o que quase ninguém mantém, e não ajudam a decidir *o que cozinhar* com o que está para vencer.

## 2. Público-alvo

- **Estudantes que moram sozinhos ou em república:** compram pouco, cozinham de forma irregular e perdem perecíveis.
- **Famílias/responsáveis pelas compras:** compras grandes, vários locais de armazenamento (geladeira, freezer, armário).
- **Pessoas preocupadas com economia e sustentabilidade.**

## 3. Proposta de valor

Cadastrar as compras em segundos com uma **foto** (a IA identifica e estima a validade), receber um **aviso antes de vencer** e ter um **plano de refeições** que usa primeiro o que está para estragar.

## 4. Requisitos funcionais

| ID | Requisito | Prioridade |
|---|---|---|
| RF01 | O usuário pode criar conta com nome, e-mail e senha. | Alta |
| RF02 | O usuário pode entrar com e-mail e senha; a sessão permanece ativa ao reabrir o app. | Alta |
| RF03 | O usuário pode recuperar a senha por e-mail. | Média |
| RF04 | O usuário pode sair da conta; os dados locais são apagados do aparelho. | Alta |
| RF05 | O usuário vê a lista de itens da despensa ordenada pela validade, com destaque por cor (vencido, vence hoje, vence em até 3 dias, ok). | Alta |
| RF06 | O usuário pode buscar itens por nome e filtrar por situação (vencendo, vencidos) e por local (geladeira, freezer, armário). | Média |
| RF07 | O usuário pode cadastrar um item manualmente (nome, quantidade, unidade, local, validade, categoria, observações). | Alta |
| RF08 | O usuário pode ler o código de barras de um produto e o app preenche nome e categoria consultando o Open Food Facts. | Média |
| RF09 | O usuário pode fotografar compras, prateleira ou nota fiscal, e a IA sugere a lista de itens com quantidade, local e validade (impressa ou estimada). | Alta |
| RF10 | O usuário pode digitar uma lista em texto livre e a IA a converte em itens estruturados. | Média |
| RF11 | Itens sugeridos pela IA passam por uma tela de revisão, onde o usuário marca ou desmarca cada um antes de salvar. | Alta |
| RF12 | O usuário pode ver o detalhe, editar e excluir um item. | Alta |
| RF13 | O usuário pode registrar consumo (1 unidade ou tudo); quando a quantidade chega a zero, o item é removido. | Média |
| RF14 | O usuário pode gerar com IA um plano de refeições de 1 a 7 dias, priorizando itens que vencem antes, com preferências opcionais. | Alta |
| RF15 | O usuário pode salvar, listar e excluir planos de refeição. | Média |
| RF16 | O app agenda lembretes locais às 9h do dia anterior ao vencimento de cada item, se o usuário permitir notificações. | Média |
| RF17 | O app funciona sem internet usando o cache local e sincroniza as alterações pendentes quando a conexão volta. | Média |
| RF18 | O perfil mostra os totais de itens, itens vencendo e itens vencidos. | Baixa |

## 5. Requisitos não funcionais

- Nenhuma tela privada é acessível sem autenticação; as regras do Firestore isolam os dados por usuário.
- Nenhuma chave de API é versionada (uso de `.env`).
- A IA nunca grava dados sem revisão do usuário. Se a IA falhar ou responder fora do formato, há fallback.
- Toda listagem trata os estados de carregamento, vazio e erro.
- O app roda no Expo Go em dispositivo real, a partir de um clone limpo, seguindo o README.

## 6. Escopo

**Dentro do escopo:** tudo o que está listado em RF01–RF18, para um usuário com uma despensa.

**Fora do escopo:**

- Despensa compartilhada entre várias pessoas da casa.
- Lista de compras e integração com supermercados ou preços.
- Leitura automática do QR Code da NFC-e na SEFAZ. A foto da nota é interpretada pela IA.
- Informações nutricionais e controle de dieta.
- Upload de fotos para a nuvem (Firebase Storage): a foto é enviada só para a IA e não é guardada.
- Notificações push remotas (somente lembretes locais).
- Versão web/desktop.

## 7. Métricas de sucesso (para validação com usuários)

- Tempo para cadastrar 10 itens: com foto, menos de 1 minuto.
- Percentual de itens sugeridos pela IA aceitos sem edição: acima de 70%.
- Itens marcados como vencidos por mês: queda após 4 semanas de uso.

## Histórico de revisões

| Versão | Etapa | Mudança |
|---|---|---|
| 1.0 | Etapa 1 | Versão inicial. |
| 1.1 | Etapa 2/3 | RF10 (texto livre com IA) adicionado durante a implementação, pois também serve de fallback quando a câmera é negada. RF17 detalhado com fila de operações offline. Upload de fotos para o Storage passou para fora do escopo (ver ADR-03). |
