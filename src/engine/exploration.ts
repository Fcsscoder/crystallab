import type { Lattice, Vec3 } from "../types/crystal";
import {
  add,
  cross,
  distance,
  dot,
  fractionalToCartesian,
  norm,
  reciprocal,
  scale,
  cartesianToFractional,
} from "./crystallography";

const EPS = 1e-9;
export function validateIndices(indices: Vec3) {
  if (
    indices.some((v) => !Number.isSafeInteger(v) || Math.abs(v) > 12) ||
    indices.every((v) => v === 0)
  )
    throw new Error(
      "Use três índices inteiros entre −12 e 12, diferentes de (0 0 0).",
    );
}
export function planeNormal(lattice: Lattice, indices: Vec3): Vec3 {
  validateIndices(indices);
  return fractionalToCartesian(indices, reciprocal(lattice));
}
export const interplanarSpacing = (lattice: Lattice, indices: Vec3) =>
  1 / norm(planeNormal(lattice, indices));

/** hu + kv + lw = n, intersected with the OUTER parallelepiped, not a cubic approximation. */
export function millerPolygon(
  lattice: Lattice,
  indices: Vec3,
  offset = 1,
  repeats: Vec3 = [1, 1, 1],
): Vec3[] {
  const normal = planeNormal(lattice, indices);
  if (
    !Number.isFinite(offset) ||
    repeats.some((v) => !Number.isFinite(v) || v <= 0)
  )
    throw new Error("Domínio do plano inválido.");
  const points: Vec3[] = [];
  const include = (f: Vec3) => {
    const p = fractionalToCartesian(f, lattice);
    if (!points.some((q) => distance(p, q) < EPS)) points.push(p);
  };
  for (let axis = 0; axis < 3; axis++) {
    const others = [0, 1, 2].filter((d) => d !== axis);
    for (const a of [0, repeats[others[0]]])
      for (const b of [0, repeats[others[1]]]) {
        const p: Vec3 = [0, 0, 0];
        p[others[0]] = a;
        p[others[1]] = b;
        const q = [...p] as Vec3;
        q[axis] = repeats[axis];
        const dp = dot(indices, p) - offset,
          dq = dot(indices, q) - offset;
        if (Math.abs(dp) < EPS) include(p);
        if (Math.abs(dq) < EPS) include(q);
        if (dp * dq < -EPS * EPS)
          include(add(p, scale(add(q, scale(p, -1)), dp / (dp - dq))));
      }
  }
  if (points.length < 3) return [];
  const center = scale(points.reduce(add, [0, 0, 0]), 1 / points.length);
  const x = add(points[0], scale(center, -1));
  const y = cross(normal, x);
  return points.sort((p, q) => {
    const angle = (v: Vec3) => {
      const r = add(v, scale(center, -1));
      return Math.atan2(dot(r, y) / norm(y), dot(r, x) / norm(x));
    };
    return angle(p) - angle(q);
  });
}

/** A directed chord through the specimen centre, parallel to u a + v b + w c. */
export function crystalDirection(
  lattice: Lattice,
  indices: Vec3,
  repeats: Vec3 = [1, 1, 1],
): [Vec3, Vec3] {
  validateIndices(indices);
  const center = scale(repeats, 0.5);
  const t = Math.min(
    ...indices.map((v, i) =>
      v === 0 ? Infinity : repeats[i] / (2 * Math.abs(v)),
    ),
  );
  return [
    fractionalToCartesian(add(center, scale(indices, -t)), lattice),
    fractionalToCartesian(add(center, scale(indices, t)), lattice),
  ];
}
export function vectorAngle(a: Vec3, b: Vec3) {
  const product = norm(a) * norm(b);
  if (product < EPS)
    throw new Error("O ângulo exige vetores de comprimento não nulo.");
  return (
    (Math.acos(Math.max(-1, Math.min(1, dot(a, b) / product))) * 180) / Math.PI
  );
}

/** Exact closest periodic image. Reciprocal bounds enumerate every candidate that could beat R. */
export function minimumImage(
  from: Vec3,
  to: Vec3,
  lattice: Lattice,
): { vector: Vec3; translation: Vec3; distance: number } {
  const df = cartesianToFractional(add(to, scale(from, -1)), lattice);
  let translation = df.map((v) => -Math.round(v)) as Vec3;
  let vector = fractionalToCartesian(add(df, translation), lattice);
  let best = norm(vector);
  const bounds = reciprocal(lattice).map((v, i) => {
    const extent = norm(v) * best + EPS;
    return [Math.ceil(-df[i] - extent), Math.floor(-df[i] + extent)];
  });
  if (bounds.reduce((n, [lo, hi]) => n * (hi - lo + 1), 1) > 1000000)
    throw new Error(
      "Célula excessivamente oblíqua para a busca periódica interativa.",
    );
  for (let i = bounds[0][0]; i <= bounds[0][1]; i++)
    for (let j = bounds[1][0]; j <= bounds[1][1]; j++)
      for (let k = bounds[2][0]; k <= bounds[2][1]; k++) {
        const candidate: Vec3 = [i, j, k];
        const r = fractionalToCartesian(add(df, candidate), lattice),
          d = norm(r);
        if (d < best - EPS) {
          best = d;
          vector = r;
          translation = candidate;
        }
      }
  return { vector, translation, distance: best };
}
export function measurePoints(
  points: Vec3[],
  lattice: Lattice,
  periodic: boolean,
) {
  if (points.length !== 2 && points.length !== 3)
    throw new Error(
      "Selecione dois pontos para distância ou três para ângulo.",
    );
  const origin = points.length === 2 ? points[0] : points[1];
  const displacement = (p: Vec3) =>
    periodic
      ? minimumImage(origin, p, lattice).vector
      : add(p, scale(origin, -1));
  const ends = points.length === 2 ? [points[1]] : [points[0], points[2]];
  const vectors = ends.map(displacement);
  return {
    value:
      points.length === 2
        ? norm(vectors[0])
        : vectorAngle(vectors[0], vectors[1]),
    segments: vectors.map((v) => [origin, add(origin, v)] as [Vec3, Vec3]),
  };
}
