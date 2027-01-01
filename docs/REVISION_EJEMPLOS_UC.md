# Revisión de diplomas de ejemplo y plantillas Excel (2026-12-31)

Se revisaron los archivos de referencia indicados por el usuario:

1. `/home/joseph/Descargas/DiplomasWeb-20261201T013414Z-1-001.zip`
2. `/home/joseph/Descargas/plantilla-diplomas-uc.xlsx`
3. `/home/joseph/Descargas/dividido_plantilla-diplomas.zip`

---

## 1. `plantilla-diplomas-uc.xlsx` (plantilla objetivo UC)

- Una hoja: **Diplomas**.
- Encabezados exactos (11 columnas):
  `Tipo_Doc`, `Nombres`, `Apellido Paterno`, `Apellido Materno`, `Rol`, `Tema`, `Escuela Profesional`, `Facultad`, `Fecha de Emisión`, `Fecha de Evento`, `Código Diploma`.
- **No incluye columna DNI**, email, ni `titulo_o_logro`; esos campos no son necesarios para el certificado UC porque el formato se identifica por `Código Diploma`.
- Contiene **13 filas de ejemplo**:
  - Filas 2 a 12: 11 registros válidos.
  - Filas 13 y 14: fechas de evento inválidas `2024-11-32` y `2024-11-34` (deben rechazarse).
  - Varias filas tienen fecha de evento posterior a la fecha de emisión (se marcan como advertencia, no bloquean la emisión).
- Los marcadores del DOCX institucional (`templates/diploma-template.docx`) coinciden exactamente con estas 11 columnas:
  `[Tipo_Doc]`, `[Nombres]`, `[Apellido paterno]`, `[Apellido Materno]`, `[Rol]`, `[Tema]`, `[Escuela profesional]`, `[Facultad]`, `[Fecha de emisión]`, `[Fecha de evento]`, `[Codigo Diploma]`.

### Cambios realizados para soportarla

- `lib/validation.ts`: se creó `diplomaBulkSchema` con **DNI opcional** para carga masiva (el registro individual sigue exigiendo DNI).
- `lib/excel-import.ts`:
  - Reconoce la hoja `Diplomas` con encabezados UC (`Tipo_Doc`, `Nombres`, etc.) sin requerir DNI.
  - Mapea `Tema` → `tema` y como respaldo de `tituloLogro` (la base exige título o logro).
  - Mapea `Código Diploma` → `codigoDiploma` y conserva el código para el DOCX/PDF/base de datos.
  - Agrega `fecha_de_evento` como alias de fecha de evento.
  - Detecta encabezados reales aunque haya filas de título o filas `A, B, C...` antes.
  - Marca advertencia cuando la fecha del evento es posterior a la emisión.
  - Duplicados: si hay `Código Diploma` se compara por ese código; si no, por DNI/tipo/título/fecha/tema/fecha evento.
- Emisión (`app/api/diplomas/route.ts` y `app/api/diplomas/masivo/route.ts`):
  - Si se informa `Código Diploma`, se usa ese código (verificando que no exista); si no, se genera `UC-AAAA-XXXXXX`.
  - Si no hay DNI, se registra la persona con `dni = NULL` y el archivo se guarda como `...-sindni.docx/.pdf`.
- Base de datos:
  - `database/initial_schema.sql`: `personas.dni` ahora es nullable (`VARCHAR(8) UNIQUE`).
  - Nueva migración: `database/migrations/20261231_soporte_plantilla_uc.sql`:
    - `ALTER TABLE public.personas ALTER COLUMN dni DROP NOT NULL;`
    - `verify_diploma` ahora busca por `dni`, `codigo_verificacion` **o** `codigo_diploma`.
