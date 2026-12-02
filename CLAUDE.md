# CLAUDE.md

Produto, MVP e fontes de conteúdo: ver `PRODUCT.md`. Ele é a referência para design, código e testes.

## Linha de chegada atual
Build instalável no iPhone (TestFlight ou Expo preview) em que o agente cliente completa os 4 roteiros da seção "Linha de chegada" do `PRODUCT.md`. "Compila" ou "testes passam" não contam como pronto.

## Fluxo de trabalho
1. **Design antes do código.** Telas novas ou mudanças visuais começam no Paper (MCP `paper`; o Paper Desktop precisa estar aberto com o arquivo do projeto). Gere 3 direções visuais e espere minha escolha. A cada ajuste, mostre antes e depois em artboards vizinhos, em light e dark. Só codifique telas que eu aprovei.
2. **Contexto antes de mudar.** Antes de mexer em arquitetura, modelo de dados ou numa tela existente, mostre como é hoje, os arquivos afetados e como ficaria. Mude só o necessário.
3. **Esforço proporcional.** Tarefa pequena não precisa de plano longo.
4. **Sessões paralelas** em `git worktree`, uma feature por sessão. Verifique conflitos antes do merge.

## Stack
Expo + TypeScript + Expo Router. Local-first: conteúdo em JSON no app, dados do usuário em `expo-sqlite`. Distribuição via EAS. Detalhes no `PRODUCT.md`.

## Arquitetura
- Cada feature tem um módulo de API (interfaces) e um módulo de implementação, em `src/modules/<nome>/api` e `src/modules/<nome>/impl`: `content`, `lesson-engine`, `progress`, `meditation`, `journal`, `ui`.
- Dias de prática são calculados a partir dos registros de prática. Não salve um contador de streak.
- Implementação importa API. API não importa API. Implementação não importa implementação.
- Exceções ficam declaradas em `module-rules.json`, e o CI falha quando uma regra é violada.
- O conteúdo das lições fica em `content/` (um arquivo por lição), nunca hardcoded em componentes.

## Conteúdo budista
- Todo trecho canônico precisa ter referência (ex.: SN 56.11). Não invente nem parafraseie citações atribuídas ao Buda.
- Use como fonte preferencial as traduções CC0 do Bhikkhu Sujato (SuttaCentral). Não use Bodhi nem Ṭhānissaro sem eu aprovar, por causa das licenças.
- Marque com `review: pending` no arquivo da lição toda tradução feita por IA.
- Sem vidas, punições ou mensagens de culpa na gamificação.

## Validação
- Um subagente "cliente", que não lê o código-fonte, testa a build distribuída seguindo os roteiros do `PRODUCT.md`. Ele relata bugs com passos para reproduzir, screenshot e tag testada.
- Ao fim de cada iteração, me mande screenshots ou vídeo do resultado.

## Versionamento
- `main` sempre estável. Crie uma tag a cada build distribuída (`v0.x.y`).
- Para regressões, compare tags e use `git bisect`.
