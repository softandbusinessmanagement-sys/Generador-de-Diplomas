import * as XLSX from "xlsx";
import * as path from "node:path";

/**
 * Genera la plantilla Excel descargable para la carga masiva de diplomas.
 * La primera hoja (DATOS) contiene encabezados legibles y una fila de ejemplo.
 */

const TEMPLATE_PATH = path.join(process.cwd(), "public/templates/plantilla-diplomas.xlsx");

const headers = [
  "DNI (*)",
  "Nombres (*)",
  "Apellido Paterno (*)",
  "Apellido Materno",
  "Correo Electrónico",
  "Teléfono",
  "Tipo de Diploma (*)",
  "Título o Logro (*)",
  "Descripción",
  "Rol/Participación",
  "Categoría",
  "Facultad",
  "Escuela Profesional",
  "Carrera",
  "Modalidad",
  "Tema/Evento",
  "Fecha de Emisión (*)",
  "Fecha del Evento",
  "Número de Resolución",
  "Observaciones"
];

const exampleRow = [
  "12345678",
  "Juan Carlos",
  "García",
  "López",
  "juan.garcia@example.com",
  "987654321",
  "CERTIFICADO",
  "Certificado de Participación en Congreso de Tecnología",
  "Por participación activa en el evento anual",
  "Ponente",
  "Académico",
  "Ingeniería",
  "Ingeniería de Sistemas",
  "Ingeniería de Software",
  "Virtual",
  "Inteligencia Artificial y Big Data",
  "2026-10-21",
  "2026-10-20",
  "R.D. N° 123-2026-UC",
  "Aprobado por consejo académico"
];

const instructionsRows = [
  ["INSTRUCCIONES PARA CARGA MASIVA DE DIPLOMAS"],
  [],
  ["1. Complete la hoja DATOS (primera hoja). Elimine o reemplace la fila de ejemplo."],
  ["2. Columnas obligatorias: dni, nombres, apellido_paterno, tipo_diploma, titulo_o_logro y fecha_emision."],
  ["3. Fechas: use AAAA-MM-DD (ejemplo: 2026-10-21), DD/MM/AAAA o una fecha válida de Excel."],
  ["4. El DNI debe tener 8 dígitos; puede escribirse como texto para conservar ceros iniciales."],
  ["5. Un mismo DNI puede tener varios diplomas; cada fila genera un diploma independiente."],
  ["6. Tipos sugeridos: DIPLOMA, CERTIFICADO, RECONOCIMIENTO, CONSTANCIA, TITULO."],
  ["7. Las filas con errores se omiten y se informan al finalizar la carga."],
  ["8. La hoja CAMPOS lista todas las columnas disponibles y su descripción."],
  [],
  ["Consulte la hoja CAMPOS para ver todos los campos opcionales."]
];

const fields = [
  ["dni", "SÍ", "Número de documento (8 dígitos)", "12345678"],
  ["nombres", "SÍ", "Nombres completos del beneficiario", "Juan Carlos"],
  ["apellido_paterno", "SÍ", "Apellido paterno", "García"],
  ["apellido_materno", "NO", "Apellido materno", "López"],
  ["correo", "NO", "Correo electrónico", "juan@example.com"],
  ["telefono", "NO", "Número de teléfono", "987654321"],
  ["tipo_diploma", "SÍ", "Tipo: DIPLOMA, CERTIFICADO, RECONOCIMIENTO, CONSTANCIA, TITULO", "CERTIFICADO"],
  ["titulo_o_logro", "SÍ", "Título, logro o reconocimiento", "Certificado de Participación"],
  ["descripcion", "NO", "Descripción adicional", "Por participación activa en el evento"],
  ["rol", "NO", "Rol o participación (Ponente, Participante, Organizador)", "Ponente"],
  ["categoria", "NO", "Categoría del reconocimiento", "Académico"],
  ["facultad", "NO", "Facultad", "Ingeniería"],
  ["escuela_profesional", "NO", "Escuela profesional", "Ingeniería de Sistemas"],
  ["carrera", "NO", "Carrera o programa", "Ingeniería de Software"],
  ["modalidad", "NO", "Modalidad (Presencial, Virtual, Semipresencial)", "Virtual"],
  ["tema", "NO", "Tema del evento o reconocimiento", "Congreso de Tecnología"],
  ["fecha_emision", "SÍ", "Fecha de emisión (AAAA-MM-DD, DD/MM/AAAA o fecha Excel)", "2026-10-21"],
  ["fecha_evento", "NO", "Fecha del evento", "2026-10-20"],
  ["numero_resolucion", "NO", "Número de resolución oficial", "R.D. N° 123-2026-UC"],
  ["observaciones", "NO", "Observaciones internas", "Aprobado por consejo académico"]
];

const workbook = XLSX.utils.book_new();

const dataSheet = XLSX.utils.aoa_to_sheet([headers, exampleRow]);
dataSheet["!cols"] = [
  { wch: 12 },
  { wch: 20 },
  { wch: 18 },
  { wch: 18 },
  { wch: 24 },
  { wch: 15 },
  { wch: 22 },
  { wch: 42 },
  { wch: 34 },
  { wch: 18 },
  { wch: 14 },
  { wch: 18 },
  { wch: 24 },
  { wch: 24 },
  { wch: 15 },
  { wch: 30 },
  { wch: 16 },
  { wch: 16 },
  { wch: 24 },
  { wch: 28 }
];
dataSheet["!autofilter"] = { ref: XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: 0, c: headers.length - 1 } }) };

const instructionsSheet = XLSX.utils.aoa_to_sheet(instructionsRows);
instructionsSheet["!cols"] = [{ wch: 110 }];

const fieldsSheet = XLSX.utils.aoa_to_sheet([
  ["CAMPO", "REQUERIDO", "DESCRIPCIÓN", "EJEMPLO"],
  ...fields
]);
fieldsSheet["!cols"] = [{ wch: 22 }, { wch: 12 }, { wch: 58 }, { wch: 32 }];

XLSX.utils.book_append_sheet(workbook, dataSheet, "DATOS");
XLSX.utils.book_append_sheet(workbook, instructionsSheet, "INSTRUCCIONES");
XLSX.utils.book_append_sheet(workbook, fieldsSheet, "CAMPOS");

XLSX.writeFile(workbook, TEMPLATE_PATH);
console.log(`✅ Plantilla Excel generada en: ${TEMPLATE_PATH}`);
