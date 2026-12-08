import { useMemo, useState } from "react";
import { ArrowUpRight, BookOpen, ChevronDown, Info } from "lucide-react";
import type { Material } from "../../types/crystal";
import {
  idealPacking,
  supercell,
  theoreticalDensity,
  volume,
} from "../../engine/crystallography";
import { useLab } from "../../stores/lab";
import { cellSphereParts } from "../../engine/cutaway";
import { Dialog } from "../../components/ui/Dialog";
export const number = (v: number, d = 3) =>
  v.toLocaleString("pt-BR", {
    maximumFractionDigits: d,
    minimumFractionDigits: d,
  });
export function Properties({ material: m }: { material: Material }) {
  const [explain, setExplain] = useState<string | null>(null);
  const selected = useLab((s) => s.selected),
    repeats = useLab((s) => s.repeats),
    model = useLab((s) => s.model);
  const viewScale = useLab((s) => s.scale);
  const atom = useMemo(
    () =>
      selected
        ? (model === "cutaway"
            ? cellSphereParts(m, repeats)
            : supercell(m, repeats, true)
          ).find((a) => a.id === selected)
        : null,
    [selected, model, m, repeats],
  );
  const packing = idealPacking(m.packing);
  const property = (label: string, value: string) => (
    <div className="property-row" key={label}>
      <span>
        {label}
        <button
          className="property-help"
          aria-label={`Entender esta propriedade: ${label}`}
          onClick={() => setExplain(label)}
        >
          <Info size={13} />
        </button>
      </span>
      <strong>{value}</strong>
    </div>
  );
  return (
    <>
      <div className="panel-heading">
        <span>Propriedades do material</span>
        <span className="tiny-dot" />
      </div>
      {(viewScale === "macro" || viewScale === "micro") && (
        <section className="scale-science-note">
          <strong>Representação esquemática</strong>
          <p>
            {viewScale === "macro"
              ? "Aparência estilizada, sem textura fotográfica, resposta óptica calculada ou escala macroscópica calibrada. Não representa todos os átomos da amostra."
              : "Tesselação de Voronoi sintética com 12 grãos e orientações arbitrárias reproduzíveis. Cores distinguem grãos; não codificam textura medida. Contornos e espaçamentos são realçados para leitura, sem modelo de crescimento ou relaxação."}{" "}
            Os dados abaixo descrevem o cristal ideal de referência, não uma
            propriedade prevista da ilustração.
          </p>
        </section>
      )}
      <div className="material-identity">
        <div className="element-tile" style={{ color: m.color }}>
          {m.formula}
        </div>
        <div>
          <h2>{m.name}</h2>
          <span>
            {m.category} · {m.system}
          </span>
        </div>
      </div>
      <section className="property-section">
        <h3>CRISTALOGRAFIA</h3>
        {property("Estrutura", m.structure)}
        {property("Sistema cristalino", m.system)}
        {property("Rede de Bravais", m.bravais)}
        {property("Grupo espacial", m.spaceGroup)}
        {property("Átomos efetivos / célula", String(m.basis.length))}
        {property("Coordenação", m.coordination)}
      </section>
      <section className="property-section">
        <h3>GEOMETRIA DA CÉLULA</h3>
        <div className="lattice-values">
          {(["a", "b", "c"] as const).map((v) => (
            <div key={v}>
              <span>{v}</span>
              <strong>{number(m.parameters[v], 4)}</strong>
              <small>Å</small>
            </div>
          ))}
        </div>
        {property(
          "α · β · γ",
          `${m.parameters.alpha}° · ${m.parameters.beta}° · ${m.parameters.gamma}°`,
        )}
        {property("Volume", `${number(volume(m.lattice))} Å³`)}
        <p className="subtle-note">
          {m.cellDescription}. Arestas em escala; esferas com raios de exibição.
        </p>
      </section>
      <section className="property-section">
        <h3>PROPRIEDADES CALCULADAS</h3>
        {property(
          "Densidade teórica",
          `${number(theoreticalDensity(m))} g/cm³`,
        )}
        {property(
          "Empacotamento ideal",
          packing === null ? "Não aplicável" : number(packing, 3),
        )}
        <p className="subtle-note">
          {m.packing === "hcp"
            ? "FEA para HC ideal (c/a = √(8/3)), não para a razão experimental do Mg."
            : "FEA: modelo de esferas rígidas, quando aplicável."}
        </p>
        <details>
          <summary>
            Propriedades experimentais <ChevronDown size={14} />
          </summary>
          <p className="subtle-note">
            Dureza, condutividades, módulo elástico e fusão/decomposição:
            indisponíveis neste catálogo inicial. Exigem fonte, condições e,
            quando aplicável, orientação cristalina.
          </p>
        </details>
      </section>
      {atom && (
        <section className="selection-card">
          <h3>ÁTOMO SELECIONADO · {atom.element}</h3>
          <p>
            Fracionárias: ({atom.fractional.map((v) => number(v)).join("; ")})
          </p>
          <p>
            Cartesianas: ({atom.position.map((v) => number(v)).join("; ")}) Å
          </p>
          <small>Cópias na fronteira são compartilhadas entre células.</small>
        </section>
      )}
      <section className="science-note">
        <BookOpen size={17} />
        <div>
          <strong>Da estrutura às propriedades</strong>
          <p>{m.bonding}</p>
          <button
            className="text-button"
            onClick={() => setExplain("Estrutura")}
          >
            Entender esta estrutura <ArrowUpRight size={14} />
          </button>
        </div>
      </section>
      <details className="references">
        <summary>
          Fontes e condições <ChevronDown size={14} />
        </summary>
        <p>{m.conditions}</p>
        {m.references.map((r) => (
          <a href={r.url} key={r.url} target="_blank" rel="noreferrer">
            {r.title}
            <ArrowUpRight size={12} />
            <small>{r.detail}</small>
          </a>
        ))}
      </details>
      <Dialog
        open={!!explain}
        onOpenChange={(v) => !v && setExplain(null)}
        title={explain || ""}
        description={`Entender esta propriedade · ${m.name}`}
      >
        {explain === "Densidade teórica" ? (
          <>
            <p>
              A massa dos átomos efetivos dividida pelo volume da célula ideal.
              Não inclui porosidade ou defeitos.
            </p>
            <div className="formula">ρ = Σ Mᵢ / (Nₐ · V)</div>
            <p>
              Mᵢ é a massa molar de cada átomo da base (g/mol); Nₐ = 6,02214076
              × 10²³ mol⁻¹; V é convertido de Å³ para cm³ pelo fator 10⁻²⁴.
            </p>
            <p>
              Para {m.name}: V = {number(volume(m.lattice))} Å³,{" "}
              {m.basis.length} átomos por célula → ρ ={" "}
              {number(theoreticalDensity(m))} g/cm³.
            </p>
          </>
        ) : explain === "Empacotamento ideal" ? (
          <>
            <p>
              Fração do volume ocupada por esferas rígidas em contato. É um
              modelo geométrico, não uma medida universal da distribuição
              eletrônica.
            </p>
            <div className="formula">FEA = n · (4πr³/3) / V</div>
            <p>
              CCC: r = √3a/4 → π√3/8 ≈ 0,680. CFC: r = √2a/4 → π/(3√2) ≈ 0,740.
              HC ideal tem o mesmo fator da CFC, com c/a = √(8/3).
            </p>
            <p>
              {packing === null
                ? "Este catálogo não atribui um FEA metálico a " + m.name + "."
                : `Modelo ideal para ${m.name}: ${number(packing)}.`}
            </p>
          </>
        ) : explain === "Volume" ? (
          <>
            <p>
              O produto misto dos três vetores fornece o volume, inclusive em
              células não ortogonais.
            </p>
            <div className="formula">V = |a · (b × c)|</div>
            <p>
              Para {m.name}, V = {number(volume(m.lattice))} Å³. Em eixos
              hexagonais, V = a²c sen(120°); não se deve usar a³.
            </p>
          </>
        ) : explain === "Átomos efetivos / célula" ? (
          <>
            <p>
              A base usada pelo motor contém {m.basis.length} posições
              independentes dentro da célula de translação escolhida. Cópias na
              fronteira ajudam a visualizar a geometria, mas não são contadas
              novamente.
            </p>
            <p>{m.cellDescription}.</p>
            <p>
              Na célula cúbica CCC: 8 × 1/8 + 1 = 2. Na CFC: 8 × 1/8 + 6 × 1/2 =
              4. O prisma hexagonal didático da HC contém 6 átomos e equivale a
              três células de translação de 2 átomos.
            </p>
          </>
        ) : explain === "Coordenação" ? (
          <>
            <p>
              Conta os vizinhos de um átomo segundo um critério físico
              declarado. Em um cristal infinito, a periodicidade preserva
              vizinhos que ficam fora da célula desenhada.
            </p>
            <p>
              {m.name}: {m.coordination}.{" "}
              {m.id === "magnesium"
                ? "A razão c/a experimental separa ligeiramente as distâncias de seis vizinhos no plano e seis nas camadas adjacentes."
                : ""}
            </p>
            <p>{m.bonding}</p>
          </>
        ) : (
          <>
            <p>{m.description}</p>
            <div className="formula">r = (i + u)a + (j + v)b + (k + w)c</div>
            <p>
              i, j e k são translações inteiras; (u, v, w) são as coordenadas
              fracionárias da base. Uma rede de Bravais descreve as translações;
              rede + base descrevem a estrutura.
            </p>
            <p>
              Sistema: {m.system}. Rede: {m.bravais}. Grupo espacial:{" "}
              {m.spaceGroup}. {m.cellDescription}.
            </p>
            <p>{m.bonding}</p>
          </>
        )}
        <div className="dialog-sources">
          {explain === "Densidade teórica" && (
            <a
              href="https://ciaaw.org/atomic-weights.htm"
              target="_blank"
              rel="noreferrer"
            >
              CIAAW · Pesos atômicos de referência ↗
            </a>
          )}
          {m.references.map((r) => (
            <a key={r.url} href={r.url} target="_blank" rel="noreferrer">
              {r.title} ↗
            </a>
          ))}
          <a
            href="https://www.iucr.org/education/pamphlets/22/full-text"
            target="_blank"
            rel="noreferrer"
          >
            IUCr · Geometria e simetria cristalina ↗
          </a>
        </div>
      </Dialog>
    </>
  );
}
