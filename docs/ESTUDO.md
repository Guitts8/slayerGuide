# Guia de estudo do slayerGuide

Este guia explica como o app funciona por dentro, por que cada decisão foi tomada e o que pode cair numa entrevista. Leia com o código aberto ao lado.

## 1. A ideia em uma frase

O jogo não publica fórmulas de dano, então o app não calcula nada: ele é um **motor de regras**. Cada dica é um dado com gatilho, prioridade, confiança e fonte. O app roda todas as regras contra o seu perfil e mostra as que valem para você, explicando por quê.

## 2. O caminho de um dado, do formulário até o cartão

1. **Formulário** (`src/ui/ProfileForm.tsx`): você preenche nível, fase, promoção etc. Cada mudança cria um novo objeto `Profile`; o estado antigo não é alterado.
2. **Persistência** (`src/ui/storage.ts`): o `App` salva o perfil no `localStorage` a cada mudança.
3. **Motor** (`src/engine/recommend.ts`): a função `recommend(profile, rules)` passa cada regra por `evaluate` e guarda as que valem.
4. **Avaliação** (`src/engine/conditions.ts`): `evaluate` percorre a árvore da condição. Quando uma folha é verdadeira, ela devolve também o **motivo** (o campo, o valor que você tem e o limite da regra).
5. **Ordenação:** por prioridade (Agora, Em seguida, Rotina, Bom saber). Dentro de cada grupo, primeiro o que foi disparado pelos seus números, depois as dicas gerais, e por fim a ordem do arquivo. O `sort` do JavaScript é estável, por isso a ordem do arquivo se mantém nos empates.
6. **Texto** (`src/i18n/explain.ts`): transforma cada motivo numa frase no idioma escolhido, por exemplo "Gold costuma vir por volta do nível 300; você está no 320."
7. **Cartão** (`src/ui/Results.tsx`): mostra a dica, a checklist (se houver), os motivos e, ao abrir "Por que funciona", o texto completo e as fontes.

## 3. Conceitos e por que foram usados

### Regras como dados (data-driven)
As 60 regras estão em JSON (`src/data/rules/`), e o código não sabe nada sobre Slayer Legend além do que está nos dados. Corrigir uma dica é mudar um arquivo de conteúdo, sem mexer em lógica. Foi assim que você revisou as regras na planilha antes de virarem código.

### Uma pequena linguagem de condições
Uma condição é um objeto com uma única chave de tipo:
- `always`: vale sempre (dica geral).
- `num`: compara um número do perfil com `gte` (maior ou igual) e/ou `lt` (menor que).
- `flag`: uma caixa marcada.
- `is`: uma escolha, como `stuck` ser `promotion`.
- `promo`: a promoção atual ou a próxima.
- `gear`: compara arma ou acessório, como `"Mythic G1"`.
- `fact`: um fato calculado (abaixo).
- `all`, `any`, `not`: combinam as outras, como E, OU e NÃO.

Isso é um padrão conhecido (*Specification* / *Interpreter*): a regra descreve **o quê**, e o `evaluate` sabe **como** checar.

### Fatos derivados
Alguns gatilhos precisam de conta. Por exemplo, "promoção atrasada" compara o seu nível com o nível típico da próxima promoção, que está na tabela de `promotions.ts`. Isso fica em código (`src/engine/facts.ts`), e cada fato devolve os números usados para que a explicação possa citá-los.

### Tipos de união discriminada (TypeScript)
`Condition` e `Reason` são uniões: cada variante tem um formato. O `switch` em `explainReason` cobre todos os `kind`; se alguém criar um tipo novo de motivo e esquecer de tratá-lo, o compilador reclama. Esse é o benefício do `strict` no `tsconfig.json`.

### Validação na entrada, juntando todos os erros
JSON não tem tipos. `validateRules` confere cada regra (id, prioridade, campos da condição, textos nos dois idiomas, fonte com `https://`) e só lança o erro no final, com **todos** os problemas juntos. Mesmo princípio do `engagement.py` do pentestReport.

### Teste de alcançabilidade
`tests/rules-data.test.ts` tem seis jogadores de exemplo. Juntos, eles precisam disparar todas as 60 regras. Se uma condição nunca pode ser verdadeira (por exemplo, `stage >= 500` e `stage < 100` ao mesmo tempo), o teste falha.

