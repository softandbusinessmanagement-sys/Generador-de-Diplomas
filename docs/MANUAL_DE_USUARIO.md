# Manual de usuario — Diplomas Web UC

**Aplicación:** Sistema de generación, gestión y verificación de diplomas — Universidad Continental  
**Acceso al panel:** `/panel` (acceso directo sin usuario ni contraseña en esta etapa)  
**Manual dentro de la aplicación:** `/manual`

---

## 1. Antes de empezar

- Ingrese al panel desde `http://localhost:3000/panel` (o el dominio de producción).
- No comparta públicamente la dirección `/panel`: cualquier persona con ese enlace puede registrar, descargar o anular diplomas.
- Los archivos se guardan en Supabase Storage y los registros en Supabase PostgreSQL. Si el panel muestra un error de configuración, avise al administrador del sistema.

---

## 2. Configurar el evento y la institución

En el panel, sección **Configuración del evento e institución**, se guardan los datos repetitivos del evento: institución, facultad, programa académico, evento, fecha del evento, fecha de emisión, ciudad, firmante, cargo y tipo de documento por defecto.

- Se aplican como predeterminados en la vista previa y al emitir cuando el formulario o Excel no traen esos campos.
- Ejemplo: `FESTIHACK | DEVFEST - HUANCAYO 2025`, fecha de evento `2025-11-15`, fecha de emisión `2026-06-09`, Facultad `Ingeniería`, Programa `Ingeniería de Sistemas e Informática`, Ciudad `Huancayo`, firmante `FELIPE NESTOR GUTARRA MEZA`.
- La plantilla institucional tiene 2 páginas: anverso (logo, DIPLOMA, nombre, frase, firma y barras decorativas) y reverso (tabla de datos con Evento y texto legal); conserva las dimensiones originales y el logo.
- Campos adicionales de la configuración: Organización del firmante y Fecha de firma digital.
- Análisis del lote FESTIHACK en `docs/ANALISIS_FESTIHACK_DEVFEST.md`.

## 3. Registrar un diploma individual

1. En la sección **Registrar diploma individual**, complete el formulario.
2. Campos obligatorios:
   - **DNI:** 8 dígitos numéricos.
   - **Tipo de documento:** por ejemplo `CERTIFICADO`, `DIPLOMA`, `RECONOCIMIENTO`, `CONSTANCIA`, `TITULO`.
   - **Nombres**, **Apellido paterno**.
   - **Fecha de emisión** (fecha real).
   - **Título o logro**.
3. Campos opcionales recomendados: apellido materno, rol o participación, tema/evento, facultad, escuela profesional, carrera, modalidad, fecha del evento, número de resolución, correo, teléfono, descripción y observaciones.
4. Mientras escribe, el panel derecho muestra la **vista previa real de la plantilla DOCX institucional** (`templates/diploma-template.docx`) con los datos del formulario: tipo, nombre, rol, tema, facultad, escuela y fechas. Los campos vacíos muestran valores de ejemplo y el código aparece como `VISTA-PREVIA`.
5. Si desea verla en grande, haga clic en **Ampliar vista previa**. Se abre la plantilla institucional completa en un modal sin guardar nada en la base de datos.
6. Haga clic en **Registrar diploma**:
   - El sistema valida los datos.
   - Crea o actualiza a la persona por DNI.
   - Genera un código de diploma único (`UC-AAAA-XXXXXX`) y un código de verificación.
   - Rellena la plantilla DOCX institucional y genera el PDF con código QR.
   - Sube ambos archivos al bucket privado `diplomas`.
   - Registra el diploma en estado `generado`.
7. Aparecerá el mensaje **“Diploma registrado correctamente.”** y el registro en el listado.

---

## 4. Carga masiva desde Excel

La carga masiva funciona en **dos pasos** para evitar emisiones accidentales:

### Paso 1 — Preparar el Excel

1. Haga clic en **Descargar plantilla Excel**.
2. Abra `plantilla-diplomas.xlsx`. La primera hoja se llama **DATOS**.
3. Reemplace o elimine la fila de ejemplo y complete una fila por diploma.
4. Guarde como `.xlsx` o `.xls` (máximo **10 MB** y **300 filas** por lote; el límite de filas puede ajustarse con `BULK_MAX_ROWS`).

Columnas principales:

| Columna de la plantilla | ¿Obligatoria? | Contenido |
|---|---|---|
| `DNI (*)` | Sí | 8 dígitos; si Excel lo guarda como número se restauran ceros iniciales. |
| `Nombres (*)` | Sí | Nombres del beneficiario. |
| `Apellido Paterno (*)` | Sí | Apellido paterno. |
| `Apellido Materno` | No | Apellido materno. |
| `Tipo de Diploma (*)` | Sí | `CERTIFICADO`, `DIPLOMA`, `RECONOCIMIENTO`, `CONSTANCIA`, `TITULO`, etc. |
| `Título o Logro (*)` | Sí | Título, logro o reconocimiento. |
| `Fecha de Emisión (*)` | Sí | `AAAA-MM-DD`, `DD/MM/AAAA` o fecha válida de Excel. |
| `Rol/Participación` | No | Ponente, participante, organizador, etc. |
| `Tema/Evento` | No | Tema del evento; si falta se usa el título o logro. |
| `Facultad`, `Escuela Profesional`, `Carrera`, `Modalidad`, `Categoría`, `Fecha del Evento`, `Número de Resolución`, `Correo`, `Teléfono`, `Descripción`, `Observaciones` | No | Datos adicionales. |

> El importador también reconoce encabezados canónicos sin tildes ni símbolos (`dni`, `nombres`, `apellido_paterno`, `tipo_diploma`, `titulo_o_logro`, `fecha_emision`, etc.) y detecta automáticamente la hoja que contiene la columna DNI.

