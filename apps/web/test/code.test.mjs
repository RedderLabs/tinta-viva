import assert from "node:assert/strict";
import { test } from "node:test";
import { formatCode } from "../public/calendario/data.js";

test("pone el prefijo TV y los guiones mientras se escribe", () => {
  assert.equal(formatCode("a"), "TV-A");
  assert.equal(formatCode("abcd"), "TV-ABCD");
  assert.equal(formatCode("abcde"), "TV-ABCD-E");
  assert.equal(formatCode("abcdefghjkmn"), "TV-ABCD-EFGH-JKMN");
});

test("acepta el prefijo escrito a mano, minúsculas, espacios y guiones", () => {
  assert.equal(formatCode("t"), "T");
  assert.equal(formatCode("tv"), "TV");
  assert.equal(formatCode("tva"), "TV-A");
  assert.equal(formatCode("tv abcd efgh jkmn"), "TV-ABCD-EFGH-JKMN");
  assert.equal(formatCode("TV-ABCD-EFGH-JKMN"), "TV-ABCD-EFGH-JKMN");
});

test("no pasa de 12 caracteres y borrar no se atasca", () => {
  assert.equal(formatCode("abcdefghjkmnpq"), "TV-ABCD-EFGH-JKMN");
  assert.equal(formatCode("TV-"), "TV"); // al borrar la última letra
  assert.equal(formatCode(""), "");
});
