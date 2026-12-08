import { expect, test } from "@playwright/test";

test("atalho de conteúdo por teclado mantém a rota atual", async ({ page }) => {
  for (const route of [
    "/#catalog",
    "/#lab/copper",
    "/#compare/diamond/graphite",
  ]) {
    // Each assertion starts a document, not a hash-only navigation retaining its tab order.
    await page.goto("about:blank");
    await page.goto(route);
    await expect(page.locator("#main")).toBeVisible();
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Pular para o conteúdo" });
    await expect(skip).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#main")).toBeFocused();
    expect(new URL(page.url()).hash).toBe(route.slice(1));
  }
});

test("planos, direções, validação e célula hexagonal", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/#lab/copper");
  await page.locator("summary").filter({ hasText: "Planos de Miller" }).click();
  await page.getByRole("button", { name: "(1 1 1)", exact: true }).click();
  await expect(
    page.getByLabel("Resultado do plano", { exact: true }),
  ).toContainText("2,0871 Å · 3 interseções");
  await page.getByRole("switch", { name: "Comparar outro plano" }).check();
  await expect(page.getByText("Ângulo entre normais:")).toContainText("35,26°");
  await page
    .getByRole("spinbutton", { name: "Plano: h", exact: true })
    .fill("0");
  await page
    .getByRole("spinbutton", { name: "Plano: k", exact: true })
    .fill("0");
  await page
    .getByRole("spinbutton", { name: "Plano: l", exact: true })
    .fill("0");
  await page
    .getByRole("button", { name: "Aplicar plano", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText("diferentes de (0 0 0)");
  await page.getByRole("button", { name: "(1 0 0)", exact: true }).click();
  await page.getByRole("spinbutton", { name: "Posição n do plano" }).fill("2");
  await expect(page.getByText("O plano não corta uma área")).toBeVisible();
  await page
    .getByRole("spinbutton", { name: "Posição n do plano" })
    .fill("0.5");
  await page
    .locator("summary")
    .filter({ hasText: "Direções cristalográficas" })
    .click();
  await page.getByRole("button", { name: "[1 1 0]", exact: true }).click();
  await expect(page.getByText("|u a + v b + w c|")).toContainText("5,1123 Å");
  await page.locator("#material").selectOption("magnesium");
  await expect(
    page.getByLabel("Resultado do plano", { exact: true }),
  ).toContainText("2,7793 Å");
  await expect(page.getByText("Convenção de três índices")).toBeVisible();
  await page.locator(".viewer-area canvas").scrollIntoViewIfNeeded();
  await page.screenshot({
    path: info.outputPath("planes-magnesium.png"),
    fullPage: true,
  });
  await expect(page.locator(".viewer-fallback")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("medições por lista e clique, distância periódica e ângulo", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/#lab/copper");
  await page.locator("summary").filter({ hasText: "Medições" }).click();
  await page.locator("#measurement-mode").selectOption("distance");
  await page.locator("#atom-picker").selectOption("0:0:0:0");
  await page.locator("#atom-picker").selectOption("1:0:0:0");
  await expect(
    page.getByLabel("Resultado da medição", { exact: true }),
  ).toContainText("3,6149 Å");
  await page.getByRole("switch", { name: "Imagem periódica mínima" }).check();
  await expect(
    page.getByLabel("Resultado da medição", { exact: true }),
  ).toContainText("0,0000 Å");
  await page.getByRole("switch", { name: "Imagem periódica mínima" }).uncheck();
  await page.locator("#measurement-mode").selectOption("angle");
  for (const id of ["1:0:0:0", "0:0:0:0", "0:1:0:0"])
    await page.locator("#atom-picker").selectOption(id);
  await expect(
    page.getByLabel("Resultado da medição", { exact: true }),
  ).toContainText("90,0000 °");
  await page.locator(".viewer-area canvas").scrollIntoViewIfNeeded();
  await page.screenshot({
    path: info.outputPath("measurement-angle.png"),
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Limpar medição", exact: true })
    .click();
  await page.locator("#measurement-mode").selectOption("distance");
  await page.getByRole("button", { name: "Frontal", exact: true }).click();
  await page.locator(".viewer-area canvas").click();
  await expect(
    page.getByRole("button", { name: "Ponto A Marcado" }),
  ).toBeVisible();
  await page.locator("#atom-picker").selectOption("0:0:0:0");
  await expect(
    page.getByLabel("Resultado da medição", { exact: true }),
  ).toContainText("Å");
  await page.locator("#material").selectOption("diamond");
  await expect(page.locator("#measurement-mode")).toHaveValue("inspect");
  expect(errors).toEqual([]);
});

test("quatro escalas e LOD de milhares de átomos", async ({ page }, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/#lab/copper");
  await page
    .getByRole("button", { name: "Material macroscópico", exact: false })
    .click();
  await expect(page.locator(".scene-legend")).toContainText(
    "sem escala física",
  );
  await expect(page.locator(".scale-science-note")).toContainText(
    "sem textura fotográfica",
  );
  await page.locator(".viewer-area canvas").scrollIntoViewIfNeeded();
  await page.screenshot({
    path: info.outputPath("macro-copper.png"),
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Microestrutura", exact: false })
    .click();
  await expect(page.locator(".scene-legend")).toContainText(
    "12 grãos sintéticos",
  );
  await expect(page.locator(".scale-science-note")).toContainText("Voronoi");
  await page.locator(".viewer-area canvas").scrollIntoViewIfNeeded();
  await page.screenshot({
    path: info.outputPath("micro-copper.png"),
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Rede expandida", exact: false })
    .click();
  await expect(page.locator(".scene-legend")).toContainText(
    "108 átomos efetivos",
  );
  await page
    .getByRole("button", { name: "Célula unitária", exact: false })
    .click();
  await expect(page.locator(".scene-legend")).toContainText(
    "4 átomos efetivos",
  );
  await page.locator("#material").selectOption("quartz");
  for (const axis of ["a", "b", "c"])
    await page
      .getByRole("spinbutton", { name: `Repetições em ${axis}`, exact: true })
      .fill("8");
  await expect(page.locator(".scene-legend")).toContainText(
    "4608 átomos efetivos",
  );
  const diagnostic = page.getByLabel("Desempenho da cena");
  await expect(diagnostic).toContainText("4800 instâncias");
  await expect
    .poll(async () => Number(await diagnostic.getAttribute("data-triangles")))
    .toBeGreaterThan(10000);
  await expect
    .poll(async () => Number(await diagnostic.getAttribute("data-triangles")))
    .toBeLessThan(1000000);
  expect(Number(await diagnostic.getAttribute("data-calls"))).toBeLessThan(30);
  await page.locator(".viewer-area canvas").scrollIntoViewIfNeeded();
  await page.screenshot({
    path: info.outputPath("quartz-4800.png"),
    fullPage: true,
  });
  await expect(page.locator(".viewer-fallback")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("comparador, sincronização real, presets e navegação", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/#compare/diamond/graphite");
  await expect(page.locator(".comparison-canvas canvas")).toHaveCount(2);
  await expect(page.locator(".comparison-activity")).toContainText(
    "rede covalente é tridimensional",
  );
  await page
    .getByRole("button", { name: "Ferro α × Cobre", exact: false })
    .click();
  await expect(page).toHaveURL(/#compare\/iron\/copper/);
  await expect(page.locator("#compare-material-0")).toHaveValue("iron");
  await expect(page.locator("#compare-material-1")).toHaveValue("copper");
  const left = page.locator(".comparison-canvas canvas").nth(0),
    diagnostics = page.locator(".viewer-diagnostics");
  await expect(diagnostics.nth(0)).toHaveAttribute("data-camera", /,/);
  const poseBeforeDrag = await diagnostics.nth(0).getAttribute("data-camera");
  await left.scrollIntoViewIfNeeded();
  const bounds = await left.boundingBox();
  if (!bounds) throw new Error("Sem canvas");
  // Pointer mouse events exercise OrbitControls also in the mobile-emulation project.
  await page.mouse.move(
    bounds.x + bounds.width * 0.4,
    bounds.y + bounds.height * 0.5,
  );
  await page.mouse.down();
  await page.mouse.move(
    bounds.x + bounds.width * 0.65,
    bounds.y + bounds.height * 0.6,
    { steps: 8 },
  );
  await page.mouse.up();
  await expect
    .poll(() => diagnostics.nth(0).getAttribute("data-camera"))
    .not.toBe(poseBeforeDrag);
  await expect
    .poll(async () => {
      const a = (await diagnostics.nth(0).getAttribute("data-camera"))!
          .split(",")
          .map(Number),
        b = (await diagnostics.nth(1).getAttribute("data-camera"))!
          .split(",")
          .map(Number);
      return Math.max(...a.map((v, i) => Math.abs(v - b[i])));
    })
    .toBeLessThan(0.02);
  await page.getByRole("checkbox", { name: "Sincronizar câmeras" }).uncheck();
  const rightBefore = await diagnostics.nth(1).getAttribute("data-camera");
  await left.scrollIntoViewIfNeeded();
  const b = await left.boundingBox();
  if (!b) throw new Error("Sem canvas");
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.wheel(0, -200);
  await expect
    .poll(async () => diagnostics.nth(0).getAttribute("data-camera"))
    .not.toBe(rightBefore);
  await expect(diagnostics.nth(1)).toHaveAttribute("data-camera", rightBefore!);
  await page.getByRole("checkbox", { name: "Sincronizar câmeras" }).check();
  await page.getByLabel("Projeção do comparador").selectOption("orthographic");
  await left.scrollIntoViewIfNeeded();
  const orthoBounds = await left.boundingBox();
  if (!orthoBounds) throw new Error("Sem canvas");
  await page.mouse.move(
    orthoBounds.x + orthoBounds.width / 2,
    orthoBounds.y + orthoBounds.height / 2,
  );
  await page.mouse.wheel(0, -150);
  await expect
    .poll(async () =>
      Number(await diagnostics.nth(0).getAttribute("data-zoom")),
    )
    .toBeGreaterThan(1.05);
  await expect
    .poll(async () =>
      Math.abs(
        Number(await diagnostics.nth(0).getAttribute("data-zoom")) -
          Number(await diagnostics.nth(1).getAttribute("data-zoom")),
      ),
    )
    .toBeLessThan(0.02);
  await page.mouse.down({ button: "right" });
  await page.mouse.move(
    orthoBounds.x + orthoBounds.width * 0.7,
    orthoBounds.y + orthoBounds.height * 0.6,
    { steps: 5 },
  );
  await page.mouse.up({ button: "right" });
  await expect
    .poll(
      async () =>
        (await diagnostics.nth(0).getAttribute("data-target")) !==
        "0.000,0.000,0.000",
    )
    .toBe(true);
  await expect
    .poll(async () => {
      const a = (await diagnostics.nth(0).getAttribute("data-target"))!
          .split(",")
          .map(Number),
        b = (await diagnostics.nth(1).getAttribute("data-target"))!
          .split(",")
          .map(Number);
      return Math.max(...a.map((v, i) => Math.abs(v - b[i])));
    })
    .toBeLessThan(0.02);
  await page.getByLabel("Representação do comparador").selectOption("cutaway");
  await page
    .getByRole("button", { name: "Cobre × Magnésio", exact: false })
    .click();
  await expect(page.locator(".comparison-activity")).toContainText(
    "ABCABC e ABAB",
  );
  await page.locator(".comparison-viewers").scrollIntoViewIfNeeded();
  await page.screenshot({
    path: info.outputPath("comparison-cu-mg.png"),
    fullPage: true,
  });
  await expect(page.locator(".viewer-fallback")).toHaveCount(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page
    .getByRole("button", { name: "Abrir laboratório", exact: false })
    .nth(1)
    .click();
  await expect(page.locator("#material")).toHaveValue("magnesium");
  await page.goBack();
  await expect(page.locator("#compare-material-1")).toHaveValue("magnesium");
  expect(errors).toEqual([]);
});
