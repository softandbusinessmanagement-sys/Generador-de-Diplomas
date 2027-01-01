# Arquitectura, diseño y flujo de trabajo — Diplomas Web UC

**Proyecto:** Sistema de generación, gestión y verificación de diplomas — Universidad Continental  
**Repositorio principal:** `/home/joseph/DiplomasWeb`  
**Fecha de levantamiento:** 2026-12-31  
**Estado:** Panel abierto sin login (`/panel`), verificación pública (`/verificar`), build y pruebas locales OK.

---

## 1. Resumen ejecutivo

Diplomas Web UC es una aplicación web construida con **Next.js 16 (App Router)**, **TypeScript**, **Supabase (PostgreSQL + Storage)** y desplegable en **Vercel**. Permite:

- Registrar diplomas de forma individual o mediante carga masiva desde Excel.
- Generar automáticamente un **DOCX** desde una plantilla institucional y un **PDF** con código QR de verificación.
- Almacenar los archivos en un bucket privado de Supabase Storage.
- Listar, buscar, paginar y anular diplomas desde un panel administrativo.
- Verificar públicamente un diploma por DNI o por código de verificación (token del QR).

**Cambio solicitado en esta iteración:** el panel ya no utiliza usuario/contraseña. Existe una **dirección única de acceso directo: `/panel`**. Las rutas `/`, `/login` y `/dashboard` redirigen a `/panel`. La verificación pública sigue disponible en `/verificar`.

> ⚠️ **Riesgo asumido:** al no existir login, cualquier persona que conozca la URL `/panel` puede administrar diplomas. El backend usa `SUPABASE_SERVICE_ROLE_KEY` solo del lado servidor para operar con Supabase. Esta configuración es temporal y debe protegerse por URL/red o reemplazarse por autenticación antes de exponerla masivamente.

---

## 2. Arquitectura de software

### 2.1 Vista de contexto (C4 — Nivel 1)

```
                         ┌──────────────────────────────────────┐
                         │        Operador / Administrador       │
                         │   (navegador, acceso directo /panel)  │
                         └──────────────────┬───────────────────┘
                                            │ HTTPS
                         ┌──────────────────▼───────────────────┐
                         │      Público / Verificador            │
                         │   (escanea QR o entra a /verificar)   │
                         └──────────────────┬───────────────────┘
                                            │
                ┌───────────────────────────▼───────────────────────────┐
                │            Diplomas Web UC (Next.js 16)               │
                │  Vercel / Node.js serverless                          │
                │  ┌──────────────┐  ┌──────────────────────────────┐   │
                │  │  UI React    │  │  Route Handlers (/api/*)      │   │
                │  │  /panel      │  │  Zod + lógica de negocio      │   │
                │  │  /verificar  │  │  docxtemplater / pdf-lib      │   │
                │  └──────────────┘  └──────────────┬───────────────┘   │
                └────────────────────────────────────┼──────────────────┘
                                                     │ HTTPS (service role / anon)
                              ┌──────────────────────▼──────────────────────┐
                              │                 Supabase                    │
                              │  ┌────────────┐ ┌──────────┐ ┌───────────┐  │
                              │  │ PostgreSQL │ │ Storage  │ │ Auth      │  │
                              │  │ tablas +   │ │ bucket   │ │ (no usada │  │
                              │  │ RLS + RPC  │ │ privado  │ │ para      │  │
                              │  │            │ │ diplomas │ │ login)    │  │
                              │  └────────────┘ └──────────┘ └───────────┘  │
                              └─────────────────────────────────────────────┘
```

### 2.2 Contenedores y responsabilidades

