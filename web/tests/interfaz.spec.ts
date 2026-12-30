import { expect, test as base, type Page } from "@playwright/test";

/** Toda prueba falla si la página lanza un error o escribe uno en la consola. */
const test = base.extend<{ sinErrores: void }>({
  sinErrores: [
    async ({ page }, use) => {
      const errores: string[] = [];
      page.on("pageerror", (e) => errores.push(e.message));
      page.on("console", (m) => m.type() === "error" && errores.push(m.text()));
      await use();
      expect(errores).toEqual([]);
    },
    { auto: true },
  ],
});

const filas = (p: Page) => p.locator(".fila");
const etiqueta = (p: Page) => p.locator(".etiqueta");
const buscar = (p: Page) => p.getByLabel("Buscar");
const cola = (p: Page, nombre: string) => p.getByRole("navigation").getByRole("link", { name: new RegExp(`^${nombre}`) });

async function abrir(page: Page, ruta = "/") {
  await page.goto(ruta);
  await expect(page.locator("astro-island:not([ssr])")).toBeAttached();
}

async function reenviar(page: Page, destino: string, motivo: string, usuario: string) {
  await page.getByLabel(destino).check();
  await page.getByLabel("Motivo").fill(motivo);
  await page.getByLabel("Tu nombre").fill(usuario);
  await page.getByRole("button", { name: "Registrar el cambio" }).click();
}

test.describe("colas", () => {
  test("las urgencias van primero y una entrega urgente no queda escondida", async ({ page }) => {
    await abrir(page);
    await expect(filas(page)).toHaveCount(7);
    await expect(filas(page).nth(0)).toContainText("Paciente Demo Uno");
    await expect(filas(page).nth(1)).toContainText("Posible urgencia");
    await expect(filas(page).nth(2)).toContainText("Posible urgencia");
    await expect(filas(page).nth(3)).toContainText("Urgente para la entrega");
    await expect(etiqueta(page)).toContainText("Alerta de urgencia clínica");
  });

  test("busca, filtra y permite quitar los filtros", async ({ page }) => {
    await abrir(page);
    await buscar(page).fill("zzz");
    await expect(filas(page)).toHaveCount(0);
    await page.getByRole("button", { name: "Quitar filtros" }).click();
    await expect(filas(page)).toHaveCount(7);
    await page.getByLabel("Prioridad").selectOption("rutinaria");
    await expect(filas(page)).toHaveCount(1);
    await buscar(page).fill("DEMO-0003");
    await expect(filas(page)).toHaveCount(1);
  });
});

test.describe("revisión y reenvío", () => {
  test("exige destino, motivo y nombre", async ({ page }) => {
    await abrir(page, "/#/revision_humana");
    await page.getByRole("button", { name: "Decidir el destino" }).click();
    await page.getByRole("button", { name: "Registrar el cambio" }).click();
    await expect(page.locator(".error")).toHaveCount(3);
    await expect(page.locator("[name=destino]").first()).toBeFocused();
    await expect(cola(page, "Revisión Humana")).toContainText("3");
  });

  test("cambia el caso de cola y conserva la duda y los motivos de las reglas", async ({ page }) => {
    await abrir(page, "/#/revision_humana");
    await page.getByRole("button", { name: "Decidir el destino" }).click();
    await reenviar(page, "Historia Clínica Electrónica", "Se confirmó la identidad.", "Revisora Demo");

    await expect(etiqueta(page)).toContainText("Historia Clínica Electrónica");
    await expect(etiqueta(page)).toContainText("Revisora Demo");
    await expect(etiqueta(page)).toContainText("sin confirmar");
    await expect(page.locator(".motivo")).toContainText("Se confirmó la identidad.");
    await expect(page.locator(".motivo")).toContainText("sepsis");
    await expect(filas(page)).toHaveCount(2);

    const siguiente = page.getByRole("link", { name: /Abrir el siguiente/ });
    await expect(siguiente).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(etiqueta(page)).toContainText("Paciente Demo Cinco");
    await expect(page.locator(".aviso")).toHaveCount(0);

    await cola(page, "Historia Clínica").click();
    await expect(page.locator(".fila i[data-duda]")).toHaveCount(1);
    await filas(page).first().click();
    await expect(etiqueta(page)).toContainText("Revisora Demo");
    await expect(page.locator(".aviso")).toHaveCount(0);
    await expect(page.locator(".etiqueta[data-imprimir]")).toHaveCount(0);
  });

  test("una cola que queda vacía lo explica", async ({ page }) => {
    await abrir(page, "/#/farmacia");
    await page.getByRole("button", { name: "Reenviar a otra área" }).click();
    await reenviar(page, "Auditoría de Autorizaciones", "x", "NombreLarguísimoSinEspaciosParaProbarElCorteDeLínea");
    await expect(etiqueta(page)).toContainText("Autorizaciones");
    await sinDesborde(page);
    await cola(page, "Farmacia").click();
    await expect(page.getByText("No hay casos en esta cola")).toBeVisible();
  });

  test("resalta la cita elegida y avisa cuando no puede verificarla", async ({ page }) => {
    await abrir(page);
    await page.locator(".citas button").first().click();
    await expect(page.locator("mark[data-activa]")).toHaveCount(1);
    await page.getByText("Camila Demo").first().click();
    await expect(page.locator(".documento img")).toHaveJSProperty("naturalWidth", 520);
    await expect(page.getByText("Sin verificar")).toBeVisible();
  });
});

