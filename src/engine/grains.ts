import type { Vec3 } from "../types/crystal";
import { add, cross, dot, norm, scale, distance } from "./crystallography";

/** Synthetic deterministic Voronoi tessellation. Geometry only: no grain growth or texture model. */
export function schematicGrains() {
  let seed = 531;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const centers: Vec3[] = [];
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 2; j++)
      for (let k = 0; k < 2; k++)
        centers.push([
          -0.67 + i * 0.67 + (random() - 0.5) * 0.25,
          -0.5 + j + (random() - 0.5) * 0.3,
          -0.5 + k + (random() - 0.5) * 0.3,
        ]);
  return centers.map((center, index) => {
    // Each inequality is n·r <= d.
    const planes = [0, 1, 2].flatMap((axis) =>
      [-1, 1].map((sign) => {
        const n: Vec3 = [0, 0, 0];
        n[axis] = sign;
        return { n, d: 1 };
      }),
    );
    centers.forEach((other, j) => {
      if (j !== index)
        planes.push({
          n: add(other, scale(center, -1)),
          d: (dot(other, other) - dot(center, center)) / 2,
        });
    });
    const vertices: Vec3[] = [];
    for (let i = 0; i < planes.length; i++)
      for (let j = i + 1; j < planes.length; j++)
        for (let k = j + 1; k < planes.length; k++) {
          const [a, b, c] = [planes[i], planes[j], planes[k]],
            det = dot(a.n, cross(b.n, c.n));
          if (Math.abs(det) < 1e-10) continue;
          const v = scale(
            add(
              add(scale(cross(b.n, c.n), a.d), scale(cross(c.n, a.n), b.d)),
              scale(cross(a.n, b.n), c.d),
            ),
            1 / det,
          );
          if (
            planes.every((p) => dot(p.n, v) <= p.d + 1e-8) &&
            !vertices.some((p) => distance(p, v) < 1e-7)
          )
            vertices.push(v);
        }
    const positions: number[] = [],
      normals: number[] = [];
    for (const p of planes) {
      const face = vertices.filter((v) => Math.abs(dot(p.n, v) - p.d) < 1e-7);
      if (face.length < 3) continue;
      const mid = scale(face.reduce(add, [0, 0, 0]), 1 / face.length),
        normal = scale(p.n, 1 / norm(p.n));
      const u = add(face[0], scale(mid, -1)),
        v = cross(normal, u);
      const angle = (x: Vec3) => {
        const d = add(x, scale(mid, -1));
        return Math.atan2(dot(d, v) / norm(v), dot(d, u) / norm(u));
      };
      face.sort((a, b) => angle(a) - angle(b));
      for (let i = 1; i < face.length - 1; i++)
        for (const q of [face[0], face[i], face[i + 1]]) {
          positions.push(
            ...add(center, scale(add(q, scale(center, -1)), 0.965)),
          );
          normals.push(...normal);
        }
    }
    return {
      center,
      positions: new Float32Array(positions),
      normals: new Float32Array(normals),
      orientation: [
        random() * Math.PI,
        random() * Math.PI,
        random() * Math.PI,
      ] as Vec3,
    };
  });
}
