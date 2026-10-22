import * as XLSX from "xlsx";
import * as fs from "node:fs";
import * as path from "node:path";

/**
 * Genera una plantilla Excel para carga masiva de diplomas
 * La plantilla incluye:
 * - Encabezados con nombres de campos requeridos y opcionales
 * - Ejemplo de fila
 * - Validación de datos
 * - Instrucciones
 */

const TEMPLATE_PATH = path.join(process.cwd(), "public/templates/plantilla-diplomas.xlsx");

// Campos de la plantilla
const requiredFields = [
  { key: "dni", label: "DNI (*)", description: "Número de documento (8 dígitos)", example: "12345678" },
  { key: "nombres", label: "Nombres (*)", description: "Nombres completos del beneficiario", example: "Juan Carlos" },
  { key: "apellido_paterno", label: "Apellido Paterno (*)", description: "Apellido paterno", example: "García" },
  { key: "tipo_diploma", label: "Tipo de Diploma/Certificado (*)", description: "Ej: DIPLOMA, CERTIFICADO, RECONOCIMIENTO", example: "CERTIFICADO" },
  { key: "titulo_o_logro", label: "Título o Logro (*)", description: "Título, logro o reconocimiento", example: "Certificado de Participación" },
  { key: "fecha_emision", label: "Fecha de Emisión (*)", description: "Formato: AAAA-MM-DD", example: "2026-10-21" },
];

const optionalFields = [
  { key: "apellido_materno", label: "Apellido Materno", description: "Apellido materno (opcional)", example: "López" },
  { key: "correo", label: "Correo Electrónico", description: "Email del beneficiario", example: "juan@example.com" },
  { key: "telefono", label: "Teléfono", description: "Número de teléfono", example: "987654321" },
  { key: "rol", label: "Rol/Participación", description: "Ej: Ponente, Participante, Organizador", example: "Ponente" },
  { key: "categoria", label: "Categoría", description: "Categoría del reconocimiento", example: "Academico" },
  { key: "facultad", label: "Facultad", description: "Facultad (si aplica)", example: "Ingeniería" },
  { key: "escuelaProfesional", label: "Escuela Profesional", description: "Escuela profesional", example: "Ingeniería de Sistemas" },
  { key: "carrera", label: "Carrera", description: "Carrera o programa", example: "Ingeniería de Software" },
  { key: "modalidad", label: "Modalidad", description: "Ej: Presencial, Virtual, Semipresencial", example: "Virtual" },
  { key: "tema", label: "Tema/Evento", description: "Tema del evento o reconocimiento", example: "Congreso de Tecnología" },
  { key: "fecha_evento", label: "Fecha del Evento", description: "Formato: AAAA-MM-DD", example: "2026-10-20" },
  { key: "numeroResolucion", label: "Número de Resolución", description: "Número de resolución oficial", example: "R.D. N° 123-2026" },
  { key: "descripcion", label: "Descripción", description: "Descripción adicional", example: "Por participación activa en el evento" },
  { key: "observaciones", label: "Observaciones", description: "Observaciones internas", example: "Aprobado por consejo directivo" },
];

// Crear workbook
const workbook = XLSX.utils.book_new();

// Hoja de Instrucciones
const instructionsSheet = XLSX.utils.json_to_sheet([
  {
    A: "INSTRUCCIONES PARA CARGA MASIVA DE DIPLOMAS",
  },
  {},
  {
    A: "1. CAMPO OBLIGATORIOS:",
    B: "Deben completarse en TODAS las filas",
  },
  {
    A: "   - DNI (8 dígitos)",
    B: "   - Nombres",
  },
  {
    A: "   - Apellido Paterno",
    B: "   - Tipo de Diploma",
  },
  {
    A: "   - Título o Logro",
    B: "   - Fecha de Emisión (AAAA-MM-DD)",
  },
  {},
  {
    A: "2. FORMATO DE FECHAS:",
    B: "AAAA-MM-DD (ej: 2026-10-21)",
  },
  {
    A: "   También acepta fechas de Excel válidas",
  },
  {},
  {
    A: "3. TIPO DE DIPLOMA:",
    B: "Use valores consistentes como:",
  },
  {
    A: "   - DIPLOMA",
    B: "   - CERTIFICADO",
  },
  {
    A: "   - RECONOCIMIENTO",
    B: "   - CONSTANCIA",
  },
  {
    A: "   - TITULO",
    B: "   - OTRO (especifique)",
  },
  {},
  {
    A: "4. NOTAS IMPORTANTES:",
    B: "",
  },
  {
    A: "   - La primera fila de ejemplo DEBE ELIMINARSE antes de cargar",
    B: "",
  },
  {
    A: "   - El sistema validará todos los datos antes de procesar",
    B: "",
  },
  {
    A: "   - Las filas con errores se omitirán y se reportarán",
    B: "",
  },
  {
    A: "   - El DNI debe ser único por persona",
    B: "",
  },
]);

