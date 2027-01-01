import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import * as XLSX from "xlsx";
import {
  canonicalHeader,
  normalizeBulkDate,
  normalizeBulkRow,
  readBulkWorkbook,
  validateBulkRows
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

test("la plantilla UC de 11 columnas se importa sin DNI y conserva Código Diploma", () => {
  const templatePath = path.join(process.cwd(), "tests/fixtures/plantilla-diplomas-uc.xlsx");
  const bytes = fs.readFileSync(templatePath);
  const rows = readBulkWorkbook(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  assert.ok(rows);
  assert.equal(rows.length, 13);

  const validated = validateBulkRows(rows);
  assert.equal(validated.length, 13);
  const first = validated[0];
  assert.equal(first.rowNumber, 2);
  assert.equal(first.valid, true);
  assert.equal(first.values.dni, "");
  assert.equal(first.values.codigoDiploma, "UC-2024-001");
  assert.equal(first.values.tipoDiploma, "CERTIFICADO");
  assert.equal(first.values.nombres, "Juan Carlos");
  assert.equal(first.values.apellidoPaterno, "García");
  assert.equal(first.values.apellidoMaterno, "López");
  assert.equal(first.values.rol, "Participante");
  assert.equal(first.values.tema, "Taller de Innovación Educativa");
  assert.equal(first.values.tituloLogro, "Taller de Innovación Educativa");
  assert.equal(first.values.escuelaProfesional, "Ingeniería de Sistemas");
  assert.equal(first.values.facultad, "Ingeniería");
  assert.equal(first.values.fechaEmision, "2024-11-15");
  assert.equal(first.values.fechaEvento, "2024-11-10");

  // Las dos últimas filas tienen fechas inexistentes (2024-11-32 y 2024-11-34).
  const invalid = validated.filter((item) => !item.valid);
  assert.equal(invalid.length, 2);
  assert.deepEqual(invalid.map((item) => item.rowNumber), [13, 14]);
  assert.match(invalid[0].errors.join(" "), /fecha/i);

  // La fila 5 tiene fecha de evento posterior a la emisión: es válida con advertencia.
  assert.ok(validated[3].valid);
  assert.match(validated[3].warnings.join(" "), /posterior a la fecha de emisión/i);

  const second = validated[1];
  assert.equal(second.values.tipoDiploma, "DIPLOMA");
  assert.equal(second.values.codigoDiploma, "UC-2024-002");
  assert.equal(second.values.tituloLogro, "Gestión de Proyectos");
});

test("detecta encabezados reales cuando la primera fila contiene letras A, B, C del Excel antiguo", () => {
  const workbook = XLSX.utils.book_new();
  const sheet = XLSX.utils.aoa_to_sheet([
    ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N", "O", "P", "Q", "R", "S", "T"],
    ["DNI (*)", "Nombres (*)", "Apellido Paterno (*)", "Apellido Materno", "Correo Electrónico", "Teléfono", "Tipo de Diploma (*)", "Título o Logro (*)", "Descripción", "Rol/Participación", "Categoría", "Facultad", "Escuela Profesional", "Carrera", "Modalidad", "Tema/Evento", "Fecha de Emisión (*)", "Fecha del Evento", "Número de Resolución", "Observaciones"],
    ["12345678", "Juan Carlos", "García", "López", "juan@example.com", "987654321", "CERTIFICADO", "Certificado de prueba", "Desc", "Ponente", "Académico", "Ingeniería", "Ingeniería de Sistemas", "Ingeniería de Software", "Virtual", "Tema del evento", "2026-10-21", "2026-10-20", "R.D. 123", "Obs"]
  ]);
  XLSX.utils.book_append_sheet(workbook, sheet, "DATOS");
  const buffer = XLSX.write(workbook, { bookType: "xlsx", type: "buffer" });
  const rows = readBulkWorkbook(buffer);
  assert.ok(rows);
  assert.equal(rows.length, 1);
  const validated = validateBulkRows(rows);
  assert.equal(validated[0].rowNumber, 3);
  assert.equal(validated[0].valid, true);
  assert.equal(validated[0].values.codigoDiploma, "");
  assert.equal(validated[0].values.nombres, "Juan Carlos");
});

test("detecta Código Diploma duplicado como duplicado de archivo", () => {
  const base = {
    dni: "12345678",
    nombres: "Ana María",
    apellido_paterno: "Pérez",
    tipo_diploma: "CERTIFICADO",
    titulo_o_logro: "Certificado de prueba",
    tema: "Taller",
    fecha_emision: "2026-12-01",
    codigo_diploma: "UC-2024-001"
  };
  const results = validateBulkRows([
    base,
    { ...base, nombres: "Otra Persona" }
  ]);
  assert.equal(results[0].valid, true);
  assert.equal(results[1].valid, false);
  assert.match(results[1].errors.join(" "), /duplicado/i);
});