### Dados não confiáveis no localStorage
`parseProfile` trata o que vem do `localStorage` como entrada externa: pode ser de uma versão antiga do app ou ter sido editado à mão. Cada campo é validado separadamente; um valor ruim volta ao padrão sem derrubar o resto.

### PWA (app instalável e offline)
- `manifest.webmanifest`: nome, ícones e cores; é o que permite "Adicionar à tela inicial".
- `sw.js` (service worker): guarda os arquivos para funcionar offline. Um plugin no `vite.config.ts` gera a lista de arquivos de cada build e um nome de cache novo, e o service worker apaga os caches antigos ao ativar.
- Páginas usam *network first* (a versão nova aparece quando há internet); os arquivos com hash no nome usam *cache first*, porque nunca mudam.

### Content Security Policy
O build injeta uma CSP rígida (`default-src 'self'`, sem script inline). Mesmo que algum texto malicioso entrasse na página, o navegador não carregaria scripts de fora. Ela é aplicada só no build porque o servidor de desenvolvimento do Vite usa scripts inline.

### Internacionalização
`src/i18n/strings.ts` tem um objeto `en`, e o `pt` é declarado com o mesmo tipo (`Strings`). Se faltar uma chave em português, o TypeScript acusa. Números passam por `Intl.NumberFormat` ("1,000" em inglês, "1.000" em português), e as escalas têm singular e plural ("1,2 quintilhão", "60 quintilhões").

## 4. Decisões e alternativas descartadas

| Decisão | Alternativa | Por que não |
| --- | --- | --- |
| Motor de regras explicável | Calculadora de dano | O jogo não publica fórmulas; uma calculadora inventaria números. |
| JSON validado à mão | Biblioteca de schema (zod) | Menos uma dependência; o validador tem cerca de 200 linhas e testes próprios. |
| `localStorage` | Backend com login | Não há nada para compartilhar; privacidade de graça e zero custo de servidor. |
| Service worker escrito à mão | vite-plugin-pwa | Para um app deste tamanho, 30 linhas que você entende valem mais que uma dependência. |
| Base relativa (`./`) no Vite | `/slayerGuide/` fixo | O mesmo build funciona em qualquer caminho do GitHub Pages. |

## 5. Perguntas de entrevista

1. Por que você escolheu um motor de regras em vez de uma calculadora? *(Sem fórmulas públicas; honestidade sobre o que se sabe.)*
2. Como o app explica por que uma dica apareceu? *(Cada folha verdadeira devolve um `Reason` com campo, valor e limite; fatos derivados devolvem seus parâmetros.)*
3. O que acontece se alguém escrever uma regra com um campo que não existe? *(O validador falha no carregamento e no teste, listando todos os erros.)*
4. Como você garante que nenhuma regra é impossível de disparar? *(Teste de alcançabilidade com jogadores de exemplo.)*
5. Por que o `sort` estável importa aqui? *(Mantém a ordem definida pelo autor do conteúdo dentro de cada prioridade.)*
6. Como funciona o modo offline e como você evita servir uma versão velha? *(Nome de cache por build; network first para a página.)*
7. O que a CSP protege neste app, que não tem backend? *(Injeção de script; a página não pode falar com outros domínios.)*
8. Como você trataria uma regra que depende de dois idiomas com plural diferente? *(Singular e plural separados nas strings; `Intl.NumberFormat`.)*

## 6. Exercícios

1. Crie uma regra nova em `farming.json` que apareça quando o jogador estiver acima da fase 1.200. Rode `npm test` e veja o teste de alcançabilidade falhar até você ajustar um jogador de exemplo.
2. Adicione um campo `luckLevel` ao perfil: tipo em `profile.ts`, rótulo nos dois idiomas, campo no formulário e uma regra que o use.
3. Escreva um fato `promotionCloseByLevel` que fique verdadeiro quando faltarem menos de 30 níveis para o nível típico da próxima promoção, com teste.
4. Faça o app mostrar quantas regras de cada fonte (Wiki, Guia externo...) apareceram para o jogador.

## 7. Versão 2: o que mudou depois do primeiro teste