| Componente | Ubicación | Responsabilidad |
|---|---|---|
| Páginas Next.js | `app/panel/page.tsx`, `app/verificar/page.tsx` | Renderizar panel administrativo y verificación pública. |
| Redirecciones | `app/page.tsx`, `app/login/page.tsx`, `app/dashboard/page.tsx` | Llevar a `/panel` (dirección única del panel). |
| Proxy de cabeceras | `proxy.ts` | Aplicar cabeceras de seguridad HTTP a todas las respuestas; ya no valida sesión. |
| API Diplomas | `app/api/diplomas/**` | Listado paginado, alta individual, carga masiva, actualización/anulación y descargas DOCX/PDF. |
| API Estadísticas | `app/api/stats/route.ts` | Conteo de diplomas por estado. |
| API Verificación | `app/api/verify/route.ts` | Verificación pública por DNI o código con rate limiting. |
| Cliente panel | `lib/supabase/admin.ts`, `lib/panel.ts` | Crear cliente Supabase con service role en servidor y resolver `registrado_por`. |
| Validación | `lib/validation.ts` | Esquemas Zod, normalización y mensajes de error. |
| Excel | `lib/excel-import.ts` | Lectura de libro, detección de hoja, normalización de encabezados y fechas. |
| DOCX | `lib/docx-template.ts` | Rellenar plantilla `templates/diploma-template.docx` con docxtemplater. |
| PDF | `lib/pdf-diploma.ts` | Generar PDF A4 horizontal con QR usando pdf-lib y qrcode. |
| Códigos | `lib/diploma-code.ts` | Generar códigos únicos de diploma y verificación. |
| Rate limit | `lib/rate-limit.ts` | Límite 20 solicitudes/min por IP con Supabase y respaldo en memoria. |
| Seguridad HTTP | `next.config.mjs`, `proxy.ts` | CSP, X-Frame-Options, nosniff, Referrer-Policy, HSTS, etc. |
| Base de datos | `database/initial_schema.sql`, `database/migrations/*.sql` | Esquema, RLS, funciones SQL, bucket y políticas. |
| Plantillas | `templates/diploma-template.docx`, `public/templates/plantilla-diplomas.xlsx` | Plantilla institucional DOCX y plantilla Excel de carga masiva. |

### 2.3 Mapa de rutas

| Ruta | Tipo | Comportamiento actual |
|---|---|---|
| `/` | Página | Redirige a `/panel`. |
| `/panel` | Página | Panel administrativo abierto (sin login). |
| `/dashboard` | Página | Redirige a `/panel` (compatibilidad). |
| `/login` | Página | Redirige a `/panel` (compatibilidad). |
| `/verificar` | Página | Verificación pública; acepta `?token=` o `?dni=`. |
| `GET /api/diplomas` | API | Lista paginada (25 por página) con búsqueda `q` y `page`. Usa service role. |
| `POST /api/diplomas` | API | Registra diploma individual, genera DOCX/PDF, sube a Storage. |
| `PATCH /api/diplomas/[id]` | API | Actualiza datos de persona/diploma (solo campos enviados). |
| `DELETE /api/diplomas/[id]` | API | Anula diploma (`estado = 'anulado'`). |
| `GET /api/diplomas/[id]/docx` | API | Descarga DOCX desde Storage. |
| `GET /api/diplomas/[id]/pdf` | API | Descarga PDF desde Storage (`?inline=1` para vista previa embebida). |
| `POST /api/diplomas/masivo?mode=preview` | API | Analiza el Excel sin emitir: resumen, errores por fila, duplicados y valores normalizados. |
| `POST /api/diplomas/masivo?mode=process` | API | Confirma y genera los diplomas de las filas válidas; devuelve resultado por fila. |
| `POST /api/diplomas/preview` | API | Genera un PDF de vista previa con códigos temporales sin guardar en BD ni Storage. |
| `GET /manual` | Página | Manual de uso integrado en la aplicación. |
| `GET /api/stats` | API | Totales generado/verificado/anulado. |
| `POST /api/verify` | API | Verificación pública por DNI/token; rate limit 20/min por IP. |
| `GET /templates/plantilla-diplomas.xlsx` | Estático | Plantilla Excel descargable. |

### 2.4 Modelo de datos

