import { useLayoutEffect, useMemo, useRef } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { groupSphereParts } from "../engine/cutaway";
import type { CutGeometry, SpherePart } from "../engine/cutaway";
import type { Material } from "../types/crystal";
import { ArrayGeometry } from "./ArrayGeometry";

function PartInstances({
  parts,
  geometry,
  color,
  selected,
  onSelect,
}: {
  parts: SpherePart[];
  geometry: CutGeometry;
  color: string;
  selected?: string | null;
  onSelect?: (id: string | null) => void;
}) {
  const mesh = useRef<THREE.InstancedMesh>(null),
    invalidate = useThree((s) => s.invalidate);
  useLayoutEffect(() => {
    if (!mesh.current) return;
    const object = new THREE.Object3D();
    parts.forEach((part, i) => {
      object.position.set(...part.position);
      object.scale.setScalar(part.radius);
      object.updateMatrix();
      mesh.current!.setMatrixAt(i, object.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.computeBoundingSphere();
    invalidate();
  }, [parts, invalidate]);
  useLayoutEffect(() => {
    if (!mesh.current) return;
    parts.forEach((part, i) =>
      mesh.current!.setColorAt(
        i,
        new THREE.Color(part.id === selected ? "#b5ec91" : color),
      ),
    );
    if (mesh.current.instanceColor)
      mesh.current.instanceColor.needsUpdate = true;
    invalidate();
  }, [parts, selected, color, invalidate]);
  return (
    <instancedMesh
      ref={mesh}
      args={[undefined, undefined, parts.length]}
      onClick={(e) => {
        if (e.instanceId !== undefined) {
          e.stopPropagation();
          onSelect?.(parts[e.instanceId].id);
        }
      }}
    >
      <ArrayGeometry
        positions={geometry.positions}
        normals={geometry.normals}
      />
      <meshStandardMaterial metalness={0.12} roughness={0.55} />
    </instancedMesh>
  );
}

export function CutawayAtoms({
  parts,
  material,
  selected,
  onSelect,
}: {
  parts: SpherePart[];
  material: Material;
  selected?: string | null;
  onSelect?: (id: string | null) => void;
}) {
  const groups = useMemo(
    () =>
      groupSphereParts(
        parts,
        parts.length > 1000 ? 16 : parts.length > 300 ? 24 : 40,
      ),
    [parts],
  );
  return (
    <>
      {groups
        .filter((group) => group.geometry.positions.length > 0)
        .map((group) => (
          <PartInstances
            key={group.key}
            parts={group.parts}
            geometry={group.geometry}
            color={
              group.parts[0].element === "O"
                ? "#ed8890"
                : group.parts[0].element === "Si"
                  ? "#d8bcf0"
                  : material.color
            }
            selected={selected}
            onSelect={onSelect}
          />
        ))}
    </>
  );
}