- Verificación pública: acepta DNI, código de diploma (por ejemplo `UC-2024-001`) o token de verificación.
- Resultado esperado con el archivo de ejemplo:
  - 13 filas analizadas → **11 válidas / 2 con error / 0 duplicadas**.
  - Se emiten 11 diplomas con sus códigos `UC-2024-001` … `UC-2024-011` (filas 12 y 13 no se emiten por fechas inválidas).
  - Cada DOCX/PDF se genera con los 11 campos de la plantilla institucional.

---

## 2. `dividido_plantilla-diplomas.zip` (plantilla antigua dividida)

Contiene 3 libros:

| Archivo | Hoja | Contenido |
|---|---|---|
| `INSTRUCCIONES.xlsx` | INSTRUCCIONES | Instrucciones de carga masiva. |
| `DATOS.xlsx` | DATOS | Plantilla de 20 columnas (`DNI (*)`, `Nombres (*)`, ... `Observaciones`). |
| `CAMPOS.xlsx` | CAMPOS | Catálogo de campos y ejemplos. |

**Problema detectado:** en `DATOS.xlsx` (y también en los otros dos) la fila 1 contiene las letras de columna (`A, B, C, ... T`) y los encabezados reales recién están en la fila 2. Eso venía del generador antiguo (`json_to_sheet` con claves `A`, `B`, ...). La plantilla actual (`scripts/generate-template.ts`) ya fue corregida y genera los encabezados en la primera fila con la hoja `DATOS` primero.

**Compatibilidad añadida:** `readBulkWorkbook` ahora busca la primera fila con encabezados válidos dentro de las primeras 10 filas de cada hoja. Por eso también puede importar los archivos antiguos divididos sin pedir al usuario que los edite, manteniendo el número de fila real (`__rowNumber`).

---

## 3. `DiplomasWeb-20261201T013414Z-1-001.zip` (respaldo FastAPI antiguo)

Contenido relevante:

- Proyecto **FastAPI + SQLAlchemy + python-docx** (no Next.js).
- Plantilla `templates/diploma_template.docx` con marcadores `{{nombre}}`, `{{apellidos}}`, `{{dni}}`, `{{carrera}}`, `{{modalidad}}`, `{{titulo_trabajo}}`, `{{asesor}}`, `{{fecha}}` (formato de **Certificado de Título Profesional**).
- 20 DOCX de ejemplo en `diplomas_generados/` (por ejemplo `diploma_RES-2026-00001_71313004.docx`, `diploma_UCC-00052-TST_71313005.docx`) y `_ultimo_zip.zip` con 14 documentos.
- `_plantilla.xlsx` con columnas `numero_resolucion, nombre, apellidos, dni, carrera, modalidad, titulo_trabajo, asesor, fecha`.
- `_exportacion.xlsx` con 10 columnas de exportación del sistema antiguo.

**Conclusión:** es la versión histórica del sistema de **titulación** (campos distintos al certificado UC actual). No se usó para reemplazar la plantilla UC actual ni sus campos. Se conserva como referencia; si se necesita emitir también el formato antiguo de Título Profesional, se requeriría una plantilla DOCX y un mapeo de campos independientes (no forma parte de esta plantilla UC).

---

## 4. Pruebas ejecutadas con estos archivos

- `tests/fixtures/plantilla-diplomas-uc.xlsx` copiado como fixture.
- `tests/excel-import.test.ts`:
  - Importación de las 13 filas UC → 11 válidas, 2 inválidas (filas 13 y 14), advertencia en la fila 5, `codigoDiploma` preservado, sin DNI.
  - Detección de encabezados reales en fila 2 (formato dividido antiguo).
  - Detección de `Código Diploma` duplicado.
- E2E Playwright:
  - Analiza `plantilla-diplomas-uc.xlsx`: 11 válidas / 2 con error / 0 duplicadas, avisos de fecha.
  - Confirma y emite los 11 diplomas sin DNI con sus códigos propios.
  - Verifica públicamente `UC-2024-001` y muestra “Diploma válido” con el beneficiario correcto.
- Resultado global: **22/22 pruebas unitarias/integración OK** y E2E sin errores.
