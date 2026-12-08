import { describe, expect, it } from "vitest";
import {
  cellSphereParts,
  clippedSphereGeometry,
  cutawayRadii,
  groupSphereParts,
} from "../engine/cutaway";
import type { CutGeometry, CutPlane } from "../engine/cutaway";
import {
  add,
  cartesianToFractional,
  cross,
  dot,
  norm,
  scale,
} from "../engine/crystallography";
import { materials } from "../data/materials";
import type { Vec3 } from "../types/crystal";

const x: CutPlane = { normal: [1, 0, 0], offset: 0 },
  y: CutPlane = { normal: [0, 1, 0], offset: 0 },
  z: CutPlane = { normal: [0, 0, 1], offset: 0 };
function meshVolume(mesh: CutGeometry) {
  let volume = 0;
  for (let i = 0; i < mesh.positions.length; i += 9) {
    const a = Array.from(mesh.positions.slice(i, i + 3)) as Vec3,
      b = Array.from(mesh.positions.slice(i + 3, i + 6)) as Vec3,
      c = Array.from(mesh.positions.slice(i + 6, i + 9)) as Vec3;
    volume += dot(a, cross(b, c)) / 6;
  }
  return volume;
}
function expectClosed(mesh: CutGeometry) {
  const edges = new Map<string, number>();
  for (let i = 0; i < mesh.positions.length; i += 9) {
    const vertices = [0, 3, 6].map((d) =>
      Array.from(mesh.positions.slice(i + d, i + d + 3))
        .map((v) => Math.round(v * 1e5))
        .join(","),
    );
    for (let e = 0; e < 3; e++) {
      const key = [vertices[e], vertices[(e + 1) % 3]].sort().join("|");
      edges.set(key, (edges.get(key) || 0) + 1);
    }
  }
  expect([...edges.values()].every((n) => n === 2)).toBe(true);
}

describe("Esferas cortadas com tampas sólidas", () => {
  const full = clippedSphereGeometry([]),
    fullVolume = meshVolume(full);
  it("aproxima uma esfera unitária com normais válidas", () => {
    expect(fullVolume / ((4 * Math.PI) / 3)).toBeCloseTo(1, 1);
    for (let i = 0; i < full.normals.length; i += 3)
      expect(
        norm(Array.from(full.normals.slice(i, i + 3)) as Vec3),
      ).toBeCloseTo(1, 5);
    expectClosed(full);
  });
  it.each([
    [1, [x]],
    [2, [x, y]],
    [3, [x, y, z]],
  ] as const)(
    "preserva 1/2^%i do volume e fecha todas as bordas",
    (cuts, planes) => {
      const mesh = clippedSphereGeometry([...planes]);
      expect(meshVolume(mesh) / fullVolume).toBeCloseTo(1 / 2 ** cuts, 6);
      expectClosed(mesh);
      for (let i = 0; i < mesh.positions.length; i += 3) {
        const p = Array.from(mesh.positions.slice(i, i + 3)) as Vec3;
        planes.forEach((plane) =>
          expect(dot(p, plane.normal) + plane.offset).toBeGreaterThanOrEqual(
            -1e-6,
          ),
        );
      }
      expect(Array.from(mesh.normals).some((v) => v === -1)).toBe(true);
    },
  );
  it("recorta planos oblíquos sem buracos", () => {
    const planes: CutPlane[] = [
      { normal: scale([1, 1, 1], 1 / Math.sqrt(3)), offset: 0.2 },
      x,
    ];
    const mesh = clippedSphereGeometry(planes);
    expectClosed(mesh);
    for (let i = 0; i < mesh.positions.length; i += 3)
      planes.forEach((p) =>
        expect(
          dot(Array.from(mesh.positions.slice(i, i + 3)) as Vec3, p.normal) +
            p.offset,
        ).toBeGreaterThanOrEqual(-1e-6),
      );
  });
  it("elimina uma esfera totalmente fora do volume", () =>
    expect(
      clippedSphereGeometry([{ normal: [1, 0, 0], offset: -2 }]).positions
        .length,
    ).toBe(0));
  it("rejeita planos e resolução inválidos", () => {
    expect(() =>
      clippedSphereGeometry([{ normal: [0, 0, 0], offset: 0 }]),
    ).toThrow();
    expect(() => clippedSphereGeometry([], 9)).toThrow();
  });
});
describe("Cortes das células cristalinas", () => {
  it("CFC soma 8 oitavos nos vértices e 6 metades nas faces: 4 esferas", () => {
    const copper = materials.find((m) => m.id === "copper")!,
      parts = cellSphereParts(copper, [1, 1, 1]);
    expect(parts).toHaveLength(14);
    expect(parts.filter((p) => p.planes.length === 3)).toHaveLength(8);
    expect(parts.filter((p) => p.planes.length === 1)).toHaveLength(6);
    const fullVolume = meshVolume(clippedSphereGeometry([]));
    const sum = groupSphereParts(parts).reduce(
      (s, g) => s + meshVolume(g.geometry) * g.parts.length,
      0,
    );
    expect(sum / fullVolume).toBeCloseTo(4, 6);
    expect(cutawayRadii(copper).Cu).toBeCloseTo(
      (copper.parameters.a * Math.sqrt(2)) / 4,
      10,
    );
  });
  it("CCC conserva o átomo central completo e oito oitavos", () => {
    const iron = materials.find((m) => m.id === "iron")!,
      parts = cellSphereParts(iron, [1, 1, 1]);
    expect(parts).toHaveLength(9);
    expect(parts.filter((p) => p.planes.length === 0)).toHaveLength(1);
    const sum = groupSphereParts(parts).reduce(
      (s, g) => s + meshVolume(g.geometry) * g.parts.length,
      0,
    );
    expect(sum / meshVolume(clippedSphereGeometry([]))).toBeCloseTo(2, 6);
  });
  it("inclui porções de átomos vizinhos com centros fora da célula hexagonal", () => {
    const m = materials.find((m) => m.id === "magnesium")!,
      parts = cellSphereParts(m, [1, 1, 1]);
    expect(parts.some((p) => p.fractional.some((v) => v < 0 || v > 1))).toBe(
      true,
    );
    for (const group of groupSphereParts(parts))
      for (const part of group.parts) {
        for (let i = 0; i < group.geometry.positions.length; i += 3) {
          const local = Array.from(
            group.geometry.positions.slice(i, i + 3),
          ) as Vec3;
          const f = cartesianToFractional(
            add(part.position, scale(local, part.radius)),
            m.lattice,
          );
          f.forEach((v) => {
            expect(v).toBeGreaterThanOrEqual(-1e-6);
            expect(v).toBeLessThanOrEqual(1 + 1e-6);
          });
        }
      }
  });
  it("compartilha geometrias em supercélulas e corta somente a fronteira externa", () => {
    const parts = cellSphereParts(materials[0], [4, 4, 4]),
      groups = groupSphereParts(parts);
    expect(groups.length).toBeLessThanOrEqual(27);
    expect(parts.filter((p) => p.planes.length === 0).length).toBeGreaterThan(
      100,
    );
    expect(() => cellSphereParts(materials[0], [0, 1, 1])).toThrow();
  });
});
