import {
  Component,
  Suspense,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode, RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  OrbitControls,
  OrthographicCamera,
  PerspectiveCamera,
  GizmoHelper,
  GizmoViewport,
} from "@react-three/drei";
import * as THREE from "three";
import {
  bonds,
  cellEdges,
  fractionalToCartesian,
  scale,
  supercell,
} from "../engine/crystallography";
import type { Atom, Material, Vec3 } from "../types/crystal";
import type { Model } from "../stores/lab";
import { cellSphereParts } from "../engine/cutaway";
import { CutawayAtoms } from "./CutawayAtoms";
import { ScientificOverlays, SegmentLines } from "./ScientificOverlays";
import { MacroscopicSample, Microstructure } from "./ScaleModels";
import type {
  ExplorationScale,
  PlaneSettings,
  DirectionSettings,
  MeasurementSettings,
} from "../types/exploration";
import { CameraSync } from "./CameraSync";
import type { CameraChannel } from "./CameraSync";

interface Props {
  material: Material;
  repeats?: Vec3;
  model?: Model;
  cell?: boolean;
  showBonds?: boolean;
  axes?: boolean;
  projection?: "perspective" | "orthographic";
  selected?: string | null;
  onSelect?: (id: string | null) => void;
  cameraVersion?: number;
  preset?: "iso" | "front" | "top";
  preview?: boolean;
  scale?: ExplorationScale;
  plane?: PlaneSettings;
  direction?: DirectionSettings;
  measurement?: MeasurementSettings;
  cameraChannel?: CameraChannel;
  cameraId?: string;
}
const elementColors: Record<string, string> = { O: "#ed8890", Si: "#d8bcf0" };
function Atoms({
  atoms,
  material,
  model,
  selected,
  onSelect,
  preview,
}: {
  atoms: Atom[];
  material: Material;
  model: Model;
  selected?: string | null;
  onSelect?: Props["onSelect"];
  preview?: boolean;
}) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const invalidate = useThree((s) => s.invalidate);
  const [lod, setLod] = useState(preview ? 12 : atoms.length > 1000 ? 8 : 24);
  // Apply the count budget before the first frame of a larger supercell.
  const cappedLod = Math.min(
    lod,
    atoms.length > 3000 ? 6 : atoms.length > 1000 ? 12 : 24,
  );
  const radius =
    material.parameters.a *
    (model === "spheres" ? 0.33 : model === "points" ? 0.045 : 0.105);
  useFrame(({ camera, size }) => {
    if (preview) return;
    const distance = camera.position.length();
    const pixels =
      camera instanceof THREE.OrthographicCamera
        ? radius * camera.zoom
        : ((radius / Math.max(distance, 0.01)) * size.height) /
          Math.tan((38 * Math.PI) / 360);
    const next =
      pixels < 3 || atoms.length > 3000
        ? 6
        : pixels < 9 || atoms.length > 1000
          ? 12
          : 24;
    if (next !== lod) setLod(next);
  });
  useLayoutEffect(() => {
    if (!mesh.current) return;
    const obj = new THREE.Object3D();
    atoms.forEach((atom, i) => {
      obj.position.set(...atom.position);
      const r = radius * (atom.element === "O" ? 0.72 : 1);
      obj.scale.setScalar(r);
      obj.updateMatrix();
      mesh.current!.setMatrixAt(i, obj.matrix);
      mesh.current!.setColorAt(
        i,
        new THREE.Color(elementColors[atom.element] || material.color),
      );
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    if (mesh.current.instanceColor)
      mesh.current.instanceColor.needsUpdate = true;
    mesh.current.computeBoundingSphere();
    invalidate();
  }, [atoms, material, radius, invalidate]);
  const highlighted = atoms.find((a) => a.id === selected);
  return (
    <>
      <instancedMesh
        key={atoms.length}
        ref={mesh}
        args={[undefined, undefined, atoms.length]}
        onClick={(e) => {
          if (e.instanceId !== undefined) {
            e.stopPropagation();
            onSelect?.(atoms[e.instanceId].id);
          }
        }}
      >
        <sphereGeometry
          args={[1, cappedLod, Math.max(4, Math.round(cappedLod * 0.75))]}
        />
        <meshStandardMaterial
          metalness={material.category === "Metal" ? 0.65 : 0.23}
          roughness={0.26}
        />
      </instancedMesh>
      {highlighted && (
        <mesh position={highlighted.position}>
          <sphereGeometry args={[radius * 1.35, 24, 16]} />
          <meshBasicMaterial
            color="#c4f5a3"
            wireframe
            transparent
            opacity={0.7}
          />
        </mesh>
      )}
    </>
  );
}
function CameraRig({
  radius,
  version,
  preset,
  projection,
  preview,
}: {
  radius: number;
  version: number;
  preset: Props["preset"];
  projection: Props["projection"];
  preview?: boolean;
}) {
  const { camera, size, invalidate, controls } = useThree();
  const animation = useRef<{
    position: THREE.Vector3;
    zoom: number;
    start: number;
  } | null>(null);
  const previousRadius = useRef(radius);
  useFrame(() => {
    if (!animation.current) return;
    camera.position.lerp(animation.current.position, 0.22);
    if (camera instanceof THREE.OrthographicCamera)
      camera.zoom += (animation.current.zoom - camera.zoom) * 0.22;
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    if (performance.now() - animation.current.start > 400) {
      camera.position.copy(animation.current.position);
      if (camera instanceof THREE.OrthographicCamera)
        camera.zoom = animation.current.zoom;
      animation.current = null;
    }
    invalidate();
  });
  useEffect(() => {
    const direction =
      preset === "front"
        ? new THREE.Vector3(0, 0, 1)
        : preset === "top"
          ? new THREE.Vector3(0.001, 1, 0)
          : new THREE.Vector3(1, 1, 1);
    const distance =
      radius * (preview ? 3.3 : 3.1) * Math.max(1, size.height / size.width);
    const target = direction.normalize().multiplyScalar(distance);
    const zoom = Math.min(size.width, size.height) / (radius * 2.5);
    const animate =
      previousRadius.current !== radius &&
      !preview &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    previousRadius.current = radius;
    if (animate)
      animation.current = { position: target, zoom, start: performance.now() };
    else {
      animation.current = null;
      camera.position.copy(target);
    }
    camera.near = 0.01;
    camera.far = radius * 100;
    if (camera instanceof THREE.OrthographicCamera && !animate)
      camera.zoom = zoom;
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    const orbit = controls as unknown as {
      target: THREE.Vector3;
      update: () => void;
    } | null;
    orbit?.target.set(0, 0, 0);
    orbit?.update();
    invalidate();
  }, [
    camera,
    radius,
    version,
    preset,
    projection,
    size.width,
    size.height,
    preview,
    invalidate,
    controls,
  ]);
  return null;
}
function Scene({
  material,
  repeats = [1, 1, 1],
  model = "ball-stick",
  cell = true,
  showBonds = true,
  axes = false,
  projection = "perspective",
  selected,
  onSelect,
  cameraVersion = 0,
  preset = "iso",
  preview,
  scale: viewScale = "cell",
  plane,
  direction,
  measurement,
  cameraChannel,
  cameraId,
  diagnostics,
}: Props & { diagnostics: RefObject<HTMLOutputElement | null> }) {
  const atomic = viewScale === "cell" || viewScale === "lattice";
  const atoms = useMemo(
    () => (atomic ? supercell(material, repeats, true) : []),
    [material, repeats, atomic],
  );
  const cutParts = useMemo(
    () =>
      atomic && model === "cutaway" ? cellSphereParts(material, repeats) : [],
    [material, repeats, model, atomic],
  );
  const center = useMemo(
    () => scale(fractionalToCartesian(repeats, material.lattice), -0.5),
    [material, repeats],
  );
  const edges = useMemo(
    () => cellEdges(material.lattice, repeats),
    [material, repeats],
  );
  const radius = useMemo(
    () =>
      !atomic
        ? 2.1
        : Math.max(
            ...atoms.map((a) =>
              new THREE.Vector3(...a.position)
                .add(new THREE.Vector3(...center))
                .length(),
            ),
            ...edges
              .flat()
              .map((p) =>
                new THREE.Vector3(...p)
                  .add(new THREE.Vector3(...center))
                  .length(),
              ),
            material.parameters.a / 2,
          ) +
          material.parameters.a * 0.2,
    [atoms, edges, center, material, atomic],
  );
  const connections = useMemo(
    () =>
      atomic && showBonds && model === "ball-stick" && material.bondCutoff
        ? bonds(atoms, material.bondCutoff, material.id === "quartz")
        : [],
    [atoms, material, model, showBonds, atomic],
  );
  return (
    <>
      {projection === "orthographic" ? (
        <OrthographicCamera makeDefault position={[10, 8, 10]} />
      ) : (
        <PerspectiveCamera makeDefault fov={38} position={[10, 8, 10]} />
      )}
      <ambientLight intensity={0.9} />
      <directionalLight position={[5, 8, 6]} intensity={3.2} color="#fff0dc" />
      <directionalLight
        position={[-6, 2, -5]}
        intensity={2.5}
        color="#b2d0e0"
      />
      <pointLight position={[-3, -5, 8]} intensity={65} />
      {atomic ? (
        <group position={center}>
          {cell && (
            <SegmentLines
              segments={edges}
              color={material.color}
              opacity={preview ? 0.35 : 0.38}
            />
          )}
          <SegmentLines
            segments={connections}
            color={material.id === "quartz" ? "#b9a6ba" : material.color}
            opacity={0.75}
          />
          {model === "cutaway" ? (
            <CutawayAtoms
              parts={cutParts}
              material={material}
              selected={selected}
              onSelect={onSelect}
            />
          ) : (
            <Atoms
              atoms={atoms}
              material={material}
              model={model}
              selected={selected}
              onSelect={onSelect}
              preview={preview}
            />
          )}
          <ScientificOverlays
            material={material}
            repeats={repeats}
            atoms={model === "cutaway" ? cutParts : atoms}
            plane={plane}
            direction={direction}
            measurement={measurement}
          />
        </group>
      ) : viewScale === "micro" ? (
        <Microstructure material={material} axes={axes} />
      ) : (
        <MacroscopicSample material={material} />
      )}
      <OrbitControls
        makeDefault
        enablePan={!preview}
        enableZoom={!preview}
        enableRotate={!preview}
        minDistance={radius * 0.5}
        maxDistance={radius * 12}
        enableDamping
        dampingFactor={0.12}
      />
      <CameraRig
        radius={radius}
        version={cameraVersion}
        preset={preset}
        projection={projection}
        preview={preview}
      />
      <CameraSync channel={cameraChannel} id={cameraId} radius={radius} />
      <Diagnostics
        output={diagnostics}
        radius={radius}
        count={
          atomic ? (model === "cutaway" ? cutParts.length : atoms.length) : 0
        }
      />
      {axes && (
        <GizmoHelper alignment="bottom-right" margin={[48, 48]}>
          <GizmoViewport
            axisColors={["#ed9191", "#b5ed91", "#9cbce8"]}
            labelColor="#101613"
            hideNegativeAxes
          />
        </GizmoHelper>
      )}
    </>
  );
}
function Diagnostics({
  output,
  radius,
  count,
}: {
  output: RefObject<HTMLOutputElement | null>;
  radius: number;
  count: number;
}) {
  const gl = useThree((s) => s.gl);
  useLayoutEffect(() => {
    // Count the whole frame, including the separate orientation-gizmo render pass.
    gl.info.autoReset = false;
    return () => {
      gl.info.autoReset = true;
    };
  }, [gl]);
  useFrame(({ gl, camera, controls, size }) => {
    if (output.current) {
      output.current.dataset.camera = camera.position
        .toArray()
        .map((v) => (v / radius).toFixed(3))
        .join(",");
      const orbit = controls as unknown as { target: THREE.Vector3 } | null;
      output.current.dataset.target =
        orbit?.target
          .toArray()
          .map((v) => (v / radius).toFixed(3))
          .join(",") || "0,0,0";
      output.current.dataset.zoom =
        camera instanceof THREE.OrthographicCamera
          ? (
              camera.zoom /
              (Math.min(size.width, size.height) / (radius * 2.5))
            ).toFixed(3)
          : "1.000";
      output.current.dataset.triangles = String(gl.info.render.triangles);
      output.current.dataset.calls = String(gl.info.render.calls);
      output.current.textContent = `${count ? `${count} instâncias · ` : ""}${gl.info.render.triangles.toLocaleString("pt-BR")} triângulos · ${gl.info.render.calls} chamadas`;
    }
    gl.info.reset();
  }, -100);
  return null;
}
class ViewerBoundary extends Component<
  { children: ReactNode },
  { error: boolean }
> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    return this.state.error ? (
      <div className="viewer-fallback">
        <span>Visualização 3D indisponível</span>
        <p>
          Ative WebGL no navegador. Os dados e cálculos continuam disponíveis.
        </p>
      </div>
    ) : (
      this.props.children
    );
  }
}
export default function CrystalViewer(props: Props) {
  const diagnostics = useRef<HTMLOutputElement>(null);
  useEffect(() => {
    if (
      !props.preview &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      diagnostics.current?.parentElement?.animate(
        [{ opacity: 0.12 }, { opacity: 1 }],
        { duration: 320, easing: "ease-out" },
      );
  }, [props.scale, props.preview]);
  return (
    <ViewerBoundary>
      <Suspense
        fallback={<div className="viewer-fallback">Preparando estrutura…</div>}
      >
        <Canvas
          frameloop="demand"
          dpr={[1, 1.75]}
          gl={{
            antialias: true,
            alpha: true,
            preserveDrawingBuffer: !props.preview,
            powerPreference: "high-performance",
          }}
          aria-label={`Estrutura 3D de ${props.material.name}`}
          onPointerMissed={() => props.onSelect?.(null)}
        >
          <Scene {...props} diagnostics={diagnostics} />
        </Canvas>
        {!props.preview && (
          <output
            ref={diagnostics}
            className="viewer-diagnostics"
            aria-label="Desempenho da cena"
          />
        )}
      </Suspense>
    </ViewerBoundary>
  );
}
