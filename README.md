# CrystalLab

Laboratório virtual de cristalografia e Ciência dos Materiais. Aplicação local React/TypeScript, sem autenticação, backend ou banco de dados.

## Executar

Requer Node.js 22.12+ (ou 20.19+) e npm. Validado neste ambiente com Node 25.9.

```bash
npm ci
npm run dev
```

Acesse `http://localhost:5173`. Para a versão de produção:

```bash
npm run build
npm run preview
```

## Verificar

```bash
npm test
npx playwright install chromium
npm run test:e2e
npm run build
```

Os testes de navegador cobrem desktop e celular, catálogo, filtros, busca, tutorial, navegação, mudança de material, repetições, projeção, explicações, painéis e persistência do tema. Geram capturas em `test-results/`. O Playwright inicia o Vite automaticamente; usa Chromium com SwiftShader para permitir WebGL em ambientes sem GPU.

Os testes cobrem o motor científico e as interações em Chromium desktop/celular, incluindo cortes sólidos, planos não ortogonais, imagens periódicas, medidas, quatro escalas, sincronização real das câmeras, seleção de instâncias e download PNG. A compilação TypeScript/Vite é parte da verificação. Capturas são geradas para inspeção visual. Isso não substitui testes em hardware real ou outros motores de navegador.

Validação desta entrega: **87 testes de domínio e 22 testes E2E aprovados**, build TypeScript/Vite concluído e `npm audit` sem vulnerabilidades conhecidas. Capturas de planos, medições, escalas e comparação foram inspecionadas; o teste de rede grande verifica 4.800 instâncias em desktop e celular emulados.

## Fase 1 entregue

- Identidade CrystalLab, tema escuro/claro, layout responsivo e navegação por hash.
- Catálogo de seis materiais, busca, filtros e prévias 3D geradas a partir do mesmo motor do laboratório.
- Laboratório com painéis recolhíveis, controles orbitais, zoom, pan, restauração, enquadramento, presets e projeção ortográfica/perspectiva.
- Células unitárias e supercélulas de até 8 × 8 × 8 células (4.608 átomos efetivos no quartzo; 4.800 esferas incluindo suas cópias de fronteira).
- Esferas e ligações, esferas ampliadas e pontos; exibição independente das arestas, ligações e eixos.
- Em **Representação → Esferas cortadas na célula**, esferas são recortadas pelas faces e fechadas com tampas planas. Mostra metades nas faces e oitavos nos vértices cúbicos, como nos diagramas didáticos de células unitárias. Também funciona nas células não ortogonais e nas fronteiras externas de supercélulas.
- Seleção de instâncias e coordenadas fracionárias/cartesianas; destaque separado sem reconstruir as instâncias.
- Propriedades cristalográficas, volume, densidade teórica e FEA dos modelos metálicos ideais, com explicações e fontes.
- Guia introdutório, captura PNG e tela cheia onde a API do navegador estiver disponível.
- Links diretos como `/#lab/quartz`; atalhos R para câmera e Esc para limpar seleção.
- Tratamento de falha WebGL, diálogos acessíveis Radix, foco de teclado e suporte à preferência por movimento reduzido.

## Arquitetura

```text
src/
  app/                  navegação e composição da interface
  components/ui/        diálogo acessível compartilhado
  data/                 catálogo e referências por material
  engine/               matemática pura, sem React ou Three.js
  features/materials/   propriedades e explicações didáticas
  features/exploration/ planos, direções e medições
  features/comparison/  comparação e investigações guiadas
  rendering/            adaptação do domínio para R3F/Three.js
  stores/               estado intencional do laboratório (Zustand)
  tests/                validação científica (Vitest)
  types/                contratos de dados
e2e/                    testes de navegador (Playwright)
docs/                   decisões, ciência e evolução
```

O domínio usa Å, vetores de rede, posições fracionárias, elementos e uma base totalmente expandida por célula de translação. O renderizador não calcula estruturas a partir de rótulos como CCC/CFC. A navegação é pequena o suficiente para usar hashes nativos, sem um roteador adicional. Somente configurações do laboratório ficam no Zustand; tema, filtros e diálogos permanecem locais.

Three.js, visualizador e comparador são carregados sob demanda. Cada visualizador usa `InstancedMesh`, geometria compartilhada e `BufferGeometry` para linhas. O canvas renderiza sob demanda. As ligações são calculadas por uma grade espacial fora do ciclo de animação. O R3F descarta recursos declarativos; `ArrayGeometry` possui e descarta explicitamente buffers de domínio, inclusive ao substituí-los. Nenhum recurso GPU é armazenado globalmente.

## Fase 2 entregue

- **Quatro escalas:** amostra macroscópica estilizada, microestrutura de 12 grãos sintéticos, rede expandida e célula. As representações esquemáticas não têm escala física calibrada; as posições atômicas continuam em Å. Transições de apresentação com fade e reenquadramento, respeitando movimento reduzido. Representações inativas são desmontadas, sem criar átomos para amostras macroscópicas.
- **Planos de Miller:** abra a ferramenta no painel esquerdo. Informe `(h k l)`, escolha presets, ajuste a posição `n`, opacidade e interseções. Compare duas orientações e o ângulo entre suas normais. O recorte usa o paralelepípedo real, inclusive em eixos hexagonais/triclínicos. `(0 0 0)` é rejeitado e planos fora da amostra são sinalizados.
- **Direções:** informe `[u v w]` e veja uma seta na rede direta, transladada ao centro e recortada no volume. A notação é de três índices; Miller–Bravais de quatro índices não está implementada.
- **Medições:** selecione distância A–B ou ângulo A–B–C (vértice B), marque pontos por clique ou pela lista acessível e consulte o resultado em Å/°. Distinga posições na amostra finita de imagens periódicas mínimas da **célula unitária**. Cópias equivalentes podem ter distância periódica zero; ângulos com vetores nulos são rejeitados. Esc limpa seleção/medição e volta à inspeção.
- **Comparador:** navegação “Comparar” ou `/#compare/diamond/graphite`; dois materiais livremente selecionáveis, vistas e projeções, cortes sólidos, seleção e câmeras sincronizadas opcionais (órbita, pan, zoom). A sincronização normaliza pela extensão de cada célula, **não impõe a mesma escala em Å**. Há tabela com convenções, condições e fontes e investigações Diamante/Grafite, Ferro α/Cobre e Cobre/Magnésio.
- **LOD e diagnóstico:** esferas ajustam a resolução ao tamanho projetado e à quantidade de instâncias; cortes reduzem resolução em supercélulas grandes. O rodapé do canvas informa instâncias, triângulos e chamadas do quadro anterior, somando o passe de eixos. Os E2E verificam 4.800 instâncias de quartzo, menos de 1 milhão de triângulos e menos de 30 chamadas nessa cena. Isso é um orçamento de geometria, não uma promessa de FPS em GPUs reais.

Veja [as convenções científicas da Fase 2](docs/SCIENCE.md) para fórmulas, periodicidade, limitações e referências IUCr.

## Dados e limites

Consulte [a documentação científica](docs/SCIENCE.md) para fontes, convenções e limitações. Não há números experimentais de dureza, condutividade, módulo ou fusão sem validação e condições: a interface os declara indisponíveis. Não há simulação de temperatura, força, energia, relaxação ou propriedades mecânicas.

O detalhamento de fases posteriores está em [ROADMAP](docs/ROADMAP.md). As Fases 1 e 2 estão implementadas; defeitos e experimentos completos permanecem nas Fases 3 e 4. Funcionalidades futuras não aparecem como controles inoperantes.
