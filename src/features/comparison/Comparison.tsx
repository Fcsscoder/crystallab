import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { ArrowRight, Columns2, RotateCcw } from "lucide-react";
import { materials } from "../../data/materials";
import { createCameraChannel } from "../../rendering/CameraSync";
import {
  idealPacking,
  theoreticalDensity,
  volume,
} from "../../engine/crystallography";
import { number } from "../materials/Properties";
import type { Material } from "../../types/crystal";
import type { Model } from "../../stores/lab";

const CrystalViewer = lazy(() => import("../../rendering/CrystalViewer"));
const presets = [
  {
    left: "diamond",
    right: "graphite",
    title: "Diamante × Grafite",
    question: "O mesmo elemento, duas estruturas",
    explanation:
      "No diamante, a rede covalente é tridimensional, com quatro vizinhos C por átomo. No grafite, três vizinhos C formam camadas; a interação entre camadas não equivale a uma ligação covalente no plano. Estrutura e orientação importam: não atribuímos condutividades ou durezas sem dados e condições.",
  },
  {
    left: "iron",
    right: "copper",
    title: "Ferro α × Cobre",
    question: "CCC e CFC: quem ocupa os espaços?",
    explanation:
      "A célula cúbica convencional do ferro α contém 2 átomos efetivos; a do cobre, 4. Os fatores geométricos ideais são aproximadamente 0,68 e 0,74. Não são fases do mesmo material: esta experiência não representa a transformação α → γ do ferro.",
  },
  {
    left: "copper",
    right: "magnesium",
    title: "Cobre × Magnésio",
    question: "Compactação semelhante, simetrias diferentes",
    explanation:
      "CFC e HC ideal têm coordenação 12 e empacotamento ideal de aproximadamente 0,74. Diferem no empilhamento compacto: ABCABC e ABAB. A célula de translação HC exibida contém 2 átomos, não os 6 do prisma hexagonal didático. O c/a experimental do Mg não é o ideal.",
  },
];
function readPair(): [string, string] {
  const ids = location.hash.split("/").slice(1, 3);
  return [
    materials.some((m) => m.id === ids[0]) ? ids[0] : "diamond",
    materials.some((m) => m.id === ids[1]) ? ids[1] : "graphite",
  ];
}
export default function Comparison({
  onExplore,
}: {
  onExplore: (id: string) => void;
}) {
  const [pair, setPair] = useState(readPair),
    [sync, setSync] = useState(true),
    [projection, setProjection] = useState<"perspective" | "orthographic">(
      "perspective",
    ),
    [model, setModel] = useState<Model>("ball-stick"),
    [cameraVersion, setCameraVersion] = useState(0);
  const [selected, setSelected] = useState<(string | null)[]>([null, null]);
  const [preset, setPreset] = useState<"iso" | "front" | "top">("iso");
  const channel = useMemo(createCameraChannel, [sync]);
  useEffect(() => {
    const update = () => {
      setPair(readPair());
      setSelected([null, null]);
    };
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  const changePair = (next: [string, string]) => {
    setPair(next);
    setSelected([null, null]);
    location.hash = `compare/${next.join("/")}`;
  };
  const chosen = pair.map((id) => materials.find((m) => m.id === id)!);
  const activity = presets.find(
    (p) => p.left === pair[0] && p.right === pair[1],
  );
  const rows: [string, (m: Material) => string][] = [
    ["Estrutura", (m) => m.structure],
    ["Sistema", (m) => m.system],
    ["Rede de Bravais", (m) => m.bravais],
    ["Grupo espacial", (m) => m.spaceGroup],
    ["Átomos efetivos / célula exibida", (m) => String(m.basis.length)],
    ["Coordenação e critério", (m) => m.coordination],
    [
      "Empacotamento geométrico ideal",
      (m) =>
        idealPacking(m.packing) === null
          ? "Não aplicável"
          : `${number(idealPacking(m.packing)!)}${m.packing === "hcp" ? " · HC ideal, não Mg experimental" : " · esferas rígidas"}`,
    ],
    [
      "Parâmetros a · b · c (Å)",
      (m) =>
        [m.parameters.a, m.parameters.b, m.parameters.c]
          .map((v) => number(v, 4))
          .join(" · "),
    ],
    [
      "Ângulos α · β · γ",
      (m) =>
        `${m.parameters.alpha}° · ${m.parameters.beta}° · ${m.parameters.gamma}°`,
    ],
    ["Volume da célula (Å³)", (m) => number(volume(m.lattice))],
    ["Densidade teórica (g/cm³)", (m) => number(theoreticalDensity(m))],
    ["Convenção de célula", (m) => m.cellDescription],
    ["Ligações e interpretação", (m) => m.bonding],
    ["Condições dos dados", (m) => m.conditions],
    [
      "Dureza / condutividades / módulo",
      () =>
        "Indisponíveis; exigem fontes, condições e orientação quando aplicável.",
    ],
  ];
  return (
    <main id="main" tabIndex={-1} className="comparison-page">
      <div className="comparison-heading">
        <span className="eyebrow small-eyebrow">EXPLORAÇÃO AVANÇADA / 02</span>
        <h1>
          <Columns2 size={28} /> Duas estruturas. Novas perguntas.
        </h1>
        <p>
          Investigue a organização atômica lado a lado, com critérios e unidades
          explícitos.
        </p>
      </div>
      <div className="comparison-presets" aria-label="Comparações guiadas">
        {presets.map((p) => (
          <button
            className={activity === p ? "selected" : ""}
            key={p.title}
            onClick={() => changePair([p.left, p.right])}
          >
            <strong>{p.title}</strong>
            <small>{p.question}</small>
          </button>
        ))}
      </div>
      <div className="comparison-toolbar">
        <label className="inline-toggle">
          <input
            type="checkbox"
            checked={sync}
            onChange={(e) => setSync(e.target.checked)}
          />{" "}
          Sincronizar câmeras
        </label>
        <label>
          Projeção{" "}
          <select
            aria-label="Projeção do comparador"
            value={projection}
            onChange={(e) => {
              setProjection(e.target.value as typeof projection);
              channel.latest = null;
              setCameraVersion((v) => v + 1);
            }}
          >
            <option value="perspective">Perspectiva</option>
            <option value="orthographic">Ortográfica</option>
          </select>
        </label>
        <label>
          Modelo{" "}
          <select
            aria-label="Representação do comparador"
            value={model}
            onChange={(e) => {
              setModel(e.target.value as Model);
              setSelected([null, null]);
            }}
          >
            <option value="ball-stick">Esferas e ligações</option>
            <option value="cutaway">Esferas cortadas</option>
            <option value="spheres">Esferas ampliadas</option>
            <option value="points">Pontos</option>
          </select>
        </label>
        <label>
          Vista{" "}
          <select
            aria-label="Vista do comparador"
            value={preset}
            onChange={(e) => {
              channel.latest = null;
              setPreset(e.target.value as typeof preset);
              setCameraVersion((v) => v + 1);
            }}
          >
            <option value="iso">Isométrica</option>
            <option value="front">Frontal</option>
            <option value="top">Superior</option>
          </select>
        </label>
        <button
          className="secondary-button"
          onClick={() => {
            channel.latest = null;
            setCameraVersion((v) => v + 1);
          }}
        >
          <RotateCcw size={14} /> Restaurar câmeras
        </button>
      </div>
      <div className="comparison-viewers">
        {chosen.map((m, i) => (
          <section
            className="comparison-view"
            key={i}
            aria-label={`Comparação ${i === 0 ? "esquerda" : "direita"}`}
          >
            <div className="comparison-view-heading">
              <label htmlFor={`compare-material-${i}`}>
                MATERIAL {i === 0 ? "A" : "B"}
              </label>
              <select
                id={`compare-material-${i}`}
                value={m.id}
                onChange={(e) =>
                  changePair(
                    i === 0
                      ? [e.target.value, pair[1]]
                      : [pair[0], e.target.value],
                  )
                }
              >
                {materials.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} · {v.formula}
                  </option>
                ))}
              </select>
              <p>{m.structure}</p>
            </div>
            <div className="comparison-canvas">
              <Suspense
                fallback={
                  <div className="viewer-fallback">Preparando estrutura…</div>
                }
              >
                <CrystalViewer
                  material={m}
                  model={model}
                  axes
                  projection={projection}
                  cameraVersion={cameraVersion}
                  preset={preset}
                  cameraChannel={sync ? channel : undefined}
                  cameraId={String(i)}
                  selected={selected[i]}
                  onSelect={(id) =>
                    setSelected((prev) =>
                      prev.map((v, j) => (i === j ? id : v)),
                    )
                  }
                />
              </Suspense>
            </div>
            <div className="comparison-caption">
              <span>
                {m.basis.length} átomos efetivos ·{" "}
                {selected[i]
                  ? `Átomo ${selected[i]}`
                  : "Clique para selecionar"}
              </span>
              <button onClick={() => onExplore(m.id)}>
                Abrir laboratório <ArrowRight size={13} />
              </button>
            </div>
          </section>
        ))}
      </div>
      <p className="subtle-note">
        Câmeras sincronizadas preservam orientação, pan e aproximação relativos
        ao tamanho da célula. Cada vista é enquadrada individualmente: as duas
        imagens não têm necessariamente a mesma escala em Å. Use os parâmetros
        da tabela para comparar tamanhos.
      </p>
      {activity && (
        <section className="comparison-activity">
          <span className="eyebrow small-eyebrow">INVESTIGAÇÃO GUIADA</span>
          <h2>{activity.question}</h2>
          <p>{activity.explanation}</p>
        </section>
      )}
      <section className="comparison-table-section">
        <h2>Geometria, estrutura e propriedades</h2>
        <div className="comparison-table-scroll">
          <table>
            <caption>
              Dados das células de referência. Densidades calculadas para
              cristais ideais; condições de cada fonte preservadas.
            </caption>
            <thead>
              <tr>
                <th scope="col">Propriedade</th>
                {chosen.map((m, i) => (
                  <th scope="col" key={i}>
                    {m.name} · {m.formula}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, get]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  {chosen.map((m, i) => (
                    <td key={i}>{get(m)}</td>
                  ))}
                </tr>
              ))}
              <tr>
                <th scope="row">Referências</th>
                {chosen.map((m, i) => (
                  <td key={i}>
                    {m.references.map((r) => (
                      <a
                        className="science-reference"
                        href={r.url}
                        key={r.url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {r.title} ↗
                      </a>
                    ))}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