### Plantilla UC oficial de 11 columnas

También se puede cargar directamente el Excel de trabajo UC:

`Tipo_Doc`, `Nombres`, `Apellido Paterno`, `Apellido Materno`, `Rol`, `Tema`, `Escuela Profesional`, `Facultad`, `Fecha de Emisión`, `Fecha de Evento`, `Código Diploma`.

- **DNI opcional:** esta plantilla no incluye DNI; la persona se registra sin DNI y no se bloquea la carga.
- **Código Diploma:** si viene informado, se usa ese código para el DOCX/PDF y para la verificación pública (por ejemplo `UC-2024-001`). Si está vacío, se genera `UC-AAAA-XXXXXX`.
- **Tema:** se usa para `[Tema]` de la plantilla DOCX y como título/logro del registro.
- Si la fecha del evento es posterior a la de emisión, se muestra una **advertencia** (no bloquea la emisión).
- Se aceptan archivos antiguos con la fila 1 en letras `A, B, C…` y los encabezados reales en la fila 2.
- Para bases de datos existentes, aplicar `database/migrations/20261231_soporte_plantilla_uc.sql`.

### Paso 2 — Analizar el archivo (sin emitir)

1. Seleccione el archivo en **Carga masiva desde Excel**.
2. Haga clic en **Analizar archivo**.
3. Revise el resumen: **Total de filas**, **Válidas para emitir**, **Con errores** y **Duplicadas**.
4. Revise la tabla de vista previa (fila, DNI, beneficiario, tipo, título/tema, fecha y estado).
5. Si hay errores, puede descargar **Reporte de errores (CSV)** para corregirlos en Excel y volver a analizar.
6. Reglas de validación:
   - DNI de 8 dígitos.
   - Fechas reales (por ejemplo `2026-02-30` es inválida).
   - Campos obligatorios completos.
   - Se marcan como duplicadas las filas con el mismo DNI, tipo, título, fecha y tema dentro del archivo; la segunda y siguientes no se emiten.

### Paso 3 — Confirmar la generación

1. Si hay filas válidas, haga clic en **Confirmar y generar N diplomas**.
2. Espere el mensaje **“Carga completada: X/Y diplomas generados. Fallidos: Z.”**.
3. Revise la sección **Resultado de la generación** con el estado por fila:
   - **Generado** + código de diploma.
   - **No generado** + motivo del error.
4. Las filas con errores o duplicadas no se emiten. Corrija el Excel y vuelva a cargar solo esas filas.

---

## 5. Listado, búsqueda y anulación

- El listado muestra 25 resultados por página. Use **Anterior** / **Siguiente**.
- Busque por DNI, nombre, código de diploma, código de verificación o título.
- Acciones por fila:
  - **Vista previa:** renderiza el DOCX real del diploma ya emitido con la plantilla institucional dentro del panel.
  - **DOCX:** descarga la plantilla institucional completada.
  - **PDF:** descarga el PDF con QR.
  - **Anular:** confirma y marca el diploma como `anulado`. Ya no será válido en la verificación pública; el registro y los archivos se conservan.
- Los estados posibles son `generado`, `verificado` y `anulado`.

---

## 6. Verificación pública

- Abra `/verificar`.
- Ingrese el DNI, el código de diploma (por ejemplo `UC-2024-001`) o el código de verificación del QR y presione **Verificar**.
- También puede abrir directamente `/verificar?token=CODIGO` o `/verificar?dni=DNI`; el QR del PDF usa esta forma y verifica automáticamente.
- Resultado válido: se muestran beneficiario, código de diploma, tipo/estado, título, carrera/modalidad, institución y fecha de emisión.
- Si el diploma está anulado o no existe: **“Diploma no encontrado o invalidado.”**
- Límite: 20 consultas por minuto por IP.

---

## 7. Preguntas frecuentes y errores

| Mensaje / situación | Causa y solución |
|---|---|
| “El archivo no contiene una hoja con columna DNI válida” | La hoja no tiene el encabezado DNI o está mal escrito. Use la plantilla oficial. |
| “El archivo supera el límite de 10 MB” | Reduzca el archivo o divídalo en partes. |
| “El archivo contiene N filas y el máximo permitido es 300” | Divida el Excel en lotes más pequeños o ajuste `BULK_MAX_ROWS` en el servidor. |
| “Registro duplicado en el archivo (coincide con la fila X)” | Hay dos filas idénticas en DNI, tipo, título, fecha y tema. Corrija o elimine una. |
| “La fecha no es válida” / “fecha: ...” | Use una fecha existente en formato `AAAA-MM-DD` o `DD/MM/AAAA`. |
| “No hay un administrador activo registrado...” | Cree un registro en `public.administradores` o defina `PANEL_ADMIN_ID`. |
| El panel no carga datos | Verifique `SUPABASE_SERVICE_ROLE_KEY`, URL de Supabase y que el esquema SQL esté aplicado. |
| El QR no abre el diploma | Verifique que `NEXT_PUBLIC_APP_URL` tenga el dominio público correcto antes de emitir. |

---

## 8. Buenas prácticas

1. Revise la vista previa antes de registrar o confirmar una carga.
2. No comparta la URL `/panel`; el acceso está abierto en esta etapa.
3. Descargue y conserve los reportes de errores de las cargas masivas.
4. Pruebe primero con un archivo pequeño (2–3 filas) antes de un lote grande.
5. No elimine archivos del bucket `diplomas` manualmente; use la anulación lógica.
6. Para detalles técnicos consulte `docs/ARQUITECTURA_Y_DISENO.md` y `README.md`.
