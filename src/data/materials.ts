import type { Material, Reference, Site, Vec3 } from "../types/crystal";
import { latticeFromParameters } from "../engine/crystallography";
const aflow = (prototype: string, detail: string): Reference => ({
  title: "AFLOW · Encyclopedia of Crystallographic Prototypes",
  url: `https://aflow.org/p/${prototype}/`,
  detail,
});
const hom = (name: string): Reference => ({
  title: "Handbook of Mineralogy · " + name,
  url: `https://rruff.geo.arizona.edu/doclib/hom/${name.toLowerCase()}.pdf`,
  detail:
    "Parâmetros de rede compilados; temperatura e pressão não especificadas na ficha.",
});
const sites = (element: Site["element"], positions: Vec3[]): Site[] =>
  positions.map((fractional) => ({ element, fractional }));
const fcc: Vec3[] = [
  [0, 0, 0],
  [0, 0.5, 0.5],
  [0.5, 0, 0.5],
  [0.5, 0.5, 0],
];
const wrap = (v: Vec3): Vec3 => v.map((x) => ((x % 1) + 1) % 1) as Vec3;
const x = 0.4699,
  ox = 0.413,
  oy = 0.2668,
  oz = 0.214;
const quartz = [
  ...sites("Si", [[x, 0, 1 / 3], [0, x, 2 / 3], wrap([-x, -x, 0])]),
  ...sites("O", [
    [ox, oy, oz],
    wrap([-oy, ox - oy, oz + 1 / 3]),
    wrap([oy - ox, -ox, oz + 2 / 3]),
    wrap([oy, ox, -oz]),
    wrap([ox - oy, -oy, 2 / 3 - oz]),
    wrap([-ox, oy - ox, 1 / 3 - oz]),
  ]),
];
function define(
  m: Omit<Material, "lattice" | "parameters">,
  a: number,
  c = a,
  gamma = 90,
): Material {
  return {
    ...m,
    parameters: { a, b: a, c, alpha: 90, beta: 90, gamma },
    lattice: latticeFromParameters(a, a, c, 90, 90, gamma),
  };
}
const unspecified =
  "Parâmetros da fonte citada. Temperatura e pressão de medição não especificadas no registro consultado; nenhuma variação térmica é simulada.";
