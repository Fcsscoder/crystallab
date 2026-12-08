import { describe, expect, it } from "vitest";
import { materials } from "../data/materials";
import {
  bonds,
  cartesianToFractional,
  distance,
  dot,
  fractionalToCartesian,
  idealPacking,
  latticeFromParameters,
  neighbors,
  reciprocal,
  supercell,
  theoreticalDensity,
  volume,
} from "../engine/crystallography";
import type { Vec3 } from "../types/crystal";
const material = (id: string) => materials.find((m) => m.id === id)!;
describe("Coordenadas, métrica e rede recíproca", () => {
  it.each(materials)("converte e recupera coordenadas em $name", (m) => {
    const fractional: Vec3 = [0.23, -0.7, 1.42];
    cartesianToFractional(
      fractionalToCartesian(fractional, m.lattice),
      m.lattice,
    ).forEach((v, i) => expect(v).toBeCloseTo(fractional[i], 12));
    const r = reciprocal(m.lattice);
    m.lattice.forEach((a, i) =>
      r.forEach((b, j) => expect(dot(a, b)).toBeCloseTo(i === j ? 1 : 0, 12)),
    );
  });
  it("suporta uma célula triclínica geral", () => {
    const l = latticeFromParameters(3, 4, 5, 70, 80, 110),
      p: Vec3 = [0.7, 0.25, 0.9];
    cartesianToFractional(fractionalToCartesian(p, l), l).forEach((v, i) =>
      expect(v).toBeCloseTo(p[i], 12),
    );
    const c = (n: number) => Math.cos((n * Math.PI) / 180);
    expect(volume(l)).toBeCloseTo(
      60 *
        Math.sqrt(
          1 +
            2 * c(70) * c(80) * c(110) -
            c(70) ** 2 -
            c(80) ** 2 -
            c(110) ** 2,
        ),
      10,
    );
  });
  it("calcula volume cúbico e hexagonal sem usar a³ universalmente", () => {
    expect(volume(material("iron").lattice)).toBeCloseTo(2.8664 ** 3, 8);
    expect(volume(material("magnesium").lattice)).toBeCloseTo(
      (3.2093 ** 2 * 5.2106 * Math.sqrt(3)) / 2,
      8,
    );
  });
  it("rejeita células degeneradas e valores inválidos", () => {
    expect(() => latticeFromParameters(0, 1, 1)).toThrow();
    expect(() => latticeFromParameters(1, 1, 1, 90, 90, 0)).toThrow();
    expect(() => latticeFromParameters(1, 1, 1, 10, 10, 170)).toThrow();
    expect(() =>
      reciprocal([
        [0, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ]),
    ).toThrow();
  });
  it("calcula distância euclidiana", () =>
    expect(distance([1, 2, 3], [4, 6, 3])).toBe(5));
});
describe("Células e supercélulas", () => {
  it.each([
    ["iron", 2],
    ["copper", 4],
    ["magnesium", 2],
    ["diamond", 8],
    ["graphite", 4],
    ["quartz", 9],
  ])("%s contém %i átomos efetivos", (id, count) => {
    const m = material(String(id));
    expect(supercell(m, [1, 1, 1])).toHaveLength(Number(count));
    expect(supercell(m, [2, 3, 4])).toHaveLength(Number(count) * 24);
  });
  it("distingue o prisma HC de seis átomos da célula de translação", () => {
    const mg = material("magnesium");
    expect(mg.basis.length * 3).toBe(6);
  });
  it("mostra as cópias das fronteiras sem duplicar posições", () => {
    expect(supercell(material("iron"), [1, 1, 1], true)).toHaveLength(9);
    expect(supercell(material("copper"), [1, 1, 1], true)).toHaveLength(14);
    const atoms = supercell(material("diamond"), [3, 2, 2], true);
    expect(
      new Set(atoms.map((a) => a.position.map((x) => x.toFixed(8)).join(",")))
        .size,
    ).toBe(atoms.length);
  });
  it("limita a expansão", () => {
    expect(() => supercell(material("iron"), [0, 1, 1])).toThrow();
    expect(() => supercell(material("iron"), [1.5, 1, 1])).toThrow();
    expect(() => supercell(material("iron"), [13, 1, 1])).toThrow();
  });
  it("expande milhares de átomos no maior preset da interface", () => {
    const q = material("quartz");
    expect(supercell(q, [8, 8, 8])).toHaveLength(4608);
    expect(supercell(q, [8, 8, 8], true)).toHaveLength(4800);
  });
});
describe("Geometria e conectividade das estruturas", () => {
  it.each([
    ["iron", 8, 2.49],
    ["copper", 12, 2.57],
    ["magnesium", 12, 3.23],
    ["diamond", 4, 1.7],
    ["graphite", 3, 1.6],
    ["quartz", 4, 1.8],
  ])("valida a coordenação periódica de %s", (id, count, cutoff) => {
    expect(neighbors(material(String(id)), 0, Number(cutoff))).toHaveLength(
      Number(count),
    );
  });
  it("verifica a distância de contato CCC e CFC", () => {
    const fe = material("iron"),
      cu = material("copper");
    expect(neighbors(fe, 0, 3)[0].distance).toBeCloseTo(
      (Math.sqrt(3) * fe.parameters.a) / 2,
      10,
    );
    expect(neighbors(cu, 0, 3)[0].distance).toBeCloseTo(
      cu.parameters.a / Math.sqrt(2),
      10,
    );
  });
  it("quartzo: cada oxigênio tem dois vizinhos Si e cada Si tem quatro O", () => {
    const q = material("quartz");
    q.basis.forEach((s, i) => {
      const n = neighbors(q, i, 1.8);
      expect(n).toHaveLength(s.element === "Si" ? 4 : 2);
      expect(n.every((v) => v.element !== s.element)).toBe(true);
      n.forEach((v) => expect(v.distance).toBeGreaterThan(1.5));
    });
  });
  it("grafite: ligações permanecem em uma camada e não há pares repetidos", () => {
    const g = material("graphite"),
      pairs = bonds(supercell(g, [3, 3, 2], true), 1.6);
    expect(pairs.length).toBeGreaterThan(20);
    pairs.forEach(([a, b]) => expect(a[2]).toBeCloseTo(b[2], 10));
    expect(new Set(pairs.map((p) => JSON.stringify(p))).size).toBe(
      pairs.length,
    );
  });
  it("metais não apresentam cortes de ligações químicas localizadas", () =>
    materials
      .filter((m) => m.category === "Metal")
      .forEach((m) => expect(m.bondCutoff).toBeNull()));
});
describe("Cálculos e integridade científica", () => {
  it("valida FEA ideal", () => {
    expect(idealPacking("bcc")).toBeCloseTo(0.68017476, 7);
    expect(idealPacking("fcc")).toBeCloseTo(0.74048049, 7);
    expect(idealPacking("hcp")).toBeCloseTo(0.74048049, 7);
    expect(idealPacking(null)).toBeNull();
  });
  it.each([
    ["iron", 7.87],
    ["copper", 8.94],
    ["magnesium", 1.74],
    ["diamond", 3.52],
    ["graphite", 2.26],
    ["quartz", 2.65],
  ])("valida densidade teórica aproximada de %s", (id, rho) =>
    expect(theoreticalDensity(material(String(id)))).toBeCloseTo(
      Number(rho),
      1,
    ),
  );
  it.each(materials)("verifica a integridade dos dados de $name", (m) => {
    expect(volume(m.lattice)).toBeGreaterThan(0);
    expect(m.references.length).toBeGreaterThan(0);
    expect(m.conditions.length).toBeGreaterThan(10);
    m.references.forEach((r) =>
      expect(r.url.startsWith("https://")).toBe(true),
    );
    m.basis.forEach((s) =>
      s.fractional.forEach((x) => {
        expect(Number.isFinite(x)).toBe(true);
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThan(1);
      }),
    );
    expect(new Set(m.basis.map((s) => s.fractional.join(","))).size).toBe(
      m.basis.length,
    );
  });
  it("quartzo tem estequiometria 1:2 e sistema trigonal", () => {
    const q = material("quartz");
    expect(q.basis.filter((s) => s.element === "Si")).toHaveLength(3);
    expect(q.basis.filter((s) => s.element === "O")).toHaveLength(6);
    expect(q.system).toBe("Trigonal");
  });
});
