# PRODUCT.md: app de ensinamentos budistas (nome provisório: "Caminho")

> Brief do produto para o Claude Code. Fica na raiz do repositório e é a referência para design, código e para o agente cliente.

## Ideia

Ensinar budismo em lições curtas e progressivas, como no Duolingo, mas com ritmo calmo: cada lição termina numa prática breve (respiração, reflexão ou meditação guiada). Aprender e praticar no mesmo app.

## Público

- Iniciantes curiosos sobre budismo, sem conhecimento prévio.
- Quem já medita e quer entender a base dos ensinamentos.
- Idioma inicial: português (Brasil).

## Princípios de produto

1. **Gamificação gentil.** Nada de vidas, punição ou alerta de "você vai perder sua ofensiva". Contagem de "dias de prática" sem culpa, com pausa permitida. O app não pode criar ansiedade num conteúdo sobre desapego.
2. **Fonte sempre visível.** Todo trecho de texto canônico mostra a referência (ex.: SN 56.11). Nenhuma "frase do Buda" sem fonte; há muitas citações falsas circulando.
3. **Respeito às tradições.** Apresentar Theravāda, Mahāyāna, Zen e Vajrayāna sem dizer qual é a "certa". Começar pelos ensinamentos comuns a todas.
4. **Pouco tempo por dia.** Lição de 3 a 7 minutos, prática de 1 a 10 minutos.

## MVP

### Linha de chegada (fora do código)
Build instalável no iPhone do usuário (TestFlight ou Expo preview) em que o agente cliente consegue:
1. abrir o app pela primeira vez e fazer o onboarding;
2. completar as 5 lições da Unidade 1;
3. fazer uma sessão de meditação com timer;
4. fechar e reabrir o app e ver progresso e dias de prática salvos.

### Features do MVP
- **Trilha (path)** com unidades e lições desbloqueadas em sequência.
- **Unidade 1: As Quatro Nobres Verdades** (5 lições: sofrimento, origem, cessação, caminho, revisão).
- **Tipos de exercício:**
  - micro-leitura de um trecho com fonte;
  - múltipla escolha;
  - associar termo em pāli e significado (dukkha, taṇhā, nirodha, magga...);
  - ordenar itens (ex.: fatores do Nobre Caminho Óctuplo);
  - reflexão aberta (texto livre salvo num diário local, sem nota);
  - prática guiada curta ao fim da lição.
- **Modo meditação:** timer configurável, som de fundo opcional (chuva, fogueira, silêncio), sino de início e fim.
- **Progresso local:** lições concluídas e dias de prática.
- Light e dark mode.

### Fora do MVP (próximas unidades e versões)
- Unidades: Três Joias, Cinco Preceitos, Nobre Caminho Óctuplo, Karma, As Três Características (anicca, dukkha, anattā), Mettā, Escolas do budismo.
- Áudio guiado narrado, conta e sincronização na nuvem, lembretes, widgets, Android publicado.

## Conteúdo

- O conteúdo fica separado do código, em arquivos versionados (JSON ou Markdown com frontmatter) em `content/`, um arquivo por lição.
- **Licenças das fontes (verificar antes de usar cada texto):**
  - Traduções do Bhikkhu Sujato no SuttaCentral estão em domínio público (CC0) e podem ser usadas, inclusive comercialmente. Fonte preferida.
  - Traduções do Ṭhānissaro Bhikkhu são CC BY-NC (só uso não comercial).
  - Traduções do Bhikkhu Bodhi (Wisdom Publications) são CC BY-NC-ND (não comercial e sem obras derivadas, então não dá para traduzir ou adaptar).
- Traduções para o português feitas com IA a partir de textos CC0 precisam de revisão humana, de preferência por alguém com formação no tema.

## Stack (decidida)

- **Expo (React Native) + TypeScript**, com Expo Router para navegação.
- **Local-first no MVP, sem backend:** conteúdo em JSON empacotado no app; dados do usuário em `expo-sqlite`.
- **Áudio:** `expo-audio` para sons de fundo e sino.
- **Build e distribuição:** EAS Build + EAS Submit (TestFlight) e EAS Update para iterações rápidas.
- **Agente cliente:** testes caixa-preta com Maestro no simulador e/ou Playwright no Expo web.
- **Regras de módulo:** pastas `src/modules/<nome>/api` e `src/modules/<nome>/impl`, checadas no CI com dependency-cruiser.
- Conta e sincronização (v2) ficam fora do MVP.

### Módulos (API e implementação separados)
- `content`: carregar unidades, lições e exercícios
- `lesson-engine`: executar uma lição e avaliar respostas
- `progress`: progresso e dias de prática
- `meditation`: timer, sons e sino
- `journal`: reflexões do usuário
- `ui`: design system (tokens e componentes vindos do Paper)

## Design

- Feito no **Paper** (app desktop no Mac) via MCP antes de codar: 3 direções visuais, escolha, depois antes/depois a cada ajuste.
- Telas do MVP: onboarding, trilha, lição (um frame por tipo de exercício), fim de lição com prática, meditação, progresso.
- Clima visual: calmo e acolhedor, com bastante respiro na tela e animações lentas. Evitar estética "gamer" saturada.
