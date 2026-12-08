import { useMemo } from "react";
import type { Material } from "../types/crystal";
import { schematicGrains } from "../engine/grains";
import { Color } from "three";
import { ArrayGeometry } from "./ArrayGeometry";

export function Microstructure({
  material,
  axes = true,
}: {
  material: Material;
  axes?: boolean;
}) {
  const grains = useMemo(schematicGrains, []);
  return (
    <group>
      {grains.map((grain, i) => (
        <group key={i}>
          <mesh>
            <ArrayGeometry
              positions={grain.positions}
              normals={grain.normals}
            />
            <meshStandardMaterial
              color={new Color(material.color).offsetHSL(
                ((i % 3) - 1) * 0.07,
                -0.12,
                ((i % 5) - 2) * 0.07,
              )}
              roughness={0.55}
              metalness={material.category === "Metal" ? 0.4 : 0.08}
            />
          </mesh>
          <group position={grain.center} rotation={grain.orientation}>
            {axes && (
              <axesHelper
                args={[0.22]}
                renderOrder={5}
                material-depthTest={false}
              />
            )}
          </group>
        </group>
      ))}
    </group>
  );
}
export function MacroscopicSample({ material: m }: { material: Material }) {
  if (m.id === "graphite")
    return (
      <group rotation={[0.1, 0.15, -0.1]}>
        {Array.from({ length: 10 }, (_, i) => (
          <mesh key={i} position={[(i % 2) * 0.04, (i - 4.5) * 0.16, 0]}>
            <boxGeometry args={[2.2, 0.12, 1.7]} />
            <meshStandardMaterial
              color="#555d63"
              roughness={0.7}
              metalness={0.15}
            />
          </mesh>
        ))}
      </group>
    );
  if (m.id === "diamond")
    return (
      <mesh rotation={[0, 0.3, 0.15]}>
        <octahedronGeometry args={[1.65]} />
        <meshPhysicalMaterial
          color="#cce6ed"
          roughness={0.12}
          metalness={0.08}
          transparent
          opacity={0.72}
          side={2}
        />
      </mesh>
    );
  if (m.id === "quartz")
    return (
      <group>
        <mesh>
          <cylinderGeometry args={[0.82, 0.82, 1.8, 6]} />
          <meshPhysicalMaterial
            color="#d7c1ed"
            roughness={0.2}
            transparent
            opacity={0.8}
          />
        </mesh>
        <mesh position={[0, 1.28, 0]}>
          <coneGeometry args={[0.82, 0.76, 6]} />
          <meshPhysicalMaterial
            color="#dfc9f1"
            roughness={0.2}
            transparent
            opacity={0.8}
          />
        </mesh>
      </group>
    );
  return (
    <mesh rotation={[0.05, 0.12, 0]}>
      <boxGeometry args={[2.2, 1.45, 1.8, 1, 1, 1]} />
      <meshStandardMaterial color={m.color} roughness={0.32} metalness={0.85} />
    </mesh>
  );
}
