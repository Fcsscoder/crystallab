# Desenvolvimento incremental

## Fase 1 — implementada

Aplicação executável com catálogo, laboratório, motor puro, seis materiais, supercélulas, propriedades fundamentadas e testes. Seleção de átomos, projeções, tutorial e captura PNG foram incluídos por reutilizarem diretamente o núcleo da Fase 1.

Critérios de aceitação: build TypeScript/Vite, testes científicos, navegação e controles no Chromium desktop e celular, inspeção das capturas e ausência de vulnerabilidades conhecidas no lockfile instalado.

## Fase 2 — implementada: exploração avançada

1. Planos por `h u + k v + l w = n`, normal recíproca, recorte nas 12 arestas externas, ordenação e triangulação; validação de `(000)`, negativos, zeros, células não ortogonais, índices não coprimos e n distinto. Transparência, interseções e comparação de orientações.
2. Direções `[uvw]` na rede direta; seta central recortada e comprimento da translação informado separadamente. Convenção de três índices explícita; Miller–Bravais de quatro índices continua como extensão futura.
3. Distância e ângulo por clique ou lista; modos finito e periódico mínimo da célula unitária. Busca exata com limites da rede recíproca, não mero arredondamento das fracionárias. Pontos e modos limpos em mudanças incompatíveis.
4. Comparador com dois visualizadores, sincronização opcional de órbita/pan/zoom, modelos, projeções, presets, rotas compartilháveis e tabela com critérios, convenções, condições e fontes. Três investigações guiadas com explicações, sem antecipar os questionários da Fase 4.
5. Escalas macro/micro/rede/célula. Aparências de amostras estilizadas e tesselação de Voronoi sintética com orientações reproduzíveis, explicitamente sem simulação física. Fade e reenquadramento animado de apresentação; preferência por movimento reduzido respeitada. Sem representar todos os átomos de uma amostra macroscópica.
6. LOD por tamanho projetado e contagem, menor resolução de cortes grandes, descarte de representações inativas/buffers substituídos e diagnósticos de quadro. Teste de orçamento geométrico com 4.800 instâncias em viewports desktop/celular Chromium/SwiftShader. **Benchmark em GPUs/dispositivos físicos distintos permanece pendente**; não se promete FPS a partir de emulação.

Critérios de aceitação: testes puros para geometria/medidas/tesselação/estado, E2E para todas as ferramentas, sincronização real (rotação, pan, zoom ortográfico e desligamento), regressões da Fase 1, capturas inspecionadas e build estrito. Não foram adicionadas dependências.

## Fase 3 — defeitos

Modelo de operações independentes da renderização: vacancy, interstitial e substitution com IDs estáveis, semente pseudoaleatória, histórico de undo/redo e restauração. Testes devem validar reversibilidade, determinismo, concentração, conservação quando aplicável e operações em átomos de fronteira.

Discordâncias de aresta e helicoidais, contornos de grão, maclas e falhas de empilhamento começarão como geometrias educacionais com limitações explícitas. Nenhuma mudança quantitativa em dureza ou condutividade sem um modelo físico adequado. Relaxação não será implícita em deslocamentos manuais.

## Fase 4 — educação e interoperabilidade

Experimentos A–F com estados e feedback, incluindo fase γ do ferro com parâmetros e condições próprios. Não reutilizar o parâmetro de α-Fe como se descrevesse austenita. Relatórios, histórico, importação/exportação JSON validada e configuração por URL, tutorial contextual e apresentação para professores.

Importação CIF exige parser real, operações de simetria validadas sem `eval`, ocupações parciais, grupos/origens, unidades, incertezas, deduplicação e mensagens para recursos não suportados. Não tratar uma unidade assimétrica como a base completa.

PDF somente após esquema de relatório, fontes e verificação de layout. Não há botão de PDF nesta entrega.

## Limites técnicos atuais

- TypeScript estrito, sem linter separado nesta fase; compilação e testes são os controles automatizados.
- Testes E2E em Chromium com renderização por software. Não substituem benchmark GPU, auditoria assistiva ou teste em Safari/Firefox e dispositivos físicos.
- Prévia por material usa um contexto WebGL; ao sair do catálogo os canvases são desmontados. Se o catálogo crescer, usar uma cena compartilhada com viewports/scissor ou miniaturas estáticas.
- Chunk 3D separado ainda é o maior recurso da aplicação. O motor não faz cálculos dentro de `useFrame` e o canvas fica ocioso sem mudanças.
- A captura PNG exporta o canvas transparente, não os painéis ou rótulos HTML das medições. Linhas e geometria permanecem na imagem; letras A/B/C e o valor flutuante da régua não. Tema e controles permanecem externos à imagem.
- Não há persistência de experimentos, servidor, autenticação ou analytics; apenas a preferência de tema é salva localmente. As rotas do comparador preservam os dois materiais, não toda a configuração da cena.
