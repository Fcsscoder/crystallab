import { describe, expect, it, beforeEach } from "vitest";
import type { Lattice, Vec3 } from "../types/crystal";
import { materials } from "../data/materials";
import {
  add,
  cartesianToFractional,
  cross,
  distance,
  dot,
  fractionalToCartesian,
  latticeFromParameters,
  norm,
  scale,
} from "../engine/crystallography";
import {
  crystalDirection,
  interplanarSpacing,
  measurePoints,
  millerPolygon,
  minimumImage,
  planeNormal,
  validateIndices,
  vectorAngle,
} from "../engine/exploration";
import { schematicGrains } from "../engine/grains";
import { useLab } from "../stores/lab";

const cubic: Lattice = [
  [4, 0, 0],
  [0, 4, 0],
  [0, 0, 4],
];
describe("planos na métrica geral", () => {
  it.each([
    [1, 0, 0, 4],
    [1, 1, 0, 4 / Math.sqrt(2)],
    [1, 1, 1, 4 / Math.sqrt(3)],
    [2, 0, 0, 2],
  ])("d cúbico (%i %i %i)", (h, k, l, d) =>
    expect(interplanarSpacing(cubic, [h, k, l])).toBeCloseTo(d, 10),
  );
  it("valida índices sem aceitar zero, frações, NaN ou extremos", () => {
    for (const indices of [
      [0, 0, 0],
      [1.5, 0, 0],
      [NaN, 1, 0],
      [13, 0, 0],
    ] as Vec3[])
      expect(() => validateIndices(indices)).toThrow();
    expect(() => validateIndices([-12, 0, 1])).not.toThrow();
  });
  it("recorta triângulo, quadrilátero, hexágono e contato degenerado", () => {
    expect(millerPolygon(cubic, [1, 1, 1])).toHaveLength(3);
    expect(millerPolygon(cubic, [1, 0, 0])).toHaveLength(4);
    expect(millerPolygon(cubic, [1, 1, 1], 1.5)).toHaveLength(6);
    expect(millerPolygon(cubic, [1, 1, 1], 0)).toEqual([]);
    expect(millerPolygon(cubic, [1, 1, 0], 0)).toEqual([]);
    expect(millerPolygon(cubic, [1, 0, 0], 2)).toEqual([]);
  });
  it("índices negativos e planos que passam pela origem", () => {
    const negative = millerPolygon(cubic, [-1, 0, 0], -1);
    expect(negative).toHaveLength(4);
    negative.forEach((p) => expect(p[0]).toBeCloseTo(4));
    expect(millerPolygon(cubic, [1, -1, 0], 0)).toHaveLength(4);
  });
  it("série de planos sem reduzir índices não coprimos", () => {
    const a = millerPolygon(cubic, [2, 0, 0], 1),
      b = millerPolygon(cubic, [2, 0, 0], 2);
    expect(distance(a[0], b[0])).toBeCloseTo(2);
  });
  it.each(materials.map((m) => [m.name, m] as const))(
    "mantém a equação e os limites em %s",
    (_, m) => {
      const repeats: Vec3 = [2, 3, 1],
        indices: Vec3 = [1, -2, 3],
        offset = dot(indices, scale(repeats, 0.5));
      const polygon = millerPolygon(m.lattice, indices, offset, repeats),
        normal = planeNormal(m.lattice, indices);
      expect(polygon.length).toBeGreaterThanOrEqual(3);
      polygon.forEach((p) => {
        expect(dot(normal, p)).toBeCloseTo(offset, 8);
        cartesianToFractional(p, m.lattice).forEach((v, i) => {
          expect(v).toBeGreaterThanOrEqual(-1e-8);
          expect(v).toBeLessThanOrEqual(repeats[i] + 1e-8);
        });
      });
      const winding = cross(
        add(polygon[1], scale(polygon[0], -1)),
        add(polygon[2], scale(polygon[0], -1)),
      );
      expect(dot(winding, normal)).toBeGreaterThan(0);
    },
  );
  it("espacamentos hexagonais não usam fórmula cúbica", () => {
    const m = materials.find((m) => m.id === "magnesium")!;
    expect(interplanarSpacing(m.lattice, [1, 0, 0])).toBeCloseTo(
      (m.parameters.a * Math.sqrt(3)) / 2,
    );
    expect(interplanarSpacing(m.lattice, [1, 1, 0])).toBeCloseTo(
      m.parameters.a / 2,
    );
    expect(interplanarSpacing(m.lattice, [0, 0, 1])).toBeCloseTo(
      m.parameters.c,
    );
    expect(
      vectorAngle(
        fractionalToCartesian([1, 0, 0], m.lattice),
        planeNormal(m.lattice, [1, 0, 0]),
      ),
    ).toBeCloseTo(30);
  });
  it("célula triclínica e posições intermediárias", () => {
    const l = latticeFromParameters(3, 5, 7, 75, 81, 66),
      indices: Vec3 = [2, -1, 1];
    millerPolygon(l, indices, 0.5).forEach((p) =>
      expect(dot(planeNormal(l, indices), p)).toBeCloseTo(0.5, 10),
    );
    expect(() => millerPolygon(l, indices, NaN)).toThrow();
  });
});
describe("direções e medições", () => {
  it.each([
    [1, 0, 0],
    [0, -1, 0],
    [-2, 1, 3],
  ] as Vec3[])(
    "seta dirigida permanece paralela e no domínio: %j",
    (...args) => {
      const indices = args.slice(0, 3) as Vec3;
      const lattice = latticeFromParameters(3, 4, 6, 78, 90, 120),
        repeats: Vec3 = [2, 1, 3];
      const [a, b] = crystalDirection(lattice, indices, repeats),
        vector = fractionalToCartesian(indices, lattice);
      expect(norm(cross(add(b, scale(a, -1)), vector))).toBeLessThan(1e-7);
      expect(dot(add(b, scale(a, -1)), vector)).toBeGreaterThan(0);
      [a, b].forEach((p) =>
        cartesianToFractional(p, lattice).forEach((v, i) => {
          expect(v).toBeGreaterThanOrEqual(-1e-8);
          expect(v).toBeLessThanOrEqual(repeats[i] + 1e-8);
        }),
      );
    },
  );
  it("régua finita, ângulo em B e rejeição de vetores nulos", () => {
    expect(
      measurePoints(
        [
          [0, 0, 0],
          [3, 4, 0],
        ],
        cubic,
        false,
      ).value,
    ).toBe(5);
    expect(
      measurePoints(
        [
          [1, 0, 0],
          [0, 0, 0],
          [0, 1, 0],
        ],
        cubic,
        false,
      ).value,
    ).toBe(90);
    expect(() =>
      measurePoints(
        [
          [0, 0, 0],
          [0, 0, 0],
          [1, 0, 0],
        ],
        cubic,
        false,
      ),
    ).toThrow();
    expect(() => measurePoints([[0, 0, 0]], cubic, false)).toThrow();
  });
  it("distingue amostra finita, imagem mínima e cópia equivalente", () => {
    const points: Vec3[] = [
      [0.1, 0, 0],
      [3.9, 0, 0],
    ];
    expect(measurePoints(points, cubic, false).value).toBeCloseTo(3.8);
    expect(measurePoints(points, cubic, true).value).toBeCloseTo(0.2);
    expect(minimumImage([0, 0, 0], [4, 4, 0], cubic).distance).toBe(0);
    expect(
      measurePoints(
        [
          [3.9, 0, 0],
          [0, 0, 0],
          [0, 3.9, 0],
        ],
        cubic,
        true,
      ).value,
    ).toBeCloseTo(90);
  });
  it("resolve célula oblíqua onde arredondar fracionárias falha", () => {
    const l = latticeFromParameters(4, 4, 6, 90, 90, 25),
      point = fractionalToCartesian([0.49, 0.49, 0], l);
    const result = minimumImage([0, 0, 0], point, l);
    expect(result.distance).toBeLessThan(norm(point) / 3);
    let brute = Infinity;
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++)
        for (let k = -3; k <= 3; k++)
          brute = Math.min(
            brute,
            norm(add(point, fractionalToCartesian([i, j, k], l))),
          );
    expect(result.distance).toBeCloseTo(brute, 10);
  });
  it.each(materials.map((m) => [m.id, m] as const))(
    "imagem mínima concorda com busca de referência em %s",
    (_, m) => {
      for (const f of [
        [0.49, 0.49, 0.49],
        [2.8, -1.2, 0.5],
        [0.25, 0.51, -0.74],
      ] as Vec3[]) {
        const point = fractionalToCartesian(f, m.lattice),
          result = minimumImage([0, 0, 0], point, m.lattice);
        let brute = Infinity;
        for (let i = -4; i <= 4; i++)
          for (let j = -4; j <= 4; j++)
            for (let k = -4; k <= 4; k++)
              brute = Math.min(
                brute,
                norm(fractionalToCartesian(add(f, [i, j, k]), m.lattice)),
              );
        expect(result.distance).toBeCloseTo(brute, 10);
        expect(result.distance).toBeCloseTo(norm(result.vector), 10);
      }
    },
  );
});
describe("microestrutura esquemática", () => {
  it("gera 12 grãos fechados, limitados e reproduzíveis", () => {
    const grains = schematicGrains();
    expect(grains).toHaveLength(12);
    expect(schematicGrains()).toEqual(grains);
    let volume = 0;
    grains.forEach((g) => {
      expect(g.positions.length).toBeGreaterThan(0);
      for (let i = 0; i < g.positions.length; i += 9) {
        const [a, b, c] = [0, 3, 6].map(
          (j) => Array.from(g.positions.slice(i + j, i + j + 3)) as Vec3,
        );
        volume += dot(a, cross(b, c)) / 6;
        [a, b, c].forEach((p) =>
          p.forEach((v) => expect(Math.abs(v)).toBeLessThanOrEqual(1.000001)),
        );
        expect(
          dot(
            cross(add(b, scale(a, -1)), add(c, scale(a, -1))),
            add(a, scale(g.center, -1)),
          ),
        ).toBeGreaterThan(0);
      }
    });
    expect(volume).toBeCloseTo(8 * 0.965 ** 3, 5);
  });
});
describe("seleção e estado da exploração", () => {
  const initial = useLab.getState();
  beforeEach(() => useLab.setState(initial, true));
  it("inspeção não altera pontos da régua", () => {
    useLab.getState().pickAtom("a");
    expect(useLab.getState().selected).toBe("a");
    expect(useLab.getState().measurement.ids).toEqual([null, null, null]);
  });
  it("marca A/B/C e permite substituir o ponto armado", () => {
    useLab
      .getState()
      .set({ measurement: { ...initial.measurement, mode: "angle" } });
    for (const id of ["a", "b", "c"]) useLab.getState().pickAtom(id);
    expect(useLab.getState().measurement.ids).toEqual(["a", "b", "c"]);
    useLab
      .getState()
      .set({ measurement: { ...useLab.getState().measurement, slot: 1 } });
    useLab.getState().pickAtom("b2");
    expect(useLab.getState().measurement.ids).toEqual(["a", "b2", "c"]);
  });
  it("trocar material limpa pontos e seleção", () => {
    useLab.getState().set({
      measurement: {
        ...initial.measurement,
        mode: "distance",
        ids: ["a", "b", null],
      },
      selected: "a",
    });
    useLab.getState().setMaterial("diamond");
    expect(useLab.getState().selected).toBeNull();
    expect(useLab.getState().measurement.ids).toEqual([null, null, null]);
  });
});
