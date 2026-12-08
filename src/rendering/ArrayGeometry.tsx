import { useEffect, useMemo } from "react";
import { BufferAttribute, BufferGeometry } from "three";

/** Owns GPU buffers explicitly, including replacements after a domain-geometry change. */
export function ArrayGeometry({
  positions,
  normals,
}: {
  positions: Float32Array;
  normals?: Float32Array;
}) {
  const geometry = useMemo(() => {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(positions, 3));
    if (normals) g.setAttribute("normal", new BufferAttribute(normals, 3));
    g.computeBoundingSphere();
    return g;
  }, [positions, normals]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <primitive object={geometry} attach="geometry" />;
}
