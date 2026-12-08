# Convenções científicas

## Modelo

O catálogo armazena vetores **a**, **b**, **c** em Å e uma lista de posições fracionárias independentes dentro de `[0,1)³`. Para cada translação inteira `(i,j,k)`, o motor calcula:

`r = (i+u)a + (j+v)b + (k+w)c`.

O motor aceita parâmetros triclínicos gerais. A inversão usa os vetores recíprocos duais, sem o fator 2π; o volume usa o produto misto absoluto. Não se usa `a³` para células não cúbicas.

As bases CCC/CFC do catálogo já contêm os pontos de centragem da célula convencional. Não se deve interpretá-las como a base mínima de uma célula primitiva de Bravais: a CCC tem 1 átomo na primitiva, 2 na convencional; a CFC tem 1 na primitiva, 4 na convencional. O diamante tem base de 2 átomos sobre a rede F e 8 na célula cúbica convencional.

O Mg usa uma célula hexagonal de translação de base losangular, com 2 átomos. O prisma hexagonal regular frequentemente chamado de “célula convencional HC” em livros introdutórios contém três dessas células: 6 átomos efetivos e três vezes o volume. A interface explicita essa distinção. O prisma de seis lados não é desenhado nesta fase.

## Registros consultados em 16/10/2026

| Material   | Parâmetros usados (Å)  | Grupo        | Base efetiva | Fonte                                                                                                                                                                          |
| ---------- | ---------------------- | ------------ | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Ferro α    | a = 2,8664             | Im3̅m, 229    | 2 Fe         | [Handbook of Mineralogy, Iron](https://rruff.geo.arizona.edu/doclib/hom/iron.pdf)                                                                                              |
| Cobre      | a = 3,61491            | Fm3̅m, 225    | 4 Cu         | [AFLOW A_cF4_225_a-001, CIF](https://aflow.org/p/A_cF4_225_a-001/aflow.cif)                                                                                                    |
| Magnésio   | a = 3,2093; c = 5,2106 | P6₃/mmc, 194 | 2 Mg         | [AFLOW A_hP2_194_c-001, CIF](https://aflow.org/p/A_hP2_194_c-001/aflow.cif), Batchelder e Raeuchle, Phys. Rev. 105, 59 (1957)                                                  |
| Diamante   | a = 3,566990           | Fd3̅m, 227    | 8 C          | [IUCr, Nespolo et al. (2008)](https://journals.iucr.org/a/issues/2008/01/00/sc5006/), valor de Hom et al. (1975); [AFLOW para geometria](https://aflow.org/p/A_cF8_227_a-001/) |
| Grafite 2H | a = 2,464; c = 6,711   | P6₃/mmc, 194 | 4 C          | [AFLOW A_hP4_194_bc-001, CIF](https://aflow.org/p/A_hP4_194_bc-001/aflow.cif), [Handbook](https://rruff.geo.arizona.edu/doclib/hom/graphite.pdf)                               |
| Quartzo α  | a = 4,914; c = 5,406   | P3₁21, 152   | 3 Si + 6 O   | [AFLOW A2B_hP9_152_c_a-001, CIF](https://aflow.org/p/A2B_hP9_152_c_a-001/aflow.cif)                                                                                            |

Ângulos cúbicos: α = β = γ = 90°. Nos eixos hexagonais: α = β = 90°, γ = 120°. O quartzo tem **sistema trigonal** e rede hP em eixos hexagonais. Não é uma estrutura metálica compacta. O enantiomorfo nº 154 também existe, mas o modelo escolhido é o nº 152.

Os arquivos consultados não registram de modo uniforme temperatura e pressão de medição. Por isso a interface não atribui uma temperatura exata inventada. Os modelos são estáticos, não extrapolam os parâmetros para outras condições. A fase α do ferro é escolhida por identidade, não por um controle térmico.

No diamante, o valor `a = 3,55 Å` presente no CIF ilustrativo AFLOW foi substituído pelo valor experimental identificado no artigo IUCr. A geometria usa origem num átomo em `(0,0,0)` (origem 1), com translações F e deslocamento `(1/4,1/4,1/4)`.

No quartzo, Si ocupa `(0,4699;0;1/3)` e O `(0,413;0,2668;0,214)`. As seis operações do CIF nº 152 são expandidas explicitamente e reduzidas módulo 1. Isso evita misturar coordenadas de referências com origens ou quiralidades distintas. Os testes verificam 4 O por Si e 2 Si por O, com distâncias de aproximadamente 1,6 Å.

## Contagem e fronteiras

`supercell(..., false)` usa a convenção semiaberta para obter o número físico de átomos: `Nbase × na × nb × nc`. O renderizador usa `closed=true` para mostrar cópias periódicas nas faces superiores quando a base contém coordenadas zero. Essas cópias não entram novamente na densidade ou no número de átomos efetivos. A interface informa separadamente esferas visíveis e átomos efetivos.

## Propriedades

- Densidade teórica: soma das massas molares dos átomos da base dividida por `Nₐ V`, com `1 Å³ = 10⁻²⁴ cm³` e `Nₐ = 6,02214076 × 10²³ mol⁻¹`. Massas molares representativas arredondadas (g/mol): Fe 55,845; Cu 63,546; Mg 24,305; C 12,011; Si 28,085; O 15,999. São valores usuais de tabelas de pesos atômicos para composição isotópica terrestre, não medições de uma amostra específica; alguns elementos possuem intervalos naturais. [CIAAW](https://ciaaw.org/atomic-weights.htm).
- FEA CCC ideal: `π√3/8 ≈ 0,680175`.
- FEA CFC e HC ideais: `π/(3√2) ≈ 0,740480`. Na HC é exigido `c/a = √(8/3)`. O Mg tem razão real diferente; o valor mostrado é identificado como ideal.
- Diamante, grafite e quartzo não recebem um FEA metálico. Um modelo de raios e ocupação adequado seria necessário para atribuir outro valor.
- Coordenação periódica CCC 8 e CFC 12. HC: 12 vizinhos agrupados em duas subcamadas de 6 no Mg real. Diamante: 4; grafite: 3 vizinhos covalentes no plano; quartzo: 4 O em torno de Si e 2 Si em torno de O.

Os cortes de validação são locais ao material e não constituem uma regra universal para extrair ligações de qualquer CIF. `neighbors` consulta imagens em `[-2,2]³`, suficientes para as primeiras camadas das células do catálogo; não é um algoritmo geral para redes arbitrariamente mal condicionadas ou raios muito grandes.

## Representação visual

- Todas as posições, vetores, distâncias e volumes usam a métrica da célula escolhida.
- Os raios das esferas são de exibição. “Esferas ampliadas” não pretende reproduzir um empacotamento de esferas rígidas em contato.
- O modo “Esferas cortadas na célula” é um modelo geométrico sólido: a esfera é aproximada por uma malha e intersectada com os seis semiespaços da célula ou supercélula. Os planos são obtidos da base recíproca, inclusive para células não ortogonais, e os cortes recebem tampas planas com normais próprias. Centros de átomos em células vizinhas também são incluídos quando suas esferas podem intersectar o volume escolhido. Somente a fronteira externa é cortada em supercélulas.
- Nesse modo, os metais usam metade da menor distância periódica entre vizinhos como raio de esferas em contato. É uma convenção geométrica, não uma medição do tamanho de um átomo. No Mg, a razão c/a real difere da ideal; algumas vizinhanças não ficam em contato. Os demais materiais usam raios ilustrativos por elemento. Nenhum novo FEA ou propriedade é inferido a partir desses raios.
- Para células cúbicas, uma esfera centrada numa face contribui com metade e num vértice com um oitavo. Os testes verificam a soma de 4 esferas equivalentes na CFC e de 2 na CCC, o fechamento das malhas e os cortes oblíquos. A aproximação poligonal tem discretização finita; não é uma operação analítica sobre densidade eletrônica.
- As arestas são guias geométricas, não ligações químicas.
- Metais: nenhuma linha entre pares é rotulada como ligação metálica localizada.
- Diamante: pares C–C até 1,7 Å; grafite: até 1,6 Å, sem ligação covalente intercamadas; quartzo: apenas pares Si–O até 1,8 Å. A amostra exibida é finita; átomos de superfície podem aparentar coordenação incompleta.
- Luz, reflexos e cores são recursos visuais. Não representam dados espectroscópicos.
- Não há movimento térmico, minimização de energia ou cálculo de propriedades alteradas por defeitos.

## Verificação

Os testes de domínio cobrem ida e volta fracionária/cartesiana (incluindo célula triclínica), volume, dualidade recíproca, contagens, fronteiras, distâncias de contato CCC/CFC, coordenações dos seis materiais, conectividade Si–O, ausência de ligação intercamadas no grafite, densidades aproximadas, FEA ideal, estequiometria, fontes e integridade das bases.

O catálogo é uma transcrição explícita dos registros acima, não um importador CIF. Não é necessário acesso à Materials Project nem chave de API.

## Fase 2 — planos e direções

A base recíproca dual é definida por `a*·a = 1`, `a*·b = a*·c = 0`, com relações cíclicas, **sem 2π**. O plano é `h u + k v + l w = n`; em cartesianas, `g·r = n`, onde `g = h a* + k b* + l c*`. O espaçamento métrico associado é `d = 1/|g|`. Não usamos a fórmula cúbica `a/√(h²+k²+l²)` como regra universal. Referências: [IUCr, Miller indices](https://dictionary.iucr.org/Miller_indices), [IUCr, Reciprocal lattice](https://dictionary.iucr.org/Reciprocal_lattice) e [IUCr, The reciprocal lattice](https://www.iucr.org/what-we-do/education/pamphlets/reciprocal-lattice).

O polígono é a interseção do plano com as 12 arestas do paralelepípedo **externo** da célula/supercélula; vértices coincidentes são deduplicados, ordenados na base tangente e triangulados. Um contato apenas numa aresta ou vértice não define uma área e não é desenhado como face. A normal é recíproca mesmo para células oblíquas. Os limites de índices na interface são −12 a 12; `(000)` é inválido. `n` inteiro seleciona um membro da série; `n` fracionário permite uma seção intermediária paralela. Índices não coprimos não são reduzidos automaticamente: `(200)` tem espaçamento associado diferente de `(100)`. O módulo é geométrico: não modela fatores de estrutura, planos atômicos específicos da base, extinções por centragem/grupo espacial ou intensidades de difração.

A direção `[uvw]` segue **r** = `u a + v b + w c` na rede direta. A seta é transladada ao centro da amostra e limitada às suas faces: a extensão visual não precisa coincidir com uma translação completa. A interface mostra o comprimento da combinação direta separadamente. Em células não cúbicas, não se confunde `[hkl]` com a normal de `(hkl)`. Nos eixos hexagonais/trigonais do catálogo usamos três índices, não a notação de quatro índices Miller–Bravais. O ângulo entre planos mostrado é o ângulo de 0° a 180° entre **normais orientadas**, sem redução automática ao ângulo agudo. [IUCr, Direction indices for crystal lattices](https://journals.iucr.org/j/issues/2017/05/00/gj5187/index.html).

## Fase 2 — medições e periodicidade

- Modo finito: distância euclidiana entre as posições exibidas. No ângulo A–B–C, B é o vértice.
- Modo periódico: a periodicidade é sempre a **célula unitária de referência**, não a caixa da supercélula. Para distância procura-se a imagem de B mais próxima de A. Para ângulo, as imagens de A e C são escolhidas independentemente como as mais próximas de B. Empates mantêm uma imagem determinística; não se afirma unicidade em fronteiras de Voronoi.
- Busca exata: seja `f` a diferença fracionária e `R` a distância de uma imagem candidata inicial. Qualquer imagem melhor deve satisfazer `|fᵢ + nᵢ| ≤ |aᵢ*| R`, consequência de Cauchy–Schwarz. Enumeramos **todos** os inteiros nesses intervalos e escolhemos a menor norma cartesiana. O arredondamento inicial só fornece o limite R; não é tomado como solução em células oblíquas. Há limite de um milhão de candidatos, com erro explícito para células excessivamente mal condicionadas.
- Distância periódica zero entre cópias equivalentes é válida. Um ângulo que envolva vetor nulo é indefinido e é sinalizado, não convertido para zero. Linhas de medição não são ligações químicas. Imagens periódicas podem ser desenhadas fora da amostra recortada.
- Testes comparam a busca com enumeração de referência nos seis materiais, verificam um caso oblíquo em que arredondar falha, ângulos conhecidos e equivalência translacional.

## Fase 2 — escalas, comparação e desempenho

Macro: amostras procedurais estilizadas (bloco metálico, placas de grafite, octaedro e prisma com terminação para ilustrar diamante e quartzo). **Não são modelos de hábito universal, imagens reais, simulações ópticas, texturas medidas ou objetos com escala macroscópica calibrada.** Materiais visuais e luzes são didáticos, não previsões de cor/refração. Nenhum parâmetro cristalográfico é inferido da aparência.

Micro: tesselação de Voronoi sintética de 12 sementes reproduzíveis dentro de um cubo, com orientações arbitrárias por grão. O cálculo intersecta os semiespaços bissetores com as faces da caixa; cada célula é reduzida linearmente por fator 0,965 para realçar contornos. Esse afastamento **não é porosidade física**. Cores distinguem grãos e não representam um mapa de orientações medido; eixos locais são glifos ilustrativos sobrepostos. Não existe modelo de crescimento, textura, energia, compatibilidade entre grãos, deslocamento atômico ou relaxação. As propriedades do painel permanecem as do cristal ideal, não previsões para essa microestrutura. Maclas e defeitos ficam na Fase 3.

As mudanças de escala trocam representações; fade e interpolação da câmera são transições de interface, **não** transformação estrutural/termodinâmica. Apenas uma representação de escala fica montada no visualizador. A camada atômica mantém posições em Å e compartilha malhas por instanciamento. O nível de detalhe reduz segmentos de esferas por tamanho projetado/contagem e de cortes por contagem; não altera coordenadas, seleção, distâncias ou dados científicos. Buffers de geometrias substituídas são explicitamente descartados.

O comparador normaliza posição/target/zoom da câmera pela extensão de cada célula. Isso facilita a comparação de **orientação e organização**, mas não mantém uma escala absoluta comum em Å. A interface informa essa distinção e preserva parâmetros, tipo de célula, critérios de coordenação, FEA ideal e condições de cada registro. Não equipara célula HC de 2 átomos ao prisma didático de 6 nem prevê diferenças quantitativas de dureza/condutividade.

O diagnóstico soma chamadas e triângulos de todos os passes de um quadro, incluindo o gizmo, e mostra o quadro anterior. O teste com quartzo 8³ verifica 4.800 instâncias e orçamento inferior a um milhão de triângulos/30 chamadas no Chromium com SwiftShader desktop/celular. Isso valida organização da renderização, **não** fluidez garantida ou FPS em dispositivos físicos; benchmark com GPUs reais distintas continua pendente.
