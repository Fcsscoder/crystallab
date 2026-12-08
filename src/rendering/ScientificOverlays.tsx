import { useMemo } from "react";
import { Html } from "@react-three/drei";
import { DoubleSide, Vector3 } from "three";
import type { Atom, Material, Vec3 } from "../types/crystal";
import type {
  PlaneSettings,
  DirectionSettings,
  MeasurementSettings,
} from "../types/exploration";
import {
  crystalDirection,
  measurePoints,
  millerPolygon,
} from "../engine/exploration";
import { add, scale } from "../engine/crystallography";
import { ArrayGeometry } from "./ArrayGeometry";

export function SegmentLines({
  segments,
  color,
  opacity = 1,
}: {
  segments: [Vec3, Vec3][];
  color: string;
  opacity?: number;
}) {
  const array = useMemo(() => new Float32Array(segments.flat(2)), [segments]);
  return (
    <lineSegments>
      <ArrayGeometry positions={array} />
      <lineBasicMaterial color={color} transparent opacity={opacity} />
    </lineSegments>
  );
}
function Plane({
  vertices,
  opacity,
  color,
  intersections,
}: {
  vertices: Vec3[];
  opacity: number;
  color: string;
  intersections: boolean;
}) {
  const positions = useMemo(() => {
    const triangles: number[] = [];
    for (let i = 1; i < vertices.length - 1; i++)
      triangles.push(...vertices[0], ...vertices[i], ...vertices[i + 1]);
    return new Float32Array(triangles);
  }, [vertices]);
  if (vertices.length < 3) return null;
  return (
    <group>
      <mesh renderOrder={2} raycast={() => {}}>
        <ArrayGeometry positions={positions} />
        <meshBasicMaterial
          color={color}
          side={DoubleSide}
          transparent
          opacity={opacity}
          depthWrite={false}
        />
      </mesh>
      {intersections && (
        <>
          <SegmentLines
            segments={vertices.map((v, i) => [
              v,
              vertices[(i + 1) % vertices.length],
            ])}
            color={color}
          />
          {vertices.map((v, i) => (
            <mesh key={i} position={v} raycast={() => {}}>
              <sphereGeometry args={[0.055, 10, 8]} />
              <meshBasicMaterial color={color} />
            </mesh>
          ))}
        </>
      )}
    </group>
  );
}
export function ScientificOverlays({
  material: m,
  repeats,
  plane,
  direction,
  measurement,
  atoms,
}: {
  material: Material;
  repeats: Vec3;
  plane?: PlaneSettings;
  direction?: DirectionSettings;
  measurement?: MeasurementSettings;
  atoms: Atom[];
}) {
  const polygons = useMemo(
    () =>
      plane?.enabled
        ? [
            millerPolygon(m.lattice, plane.indices, plane.offset, repeats),
            ...(plane.compare
              ? [millerPolygon(m.lattice, plane.second, plane.offset, repeats)]
              : []),
          ]
        : [],
    [m, repeats, plane],
  );
  const arrow = useMemo(() => {
    if (!direction?.enabled) return null;
    const [a, b] = crystalDirection(m.lattice, direction.indices, repeats),
      vector = new Vector3(...b).sub(new Vector3(...a));
    return {
      start: new Vector3(...a),
      direction: vector.clone().normalize(),
      length: vector.length(),
    };
  }, [direction, m, repeats]);
  const measurementData = useMemo(() => {
    if (!measurement || measurement.mode === "inspect") return null;
    const ids = measurement.ids.slice(
      0,
      measurement.mode === "distance" ? 2 : 3,
    );
    const points = ids.map((id) => atoms.find((a) => a.id === id)?.position);
    if (points.some((p) => !p)) return null;
    try {
      return measurePoints(points as Vec3[], m.lattice, measurement.periodic);
    } catch {
      return null;
    }
  }, [measurement, atoms, m]);
  return (
    <>
      {polygons.map((vertices, i) => (
        <Plane
          key={i}
          vertices={vertices}
          opacity={plane!.opacity}
          color={i ? "#e6a0e2" : "#8cd8f1"}
          intersections={plane!.intersections}
        />
      ))}
      {arrow && (
        <arrowHelper
          args={[
            arrow.direction,
            arrow.start,
            arrow.length,
            "#f2db8e",
            Math.min(arrow.length * 0.15, 0.8),
            Math.min(arrow.length * 0.07, 0.35),
          ]}
        />
      )}
      {measurement &&
        measurement.mode !== "inspect" &&
        measurement.ids.map((id, i) => {
          const a = atoms.find((v) => v.id === id);
          return (
            a && (
              <Html
                key={i}
                position={a.position}
                center
                zIndexRange={[5, 0]}
                style={{ pointerEvents: "none" }}
              >
                <span className="atom-tag">{"ABC"[i]}</span>
              </Html>
            )
          );
        })}
      {measurementData && (
        <>
          <SegmentLines segments={measurementData.segments} color="#f4e3a5" />
          <Html
            position={scale(
              add(
                measurementData.segments[0][0],
                measurementData.segments[0][1],
              ),
              0.5,
            )}
            center
            zIndexRange={[5, 0]}
            style={{ pointerEvents: "none" }}
          >
            <span className="measurement-tag">
              {measurementData.value.toLocaleString("pt-BR", {
                maximumFractionDigits: 3,
              })}{" "}
              {measurement!.mode === "angle" ? "°" : "Å"}
            </span>
          </Html>
        </>
      )}
    </>
  );
}