export const materials: Material[] = [
  define(
    {
      id: "copper",
      name: "Cobre",
      formula: "Cu",
      category: "Metal",
      short: "CFC",
      structure: "Cúbica de faces centradas",
      system: "Cúbico",
      bravais: "Cúbica F (cF)",
      spaceGroup: "Fm3̅m · nº 225",
      basis: sites("Cu", fcc),
      cellDescription: "Célula cúbica convencional · 4 átomos efetivos",
      conditions: unspecified,
      color: "#df9870",
      description:
        "Uma estrutura compacta, com átomos nos vértices e nos centros das faces. Explore a simetria por trás de um dos metais mais presentes na engenharia.",
      bonding:
        "Ligação metálica deslocalizada. As linhas da célula são guias geométricas, não ligações entre pares de átomos.",
      coordination: "12 · primeira camada de vizinhos",
      packing: "fcc",
      bondCutoff: null,
      references: [
        aflow(
          "A_cF4_225_a-001",
          "Geometria e a = 3,61491 Å no CIF disponibilizado.",
        ),
      ],
    },
    3.61491,
  ),
  define(
    {
      id: "iron",
      name: "Ferro α",
      formula: "Fe",
      category: "Metal",
      short: "CCC",
      structure: "Cúbica de corpo centrado",
      system: "Cúbico",
      bravais: "Cúbica I (cI)",
      spaceGroup: "Im3̅m · nº 229",
      basis: sites("Fe", [
        [0, 0, 0],
        [0.5, 0.5, 0.5],
      ]),
      cellDescription: "Célula cúbica convencional · 2 átomos efetivos",
      conditions: unspecified,
      color: "#9bb2c3",
      description:
        "O ferro na fase α tem um átomo no centro de cada cubo, além dos vértices. Uma porta de entrada para entender a estrutura dos aços.",
      bonding:
        "Ligação metálica deslocalizada. Não são desenhadas ligações químicas localizadas.",
      coordination: "8 · primeira camada de vizinhos",
      packing: "bcc",
      bondCutoff: null,
      references: [
        hom("Iron"),
        aflow(
          "A_cI2_229_a-001",
          "Protótipo CCC; o parâmetro do ferro vem do Handbook, não do tungstênio do protótipo.",
        ),
      ],
    },
    2.8664,
  ),
  define(
    {
      id: "magnesium",
      name: "Magnésio",
      formula: "Mg",
      category: "Metal",
      short: "HC",
      structure: "Hexagonal compacta",
      system: "Hexagonal",
      bravais: "Hexagonal P (hP)",
      spaceGroup: "P6₃/mmc · nº 194",
      basis: sites("Mg", [
        [1 / 3, 2 / 3, 0.25],
        [2 / 3, 1 / 3, 0.75],
      ]),
      cellDescription:
        "Célula de translação hP2 · 2 átomos; prisma hexagonal didático = 3 células = 6 átomos",
      conditions: unspecified,
      color: "#c0bbda",
      description:
        "Camadas atômicas se alternam na sequência ABAB. Uma estrutura compacta com simetria hexagonal e propriedades que dependem da orientação.",
      bonding:
        "Ligação metálica. O prisma hexagonal de 6 átomos não é a célula primitiva de translação exibida.",
      coordination: "12 · duas subcamadas de 6 (c/a real não ideal)",
      packing: "hcp",
      bondCutoff: null,
      references: [
        aflow(
          "A_hP2_194_c-001",
          "CIF: a = 3,2093 Å; c = 5,2106 Å; base 2c. Batchelder e Raeuchle (1957).",
        ),
      ],
    },
    3.2093,
    5.2106,
    120,
  ),
  define(
    {
      id: "diamond",
      name: "Diamante",
      formula: "C",
      category: "Carbono",
      short: "Diamante",
      structure: "Cúbica do diamante",
      system: "Cúbico",
      bravais: "Cúbica F (cF)",
      spaceGroup: "Fd3̅m · nº 227",
      basis: sites("C", [
        ...fcc,
        ...fcc.map((v) => v.map((t) => t + 0.25) as Vec3),
      ]),
      cellDescription:
        "Célula cúbica convencional · 8 átomos; base de 2 átomos por ponto da rede F",
      conditions: unspecified,
      color: "#ade0d4",
      description:
        "Uma rede tridimensional de carbono com coordenação tetraédrica. A mesma composição do grafite, com uma organização e ligações muito diferentes.",
      bonding:
        "Ligações covalentes C–C tetraédricas (sp³). Corte geométrico de 1,7 Å para a primeira vizinhança.",
      coordination: "4 · tetraédrica",
      packing: null,
      bondCutoff: 1.7,
      references: [
        aflow(
          "A_cF8_227_a-001",
          "Geometria cúbica do diamante; origem deslocada para um átomo em (0,0,0).",
        ),
        {
          title: "IUCr · Nespolo et al. (2008)",
          url: "https://journals.iucr.org/a/issues/2008/01/00/sc5006/",
          detail: "a = 3,566990 Å, atribuído a Hom et al. (1975).",
        },
      ],
    },
    3.56699,
  ),
  define(
    {
      id: "graphite",
      name: "Grafite",
      formula: "C",
      category: "Carbono",
      short: "Hexagonal",
      structure: "Camadas hexagonais · 2H",
      system: "Hexagonal",
      bravais: "Hexagonal P (hP)",
      spaceGroup: "P6₃/mmc · nº 194",
      basis: sites("C", [
        [0, 0, 0.25],
        [0, 0, 0.75],
        [1 / 3, 2 / 3, 0.25],
        [2 / 3, 1 / 3, 0.75],
      ]),
      cellDescription: "Célula hexagonal de translação · 4 átomos",
      conditions: unspecified,
      color: "#adb5bf",
      description:
        "Folhas de carbono em arranjo hexagonal, empilhadas na sequência AB. Ligações fortes no plano e interações fracas entre as camadas.",
      bonding:
        "Ligações covalentes sp² no plano (corte 1,6 Å). Interações intercamadas não são desenhadas como ligações covalentes.",
      coordination: "3 · ligações covalentes no plano",
      packing: null,
      bondCutoff: 1.6,
      references: [
        aflow(
          "A_hP4_194_bc-001",
          "CIF: a = 2,464 Å; c = 6,711 Å; grafite hexagonal 2H.",
        ),
        hom("Graphite"),
      ],
    },
    2.464,
    6.711,
    120,
  ),
  define(
    {
      id: "quartz",
      name: "Quartzo α",
      formula: "SiO₂",
      category: "Cerâmica",
      short: "Trigonal",
      structure: "Rede de tetraedros SiO₄",
      system: "Trigonal",
      bravais: "Hexagonal P (hP)",
      spaceGroup: "P3₁21 · nº 152",
      basis: quartz,
      cellDescription: "Célula em eixos hexagonais · 9 átomos (3 Si + 6 O)",
      conditions: unspecified,
      color: "#e7c4ce",
      description:
        "Tetraedros de silício e oxigênio se conectam em uma estrutura trigonal. Os eixos hexagonais não tornam seu sistema cristalino hexagonal.",
      bonding:
        "Ligações Si–O, de caráter covalente e iônico; apenas pares Si–O até 1,8 Å. Um dos dois grupos espaciais enantiomorfos é exibido.",
      coordination: "Si: 4 O · O: 2 Si",
      packing: null,
      bondCutoff: 1.8,
      references: [
        aflow(
          "A2B_hP9_152_c_a-001",
          "CIF consultado: a = 4,914 Å; c = 5,406 Å; Si (0,4699; 0; 1/3), O (0,413; 0,2668; 0,214); operações nº 152.",
        ),
      ],
    },
    4.914,
    5.406,
    120,
  ),
];
