import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import * as XLSX from "xlsx";
import {
  canonicalHeader,
  normalizeBulkDate,
  normalizeBulkRow,
  readBulkWorkbook
} from "../lib/excel-import";
import { diplomaCreateSchema } from "../lib/validation";

test("canonicaliza encabezados legibles y con tildes", () => {
  assert.equal(canonicalHeader("DNI (*)"), "dni");
  assert.equal(canonicalHeader("Apellido Paterno (*)"), "apellido_paterno");
  assert.equal(canonicalHeader("Título o Logro (*)"), "titulo_o_logro");
  assert.equal(canonicalHeader("Correo Electrónico"), "correo_electronico");
  assert.equal(canonicalHeader("Rol/Participación"), "rol_participacion");
  assert.equal(canonicalHeader("Tema/Evento"), "tema_evento");
});

test("la plantilla Excel descargable se importa y valida", () => {
  const templatePath = path.join(process.cwd(), "public/templates/plantilla-diplomas.xlsx");
  const bytes = fs.readFileSync(templatePath);
  const rows = readBulkWorkbook(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  assert.ok(rows && rows.length >= 1);
  const normalized = normalizeBulkRow(rows[0]);
  assert.equal(normalized.dni, "12345678");
  assert.equal(normalized.nombres, "Juan Carlos");
  assert.equal(normalized.apellidoPaterno, "García");
  assert.equal(normalized.tipoDiploma, "CERTIFICADO");
  assert.equal(normalized.tituloLogro, "Certificado de Participación en Congreso de Tecnología");
  assert.equal(normalized.fechaEmision, "2026-10-21");
  assert.equal(normalized.fechaEvento, "2026-10-20");
  assert.equal(normalized.tema, "Inteligencia Artificial y Big Data");
  assert.equal(normalized.rol, "Ponente");
  const parsed = diplomaCreateSchema.safeParse(normalized);
  assert.equal(parsed.success, true, JSON.stringify(parsed.error?.issues));
});

test("acepta encabezados canónicos, DNI numérico y fechas de Excel", () => {
  const serialDate = XLSX.SSF.parse_date_code(46331); // 2026-11-05
  assert.ok(serialDate);
  assert.equal(normalizeBulkDate(46331), "2026-11-05");
  assert.equal(normalizeBulkDate("05/11/2026"), "2026-11-05");
  assert.equal(normalizeBulkDate("2026-02-30"), "2026-02-30");

  const row = normalizeBulkRow({
    dni: 1234567,
    nombres: "Ana",
    apellido_paterno: "Pérez",
    tipo_diploma: "DIPLOMA",
    titulo_o_logro: "Diploma de grado",
    fecha_emision: 46331,
    tema: "Gestión de proyectos"
  });
  assert.equal(row.dni, "01234567");
  assert.equal(row.fechaEmision, "2026-11-05");
  assert.equal(diplomaCreateSchema.safeParse(row).success, true);
  assert.equal(diplomaCreateSchema.safeParse({ ...row, fechaEmision: "2026-02-30" }).success, false);
});

test("normaliza filas con encabezados alternativos", () => {
  const row = normalizeBulkRow({
    "Tipo de Diploma (*)": "CERTIFICADO",
    "DNI (*)": "71313004",
    "Nombres (*)": "Joseph Eduardo",
    "Apellido Paterno (*)": "Huatuco",
    "Apellido Materno": "Buendía",
    "Título o Logro (*)": "Certificado de participación",
    "Fecha de Emisión (*)": "2026-06-11",
    "Rol/Participación": "Participante",
    "Tema/Evento": "Congreso de Tecnología"
  });
  assert.equal(row.dni, "71313004");
  assert.equal(row.apellidoMaterno, "Buendía");
  assert.equal(row.fechaEmision, "2026-06-11");
  assert.equal(row.tema, "Congreso de Tecnología");
  assert.equal(diplomaCreateSchema.safeParse(row).success, true);
});