```
auth.users (Supabase, opcional para login)
     │ 1:1
public.administradores
  id UUID PK/FK auth.users
  nombres, apellidos, correo, rol (principal|secundario), activo
     │ 1:N (registrado_por)
public.diplomas
  id UUID PK
  persona_id UUID FK → personas.id
  registrado_por UUID FK → administradores.id
  codigo_diploma VARCHAR(50) UNIQUE
  codigo_verificacion VARCHAR(100) UNIQUE
  tipo_diploma, rol, categoria, titulo_o_logro, descripcion
  institucion_emisora, facultad, escuela_profesional, carrera, modalidad, tema
  fecha_emision DATE NOT NULL, fecha_evento DATE
  numero_resolucion, qr_url, archivo_docx_url, archivo_pdf_url
  estado CHECK (generado|verificado|anulado)
  observaciones, created_at, updated_at
     │ N:1
public.personas
  id UUID PK, dni VARCHAR(8) UNIQUE, nombres, apellido_paterno,
  apellido_materno, nombre_completo, correo, telefono, fecha_nacimiento,
  created_at, updated_at

public.rate_limits
  id BIGSERIAL PK, key TEXT, created_at TIMESTAMPTZ
```

**Funciones SQL relevantes**

- `public.verify_diploma(p_input TEXT)`: `SECURITY DEFINER`, devuelve solo datos públicos y excluye anulados. Ejecutable por `anon` y `authenticated`.
- `public.get_admin_diplomas_page(p_query, p_limit, p_offset)`: búsqueda/paginación en servidor, `SECURITY INVOKER`; el panel la invoca con service role (todas las filas visibles) y `authenticated` puede ejecutarla según RLS.
- `public.is_active_admin(uid)` / `public.is_principal_admin(uid)`: soporte de políticas RLS.

**Storage**

- Bucket privado `diplomas`.
- Objetos: `docx/{codigo_diploma}-{dni}.docx` y `pdf/{codigo_diploma}-{dni}.pdf`.
- Políticas de Storage permiten SELECT/INSERT/DELETE solo a administradores activos (`authenticated`); el backend con service role administra los archivos.

### 2.5 Decisiones de arquitectura

| Decisión | Motivo |
|---|---|
| Next.js App Router + Route Handlers | Un solo proyecto para UI y API; despliegue serverless sencillo. |
| Panel abierto sin login (`/panel`) con service role en servidor | Requerimiento explícito actual: acceso directo por URL única sin claves. La `service_role` nunca llega al navegador. |
| Mantener fila en `public.administradores` y resolver `registrado_por` | Integridad referencial existente; se usa `PANEL_ADMIN_ID` o el primer administrador activo. |
| DOCX con plantilla + docxtemplater | Respeta el diseño institucional y los marcadores `[Campo]`. |
| PDF generado con pdf-lib + QR | Entrega inmediata de un comprobante verificable sin depender de Word. |
| Verificación pública vía RPC `verify_diploma` | Evita exponer tablas completas a `anon`; solo devuelve datos mínimos. |
| Rate limiting en `/api/verify` | Mitiga abuso del endpoint público (20 req/min por IP). |
| Validación con Zod y normalización previa | Evita datos inválidos y errores de base de datos. |
| Parser Excel tolerante | Acepta encabezados legibles de la plantilla (`DNI (*)`) y encabezados canónicos (`dni`). |
| Zona horaria/fechas | Fechas se almacenan `YYYY-MM-DD` y se formatean en español para documentos. |

---

## 3. Diseño del sistema

### 3.1 Diseño por capas

```
UI (React Client Components)
  │ fetch / formularios
  ▼
Route Handlers (servidor, runtime nodejs)
  │ Zod + normalize + reglas de negocio
  ▼
lib/* (docx-template, pdf-diploma, excel-import, validation, diploma-code, panel)
  │
  ▼
Supabase (PostgreSQL / RPC / Storage)
```

### 3.2 Diseño de la interfaz

- **`/panel`**
  - Cabecera con título y aviso de acceso directo.
  - Botón **Actualizar datos**.
  - Tarjeta de estadísticas: total, generados, verificados, anulados.
  - Formulario **Registrar diploma individual** (DNI, nombres, apellidos, tipo, rol, fechas, facultad, escuela, carrera, modalidad, tema, título, descripción, observaciones).
  - Tarjeta **Carga masiva desde Excel** con enlace de descarga de plantilla, selector de archivo y listado de errores por fila.
  - Tabla de diplomas con búsqueda (DNI, nombre, código, título), paginación de 25, descarga DOCX/PDF y botón **Anular**.
  - Mensajes de éxito/error visibles.
