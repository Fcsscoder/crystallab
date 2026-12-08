import { useEffect, useMemo, useState } from "react";
import type { Atom, Material, Vec3 } from "../../types/crystal";
import { useLab } from "../../stores/lab";
import { defaultMeasurement } from "../../types/exploration";
import {
  interplanarSpacing,
  measurePoints,
  millerPolygon,
  planeNormal,
  validateIndices,
  vectorAngle,
} from "../../engine/exploration";
import { fractionalToCartesian, norm } from "../../engine/crystallography";
import { number } from "../materials/Properties";

function IndexEditor({
  label,
  value,
  onApply,
}: {
  label: string;
  value: Vec3;
  onApply: (indices: Vec3) => void;
}) {
  const [draft, setDraft] = useState(value.map(String)),
    [error, setError] = useState("");
  useEffect(() => {
    setDraft(value.map(String));
    setError("");
  }, [value]);
  return (
    <form
      className="index-editor"
      onSubmit={(e) => {
        e.preventDefault();
        try {
          if (draft.some((v) => v.trim() === ""))
            throw new Error("Preencha os três índices.");
          const indices = draft.map(Number) as Vec3;
          validateIndices(indices);
          onApply(indices);
          setError("");
        } catch (e) {
          setError((e as Error).message);
        }
      }}
    >
      <div className="repeat-inputs">
        {(label.startsWith("Direção") ? ["u", "v", "w"] : ["h", "k", "l"]).map(
          (axis, i) => (
            <label key={axis}>
              <span>{axis}</span>
              <input
                type="number"
                min={-12}
                max={12}
                step={1}
                aria-label={`${label}: ${axis}`}
                value={draft[i]}
                onChange={(e) =>
                  setDraft((prev) =>
                    prev.map((v, j) => (i === j ? e.target.value : v)),
                  )
                }
              />
            </label>
          ),
        )}
      </div>
      <button className="secondary-button compact-button" type="submit">
        Aplicar {label.toLowerCase()}
      </button>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="switch-row">
      <span>{label}</span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="switch-track" />
    </label>
  );
}
export function AdvancedControls({
  material: m,
  atoms,
}: {
  material: Material;
  atoms: Atom[];
}) {
  const s = useLab(),
    plane = s.plane,
    direction = s.direction,
    measurement = s.measurement;
  const atomic = s.scale === "cell" || s.scale === "lattice";
  const polygon = useMemo(
    () => millerPolygon(m.lattice, plane.indices, plane.offset, s.repeats),
    [m, plane.indices, plane.offset, s.repeats],
  );
  const measured = useMemo(() => {
    const points = measurement.ids
      .slice(0, measurement.mode === "distance" ? 2 : 3)
      .map((id) => atoms.find((a) => a.id === id)?.position);
    if (measurement.mode === "inspect" || points.some((p) => !p)) return null;
    try {
      return {
        ...measurePoints(points as Vec3[], m.lattice, measurement.periodic),
        error: "",
      };
    } catch (e) {
      return { value: null, error: (e as Error).message };
    }
  }, [atoms, m, measurement]);
  const updatePlane = (patch: Partial<typeof plane>) =>
    s.set({ plane: { ...plane, ...patch } });
  return (
    <div className="advanced-tools">
      <h3 className="tools-title">FERRAMENTAS CIENTÍFICAS</h3>
      {!atomic && (
        <p className="subtle-note">
          Volte à rede ou à célula para usar planos, direções e medições
          quantitativas.
        </p>
      )}
      <fieldset disabled={!atomic}>
        <details className="tool-details">
          <summary>
            Planos de Miller <span>(hkl)</span>
          </summary>
          <Toggle
            label="Exibir plano"
            checked={plane.enabled}
            onChange={(enabled) => updatePlane({ enabled })}
          />
          <IndexEditor
            label="Plano"
            value={plane.indices}
            onApply={(indices) => updatePlane({ indices, enabled: true })}
          />
          <div className="preset-buttons">
            {[
              [1, 0, 0],
              [1, 1, 0],
              [1, 1, 1],
              [0, 0, 1],
            ].map((v) => (
              <button
                className="secondary-button"
                key={v.join()}
                onClick={() =>
                  updatePlane({ indices: v as Vec3, offset: 1, enabled: true })
                }
              >
                ({v.join(" ")})
              </button>
            ))}
          </div>
          <label className="numeric-control">
            Posição n
            <input
              aria-label="Posição n do plano"
              type="number"
              min={-288}
              max={288}
              step={0.1}
              value={plane.offset}
              onChange={(e) => {
                const n = Number(e.target.value);
                if (Number.isFinite(n) && Math.abs(n) <= 288)
                  updatePlane({ offset: n });
              }}
            />
          </label>
          <label className="range-control">
            Opacidade {Math.round(plane.opacity * 100)}%
            <input
              aria-label="Opacidade do plano"
              type="range"
              min={0.05}
              max={0.85}
              step={0.05}
              value={plane.opacity}
              onChange={(e) => updatePlane({ opacity: Number(e.target.value) })}
            />
          </label>
          <Toggle
            label="Destacar interseções"
            checked={plane.intersections}
            onChange={(intersections) => updatePlane({ intersections })}
          />
          <Toggle
            label="Comparar outro plano"
            checked={plane.compare}
            onChange={(compare) => updatePlane({ compare, enabled: true })}
          />
          {plane.compare && (
            <>
              <IndexEditor
                label="Segundo plano"
                value={plane.second}
                onApply={(second) => updatePlane({ second })}
              />
              <p className="tool-result">
                Ângulo entre normais:{" "}
                {number(
                  vectorAngle(
                    planeNormal(m.lattice, plane.indices),
                    planeNormal(m.lattice, plane.second),
                  ),
                  2,
                )}
                °
              </p>
            </>
          )}
          <output className="tool-result" aria-label="Resultado do plano">
            d = {number(interplanarSpacing(m.lattice, plane.indices), 4)} Å ·{" "}
            {polygon.length} interseções
          </output>
          {plane.enabled && !polygon.length && (
            <p className="form-error" role="status">
              O plano não corta uma área da célula atual. Ajuste n; tocar só um
              vértice ou aresta não produz uma face.
            </p>
          )}
          <p className="subtle-note">
            h u + k v + l w = n. Normal = h a* + k b* + l c*; d = 1/|normal|. n
            inteiro escolhe um membro da série; n fracionário é uma seção
            paralela intermediária. Índices não são reduzidos automaticamente.
            Não representa intensidade ou extinções de difração.
          </p>
          <a
            className="science-reference"
            href="https://dictionary.iucr.org/Miller_indices"
            target="_blank"
            rel="noreferrer"
          >
            Entender os índices · IUCr ↗
          </a>
        </details>
        <details className="tool-details">
          <summary>
            Direções cristalográficas <span>[uvw]</span>
          </summary>
          <Toggle
            label="Exibir direção"
            checked={direction.enabled}
            onChange={(enabled) =>
              s.set({ direction: { ...direction, enabled } })
            }
          />
          <IndexEditor
            label="Direção"
            value={direction.indices}
            onApply={(indices) =>
              s.set({ direction: { indices, enabled: true } })
            }
          />
          <div className="preset-buttons">
            {[
              [1, 0, 0],
              [1, 1, 0],
              [1, 1, 1],
            ].map((v) => (
              <button
                className="secondary-button"
                key={v.join()}
                onClick={() =>
                  s.set({ direction: { indices: v as Vec3, enabled: true } })
                }
              >
                [{v.join(" ")}]
              </button>
            ))}
          </div>
          <output className="tool-result">
            |u a + v b + w c| ={" "}
            {number(
              norm(fractionalToCartesian(direction.indices, m.lattice)),
              4,
            )}{" "}
            Å
          </output>
          <p className="subtle-note">
            A seta amarela é transladada ao centro e recortada na amostra; seu
            comprimento na cena não é necessariamente uma translação completa.
            Direção na rede direta, diferente da normal de (hkl) em geral.
          </p>
          {m.parameters.gamma === 120 && (
            <p className="subtle-note">
              Convenção de três índices nos eixos hexagonais desta célula. A
              notação Miller–Bravais de quatro índices não é usada aqui.
            </p>
          )}
        </details>
        <details className="tool-details">
          <summary>
            Medições <span>Å / °</span>
          </summary>
          <label className="control-label" htmlFor="measurement-mode">
            MODO DE SELEÇÃO
          </label>
          <div className="select-wrapper">
            <select
              id="measurement-mode"
              value={measurement.mode}
              onChange={(e) =>
                s.set({
                  measurement: {
                    ...defaultMeasurement,
                    periodic: measurement.periodic,
                    mode: e.target.value as typeof measurement.mode,
                  },
                })
              }
            >
              <option value="inspect">Inspecionar átomo</option>
              <option value="distance">Distância A–B</option>
              <option value="angle">Ângulo A–B–C</option>
            </select>
          </div>
          {measurement.mode !== "inspect" && (
            <>
              <div className="point-slots">
                {Array.from(
                  { length: measurement.mode === "angle" ? 3 : 2 },
                  (_, i) => (
                    <button
                      className={measurement.slot === i ? "selected" : ""}
                      aria-pressed={measurement.slot === i}
                      key={i}
                      onClick={() =>
                        s.set({ measurement: { ...measurement, slot: i } })
                      }
                    >
                      Ponto {"ABC"[i]}
                      <small>
                        {measurement.ids[i] ? "Marcado" : "Selecionar"}
                      </small>
                    </button>
                  ),
                )}
              </div>
              <label className="control-label" htmlFor="atom-picker">
                MARCAR PONTO {"ABC"[measurement.slot]}
              </label>
              <div className="select-wrapper">
                <select
                  id="atom-picker"
                  value={measurement.ids[measurement.slot] || ""}
                  onChange={(e) => s.pickAtom(e.target.value || null)}
                >
                  <option value="">Clique na cena ou escolha…</option>
                  {atoms.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.element} · (
                      {a.fractional.map((v) => number(v, 2)).join("; ")}) ·{" "}
                      {a.id}
                    </option>
                  ))}
                </select>
              </div>
              <Toggle
                label="Imagem periódica mínima"
                checked={measurement.periodic}
                onChange={(periodic) =>
                  s.set({ measurement: { ...measurement, periodic } })
                }
              />
              <output className="tool-result" aria-label="Resultado da medição">
                {measured
                  ? measured.error ||
                    `${measurement.mode === "angle" ? "Ângulo A–B–C" : "Distância A–B"}: ${number(measured.value!, 4)} ${measurement.mode === "angle" ? "°" : "Å"}`
                  : "Selecione os pontos para medir."}
              </output>
              <button
                className="secondary-button compact-button"
                onClick={() =>
                  s.set({
                    measurement: {
                      ...measurement,
                      ids: [null, null, null],
                      slot: 0,
                    },
                  })
                }
              >
                Limpar medição
              </button>
            </>
          )}
          <p className="subtle-note">
            {measurement.periodic
              ? "Periodicidade da célula unitária, não da supercélula: usa a imagem mais próxima de cada extremo ao vértice B (ângulo) ou A (distância). Cópias translacionalmente equivalentes podem ter distância zero."
              : "Distância euclidiana entre posições na amostra exibida, sem periodicidade. No ângulo, B é o vértice."}{" "}
            As linhas são réguas, não ligações químicas.
          </p>
        </details>
      </fieldset>
    </div>
  );
}
