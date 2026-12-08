import type { Atom, Lattice, Material, Vec3 } from "../types/crystal";
export const add = (a: Vec3, b: Vec3): Vec3 =>
  a.map((v, i) => v + b[i]) as Vec3;
export const scale = (a: Vec3, s: number): Vec3 => a.map((v) => v * s) as Vec3;
export const dot = (a: Vec3, b: Vec3) => a.reduce((v, x, i) => v + x * b[i], 0);
export const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const norm = (a: Vec3) => Math.sqrt(dot(a, a));
export const distance = (a: Vec3, b: Vec3) => norm(add(a, scale(b, -1)));
export function fractionalToCartesian(f: Vec3, l: Lattice): Vec3 {
  return add(add(scale(l[0], f[0]), scale(l[1], f[1])), scale(l[2], f[2]));
}
export const volume = (l: Lattice) => Math.abs(dot(l[0], cross(l[1], l[2])));
export function reciprocal(l: Lattice): Lattice {
  const det = dot(l[0], cross(l[1], l[2]));
  if (Math.abs(det) < 1e-10) throw new Error("Célula degenerada.");
  return [
    scale(cross(l[1], l[2]), 1 / det),
    scale(cross(l[2], l[0]), 1 / det),
    scale(cross(l[0], l[1]), 1 / det),
  ];
}
export const cartesianToFractional = (r: Vec3, l: Lattice): Vec3 =>
  reciprocal(l).map((v) => dot(r, v)) as Vec3;
export function latticeFromParameters(
  a: number,
  b: number,
  c: number,
  alpha = 90,
  beta = 90,
  gamma = 90,
): Lattice {
  if (
    [a, b, c].some((x) => !Number.isFinite(x) || x <= 0) ||
    [alpha, beta, gamma].some((x) => !Number.isFinite(x) || x <= 0 || x >= 180)
  )
    throw new Error("Parâmetros inválidos.");
  const [ca, cb, cg] = [alpha, beta, gamma].map((v) =>
    Math.cos((v * Math.PI) / 180),
  );
  const sg = Math.sin((gamma * Math.PI) / 180),
    cy = (ca - cb * cg) / sg,
    cz2 = 1 - cb * cb - cy * cy;
  if (cz2 <= 1e-12) throw new Error("Célula degenerada.");
  return [
    [a, 0, 0],
    [b * cg, b * sg, 0],
    [c * cb, c * cy, c * Math.sqrt(cz2)],
  ];
}
/** Half-open translation cell: boundary copies never inflate the physical atom count. */
export function supercell(
  m: Pick<Material, "basis" | "lattice">,
  repeats: Vec3,
  closed = false,
): Atom[] {
  if (repeats.some((n) => !Number.isInteger(n) || n < 1 || n > 12))
    throw new Error("Repetições devem estar entre 1 e 12.");
  const atoms: Atom[] = [];
  for (let i = 0; i < repeats[0] + Number(closed); i++)
    for (let j = 0; j < repeats[1] + Number(closed); j++)
      for (let k = 0; k < repeats[2] + Number(closed); k++) {
        m.basis.forEach((s, siteIndex) => {
          const f = add(s.fractional, [i, j, k]);
          if (closed && f.some((v, d) => v > repeats[d] + 1e-8)) return;
          atoms.push({
            ...s,
            id: `${i}:${j}:${k}:${siteIndex}`,
            fractional: f,
            position: fractionalToCartesian(f, m.lattice),
            siteIndex,
          });
        });
      }
  return atoms;
}
/** Spatial hash, finite specimen; covalent pairs only, no metallic 'bonds'. */
export function bonds(
  atoms: Atom[],
  cutoff: number,
  heterogeneous = false,
): [Vec3, Vec3][] {
  if (!Number.isFinite(cutoff) || cutoff <= 0)
    throw new Error("Raio inválido.");
  const buckets = new Map<string, Atom[]>(),
    result: [Vec3, Vec3][] = [];
  for (const atom of atoms) {
    const q = atom.position.map((v) => Math.floor(v / cutoff));
    for (let x = -1; x <= 1; x++)
      for (let y = -1; y <= 1; y++)
        for (let z = -1; z <= 1; z++) {
          const group =
            buckets.get(`${q[0] + x},${q[1] + y},${q[2] + z}`) || [];
          for (const other of group) {
            const d = distance(atom.position, other.position);
            if (
              d > 1e-6 &&
              d <= cutoff &&
              (!heterogeneous || atom.element !== other.element)
            )
              result.push([atom.position, other.position]);
          }
        }
    const key = q.join(",");
    buckets.set(key, [...(buckets.get(key) || []), atom]);
  }
  return result;
}
/** Neighbor images in [-2,2]^3, sufficient for catalog cells and local shells. */
export function neighbors(m: Material, siteIndex: number, cutoff: number) {
  const origin = fractionalToCartesian(
    m.basis[siteIndex].fractional,
    m.lattice,
  );
  const result: { element: string; distance: number }[] = [];
  for (let i = -2; i <= 2; i++)
    for (let j = -2; j <= 2; j++)
      for (let k = -2; k <= 2; k++)
        m.basis.forEach((s) => {
          const d = distance(
            origin,
            fractionalToCartesian(add(s.fractional, [i, j, k]), m.lattice),
          );
          if (d > 1e-6 && d <= cutoff)
            result.push({ element: s.element, distance: d });
        });
  return result.sort((a, b) => a.distance - b.distance);
}
export const idealPacking = (type: Material["packing"]) =>
  type === "bcc"
    ? (Math.PI * Math.sqrt(3)) / 8
    : type === "fcc" || type === "hcp"
      ? Math.PI / (3 * Math.sqrt(2))
      : null;
export const atomicMass = {
  Fe: 55.845,
  Cu: 63.546,
  Mg: 24.305,
  C: 12.011,
  Si: 28.085,
  O: 15.999,
};
export const theoreticalDensity = (m: Material) =>
  m.basis.reduce((sum, s) => sum + atomicMass[s.element], 0) /
  (6.02214076e23 * volume(m.lattice) * 1e-24);
export function cellEdges(l: Lattice, repeats: Vec3): [Vec3, Vec3][] {
  const edges: [Vec3, Vec3][] = [];
  for (let i = 0; i <= repeats[0]; i++)
    for (let j = 0; j <= repeats[1]; j++)
      for (let k = 0; k <= repeats[2]; k++) {
        const p: Vec3 = [i, j, k];
        for (let d = 0; d < 3; d++)
          if (p[d] < repeats[d]) {
            const q = [...p] as Vec3;
            q[d]++;
            edges.push([
              fractionalToCartesian(p, l),
              fractionalToCartesian(q, l),
            ]);
          }
      }
  return edges;
}
