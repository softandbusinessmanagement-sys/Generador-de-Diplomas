import assert from "node:assert/strict";
import test from "node:test";
import PizZip from "pizzip";
import { PDFDocument } from "pdf-lib";
import { buildDocxFromTemplate, buildTemplateData } from "../lib/docx-template";
import { buildDiplomaPdf } from "../lib/pdf-diploma";
import { buildDiplomaCode, buildVerificationCode } from "../lib/diploma-code";

const payload = {
  nombres: "Joseph Eduardo",
  apellidoPaterno: "Huatuco",
  apellidoMaterno: "Buendía",
  facultad: "Ingeniería",
  escuelaProfesional: "Ingeniería de Sistemas",
  tituloLogro: "Certificado de participación",
  tema: "Congreso de Tecnología",
  fechaEvento: "2026-11-10",
  fechaEmision: "2026-11-15",
  tipoDiploma: "CERTIFICADO",
  rol: "Participante",
  codigoDiploma: "UC-2026-ABC123"
};

test("genera códigos con el formato esperado", () => {
  assert.match(buildDiplomaCode(), /^UC-\d{4}-[A-F0-9]{6}$/);
  assert.match(buildVerificationCode(), /^[a-f0-9]{48}$/);
});

test("arma los datos de plantilla priorizando tema y fechas en español", () => {
  const data = buildTemplateData(payload);
  assert.equal(data.Tema, "Congreso de Tecnología");
  assert.equal(data["Fecha de emisión"], "15 de noviembre de 2026");
  assert.equal(data["Fecha de evento"], "10 de noviembre de 2026");
  assert.equal(data["Codigo Diploma"], "UC-2026-ABC123");
  assert.equal(buildTemplateData({ ...payload, tema: null }).Tema, payload.tituloLogro);
});

test("renderiza la plantilla DOCX sin marcadores pendientes", async () => {
  const data = buildTemplateData(payload);
  const bytes = await buildDocxFromTemplate(data);
  assert.ok(bytes.length > 10_000);

  const zip = new PizZip(Buffer.from(bytes));
  const xml = zip.file("word/document.xml")?.asText() ?? "";
  const text = xml.replace(/<[^>]+>/g, "");
  assert.ok(text.includes("Joseph Eduardo"));
  assert.ok(text.includes("Huatuco"));
  assert.ok(text.includes("UC-2026-ABC123"));
  assert.ok(text.includes("Congreso de Tecnología"));
  assert.equal(/\[[^\]]+\]/.test(text), false, "quedaron marcadores sin reemplazar");
});

test("genera un PDF válido con el QR incrustado", async () => {
  const bytes = await buildDiplomaPdf({
    codigoDiploma: "UC-2026-ABC123",
    codigoVerificacion: "a".repeat(48),
    verificationUrl: "http://localhost:3000/verificar?token=" + "a".repeat(48),
    nombres: payload.nombres,
    apellidoPaterno: payload.apellidoPaterno,
    apellidoMaterno: payload.apellidoMaterno,
    facultad: payload.facultad,
    escuelaProfesional: payload.escuelaProfesional,
    tituloLogro: "Congreso de Tecnología",
    fechaEvento: payload.fechaEvento,
    fechaEmision: payload.fechaEmision,
    institucionEmisora: "Universidad Continental"
  });
  assert.ok(Buffer.from(bytes).subarray(0, 5).toString() === "%PDF-");
  const pdf = await PDFDocument.load(bytes);
  assert.equal(pdf.getPageCount(), 1);
  assert.ok(bytes.length > 1_000);
  assert.ok(pdf.getPageCount() > 0);
});
