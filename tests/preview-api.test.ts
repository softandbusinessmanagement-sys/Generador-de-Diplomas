import assert from "node:assert/strict";
import test from "node:test";
import { POST as previewPost } from "../app/api/diplomas/preview/route";
import { POST as previewDocxPost } from "../app/api/diplomas/preview/docx/route";
import PizZip from "pizzip";
import { POST as bulkPost } from "../app/api/diplomas/masivo/route";
import * as XLSX from "xlsx";

const previousEnv = {
  url: process.env.NEXT_PUBLIC_SUPABASE_URL,
  anon: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  service: process.env.SUPABASE_SERVICE_ROLE_KEY
};

process.env.NEXT_PUBLIC_SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "http://localhost:54321";
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "test-anon";
process.env.SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "test-service";

test.after(() => {
  if (previousEnv.url === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  else process.env.NEXT_PUBLIC_SUPABASE_URL = previousEnv.url;
  if (previousEnv.anon === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  else process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = previousEnv.anon;
  if (previousEnv.service === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  else process.env.SUPABASE_SERVICE_ROLE_KEY = previousEnv.service;
});

test("POST /api/diplomas/preview devuelve un PDF válido sin guardar datos", async () => {
  const response = await previewPost(
    new Request("http://localhost/api/diplomas/preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        dni: "71313004",
        nombres: "Joseph Eduardo",
        apellidoPaterno: "Huatuco",
        apellidoMaterno: "Buendía",
        tipoDiploma: "CERTIFICADO",
        rol: "Participante",
        tituloLogro: "Certificado de participación",
        tema: "Congreso de Tecnología",
        facultad: "Ingeniería",
        escuelaProfesional: "Ingeniería de Sistemas",
        fechaEmision: "2026-11-15",
        fechaEvento: "2026-11-10"
      })
    })
  );
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "application/pdf");
  const buffer = Buffer.from(await response.arrayBuffer());
  assert.equal(buffer.subarray(0, 5).toString(), "%PDF-");
  assert.ok(buffer.length > 1000);
});

test("POST /api/diplomas/preview rechaza datos inválidos", async () => {
  const response = await previewPost(
    new Request("http://localhost/api/diplomas/preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dni: "123", nombres: "Ana" })
    })
  );
  assert.equal(response.status, 422);
});

test("modo preview rechaza archivos por encima del límite de filas", async () => {
  const previous = process.env.BULK_MAX_ROWS;
  process.env.BULK_MAX_ROWS = "1";
  try {
    const workbook = XLSX.utils.book_new();
    const sheet = XLSX.utils.aoa_to_sheet([
      ["DNI", "Nombres", "Apellido Paterno", "Tipo de Diploma", "Título o Logro", "Fecha de Emisión"],
      ["12345678", "Ana", "Pérez", "CERTIFICADO", "Prueba 1", "2026-12-01"],
      ["87654321", "Luis", "Gómez", "CERTIFICADO", "Prueba 2", "2026-12-01"]
    ]);
    XLSX.utils.book_append_sheet(workbook, sheet, "DATOS");
    const buffer = XLSX.write(workbook, { bookType: "xlsx", type: "buffer" });
    const formData = new FormData();
    formData.append("file", new File([buffer], "limite.xlsx"));
    const response = await bulkPost(
      new Request("http://localhost/api/diplomas/masivo?mode=preview", {
        method: "POST",
        body: formData
      })
    );
    assert.equal(response.status, 400);
    const payload = await response.json();
    assert.match(payload.error, /máximo permitido es 1/);
  } finally {
    if (previous === undefined) delete process.env.BULK_MAX_ROWS;
    else process.env.BULK_MAX_ROWS = previous;
  }
});

test("POST /api/diplomas/preview/docx usa la plantilla institucional y completa valores de ejemplo", async () => {
  const response = await previewDocxPost(
    new Request("http://localhost/api/diplomas/preview/docx", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tipoDiploma: "CERTIFICADO",
        nombres: "Joseph Eduardo",
        apellidoPaterno: "Huatuco",
        apellidoMaterno: "Buendía",
        rol: "Participante",
        tema: "Congreso de Tecnología",
        facultad: "Ingeniería",
        escuelaProfesional: "Ingeniería de Sistemas",
        fechaEmision: "2026-11-15"
      })
    })
  );
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") || "", /wordprocessingml/);
  const buffer = Buffer.from(await response.arrayBuffer());
  const xml = new PizZip(buffer).file("word/document.xml")!.asText();
  const text = xml.replace(/<[^>]+>/g, "");
  assert.ok(text.includes("Joseph Eduardo"));
  assert.ok(text.includes("Huatuco"));
  assert.ok(text.includes("Congreso de Tecnología"));
  assert.ok(text.includes("VISTA-PREVIA"));
  assert.equal(/\[[^\]]+\]/.test(text), false);
});

test("POST /api/diplomas/preview/docx funciona con formulario parcialmente vacío", async () => {
  const response = await previewDocxPost(
    new Request("http://localhost/api/diplomas/preview/docx", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nombres: "Ana" })
    })
  );
  assert.equal(response.status, 200);
  const buffer = Buffer.from(await response.arrayBuffer());
  const text = new PizZip(buffer).file("word/document.xml")!.asText().replace(/<[^>]+>/g, "");
  assert.ok(text.includes("Ana"));
  assert.ok(text.includes("Apellido paterno"));
  assert.ok(text.includes("VISTA-PREVIA"));
});