- **`/verificar`**
  - Campo para DNI o código de verificación.
  - Autoverificación al entrar con `?token=` (QR) o `?dni=`.
  - Muestra beneficiario, código, tipo/estado, título, carrera/modalidad, institución y fecha; o mensaje de no encontrado/invalidado.
- **Estilo:** CSS global en `app/globals.css`; sin dependencias de UI externas.

### 3.3 Diseño de la API y validaciones

- `diplomaCreateSchema`: DNI 8 dígitos, nombres/apellidos mínimos, tipo obligatorio, título hasta 255, fecha de emisión ISO real, fecha de evento opcional real, textos opcionales con límites.
- `diplomaUpdateSchema`: actualización parcial; solo aplica campos presentes; sanitiza cadenas vacías.
- `verifyInputSchema`: consulta de 6 a 100 caracteres.
- Errores de API homogéneos: `{ "error": "mensaje" }` con status 400/404/409/422/429/500.
- Carga masiva:
  1. Valida extensión y tamaño (≤ 10 MB).
  2. Lee el libro y busca la primera hoja con columna DNI.
  3. Normaliza encabezados (tildes, mayúsculas, símbolos como `(*)`) y aliases.
  4. Convierte fechas seriales de Excel, `DD/MM/AAAA` o ISO.
  5. Procesa fila por fila; las filas inválidas se reportan como `Fila N: motivo` sin detener el lote.
- Generación de documentos:
  - DOCX: `buildTemplateData` arma marcadores (`Tipo_Doc`, `Rol`, `Codigo Diploma`, `Nombres`, `Apellido paterno`, `Apellido Materno`, `Facultad`, `Escuela profesional`, `Tema`, `Fecha de evento`, `Fecha de emisión`). `[Tema]` prioriza el campo `tema` y usa `tituloLogro` como respaldo.
  - PDF: A4 horizontal (842×595), textos con Helvetica, código de diploma/verificación y QR de 150×150 que apunta a `{NEXT_PUBLIC_APP_URL}/verificar?token={codigo_verificacion}`.

### 3.4 Diseño de seguridad (estado actual)

| Control | Estado |
|---|---|
| Acceso al panel sin credenciales | **Activo por requerimiento** (ruta `/panel`). |
| Service role | Solo servidor (`lib/supabase/admin.ts`, `server-only`); nunca en `NEXT_PUBLIC_*`. |
| RLS | Activo en PostgreSQL y Storage; el backend usa service role para operar; la verificación pública usa RPC acotada. |
| CSP y cabeceras | Activas en `next.config.mjs` y `proxy.ts`. |
| Validación de entradas | Zod + normalización. |
| Rate limiting | 20 req/min por IP en `/api/verify`. |
| Errores | Mensajes genéricos sin detalles internos. |
| Secretos | `.env.local` ignorado por Git; credenciales antiguas deben rotarse. |

**Riesgos y mitigaciones recomendadas**

1. Cualquiera con la URL puede entrar al panel → usar URL no obvia, restringir por red/VPN/Basic Auth en el proxy de hosting, o reactivar autenticación.
2. `service_role` tiene permisos totales → mantenerla solo en variables de entorno del servidor y rotarla si se filtra.
3. No hay auditoría de cambios → agregar tabla de auditoría y registrar usuario/acción.
4. Rate limit con tabla accesible por anon → mover a RPC `SECURITY DEFINER` o limitar políticas de `rate_limits`.

---

## 4. Flujo de trabajo

### 4.1 Flujo operativo del administrador

```
Operador abre /panel
   ├── Registro individual
   │     Formulario → POST /api/diplomas
   │       → validación Zod
   │       → upsert personas (por DNI)
   │       → generar codigo_diploma + codigo_verificacion únicos
   │       → render DOCX (plantilla) → subir a Storage
   │       → generar PDF con QR → subir a Storage
   │       → insert diplomas (estado generado)
   │       → respuesta con código y QR
   │
   ├── Carga masiva
   │     Excel → POST /api/diplomas/masivo
   │       → validar archivo/extensión/tamaño
   │       → detectar hoja y normalizar filas
   │       → por cada fila repetir flujo individual
   │       → devolver totalRows/created/failed/warnings
   │
   ├── Consulta
   │     GET /api/diplomas?q=&page= → RPC get_admin_diplomas_page
   │     GET /api/stats → conteos por estado
   │     Descargar DOCX/PDF → GET /api/diplomas/[id]/docx|pdf
   │
   └── Anulación
         DELETE /api/diplomas/[id] → estado = anulado
```