test.describe("carga", () => {
  test.beforeEach(({ page }) => abrir(page, "/#/subir"));

  test("un informe urgente entra en Urgencias", async ({ page }) => {
    await page.getByText("Informe con una urgencia").click();
    await expect(page.getByText("Destino por decidir")).toBeVisible();
    await expect(etiqueta(page)).toContainText("Paciente Demo Seis");
    await expect(etiqueta(page)).toContainText("Urgencias Médicas");
    await expect(cola(page, "Urgencias")).toContainText("2");
  });

  test("un documento repetido recupera el resultado", async ({ page }) => {
    await page.getByText("Un documento ya subido").click();
    await expect(page.locator(".aviso")).toContainText("sin volver a usar la IA");
    await expect(cola(page, "Todos los casos")).toContainText("7");
  });

  test("una lectura fallida no crea un caso", async ({ page }) => {
    await page.getByText("Una lectura que falla").click();
    await expect(page.getByRole("alert")).toContainText("no entró en ninguna cola");
    await expect(cola(page, "Todos los casos")).toContainText("7");
  });

  const archivos: [string, string | Buffer, RegExp][] = [
    ["programa.exe", "x", /formato no se puede leer/],
    ["vacio.pdf", "", /está vacío/],
    ["disfrazado.pdf", "MZ123456", /no corresponde a un PDF/],
    ["roto.json", "{", /mal formado/],
    ["incompleto.json", '{"documento_id":"1"}', /documento_texto/],
    ["enorme.pdf", Buffer.alloc(11 * 1024 * 1024), /máximo es 10 MB/],
    ["valido.pdf", "%PDF-1.7", /no se envió ni se leyó/],
  ];
  for (const [name, contenido, mensaje] of archivos)
    test(`controla ${name}`, async ({ page }) => {
      await page.locator("input[type=file]").setInputFiles({ name, mimeType: "application/octet-stream", buffer: Buffer.from(contenido) });
      await expect(page.locator(".mensaje")).toContainText(mensaje);
    });
});

async function sinDesborde(page: Page) {
  const cortados = await page.evaluate(() => {
    const dentro = [...document.querySelectorAll<HTMLElement>("nav *, section *, main *")]
      .filter((e) => e.clientWidth && getComputedStyle(e).display !== "inline" && e.scrollWidth > e.clientWidth + 1)
      .map((e) => e.className || e.tagName);
    return document.documentElement.scrollWidth > innerWidth ? ["página", ...dentro] : dentro;
  });
  expect(cortados).toEqual([]);
}

test.describe("tamaños", () => {
  for (const width of [1920, 1440, 1366, 1280, 1100, 1024, 900, 390, 340])
    test(`nada se corta a ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await abrir(page);
      await page.evaluate(() => document.fonts.ready);
      await sinDesborde(page);
      for (const destino of ["urgencias", "revision_humana", "farmacia", "autorizaciones", "historia_clinica"]) {
        await page.evaluate((d) => { location.hash = `#/${d}/x`; }, destino);
        await expect(page.locator(`.etiqueta[data-destino=${destino}]`)).toBeVisible();
        await sinDesborde(page);
      }
      await page.evaluate(() => { location.hash = "#/subir"; });
      await expect(page.locator(".zona")).toBeVisible();
      await sinDesborde(page);
    });

  test("en el teléfono se pasa de la lista al caso y se vuelve", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await abrir(page);
    await filas(page).nth(1).click();
    await expect(page.locator(".lista")).toBeHidden();
    await expect(page.getByRole("button", { name: "Decidir el destino" })).toBeInViewport();
    await page.locator(".volver").click();
    await expect(page.locator(".lista")).toBeVisible();
  });
});
