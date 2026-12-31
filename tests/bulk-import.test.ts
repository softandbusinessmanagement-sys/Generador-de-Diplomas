import assert from "node:assert/strict";
import test from "node:test";
import * as XLSX from "xlsx";
import { getBulkMaxRows, validateBulkRows } from "../lib/excel-import";
import { POST as bulkPost } from "../app/api/diplomas/masivo/route";

function row(overrides: Record<string, unknown> = {}) {
  return {
    dni: "12345678",
    nombres: "Ana María",
    apellido_paterno: "Pérez",
    apellido_materno: "Gómez",
    tipo_diploma: "CERTIFICADO",
    titulo_o_logro: "Certificado de prueba",
    tema: "Taller de Pruebas",
    fecha_emision: "2026-12-01",
    ...overrides
  };
}

test("valida filas, detecta errores y duplicados en carga masiva", () => {
  const results = validateBulkRows([
    row(),
    row({ dni: "123" }),
    { ...row(), fecha_emision: "2026-02-30" },
    row()
  ]);

  assert.equal(results.length, 4);
  assert.deepEqual(results.map((item) => item.rowNumber), [2, 3, 4, 5]);
  assert.equal(results[0].valid, true);
  assert.equal(results[1].valid, false);
  assert.match(results[1].errors.join(" "), /dni/);
  assert.equal(results[2].valid, false);
  assert.match(results[2].errors.join(" "), /fecha/);
  assert.equal(results[3].valid, false);
  assert.match(results[3].errors.join(" "), /duplicado.*fila 2/i);
});

test("limite de filas configurable por variable de entorno", () => {
  const previous = process.env.BULK_MAX_ROWS;
  process.env.BULK_MAX_ROWS = "50";
  assert.equal(getBulkMaxRows(), 50);
  process.env.BULK_MAX_ROWS = "99999";
  assert.equal(getBulkMaxRows(), 2000);
  delete process.env.BULK_MAX_ROWS;
  assert.equal(getBulkMaxRows(), 300);
  if (previous !== undefined) process.env.BULK_MAX_ROWS = previous;
});

test("endpoint de carga masiva en modo preview devuelve resumen y filas", async () => {
  const workbook = XLSX.utils.book_new();
  const sheet = XLSX.utils.aoa_to_sheet([
    ["DNI (*)", "Nombres (*)", "Apellido Paterno (*)", "Tipo de Diploma (*)", "Título o Logro (*)", "Fecha de Emisión (*)"],
    ["12345678", "Ana María", "Pérez", "CERTIFICADO", "Certificado de prueba", "2026-12-01"],
    ["123", "Fila Inválida", "Sin DNI", "CERTIFICADO", "No debe registrarse", "2026-12-01"]
  ]);
  XLSX.utils.book_append_sheet(workbook, sheet, "DATOS");
  const buffer = XLSX.write(workbook, { bookType: "xlsx", type: "buffer" });
  const file = new File([buffer], "prueba.xlsx", {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  });
  const formData = new FormData();
  formData.append("file", file);

  const response = await bulkPost(
    new Request("http://localhost/api/diplomas/masivo?mode=preview", {
      method: "POST",
      body: formData
    })
  );
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.equal(payload.mode, "preview");
  assert.equal(payload.totalRows, 2);
  assert.equal(payload.validRows, 1);
  assert.equal(payload.invalidRows, 1);
  assert.equal(payload.rows[0].values.nombres, "Ana María");
  assert.equal(payload.rows[1].valid, false);
  assert.ok(payload.warnings.some((warning: string) => warning.startsWith("Fila 3:")));
});