### 4.2 Flujo de verificación pública

```
Persona escanea QR o abre /verificar
   → /verificar?token=CODIGO (o ingresa DNI/código)
   → POST /api/verify { query }
      → rate limit (20/min por IP)
      → RPC verify_diploma(p_input)
      → si existe y no está anulado: devuelve datos públicos
      → si no: 404 "Diploma no encontrado o invalidado."
   → UI muestra "Diploma válido" y detalle
```

### 4.3 Flujo de desarrollo y despliegue

```
1. Desarrollo local
   npm install
   configurar .env.local (URL Supabase, anon key, service role, APP_URL)
   npm run dev → http://localhost:3000/panel

2. Calidad
   npm run typecheck
   npm run lint
   npm test
   npm run build

3. Base de datos (una vez por proyecto Supabase)
   database/initial_schema.sql
   database/migrations/20260930_add_rol_to_diplomas.sql
   database/migrations/20261012_admin_diplomas_search_pagination.sql
   crear administrador en Auth + public.administradores
   verificar bucket privado "diplomas"

4. Git y despliegue
   git status / git diff
   git add . && git commit -m "..."
   git push origin main
   Vercel (proyecto vinculado) debe construir desde el repositorio y commit correctos,
   con las variables de entorno de producción configuradas.
```

### 4.4 Flujo de datos de la carga masiva

```
Archivo .xlsx/.xls (≤ 10 MB)
  → XLSX.read
  → buscar hoja con encabezado DNI (no asumir hoja 1)
  → canonicalHeader(): "Título o Logro (*)" → "titulo_o_logro"
  → normalizeBulkRow(): aliases, DNI numérico con ceros, fechas
  → diplomaCreateSchema.safeParse()
  → [válida] procesar diploma
  → [inválida] warnings.push("Fila N: ...")
```

### 4.5 Flujo de la aplicación estática complementaria (`ProyectoDiplomas`)

Se conserva como herramienta local sin servidor en `/home/joseph/Escritorio/ProyectoDiplomas`:

```
index.html + JS modules
  → carga librerías locales de /vendor (JSZip, PizZip, docxtemplater, SheetJS, docx-preview)
  → seleccionar plantilla DOCX → detectar marcadores [Campo]
  → importar Excel (hoja 1) → validar/autocorregir
  → vista previa con docx-preview
  → descargar DOCX individual o ZIP del lote
```

No usa base de datos ni red; todos los datos se procesan en el navegador.

---

## 5. Variables de entorno

| Variable | Ámbito | Obligatoria | Uso |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Cliente/servidor | Sí | URL del proyecto Supabase. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Cliente/servidor | Sí | Verificación pública y rate limiting. |
| `SUPABASE_SERVICE_ROLE_KEY` | Solo servidor | **Sí** | Panel abierto: CRUD de diplomas, Storage y RPC. |
| `NEXT_PUBLIC_APP_URL` | Cliente/servidor | Sí | Base de la URL del QR. |
| `SUPABASE_STORAGE_DIPLOMAS_BUCKET` | Servidor | No | Bucket de archivos (por defecto `diplomas`). |
| `PANEL_ADMIN_ID` | Servidor | No | UUID en `public.administradores` para `registrado_por`; si falta, usa el primer admin activo. |

---

## 6. Documentos relacionados

- `docs/LEVANTAMIENTO_Y_CALIDAD.md` — levantamiento de información, requisitos, plan y resultados de pruebas/calidad.
- `docs/ESTADO_GIT_Y_DESPLIEGUE.md` — estado de Git, repositorio remoto, Vercel y despliegue actual.
- `docs/diagnostico-2026-12-31.md` — diagnóstico técnico inicial y correcciones realizadas.
- `docs/LOGICA.md` — lógica de negocio y casos de uso (documento previo; la parte de login queda reemplazada por acceso directo).
- `docs/seguridad.md` — controles y recomendaciones de seguridad actualizados.
- `docs/requerimientos-sistema.md` — requerimientos actualizados.


