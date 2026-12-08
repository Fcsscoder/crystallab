import type { Atom, Element, Material, Vec3 } from "../types/crystal";
import {
  add,
  cross,
  dot,
  fractionalToCartesian,
  neighbors,
  norm,
  reciprocal,
  scale,
} from "./crystallography";

/** In local unit-sphere coordinates: dot(normal, p) + offset >= 0. */
export interface CutPlane {
  normal: Vec3;
  offset: number;
}
interface Face {
  vertices: Vec3[];
  normal?: Vec3;
}
export interface SpherePart extends Atom {
  radius: number;
  planes: CutPlane[];
}
export interface CutGeometry {
  positions: Float32Array;
  normals: Float32Array;
}
const EPS = 1e-8;
const unit = (p: Vec3) => scale(p, 1 / norm(p));

/** Contact spheres for metals; illustrative display radii for covalent/ionic structures. */
export function cutawayRadii(m: Material): Record<Element, number> {
  const radius =
    m.category === "Metal"
      ? neighbors(m, 0, Math.max(m.parameters.a, m.parameters.c) * 1.1)[0]
          .distance / 2
      : m.parameters.a * 0.22;
  return {
    Fe: radius,
    Cu: radius,
    Mg: radius,
    C: radius,
    Si: radius * 0.7,
    O: radius * 0.5,
  };
}

/** Includes neighboring centers outside the cell whenever their spheres intersect it. */
export function cellSphereParts(m: Material, repeats: Vec3): SpherePart[] {
  if (repeats.some((n) => !Number.isInteger(n) || n < 1 || n > 12))
    throw new Error("Repetições inválidas.");
  const dual = reciprocal(m.lattice),
    lengths = dual.map(norm);
  const radii = cutawayRadii(m),
    maxRadius = Math.max(...m.basis.map((s) => radii[s.element]));
  const margin = lengths.map((v) => Math.ceil(v * maxRadius));
  const result: SpherePart[] = [];
  for (let i = -margin[0]; i <= repeats[0] + margin[0]; i++)
    for (let j = -margin[1]; j <= repeats[1] + margin[1]; j++)
      for (let k = -margin[2]; k <= repeats[2] + margin[2]; k++)
        m.basis.forEach((s, siteIndex) => {
          const fractional = add(s.fractional, [i, j, k]),
            radius = radii[s.element];
          const planes: CutPlane[] = [];
          for (let d = 0; d < 3; d++) {
            const normal = scale(dual[d], 1 / lengths[d]);
            planes.push({
              normal,
              offset: fractional[d] / (lengths[d] * radius),
            });
            planes.push({
              normal: scale(normal, -1),
              offset: (repeats[d] - fractional[d]) / (lengths[d] * radius),
            });
          }
          // A tangent-only contact contributes no visible volume.
          if (planes.some((p) => p.offset <= -1 + EPS)) return;
          result.push({
            ...s,
            fractional,
            position: fractionalToCartesian(fractional, m.lattice),
            id: `${i}:${j}:${k}:${siteIndex}`,
            siteIndex,
            radius,
            planes: planes.filter((p) => p.offset < 1 - EPS),
          });
        });
  return result;
}

function sphereFaces(segments: number): Face[] {
  const rings = segments / 2,
    faces: Face[] = [];
  const point = (i: number, j: number): Vec3 => {
    const theta = (Math.PI * i) / rings,
      phi = (2 * Math.PI * j) / segments;
    return [
      Math.sin(theta) * Math.cos(phi),
      Math.cos(theta),
      Math.sin(theta) * Math.sin(phi),
    ];
  };
  const triangle = (a: Vec3, b: Vec3, c: Vec3) => {
    if (dot(cross(add(b, scale(a, -1)), add(c, scale(a, -1))), a) < 0)
      [b, c] = [c, b];
    faces.push({ vertices: [a, b, c] });
  };
  for (let i = 0; i < rings; i++)
    for (let j = 0; j < segments; j++) {
      const a = point(i, j),
        b = point(i + 1, j),
        c = point(i + 1, j + 1),
        d = point(i, j + 1);
      if (i > 0) triangle(a, b, d);
      if (i < rings - 1) triangle(b, c, d);
    }
  return faces;
}

