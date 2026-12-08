import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Atom,
  BookOpen,
  Box,
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Compass,
  ExternalLink,
  FlaskConical,
  Focus,
  Grid2X2,
  Layers3,
  Maximize,
  Moon,
  MousePointer2,
  Move3D,
  PanelLeftClose,
  PanelRightClose,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Sun,
  X,
  Columns2,
} from "lucide-react";
import { materials } from "../data/materials";
import type { Material, Vec3 } from "../types/crystal";
import { useLab } from "../stores/lab";
import { Properties } from "../features/materials/Properties";
import { Dialog } from "../components/ui/Dialog";
import { supercell } from "../engine/crystallography";
import { cellSphereParts } from "../engine/cutaway";
import { AdvancedControls } from "../features/exploration/AdvancedControls";
import { defaultMeasurement } from "../types/exploration";
const CrystalViewer = lazy(() => import("../rendering/CrystalViewer"));
const Comparison = lazy(() => import("../features/comparison/Comparison"));
type Page = "catalog" | "lab" | "compare";
function App() {
  const [page, setPage] = useState<Page>(() =>
    location.hash.startsWith("#lab/")
      ? "lab"
      : location.hash.startsWith("#compare")
        ? "compare"
        : "catalog",
  );
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem("crystallab-theme") || "dark";
    } catch {
      return "dark";
    }
  });
  const [modal, setModal] = useState<"guide" | "sources" | "about" | null>(
    null,
  );
  const [guideStep, setGuideStep] = useState(0);
  const materialId = useLab((s) => s.materialId),
    setMaterial = useLab((s) => s.setMaterial);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("crystallab-theme", theme);
    } catch {
      /* Storage is optional. */
    }
  }, [theme]);
  useEffect(() => {
    const sync = () => {
      const id = location.hash.split("/")[1];
      if (
        location.hash.startsWith("#lab/") &&
        materials.some((m) => m.id === id)
      ) {
        setMaterial(id);
        setPage("lab");
      } else if (location.hash.startsWith("#compare")) setPage("compare");
      else setPage("catalog");
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, [setMaterial]);
  const navigate = (next: Page, id = materialId) => {
    setPage(next);
    if (next === "lab") setMaterial(id);
    location.hash =
      next === "catalog"
        ? "catalog"
        : next === "compare"
          ? "compare/diamond/graphite"
          : `lab/${id}`;
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  const openGuide = () => {
    setGuideStep(0);
    setModal("guide");
  };
  return (
    <div className="app-shell">
      <a
        className="skip-link"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          const main = document.getElementById("main");
          main?.focus({ preventScroll: true });
          main?.scrollIntoView({ block: "start", behavior: "instant" });
        }}
      >
        Pular para o conteúdo
      </a>
      <header className="app-header">
        <a
          href="#catalog"
          className="brand"
          onClick={() => navigate("catalog")}
          aria-label="CrystalLab início"
        >
          <span className="brand-mark">
            <Box size={23} strokeWidth={1.6} />
          </span>
          <span>
            Crystal<span className="brand-light">Lab</span>
            <small>LABORATÓRIO VIRTUAL</small>
          </span>
        </a>
        <nav aria-label="Navegação principal">
          <button
            className={page === "catalog" ? "nav-link active" : "nav-link"}
            onClick={() => navigate("catalog")}
          >
            <Grid2X2 size={15} /> Materiais
          </button>
          <button
            className={page === "lab" ? "nav-link active" : "nav-link"}
            onClick={() => navigate("lab")}
          >
            <FlaskConical size={15} /> Laboratório
          </button>
          <button className="nav-link" onClick={openGuide}>
            <BookOpen size={15} /> Aprendizagem
          </button>
          <button
            className={page === "compare" ? "nav-link active" : "nav-link"}
            onClick={() => navigate("compare")}
          >
            <Columns2 size={15} /> Comparar
          </button>
        </nav>
        <div className="header-actions">
          <span className="version-pill">
            BETA <span>v0.2</span>
          </span>
          <span className="header-divider" />
          <button
            className="icon-button"
            aria-label={
              theme === "dark" ? "Ativar tema claro" : "Ativar tema escuro"
            }
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button
            className="icon-button"
            aria-label="Ajuda sobre o CrystalLab"
            onClick={() => setModal("about")}
          >
            <CircleHelp size={18} />
          </button>
        </div>
      </header>
      <Suspense
        fallback={
          <main className="loading-state">Preparando seu laboratório…</main>
        }
      >
        {page === "catalog" ? (
          <Catalog
            openMaterial={(id) => navigate("lab", id)}
            openGuide={openGuide}
          />
        ) : page === "compare" ? (
          <Comparison onExplore={(id) => navigate("lab", id)} />
        ) : (
          <Laboratory
            material={materials.find((m) => m.id === materialId)!}
            onBack={() => navigate("catalog")}
            onMaterial={(id) => navigate("lab", id)}
          />
        )}
      </Suspense>
      <footer className="app-footer">
        <span>
          <span className="status-dot" /> Ciência aberta. Conhecimento em todas
          as escalas.
        </span>
        <div>
          <button onClick={() => setModal("sources")}>
            Referências científicas <ArrowUpRight size={12} />
          </button>
          <span>CrystalLab © 2026</span>
        </div>
      </footer>
      <Dialog
        open={modal === "guide"}
        onOpenChange={(open) => !open && setModal(null)}
        title="Seu primeiro cristal, passo a passo"
        description={`GUIA DE EXPLORAÇÃO · ${guideStep + 1} DE 4`}
      >
        <div className="guide-progress">
          {[0, 1, 2, 3].map((i) => (
            <span className={i <= guideStep ? "complete" : ""} key={i} />
          ))}
        </div>
        <h3>
          {
            [
              "Escolha uma estrutura",
              "Observe em três dimensões",
              "Expanda a rede",
              "Conecte geometria e propriedades",
            ][guideStep]
          }
        </h3>
        <p>
          {
            [
              "Comece pelo cobre: sua célula cúbica de faces centradas tem 4 átomos efetivos. As esferas nas fronteiras são compartilhadas com células vizinhas.",
              "Arraste para rotacionar. Use a roda do mouse para aproximar e o botão direito para deslocar. Clique em um átomo para consultar suas coordenadas.",
              "No painel esquerdo, escolha Rede expandida e altere as repetições em a, b e c. Cada célula contém a mesma base; a rede resulta das translações.",
              "No painel direito, compare volume, coordenação e densidade teórica. O ícone de informação explica os cálculos. Os raios das esferas são ilustrativos, e as posições atômicas seguem os parâmetros da fonte.",
            ][guideStep]
          }
        </p>
        <div className="dialog-actions">
          <button
            className="secondary-button"
            disabled={guideStep === 0}
            onClick={() => setGuideStep((s) => s - 1)}
          >
            <ArrowLeft size={15} /> Voltar
          </button>
          {guideStep < 3 ? (
            <button
              className="primary-button"
              onClick={() => setGuideStep((s) => s + 1)}
            >
              Próximo <ArrowRight size={15} />
            </button>
          ) : (
            <button
              className="primary-button"
              onClick={() => {
                setModal(null);
                navigate("lab", "copper");
              }}
            >
              Explorar o cobre <ArrowRight size={15} />
            </button>
          )}
        </div>
      </Dialog>
      <Dialog
        open={modal === "sources"}
        onOpenChange={(open) => !open && setModal(null)}
        title="Ciência com referências"
        description="Fontes, parâmetros de rede e condições de referência"
      >
        <p>
          As posições são calculadas por vetores de rede e bases explícitas. Os
          dados são locais: explorar o laboratório não exige conta ou conexão
          com bases externas.
        </p>
        <div className="source-list">
          {materials.map((m) => (
            <section key={m.id}>
              <h3>
                {m.name} · {m.formula}
              </h3>
              {m.references.map((r) => (
                <a href={r.url} target="_blank" rel="noreferrer" key={r.url}>
                  {r.title} <ExternalLink size={12} />
                  <small>{r.detail}</small>
                </a>
              ))}
            </section>
          ))}
        </div>
      </Dialog>
      <Dialog
        open={modal === "about"}
        onOpenChange={(open) => !open && setModal(null)}
        title="Um laboratório para olhar mais de perto"
        description="CrystalLab · Fase 2 — Exploração avançada"
      >
        <p>
          Explore seis materiais em quatro escalas, construa planos e direções,
          meça distâncias e ângulos e compare estruturas. Os cálculos
          cristalográficos são independentes da renderização.
        </p>
        <p>
          <strong>Controles:</strong> arraste para girar, use a roda para zoom e
          o botão direito para pan. No toque, arraste com um dedo para girar e
          use dois para zoom e deslocamento.
        </p>
        <p>
          <strong>Atalhos no laboratório:</strong> R restaura a câmera; Esc
          limpa a seleção. Os painéis podem ser recolhidos para ampliar a cena.
        </p>
        <p>
          Os raios de exibição não representam tamanhos atômicos medidos. A rede
          é um modelo estático e ideal, sem dinâmica, forças ou variação de
          temperatura.
        </p>
        <p>
          Planos de Miller, comparador, defeitos e experimentos são etapas
          futuras, descritas na documentação do projeto.
        </p>
      </Dialog>
    </div>
  );
}
function Catalog({
  openMaterial,
  openGuide,
}: {
  openMaterial: (id: string) => void;
  openGuide: () => void;
}) {
  const [filter, setFilter] = useState("Todos os materiais"),
    [query, setQuery] = useState("");
  const shown = materials.filter(
    (m) =>
      (filter === "Todos os materiais" || m.category === filter) &&
      `${m.name} ${m.formula} ${m.structure}`
        .toLocaleLowerCase("pt-BR")
        .includes(query.toLocaleLowerCase("pt-BR")),
  );
  return (
    <main id="main" tabIndex={-1} className="catalog-page">
      <section className="hero">
        <div className="hero-content">
          <div className="eyebrow">
            <span className="status-dot" /> EXPLORE O INVISÍVEL
          </div>
          <h1>
            A matéria tem uma
            <br />
            estrutura.
            <br />
            <span>Descubra a sua.</span>
          </h1>
          <p>
            Um laboratório para explorar cristais em 3D e entender
            <br className="desktop-break" /> como a organização dos átomos
            transforma os materiais.
          </p>
          <div className="hero-buttons">
            <a className="primary-button" href="#materials">
              Explorar materiais <ArrowDown size={16} />
            </a>
            <button className="quiet-button" onClick={openGuide}>
              <BookOpen size={16} /> Começar pelo guia{" "}
              <ArrowUpRight size={14} />
            </button>
          </div>
          <div className="hero-stats">
            <span>
              <Box size={15} /> 6 materiais
            </span>
            <span>
              <Move3D size={15} /> Exploração 3D
            </span>
            <span>
              <Check size={15} /> Ciência fundamentada
            </span>
          </div>
        </div>
        <div className="hero-visual">
          <div className="hero-orbit orbit-one" />
          <div className="hero-orbit orbit-two" />
          <div className="hero-coordinate coordinate-top">a = 3,61491 Å</div>
          <div className="hero-coordinate coordinate-bottom">
            [ 1 1 1 ] <span>ORIENTAÇÃO</span>
          </div>
          <div className="hero-canvas">
            <CrystalViewer material={materials[0]} preview />
          </div>
          <span className="atom-callout">
            <span /> Cu <small>29</small>
          </span>
          <div className="hero-model-label">
            <span className="status-dot" />
            <div>
              <strong>Cobre</strong>
              <span>Célula unitária · CFC</span>
            </div>
            <button
              className="icon-button"
              aria-label="Explorar estrutura do cobre"
              onClick={() => openMaterial("copper")}
            >
              <ArrowUpRight size={18} />
            </button>
          </div>
          <span className="hero-visual-caption">
            POSIÇÕES EM ESCALA · RAIOS ILUSTRATIVOS
          </span>
        </div>
      </section>
      <section className="materials-section" id="materials">
        <div className="section-title">
          <div>
            <span className="eyebrow small-eyebrow">
              BIBLIOTECA DE ESTRUTURAS
            </span>
            <h2>
              Por onde vamos começar?<span className="count-badge">06</span>
            </h2>
            <p>Cada material, uma nova maneira de organizar a matéria.</p>
          </div>
          <span className="section-side-note">
            <MousePointer2 size={14} /> Selecione para explorar
          </span>
        </div>
        <div className="catalog-toolbar">
          <div
            className="filter-tabs"
            role="group"
            aria-label="Filtrar materiais"
          >
            {["Todos os materiais", "Metal", "Carbono", "Cerâmica"].map((f) => (
              <button
                key={f}
                className={filter === f ? "selected" : ""}
                aria-pressed={filter === f}
                onClick={() => setFilter(f)}
              >
                {f === "Metal" ? "Metais" : f === "Cerâmica" ? "Cerâmicas" : f}
                {f === "Todos os materiais" && <span>6</span>}
              </button>
            ))}
          </div>
          <label className="search-field">
            <Search size={16} />
            <input
              placeholder="Buscar material ou estrutura…"
              aria-label="Buscar materiais"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button aria-label="Limpar busca" onClick={() => setQuery("")}>
                <X size={14} />
              </button>
            )}
          </label>
        </div>
        <div className="material-grid">
          {shown.map((m, i) => (
            <button
              className="material-card"
              key={m.id}
              onClick={() => openMaterial(m.id)}
              style={{ "--material-color": m.color } as React.CSSProperties}
            >
              <div className="card-visual">
                <span className="card-index">
                  {String(materials.indexOf(m) + 1).padStart(2, "0")}
                </span>
                <span className="structure-chip">{m.short}</span>
                <div className="card-canvas">
                  <CrystalViewer material={m} preview model="ball-stick" />
                </div>
                <span className="card-axis">
                  x <span>↗</span> y
                </span>
              </div>
              <div className="card-content">
                <div className="card-title">
                  <h3>{m.name}</h3>
                  <span>{m.formula}</span>
                </div>
                <p>{m.structure}</p>
                <div className="card-bottom">
                  <span>
                    <i />{" "}
                    {m.category === "Metal"
                      ? "Metal cristalino"
                      : m.category === "Carbono"
                        ? "Alótropo do carbono"
                        : "Material cerâmico"}
                  </span>
                  <span className="card-arrow">
                    <ArrowUpRight size={17} />
                  </span>
                </div>
              </div>
              <span className="sr-only">
                Explorar {m.name}, material {i + 1}
              </span>
            </button>
          ))}
        </div>
        {shown.length === 0 && (
          <div className="empty-state">
            <Search size={28} />
            <h3>Nenhum material encontrado</h3>
            <p>Tente buscar por cobre, carbono ou hexagonal.</p>
            <button
              className="secondary-button"
              onClick={() => {
                setFilter("Todos os materiais");
                setQuery("");
              }}
            >
              Limpar filtros
            </button>
          </div>
        )}
      </section>
      <section className="discovery-banner">
        <div className="discovery-icon">
          <Compass size={29} strokeWidth={1.3} />
        </div>
        <div>
          <span className="eyebrow small-eyebrow">APRENDER EXPLORANDO</span>
          <h2>Do primeiro átomo à visão do todo.</h2>
          <p>Um guia para conectar células unitárias, redes e propriedades.</p>
        </div>
        <button className="secondary-button" onClick={openGuide}>
          Iniciar aprendizagem guiada <ArrowRight size={16} />
        </button>
      </section>
      <section className="features-row">
        {[
          {
            icon: Move3D,
            title: "Veja por outro ângulo",
            text: "Gire, aproxime e inspecione as estruturas em três dimensões.",
          },
          {
            icon: Layers3,
            title: "Uma célula. Muitas possibilidades.",
            text: "Expanda a rede e encontre os padrões que se repetem.",
          },
          {
            icon: BookOpen,
            title: "Entenda o que você está vendo",
            text: "Propriedades explicadas, cálculos claros e fontes acessíveis.",
          },
        ].map((f) => (
          <div key={f.title}>
            <f.icon size={21} />
            <h3>{f.title}</h3>
            <p>{f.text}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
function Laboratory({
  material: m,
  onBack,
  onMaterial,
}: {
  material: Material;
  onBack: () => void;
  onMaterial: (id: string) => void;
}) {
  const state = useLab(),
    [left, setLeft] = useState(true),
    [right, setRight] = useState(true),
    [toast, setToast] = useState("");
  const scene = useRef<HTMLDivElement>(null);
  const atomic = state.scale === "cell" || state.scale === "lattice";
  const displayedAtoms = useMemo(
    () =>
      !atomic
        ? []
        : state.model === "cutaway"
          ? cellSphereParts(m, state.repeats)
          : supercell(m, state.repeats, true),
    [m, state.repeats, state.model, atomic],
  );
  useEffect(() => {
    const handle = (e: KeyboardEvent) => {
      if (
        (e.target as HTMLElement).closest(
          'input,select,textarea,[role="dialog"]',
        )
      )
        return;
      if (e.key.toLowerCase() === "r") state.resetCamera();
      if (e.key === "Escape")
        state.set({ selected: null, measurement: { ...defaultMeasurement } });
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [state]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(timer);
  }, [toast]);
  const saveImage = () => {
    const canvas = scene.current?.querySelector("canvas");
    if (!canvas) {
      setToast("A cena ainda não está disponível.");
      return;
    }
    try {
      const a = document.createElement("a");
      a.download = `crystallab-${m.id}.png`;
      a.href = canvas.toDataURL("image/png");
      a.click();
      setToast("Imagem PNG exportada.");
    } catch {
      setToast("Não foi possível capturar a cena.");
    }
  };
  const setRepeats = (repeats: Vec3) =>
    state.set({
      repeats,
      scale: repeats.every((v) => v === 1) ? "cell" : "lattice",
      selected: null,
      measurement: { ...defaultMeasurement },
    });
  const effective = supercell(m, state.repeats).length;
  const visible = supercell(m, state.repeats, true).length;
  return (
    <main id="main" tabIndex={-1} className="laboratory-page">
      <div className="lab-breadcrumb">
        <button onClick={onBack}>
          <ArrowLeft size={15} /> Materiais
        </button>
        <ChevronRight size={13} />
        <span>{m.name}</span>
        <span className="lab-mode-label">
          <span className="status-dot" /> LABORATÓRIO INTERATIVO
        </span>
      </div>
      <div
        className={`lab-layout ${!left ? "left-collapsed" : ""} ${!right ? "right-collapsed" : ""}`}
      >
        {left && (
          <aside className="controls-panel">
            <div className="panel-heading">
              <span>
                <SlidersHorizontal size={15} /> Exploração
              </span>
              <button
                className="icon-button"
                onClick={() => setLeft(false)}
                aria-label="Recolher controles"
              >
                <PanelLeftClose size={16} />
              </button>
            </div>
            <div className="controls-content">
              <label className="control-label" htmlFor="material">
                MATERIAL
              </label>
              <div className="select-wrapper">
                <select
                  id="material"
                  value={m.id}
                  onChange={(e) => onMaterial(e.target.value)}
                >
                  {materials.map((m) => (
                    <option value={m.id} key={m.id}>
                      {m.name} · {m.formula}
                    </option>
                  ))}
                </select>
                <ChevronDown size={14} />
              </div>
              <div className="control-section">
                <h3>ESCALA DE EXPLORAÇÃO</h3>
                {(
                  [
                    {
                      id: "macro",
                      title: "Material macroscópico",
                      subtitle: "Aparência esquemática da amostra",
                    },
                    {
                      id: "micro",
                      title: "Microestrutura",
                      subtitle: "Grãos e orientações ilustrativos",
                    },
                  ] as const
                ).map((level) => (
                  <button
                    key={level.id}
                    className={`scale-option ${state.scale === level.id ? "selected" : ""}`}
                    onClick={() =>
                      state.set({
                        scale: level.id,
                        selected: null,
                        measurement: { ...defaultMeasurement },
                      })
                    }
                  >
                    <Layers3 size={18} />
                    <span>
                      {level.title}
                      <small>{level.subtitle}</small>
                    </span>
                    {state.scale === level.id && <Check size={15} />}
                  </button>
                ))}
                <button
                  className={`scale-option ${state.scale === "cell" ? "selected" : ""}`}
                  onClick={() => setRepeats([1, 1, 1])}
                >
                  <Box size={18} />
                  <span>
                    Célula unitária<small>A unidade que se repete</small>
                  </span>
                  {state.scale === "cell" && <Check size={15} />}
                </button>
                <button
                  className={`scale-option ${state.scale === "lattice" ? "selected" : ""}`}
                  onClick={() => setRepeats([3, 3, 3])}
                >
                  <Layers3 size={18} />
                  <span>
                    Rede expandida<small>Explore a periodicidade</small>
                  </span>
                  {state.scale === "lattice" && <Check size={15} />}
                </button>
              </div>
              <div className="control-section">
                <h3>REPETIÇÕES DA CÉLULA</h3>
                <div className="repeat-inputs">
                  {["a", "b", "c"].map((label, i) => (
                    <label key={label}>
                      <span>{label}</span>
                      <input
                        aria-label={`Repetições em ${label}`}
                        type="number"
                        min={1}
                        max={8}
                        value={state.repeats[i]}
                        onChange={(e) => {
                          const n = Number(e.target.value);
                          if (Number.isInteger(n) && n >= 1 && n <= 8) {
                            const r = [...state.repeats] as Vec3;
                            r[i] = n;
                            setRepeats(r);
                          }
                        }}
                      />
                    </label>
                  ))}
                </div>
                <p className="subtle-note">
                  Até 8 × 8 × 8 células · {effective.toLocaleString("pt-BR")}{" "}
                  átomos efetivos
                  {!atomic && " · Alterar repetições retorna à escala atômica."}
                </p>
              </div>
              <div className="control-section">
                <label className="control-label" htmlFor="model">
                  REPRESENTAÇÃO
                </label>
                <div className="select-wrapper">
                  <select
                    id="model"
                    disabled={!atomic}
                    value={state.model}
                    onChange={(e) =>
                      state.set({
                        model: e.target.value as typeof state.model,
                        selected: null,
                        measurement: { ...defaultMeasurement },
                      })
                    }
                  >
                    <option value="ball-stick">Esferas e ligações</option>
                    <option value="spheres">Esferas ampliadas</option>
                    <option value="cutaway">Esferas cortadas na célula</option>
                    <option value="points">Pontos simplificados</option>
                  </select>
                  <ChevronDown size={14} />
                </div>
                <p className="subtle-note">
                  {state.model === "cutaway" ? (
                    <>
                      Corte sólido nas faces externas da célula ou supercélula.{" "}
                      {m.category === "Metal"
                        ? "Esferas em contato pela menor distância entre vizinhos; raios geométricos."
                        : "Raios ilustrativos."}{" "}
                      Vértices cúbicos: 1/8 de esfera; centros de face: 1/2.
                    </>
                  ) : (
                    <>
                      Raios ilustrativos.{" "}
                      {m.bondCutoff === null
                        ? "Metais: nenhuma ligação localizada é desenhada."
                        : "Conectividade da primeira vizinhança."}
                    </>
                  )}
                </p>
              </div>
              <div className="control-section">
                <h3>ELEMENTOS DA CENA</h3>
                {(
                  [
                    { key: "cell", label: "Arestas das células" },
                    { key: "bonds", label: "Ligações químicas" },
                    { key: "axes", label: "Eixos de orientação" },
                  ] as const
                ).map((t) => (
                  <label className="switch-row" key={t.key}>
                    <span>
                      {t.label}
                      {t.key === "bonds" && m.bondCutoff === null
                        ? " · n/a"
                        : ""}
                    </span>
                    <input
                      type="checkbox"
                      role="switch"
                      disabled={
                        (!atomic && t.key !== "axes") ||
                        (t.key === "bonds" &&
                          (m.bondCutoff === null ||
                            state.model !== "ball-stick"))
                      }
                      checked={
                        t.key === "bonds"
                          ? state.bonds &&
                            m.bondCutoff !== null &&
                            state.model === "ball-stick"
                          : state[t.key]
                      }
                      onChange={(e) => state.set({ [t.key]: e.target.checked })}
                    />
                    <span className="switch-track" />
                  </label>
                ))}
              </div>
              <div className="control-section">
                <h3>PROJEÇÃO</h3>
                <div className="segmented">
                  {(["perspective", "orthographic"] as const).map((v) => (
                    <button
                      key={v}
                      aria-pressed={state.projection === v}
                      className={state.projection === v ? "selected" : ""}
                      onClick={() => state.set({ projection: v })}
                    >
                      {v === "perspective" ? "Perspectiva" : "Ortográfica"}
                    </button>
                  ))}
                </div>
              </div>
              <div className="control-section">
                <h3>VISTAS DA CÂMERA</h3>
                <div className="preset-buttons">
                  {(["iso", "front", "top"] as const).map((v) => (
                    <button
                      className="secondary-button"
                      key={v}
                      onClick={() => state.resetCamera(v)}
                    >
                      {v === "iso"
                        ? "Isométrica"
                        : v === "front"
                          ? "Frontal"
                          : "Superior"}
                    </button>
                  ))}
                </div>
              </div>
              <AdvancedControls material={m} atoms={displayedAtoms} />
              <div className="control-footnote">
                <Sparkles size={15} />
                <p>
                  Modelo geométrico estático.
                  <br />
                  Posições em Å; sem simulação dinâmica.
                </p>
              </div>
            </div>
          </aside>
        )}
        <section
          className="scene-panel"
          aria-label="Visualizador cristalográfico"
        >
          <div className="scene-heading">
            <div>
              <span className="eyebrow small-eyebrow">
                ESTRUTURA CRISTALINA
              </span>
              <h1>
                {m.name} <span>{m.formula}</span>
              </h1>
              <p>{m.structure}</p>
            </div>
            <span className="scene-badge">
              {state.repeats.join(" × ")} <Box size={13} />
            </span>
          </div>
          <div className="viewer-area" ref={scene}>
            <div className="scale-transition">
              <CrystalViewer
                material={m}
                repeats={state.repeats}
                model={state.model}
                cell={state.cell}
                showBonds={state.bonds}
                axes={state.axes}
                projection={state.projection}
                selected={state.selected}
                onSelect={state.pickAtom}
                cameraVersion={state.cameraVersion}
                preset={state.preset}
                scale={state.scale}
                plane={state.plane}
                direction={state.direction}
                measurement={state.measurement}
              />
            </div>
          </div>
          <div className="scene-top-toolbar">
            {!left && (
              <button
                className="icon-button"
                onClick={() => setLeft(true)}
                aria-label="Exibir controles"
              >
                <SlidersHorizontal size={18} />
              </button>
            )}
            <div className="scene-toolbar">
              <button
                className="icon-button"
                aria-label="Restaurar câmera"
                title="Restaurar câmera (R)"
                onClick={() => state.resetCamera()}
              >
                <RotateCcw size={17} />
              </button>
              <button
                className="icon-button"
                aria-label="Enquadrar estrutura"
                title="Enquadrar estrutura"
                onClick={() => state.resetCamera(state.preset)}
              >
                <Focus size={18} />
              </button>
              <button
                className="icon-button"
                aria-label="Capturar imagem PNG"
                title="Capturar PNG"
                onClick={saveImage}
              >
                <ArrowDownToLine size={17} />
              </button>
              <button
                className="icon-button"
                aria-label="Tela cheia"
                title="Tela cheia"
                onClick={async () => {
                  try {
                    if (document.fullscreenElement)
                      await document.exitFullscreen();
                    else
                      await scene.current?.parentElement?.requestFullscreen();
                  } catch {
                    setToast("Tela cheia indisponível neste navegador.");
                  }
                }}
              >
                <Maximize size={16} />
              </button>
            </div>
            {!right && (
              <button
                className="icon-button"
                onClick={() => setRight(true)}
                aria-label="Exibir propriedades"
              >
                <PanelRightClose size={18} />
              </button>
            )}
          </div>
          <div className="scene-legend">
            <span style={{ background: m.color }} />
            {m.formula}
            {m.id === "quartz" && (
              <>
                <span style={{ background: "#ed8890" }} />O{" "}
                <span style={{ background: "#d8bcf0" }} />
                Si
              </>
            )}
            <span className="legend-divider" />
            {!atomic ? (
              state.scale === "macro" ? (
                "Amostra esquemática · sem escala física"
              ) : (
                "12 grãos sintéticos · sem escala física"
              )
            ) : (
              <>
                {state.model === "cutaway"
                  ? "Corte sólido na célula"
                  : `${visible} esferas visíveis`}{" "}
                · {effective} átomos efetivos
              </>
            )}
          </div>
          <div className="scene-bottom">
            <span>
              <MousePointer2 size={13} /> Arraste para girar{" "}
              <span className="dot-separator">·</span> Scroll para zoom
            </span>
            <span>
              {atomic ? "1 Å = 10⁻¹⁰ m" : "Representação ilustrativa"}
            </span>
          </div>
          {toast && (
            <div className="toast" role="status">
              <Check size={16} />
              {toast}
            </div>
          )}
        </section>
        {right && (
          <aside className="properties-panel">
            <button
              className="icon-button collapse-properties"
              aria-label="Recolher propriedades"
              onClick={() => setRight(false)}
            >
              <PanelRightClose size={16} />
            </button>
            <Properties material={m} />
          </aside>
        )}
      </div>
      <div className="lab-bottom-note">
        <Atom size={15} />
        <span>
          A estrutura ideal é um ponto de partida. Explore a geometria,
          investigue os padrões, faça novas perguntas.
        </span>
        <span className="mono">CRYSTALLAB / 01</span>
      </div>
    </main>
  );
}
export default App;