// Hoja de Datos (principal)
const dataSheet = XLSX.utils.json_to_sheet([
  // Encabezados
  {
    A: "DNI (*)",
    B: "Nombres (*)",
    C: "Apellido Paterno (*)",
    D: "Apellido Materno",
    E: "Correo Electrónico",
    F: "Teléfono",
    G: "Tipo de Diploma (*)",
    H: "Título o Logro (*)",
    I: "Descripción",
    J: "Rol/Participación",
    K: "Categoría",
    L: "Facultad",
    M: "Escuela Profesional",
    N: "Carrera",
    O: "Modalidad",
    P: "Tema/Evento",
    Q: "Fecha de Emisión (*)",
    R: "Fecha del Evento",
    S: "Número de Resolución",
    T: "Observaciones",
  },
  // Fila de ejemplo
  {
    A: "12345678",
    B: "Juan Carlos",
    C: "García",
    D: "López",
    E: "juan.garcia@example.com",
    F: "987654321",
    G: "CERTIFICADO",
    H: "Certificado de Participación en Congreso de Tecnología",
    I: "Por participación activa en el evento anual",
    J: "Ponente",
    K: "Académico",
    L: "Ingeniería",
    M: "Ingeniería de Sistemas",
    N: "Ingeniería de Software",
    O: "Virtual",
    P: "Inteligencia Artificial y Big Data",
    Q: "2026-10-21",
    R: "2026-10-20",
    S: "R.D. N° 123-2026-UC",
    T: "Aprobado por consejo académico",
  },
]);

// Hoja de Campos Disponibles (referencia)
const fieldsSheet = XLSX.utils.json_to_sheet([
  { A: "CAMPO", B: "REQUERIDO", C: "DESCRIPCIÓN", D: "EJEMPLO" },
  ...requiredFields.map((f) => ({
    A: f.key,
    B: "SÍ",
    C: f.description,
    D: f.example,
  })),
  ...optionalFields.map((f) => ({
    A: f.key,
    B: "NO",
    C: f.description,
    D: f.example,
  })),
]);

// Añadir hojas al workbook
XLSX.utils.book_append_sheet(workbook, instructionsSheet, "INSTRUCCIONES");
XLSX.utils.book_append_sheet(workbook, dataSheet, "DATOS");
XLSX.utils.book_append_sheet(workbook, fieldsSheet, "CAMPOS");

// Estilos
const ws = workbook.Sheets["DATOS"];

// Congelar primera fila
ws["!freeze"] = { x: 0, y: 1, width: 1, height: 1 };

// Ancho de columnas
ws["!cols"] = [
  { wch: 12 }, // DNI
  { wch: 20 }, // Nombres
  { wch: 18 }, // Apellido Paterno
  { wch: 18 }, // Apellido Materno
  { wch: 20 }, // Correo
  { wch: 15 }, // Teléfono
  { wch: 18 }, // Tipo de Diploma
  { wch: 30 }, // Título o Logro
  { wch: 25 }, // Descripción
  { wch: 20 }, // Rol
  { wch: 15 }, // Categoría
  { wch: 18 }, // Facultad
  { wch: 20 }, // Escuela Profesional
  { wch: 18 }, // Carrera
  { wch: 15 }, // Modalidad
  { wch: 20 }, // Tema
  { wch: 15 }, // Fecha Emisión
  { wch: 15 }, // Fecha Evento
  { wch: 20 }, // Número Resolución
  { wch: 25 }, // Observaciones
];

// Guardar archivo
XLSX.writeFile(workbook, TEMPLATE_PATH);

console.log(`✅ Plantilla Excel generada en: ${TEMPLATE_PATH}`);
