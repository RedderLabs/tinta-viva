import assert from "node:assert/strict";
import { test } from "node:test";
import { mergeRemote } from "../public/calendario/data.js";

const note = (id, updatedAt, extra = {}) => ({ id, day: "2027-01-15", text: id, updatedAt, ...extra });

test("gana la más reciente: solo se guarda lo que es más nuevo que lo de aquí", () => {
  const local = [
    { id: "a", updated_at: 100, dirty: 0 },
    { id: "b", updated_at: 300, dirty: 0 },
  ];
  const { apply, skipped } = mergeRemote([note("a", 200), note("b", 200), note("c", 50)], local);
  assert.deepEqual(apply.map((e) => e.id), ["a", "c"]); // b es más vieja que la de aquí; c es nueva
  assert.equal(skipped, false);
});

test("un cambio hecho sin conexión no se pisa con lo del servidor", () => {
  const { apply, skipped } = mergeRemote([note("a", 500)], [{ id: "a", updated_at: 400, dirty: 1 }]);
  assert.deepEqual(apply, []);
  assert.equal(skipped, true); // se vuelve a mirar en la siguiente sincronización
});

test("los borrados de otro dispositivo también llegan", () => {
  const { apply } = mergeRemote([note("a", 900, { deleted: true, text: null })], [{ id: "a", updated_at: 100, dirty: 0 }]);
  assert.equal(apply.length, 1);
  assert.equal(apply[0].deleted, true);
});

test("dos dispositivos: el que edita después gana en los dos", () => {
  // A edita en t=10 y B en t=20. A recibe la de B; B no recibe la de A.
  const deA = note("x", 10, { text: "de A" }),
    deB = note("x", 20, { text: "de B" });
  assert.deepEqual(mergeRemote([deB], [{ id: "x", updated_at: 10, dirty: 0 }]).apply, [deB]);
  assert.deepEqual(mergeRemote([deA], [{ id: "x", updated_at: 20, dirty: 0 }]).apply, []);
});
