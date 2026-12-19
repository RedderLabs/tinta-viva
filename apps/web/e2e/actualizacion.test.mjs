// Actualización del calendario en un navegador real (Chromium): qué ve una persona cuando
// se publica una versión nueva. `pnpm test:e2e`
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { chromium } from "playwright-core";
import { startServer } from "./server.mjs";

let browser;
before(async () => (browser = await chromium.launch()));
after(() => browser?.close());

/** Un navegador limpio con el calendario en `version`, instalado y listo. */
async function open(t, version, { tour = false } = {}) {
  const site = await startServer(version);
  const context = await browser.newContext({ locale: "es-ES" });
  t.after(async () => {
    await context.close();
    await site.close();
  });
  if (!tour) await context.addInitScript(() => localStorage.setItem("tinta-viva-tour-v1", "1"));
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  page.loads = 0;
  page.on("load", () => page.loads++);
  await page.goto(site.url);
  await installed(page, version);
  return { site, page };
}

/** Espera a que la caché de `version` sea la única y su service worker controle la página. */
async function installed(page, version) {
  const limit = Date.now() + 20_000;
  // Sondeo propio: waitForFunction no espera a las promesas.
  for (;;) {
    const state = await page
      .evaluate(async () => {
        const reg = await navigator.serviceWorker.getRegistration("/calendario");
        return {
          controller: navigator.serviceWorker.controller?.state,
          pending: !!(reg?.installing || reg?.waiting),
          caches: await caches.keys(),
        };
      })
      .catch((err) => ({ error: err.message })); // la página se está recargando
    if (
      state.controller === "activated" &&
      !state.pending &&
      state.caches.join() === `tinta-viva-calendario-${version}`
    )
      return;
    if (Date.now() > limit)
      throw new Error(`La versión ${version} no se instaló: ${JSON.stringify(state)}`);
    await page.waitForTimeout(50);
  }
}

/** Espera a que la página y su código sean de `version`. */
const shows = (page, version) =>
  page.waitForFunction(
    (v) =>
      document.documentElement.dataset.html === v && document.documentElement.dataset.code === v,
    version,
  );

const versions = (page) => page.evaluate(() => ({ ...document.documentElement.dataset }));

/** Volver a la app: es cuando el calendario comprueba si hay una versión nueva. */
const comeBack = (page) =>
  page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));

/** Margen para detectar una recarga o un aviso que no deberían ocurrir. */
const settle = (page) => page.waitForTimeout(700);

const notice = (page) => page.locator(".update-notice");

test("primera instalación: ni recarga ni aviso", async (t) => {
  const { page } = await open(t, "A", { tour: true });
  await shows(page, "A");
  await page.locator(".tour").waitFor();
  await settle(page);
  assert.equal(page.loads, 1);
  assert.equal(await notice(page).count(), 0);
});

test("versión nueva sin haber tocado nada: se recarga sola, una vez", async (t) => {
  const { site, page } = await open(t, "A");
  site.publish("B");
  await comeBack(page);
  await shows(page, "B");
  await installed(page, "B");
  await settle(page);
  assert.equal(page.loads, 2);
  assert.equal(await notice(page).count(), 0);
});

test("con una nota a medias: avisa, no la pierde y «Actualizar» recarga", async (t) => {
  const { site, page } = await open(t, "A");
  await page.locator("#dates [data-day]").nth(14).click();
  await page.locator("#entry-text").fill("Cita con el médico");
  site.publish("B");
  await comeBack(page);
  await notice(page).waitFor();
  await settle(page);
  assert.equal(page.loads, 1);
  assert.equal(await page.locator("#entry-text").inputValue(), "Cita con el médico");

  await page.locator("#entry-save").click();
  await page.locator("#dia-entries").getByText("Cita con el médico").waitFor();
  await page.locator(".fiesta-close button").click();
  await notice(page).getByRole("button", { name: "Actualizar" }).click();
  await shows(page, "B");
  await page.locator("#dates [data-day]").nth(14).click();
  await page.locator("#dia-entries").getByText("Cita con el médico").waitFor();
});

test("con el tour abierto: avisa en vez de cortarlo", async (t) => {
  const { site, page } = await open(t, "A", { tour: true });
  await page.locator(".tour").waitFor();
  site.publish("B");
  await comeBack(page);
  await notice(page).waitFor();
  await settle(page);
  assert.equal(page.loads, 1);
  assert.equal(await page.locator(".tour").count(), 1);
});

test("recarga normal tras publicar: página y código nuevos a la primera", async (t) => {
  const { site, page } = await open(t, "A");
  site.publish("B");
  // Se mira en la primera carga, antes de que el service worker nuevo pueda recargar.
  await page.addInitScript(() => {
    addEventListener("DOMContentLoaded", () => {
      if (!sessionStorage.first)
        sessionStorage.first = JSON.stringify({ ...document.documentElement.dataset });
    });
  });
  await page.reload();
  const first = await page.waitForFunction(() => sessionStorage.first).then((h) => h.jsonValue());
  const { html, code } = JSON.parse(first);
  assert.deepEqual({ html, code }, { html: "B", code: "B" });
  await installed(page, "B");
  await shows(page, "B");
});

test("sin conexión: abre la última versión instalada, en todas las páginas", async (t) => {
  const { site, page } = await open(t, "A");
  site.disconnect();
  await page.reload();
  await shows(page, "A");
  await page.locator("#dates [data-day]").first().waitFor();
  for (const name of ["agenda", "ajustes", "cuenta", "privacidad"]) {
    const res = await page.goto(`${site.url}/${name}`);
    assert.equal(res.status(), 200, name);
    assert.equal(res.fromServiceWorker(), true, name);
  }
});

test("desde v27 (sin recarga automática): la segunda visita ya es toda nueva", async (t) => {
  const { site, page } = await open(t, "v27");
  site.publish("B");
  // v27 sirve el código de su caché: en esta visita solo se instala la versión nueva.
  await page.reload();
  await installed(page, "B");
  await page.reload();
  await shows(page, "B");
  assert.equal(await notice(page).count(), 0);
  const { html, code } = await versions(page);
  assert.deepEqual({ html, code }, { html: "B", code: "B" });
});