/** Convex clipping with closed, flat caps. Independent of Three.js and camera orientation. */
export function clippedSphereGeometry(
  planes: CutPlane[],
  segments = 40,
): CutGeometry {
  if (!Number.isInteger(segments) || segments < 8 || segments % 2 !== 0)
    throw new Error("Resolução inválida.");
  let faces = sphereFaces(segments);
  for (const plane of planes) {
    const normalLength = norm(plane.normal);
    if (!Number.isFinite(plane.offset) || Math.abs(normalLength - 1) > 1e-6)
      throw new Error("Plano de corte inválido.");
    const cut = new Map<string, Vec3>(),
      next: Face[] = [];
    let removed = false;
    for (const face of faces) {
      const vertices: Vec3[] = [];
      for (let i = 0; i < face.vertices.length; i++) {
        const a = face.vertices[i],
          b = face.vertices[(i + 1) % face.vertices.length];
        const da = dot(plane.normal, a) + plane.offset,
          db = dot(plane.normal, b) + plane.offset;
        const insideA = da >= -EPS,
          insideB = db >= -EPS;
        if (insideA) vertices.push(a);
        else removed = true;
        if (insideA !== insideB)
          vertices.push(add(a, scale(add(b, scale(a, -1)), da / (da - db))));
      }
      const clean = vertices.filter(
        (p, i) =>
          norm(
            add(
              p,
              scale(vertices[(i + vertices.length - 1) % vertices.length], -1),
            ),
          ) > EPS,
      );
      if (clean.length < 3) continue;
      next.push({ ...face, vertices: clean });
      for (const p of clean)
        if (Math.abs(dot(plane.normal, p) + plane.offset) < EPS * 4)
          cut.set(p.map((v) => Math.round(v * 1e7)).join(","), p);
    }
    if (removed && cut.size >= 3) {
      const vertices = [...cut.values()],
        center = scale(vertices.reduce(add, [0, 0, 0]), 1 / vertices.length);
      const outward = scale(plane.normal, -1);
      const u = unit(
          cross(outward, Math.abs(outward[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0]),
        ),
        v = cross(outward, u);
      const angle = (p: Vec3) => {
        const q = add(p, scale(center, -1));
        return Math.atan2(dot(q, v), dot(q, u));
      };
      vertices.sort((a, b) => angle(a) - angle(b));
      next.push({ vertices, normal: outward });
    }
    faces = next;
  }
  const positions: number[] = [],
    normals: number[] = [];
  for (const face of faces) {
    // Fan about the centroid preserves intermediate boundary vertices, including cap seams.
    const center = scale(
      face.vertices.reduce(add, [0, 0, 0]),
      1 / face.vertices.length,
    );
    for (let i = 0; i < face.vertices.length; i++) {
      const a = face.vertices[i],
        b = face.vertices[(i + 1) % face.vertices.length];
      if (
        norm(cross(add(a, scale(center, -1)), add(b, scale(center, -1)))) < EPS
      )
        continue;
      for (const p of [center, a, b]) {
        positions.push(...p);
        normals.push(...(face.normal || unit(p)));
      }
    }
  }
  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
  };
}

/** Repeated boundary shapes share one geometry and one instanced draw call. */
export function groupSphereParts(parts: SpherePart[], segments = 40) {
  const groups = new Map<
    string,
    { parts: SpherePart[]; geometry: CutGeometry }
  >();
  for (const part of parts) {
    const key =
      part.element +
      ":" +
      part.planes
        .map((p) => [...p.normal, p.offset].map((v) => v.toFixed(6)).join(","))
        .join(";");
    const group = groups.get(key);
    if (group) group.parts.push(part);
    else
      groups.set(key, {
        parts: [part],
        geometry: clippedSphereGeometry(part.planes, segments),
      });
  }
  return [...groups.entries()].map(([key, group]) => ({ key, ...group }));
}