---

## 7. Actualización 2026-12-31 — Vista previa, manual y carga masiva

### 7.1 Vista previa de documentos

- **Vista previa en vivo (plantilla institucional real):** `app/dashboard/diploma-preview.tsx` + `app/dashboard/docx-viewer.tsx` renderizan en el navegador el DOCX generado desde `templates/diploma-template.docx` con `docx-preview`. El formulario actualiza la vista previa con debounce; los campos vacíos se completan con valores de ejemplo y el código aparece como `VISTA-PREVIA`.
- **Endpoint de vista previa DOCX:** `POST /api/diplomas/preview/docx` llena la plantilla institucional y devuelve el DOCX inline sin validar campos obligatorios ni escribir en Supabase. Sirve para el formulario individual.
- **Vista previa de diplomas emitidos:** botón **Vista previa** en cada fila del listado que descarga el DOCX almacenado (`/api/diplomas/[id]/docx`) y lo renderiza en un modal con la misma plantilla institucional.
- **Ampliar vista previa:** abre el mismo DOCX institucional en un modal más grande (`DocxViewer`) antes de registrar.
- **Endpoint PDF resumen (opcional):** `POST /api/diplomas/preview` sigue disponible para generar el PDF resumido con códigos temporales; la UI principal usa la vista previa DOCX de la plantilla institucional.
- **CSP/frames:** se configuró `frame-src 'self' blob:` y `frame-ancestors 'self'` / `X-Frame-Options: SAMEORIGIN` para permitir vistas previas propias sin abrir la aplicación a marcos externos.
- **PDF mejorado:** `lib/pdf-diploma.ts` usa el tipo de documento como título, muestra rol, tema, carrera y modalidad, y ajusta texto largo con ajuste de tamaño y líneas envueltas.

### 7.2 Manual de uso

- Página `/manual` (`app/manual/page.tsx`) con acceso desde el panel y desde el manual de verificación.
- Guía en Markdown: `docs/MANUAL_DE_USUARIO.md`.
- Incluye: acceso, registro individual, carga masiva en dos pasos, columnas del Excel, listado/búsqueda/anulación, verificación pública, errores frecuentes y buenas prácticas.

### 7.3 Carga masiva mejorada (dos pasos)

```
Seleccionar archivo
  → POST /api/diplomas/masivo?mode=preview
      → validar extensión (.xlsx/.xls), tamaño ≤ 10 MB y límite de filas (BULK_MAX_ROWS, 300 por defecto)
      → readBulkWorkbook(): detecta hoja con columna DNI
      → validateBulkRows(): normaliza, valida con Zod, detecta duplicados (DNI+tipo+título+fecha+tema)
      → devuelve totalRows, validRows, invalidRows, duplicateRows, warnings, filas
  → UI muestra resumen, tabla de vista previa y permite descargar reporte CSV de errores
  → POST /api/diplomas/masivo?mode=process
      → reprocesa y emite solo filas válidas (persona → códigos → DOCX/PDF → Storage → diplomas)
      → devuelve created, failed, warnings y results por fila (estado, código o error)
      → actualiza listado y estadísticas
```

- Componente dedicado: `app/dashboard/bulk-upload.tsx` (pasos visuales, estados de carga, tabla de análisis, tabla de resultados, descarga CSV).
- Lógica reutilizable en `lib/excel-import.ts` (`validateBulkRows`, `getBulkMaxRows`).
- Los duplicados dentro del archivo no se emiten y se informan.
- Los errores no detienen el lote: las filas válidas sí se generan y las fallidas se reportan por fila.


---

## 8. Compatibilidad con la plantilla UC y archivos de ejemplo (2026-12-31)

- **Plantilla UC (`plantilla-diplomas-uc.xlsx`, 11 columnas)** soportada en carga masiva:
  `Tipo_Doc`, `Nombres`, `Apellido Paterno`, `Apellido Materno`, `Rol`, `Tema`, `Escuela Profesional`, `Facultad`, `Fecha de Emisión`, `Fecha de Evento`, `Código Diploma`.