O primeiro teste de verdade, com a sua conta, mostrou três problemas. Cada um virou uma decisão de projeto.

### Meta sem caminho não ajuda
A checklist dizia "ATK base: 3 quintilhões, mínimo 60", mas não dizia o que fazer. Agora cada item que falta tem uma lista de passos em `src/data/paths.json`, ligada pela chave do item (`baseAtk`, `deathStrikePct`, `weapon`...). A função `stepsFor` (`src/engine/guidance.ts`) devolve só os passos que valem para você: um passo pode ter `when`, a mesma linguagem de condições das regras, e some quando não se aplica (Over Points antes do nível 400, Crítico 100 depois de já ter chegado nele). Quando a meta é uma arma Immortal, o motor troca para os passos da Orr (`orr`), porque o caminho é outro: fundir cinco Mythic G1.

### O ouro é a raiz de quase tudo
Como todo nível de ATK é comprado com ouro, o plano ganhou a seção 3, com as camadas de renda de `src/data/gold.json`. Cada camada tem uma condição `unlock` e, se puder estar bloqueada, um `unlockHint` dizendo como liberar; o validador recusa uma camada bloqueável sem essa dica.

### Estado do perfil que muda de formato
"Travado" era uma escolha única, mas dá para estar travado numa fase e numa promoção ao mesmo tempo. Virou duas caixas (`stuckStage`, `stuckPromotion`). Quem já tinha um perfil salvo no formato antigo não perde nada: `parseProfile` lê o campo antigo `stuck` e converte. Isso se chama **migração de dados**, e aparece em qualquer app que guarda estado do usuário.

### Identidade visual compartilhada
A interface segue o design system Security Tooling (o mesmo do logAnalyzer e dos relatórios de segurança): seções numeradas, linhas finas, cantos retos, prioridade escrita com quadrado (■ AGORA) e números em fonte mono. A cor de acento é o azul da aba de software do portfólio. As fontes são servidas pelo próprio site (pacotes Fontsource), porque a CSP não deixa a página buscar nada fora do próprio domínio.

### Perguntas novas de entrevista
1. Por que os passos ficam em dados e não em código? *(Conteúdo muda mais que lógica; validação na carga; o mesmo `checkCondition` serve para regras, passos e camadas.)*
2. Como você mudou o formato do perfil sem apagar os dados de quem já usava? *(Migração no `parseProfile`, com teste.)*
3. Por que fontes auto-hospedadas? *(CSP `default-src 'self'`, privacidade e funcionamento offline.)*

### Exercício
5. Adicione uma camada de ouro nova em `gold.json` com `unlock` de fase 500 e sem `unlockHint`. Rode `npm test` e leia a mensagem do validador.

## 8. Versão 3: o que fazer primeiro

Você pediu a resposta na ordem "o que fazer agora", com o porquê depois. Isso mudou a estrutura do resultado, não o motor de regras.

### Uma lista, uma ordem justificada
`buildPlan` (`src/engine/plan.ts`) recebe as regras que valeram e a checklist da próxima promoção e devolve uma lista só, nesta ordem:
1. **Bloqueios**: regras de prioridade "Agora" disparadas pelos seus números (promoção atrasada, luta de promoção perdida, parede de fase).
2. **Metas da próxima promoção** que faltam, com multiplicadores primeiro (arma, classe) e incrementos depois (ATK base, Death Strike...).
3. **O gargalo da sua fase** (BOT-01 a 03: ouro antes da Ether, cubos e pedras no meio, moedas limitadas no fim) e as outras dicas pessoais.

Rotina, "bom saber" e dicas gerais ficam fora da lista, em seções de referência. Essa ordem vem da própria wiki: primeiro a promoção, depois o essencial da luta, por último o farm; e "multiplicadores antes de incrementos".

### Por que a ordem fica no código e não nos dados
A prioridade de cada regra está no JSON, mas a ordem entre tipos diferentes de passo (regra contra meta da checklist) é uma decisão de produto, então mora num lugar só, testado em `tests/plan.test.ts`.

### Pergunta de entrevista
Como você decidiu a ordem dos passos? *(Pela ordem de diagnóstico da wiki, implementada numa função pura com testes que fixam a ordem para perfis de exemplo.)*
