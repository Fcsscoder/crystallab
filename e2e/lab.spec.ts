import { expect, test } from "@playwright/test";
test("esferas cortadas exibem tampas, permitem seleção e alternam com o modelo completo", async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/#lab/copper");
  await page.locator("#model").selectOption("cutaway");
  await expect(page.locator(".scene-legend")).toContainText(
    "Corte sólido na célula",
  );
  await expect(page.locator(".scene-legend")).toContainText(
    "4 átomos efetivos",
  );
  await expect(page.locator(".viewer-fallback")).toHaveCount(0);
  await page.getByRole("button", { name: "Ortográfica", exact: true }).click();
  const canvas = page.locator(".viewer-area canvas");
  await expect(canvas).toBeVisible();
  await canvas.scrollIntoViewIfNeeded();
  await page.screenshot({
    path: testInfo.outputPath("cutaway-copper.png"),
    fullPage: true,
  });
  await page.getByRole("button", { name: "Frontal", exact: true }).click();
  await canvas.click();
  await expect(page.locator(".selection-card")).toContainText("Cu");
  await expect(page.locator(".selection-card")).toContainText("Cartesianas");
  await page.locator("#material").selectOption("magnesium");
  await expect(page.locator("#model")).toHaveValue("cutaway");
  await expect(page.locator(".scene-legend")).toContainText(
    "2 átomos efetivos",
  );
  await page.getByRole("button", { name: "Isométrica", exact: true }).click();
  await canvas.scrollIntoViewIfNeeded();
  await page.screenshot({
    path: testInfo.outputPath("cutaway-magnesium.png"),
    fullPage: true,
  });
  await page.getByRole("button", { name: "Rede expandida" }).click();
  await expect(page.locator(".scene-legend")).toContainText(
    "54 átomos efetivos",
  );
  await page.locator("#model").selectOption("ball-stick");
  await expect(page.locator(".scene-legend")).toContainText("esferas visíveis");
  expect(errors).toEqual([]);
});
test("catálogo, filtros, busca e guia funcionam", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(page).toHaveTitle(/CrystalLab/);
  await expect(page.locator(".material-card")).toHaveCount(6);
  await page.getByRole("button", { name: "Metais", exact: true }).click();
  await expect(page.locator(".material-card")).toHaveCount(3);
  await page.getByRole("button", { name: "Todos os materiais" }).click();
  await page.getByRole("textbox", { name: "Buscar materiais" }).fill("quartzo");
  await expect(page.locator(".material-card")).toHaveCount(1);
  await page
    .getByRole("textbox", { name: "Buscar materiais" })
    .fill("inexistente");
  await expect(page.getByText("Nenhum material encontrado")).toBeVisible();
  await page.getByRole("button", { name: "Limpar filtros" }).click();
  await page.getByRole("button", { name: "Começar pelo guia" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  for (let i = 0; i < 3; i++)
    await page.getByRole("button", { name: "Próximo" }).click();
  await page.getByRole("button", { name: "Explorar o cobre" }).click();
  await expect(page.locator("#material")).toHaveValue("copper");
  await expect(page.locator(".viewer-area canvas")).toBeVisible();
  expect(errors).toEqual([]);
});
test("laboratório altera material, supercélula, projeção e propriedades", async ({
  page,
}) => {
  await page.goto("/#lab/iron");
  await expect(page.locator("#material")).toHaveValue("iron");
  await page.getByRole("button", { name: "Rede expandida" }).click();
  await expect(page.locator(".scene-legend")).toContainText(
    "54 átomos efetivos",
  );
  await page
    .getByRole("spinbutton", { name: "Repetições em a", exact: true })
    .fill("4");
  await expect(page.locator(".scene-legend")).toContainText(
    "72 átomos efetivos",
  );
  await page.getByRole("button", { name: "Ortográfica", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Ortográfica", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.locator("#material").selectOption("quartz");
  await expect(page.locator(".material-identity")).toContainText("Trigonal");
  await page
    .getByRole("button", {
      name: "Entender esta propriedade: Densidade teórica",
      exact: true,
    })
    .click();
  await expect(page.getByRole("dialog")).toContainText("Nₐ");
  await page.getByRole("button", { name: "Fechar janela" }).click();
  await page
    .getByRole("button", { name: "Célula unitária", exact: false })
    .click();
  await expect(page.locator(".scene-legend")).toContainText(
    "9 átomos efetivos",
  );
  await page.getByRole("button", { name: "Recolher controles" }).click();
  await expect(
    page.getByRole("button", { name: "Exibir controles" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Exibir controles" }).click();
  await page.getByRole("button", { name: "Recolher propriedades" }).click();
  await expect(
    page.getByRole("button", { name: "Exibir propriedades" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Exibir propriedades" }).click();
});
test("tema persiste e as rotas permitem voltar", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Ativar tema claro" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.locator(".material-card").filter({ hasText: "Diamante" }).click();
  await expect(page).toHaveURL(/#lab\/diamond/);
  await page
    .getByRole("navigation", { name: "Navegação principal" })
    .getByRole("button", { name: "Materiais", exact: true })
    .click();
  await expect(page.locator(".material-card")).toHaveCount(6);
});
test("seleção real de instância e captura PNG", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/#lab/copper");
  await page.getByRole("button", { name: "Frontal", exact: true }).click();
  const canvas = page.locator(".viewer-area canvas");
  await expect(canvas).toBeVisible();
  const bounds = await canvas.boundingBox();
  if (!bounds) throw new Error("Canvas não disponível");
  await canvas.click({
    position: { x: bounds.width / 2, y: bounds.height / 2 },
  });
  await expect(page.locator(".selection-card")).toContainText("Cu");
  await expect(page.locator(".selection-card")).toContainText("Cartesianas");
  await page
    .getByRole("button", { name: "Restaurar câmera", exact: true })
    .click();
  const downloadPromise = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Capturar imagem PNG", exact: true })
    .click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("crystallab-copper.png");
  expect(await download.failure()).toBeNull();
  expect(errors).toEqual([]);
});
test("verificação visual e ausência de overflow", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  await expect(page.locator(".hero-canvas canvas")).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath("catalog.png"),
    fullPage: true,
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.goto("/#lab/copper");
  await expect(page.locator(".viewer-area canvas")).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath("laboratory.png"),
    fullPage: true,
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