- **DNI opcional en carga masiva:** `diplomaBulkSchema` permite DNI vacío; `personas.dni` es nullable en SQL; en el alta individual se sigue exigiendo DNI.
- **Código Diploma informado:** si el Excel lo trae, se valida que no exista y se usa en DOCX/PDF/DB; si falta, se genera `UC-AAAA-XXXXXX`.
- **Verificación pública:** la función `verify_diploma` busca por `dni`, `codigo_verificacion` o `codigo_diploma`; la UI acepta DNI, código de diploma o token QR.
- **Migración:** `database/migrations/20261231_soporte_plantilla_uc.sql`.
- **Parser de Excel robusto:** `readBulkWorkbook` busca la fila de encabezados reales en las primeras filas de cada hoja (soporta la plantilla UC, la plantilla general y archivos antiguos divididos con fila `A, B, C...`), y conserva el número de fila real de Excel.
- **Advertencias:** fecha de evento posterior a la emisión se informa como advertencia sin bloquear.
- **Duplicados:** por `Código Diploma` cuando existe; si no, por DNI/tipo/título/fecha/tema/fecha evento.
- **Respaldo FastAPI antiguo:** contiene ejemplos de “Certificado de Título Profesional” con otros campos (`carrera`, `modalidad`, `titulo_trabajo`, `asesor`, `fecha`); se conserva como referencia histórica y no se mezcla con la plantilla UC. Detalle en `docs/REVISION_EJEMPLOS_UC.md`.


---

## 9. Configuración del evento y plantilla de dos páginas (2026-12-31)

- **Tabla `public.configuracion_evento`** (fila única `id = 1`): institución, facultad, programa, evento, fecha_evento, fecha_emision, ciudad, firmante_nombre, firmante_cargo, firmante_organizacion, fecha_firma, tipo_documento. Solo accesible por service role (RLS sin políticas públicas).
- **API:** `GET /api/configuracion` y `PUT /api/configuracion`; validación Zod en `lib/event-config.ts`; lectura en servidor `lib/event-config-server.ts`.
- **Panel:** componente `app/dashboard/event-config-card.tsx` (“Configuración del evento e institución”).
- **Aplicación de defaults:** `applyEventDefaults` completa tipo, facultad, escuela/programa, tema/evento, fecha de evento, fecha de emisión y título en emisión individual, vista previa, PDF y carga masiva (`validateBulkRows(rawRows, config)`).
- **Marcadores nuevos de plantilla:** `[Evento]`, `[Institucion]`, `[Ciudad]`, `[Firmante]`, `[NombreFirmante]`, `[CargoFirmante]`, `[Programa]`.
- **Plantilla DOCX de 2 páginas (reconstruida con el formato FESTIHACK):** `templates/diploma-template.docx` sigue el formato de los diplomas emitidos para FESTIHACK DEVFEST:
  - Página 1 (anverso): logo Universidad Continental arriba a la derecha, título `DIPLOMA` azul, “otorgado a:”, nombre con línea inferior, frase de participación (rol visible solo si no es PARTICIPANTE), fecha “Huancayo, [Fecha de emisión]”, bloque de firma con sello+imagen de firma y texto de firmante, y barras decorativas negras al pie.
  - Página 2 (reverso): tabla de 8 filas (Institución, Facultad, Fecha del Diploma, Fecha de Evento, Evento, Diploma N° / Código, Otorgado a, Diploma como) y recuadro de texto legal al pie.
  - Dimensiones originales 792×612 pt (Letter horizontal; 15840×12240 twips), 2 páginas exactas, sin secciones vacías.
  - Imágenes de logo y firma extraídas del lote de referencia e incrustadas en la plantilla; se conservan las proporciones y posiciones.
  - Nuevos marcadores usados: `[ConectorRol]`, `[RolVisible]`, `[Evento]`, `[Institucion]`, `[Firmante]`, `[CargoFirmante]`, `[FirmanteOrg]`, `[FechaFirma]`, `[Programa]`, etc.
- **Migración:** `database/migrations/20261231_configuracion_evento.sql`.
- **Análisis FESTIHACK:** `docs/ANALISIS_FESTIHACK_DEVFEST.md` (396 PDFs, datos repetidos, roles, numeración y hallazgos).
