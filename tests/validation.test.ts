import assert from "node:assert/strict";
import test from "node:test";
import {
  diplomaCreateSchema,
  diplomaUpdateSchema,
  normalizeDiplomaInput,
  verifyInputSchema
} from "../lib/validation";

const validPayload = {
  dni: " 12345678 ",
  nombres: " Juan Carlos ",
  apellidoPaterno: " García ",
  apellidoMaterno: "",
  tipoDiploma: "CERTIFICADO",
  tituloLogro: "Certificado de participación",
  fechaEmision: "2026-10-21",
  fechaEvento: ""
};

test("acepta un diploma válido y normaliza campos vacíos", () => {
  const parsed = diplomaCreateSchema.safeParse(validPayload);
  assert.equal(parsed.success, true);
  if (!parsed.success) return;
  assert.equal(parsed.data.dni, "12345678");
  assert.equal(parsed.data.nombres, "Juan Carlos");
  assert.equal(parsed.data.apellidoMaterno, undefined);
  assert.equal(parsed.data.fechaEvento, undefined);
});

test("rechaza DNI inválido y fechas inexistentes", () => {
  assert.equal(diplomaCreateSchema.safeParse({ ...validPayload, dni: "1234" }).success, false);
  assert.equal(
    diplomaCreateSchema.safeParse({ ...validPayload, fechaEmision: "2026-02-30" }).success,
    false
  );
  assert.equal(
    diplomaCreateSchema.safeParse({ ...validPayload, fechaEvento: "2026-13-01" }).success,
    false
  );
  assert.equal(
    diplomaCreateSchema.safeParse({ ...validPayload, fechaEmision: "21/10/2026" }).success,
    false
  );
});

test("normaliza entrada y valida actualizaciones parciales", () => {
  const normalized = normalizeDiplomaInput({ ...validPayload, dni: 12345678 });
  assert.equal(normalized.dni, "12345678");
  const update = diplomaUpdateSchema.safeParse({ observaciones: "Texto interno" });
  assert.equal(update.success, true);
  assert.equal(diplomaUpdateSchema.safeParse({}).success, false);
  assert.equal(verifyInputSchema.safeParse({ query: "12345678" }).success, true);
  assert.equal(verifyInputSchema.safeParse({ query: "123" }).success, false);
});
