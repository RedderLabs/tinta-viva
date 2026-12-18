import assert from "node:assert/strict";
import { test } from "node:test";
import { deviceName, normalizeCode, parseMonth, parseStamp, sameOrigin } from "../lib/session.js";

const req = (headers) => ({ headers: new Headers(headers) });

test("normalizeCode acepta el código con o sin guiones, espacios o minúsculas", () => {
  assert.equal(normalizeCode("TV-ABCD-EFGH-JKMN"), "TV-ABCD-EFGH-JKMN");
  assert.equal(normalizeCode("tv abcd efgh jkmn"), "TV-ABCD-EFGH-JKMN");
  assert.equal(normalizeCode("abcdefghjkmn"), "TV-ABCD-EFGH-JKMN");
});

test("normalizeCode rechaza longitudes y letras que no usa el código", () => {
  assert.equal(normalizeCode("TV-ABCD-EFGH"), null);
  assert.equal(normalizeCode("TV-ABCD-EFGH-JKM0"), null); // 0 no existe en el alfabeto
  assert.equal(normalizeCode("TV-ABCD-EFGH-JKMI"), null); // I tampoco
  assert.equal(normalizeCode("borrado-1234"), null); // valor de una cuenta borrada
  assert.equal(normalizeCode(undefined), null);
});

test("deviceName resume el navegador y el sistema", () => {
  const android =
    "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36";
  const iphone =
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
  const edge =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36 Edg/130.0";
  assert.equal(deviceName(req({ "user-agent": android })), "Chrome en Android");
  assert.equal(deviceName(req({ "user-agent": iphone })), "Safari en iPhone");
  assert.equal(deviceName(req({ "user-agent": edge })), "Edge en Windows");
  assert.equal(deviceName(req({})), "Dispositivo");
});

test("parseStamp nunca devuelve una fecha futura", () => {
  const now = Date.now();
  assert.ok(parseStamp(now + 1e9) <= Date.now());
  assert.equal(parseStamp(1700000000000), 1700000000000);
  assert.ok(parseStamp("no") >= now); // no válida: ahora
  assert.ok(parseStamp(-5) >= now);
});

test("parseMonth solo admite 1–12", () => {
  assert.equal(parseMonth("1"), 1);
  assert.equal(parseMonth(12), 12);
  assert.equal(parseMonth(0), null);
  assert.equal(parseMonth("13"), null);
  assert.equal(parseMonth("2.5"), null);
});

test("sameOrigin compara el host aunque el proxy cambie https por http", () => {
  assert.equal(
    sameOrigin(req({ origin: "https://calendario.example", host: "calendario.example" })),
    true,
  );
  assert.equal(
    sameOrigin(req({ origin: "https://otra.example", host: "calendario.example" })),
    false,
  );
  assert.equal(
    sameOrigin(
      req({
        origin: "https://calendario.example",
        host: "interno:3000",
        "x-forwarded-host": "calendario.example",
      }),
    ),
    true,
  );
  // Sin Origin: vale salvo que el navegador diga que viene de otro sitio.
  assert.equal(sameOrigin(req({ "sec-fetch-site": "same-origin" })), true);
  assert.equal(sameOrigin(req({ "sec-fetch-site": "cross-site" })), false);
  assert.equal(sameOrigin(req({ origin: "no es una url", host: "x" })), false);
});
