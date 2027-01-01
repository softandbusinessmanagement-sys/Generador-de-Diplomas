# Levantamiento de información, pruebas y calidad de software

**Proyecto:** Diplomas Web UC — Universidad Continental  
**Fecha:** 2026-12-31  
**Alcance:** revisión de todas las versiones encontradas en el equipo, corrección de errores, modo de acceso directo sin login y validación local completa.

---

## 1. Levantamiento de información

### 1.1 Fuentes revisadas

| Fuente | Ruta | Resultado |
|---|---|---|
| Repositorio Git principal | `/home/joseph/DiplomasWeb` | Next.js 16 + TypeScript + Supabase. Rama `main`, remoto `JosephH-19/DiplomasWeb` (privado). |
| Aplicación estática local | `/home/joseph/Escritorio/ProyectoDiplomas` | Generador DOCX/Excel/ZIP 100 % navegador. Sin Git. |
| Respaldo FastAPI | `/home/joseph/Descargas/DiplomasWeb-20261201T013414Z-1-001/...` | Versión antigua (FastAPI + PostgreSQL/Supabase + frontend estático). |
| Repo esqueleto | `/home/joseph/Nuevo-Diplomas-web` | Solo README, requirements y `.env`; sin código. |
| Plantillas | `~/Descargas/plantilla-diplomas*.xlsx`, `~/DiplomasWeb/templates`, `~/Escritorio/ProyectoDiplomas/templates` | Plantilla DOCX UC con marcadores `[Tipo_Doc]`, `[Nombres]`, `[Apellido paterno]`, etc.; plantillas Excel de ejemplo. |
| Configuración de despliegue | `~/DiplomasWeb/.vercel/repo.json` | Proyecto Vercel vinculado: `generador-de-diplomas`. |
| Estado Git | `git status`, `git log`, `git remote -v` | Cambios locales sin commit; `origin/main` en `f8d460e` (2026-10-21). |

### 1.2 Hallazgos principales del levantamiento

1. **Servicios en la nube caídos**
   - `cbxiirgoowydaynklfiz.supabase.co` (`.env.local` actual): NXDOMAIN.
   - `dvajtazxawnwosayposf.supabase.co` (guía antigua): NXDOMAIN.
   - `orjlgzrftjrvgwdvotaw.supabase.co` (FastAPI): NXDOMAIN; pooler `tenant/user not found`.
   - Railway `registrodediplomas-production.up.railway.app`: HTTP 404.
2. **Despliegue Vercel no corresponde a este repositorio**
   - `https://generador-de-diplomas.vercel.app` responde 200, pero su HTML es otro proyecto (`<title>Diploma Generator</title>`, React vía `aistudiocdn.com`).
   - `/login`, `/verificar`, `/api/stats` y `/panel` devuelven 404 en ese dominio.
   - Conclusión: lo que está publicado en ese proyecto **no es** la aplicación Next.js de `~/DiplomasWeb`.
3. **El repositorio Git no tiene los cambios locales**
   - Todo lo corregido está en el working tree; no hay commits nuevos.
   - El repositorio GitHub es privado y no hay `gh` operativo ni credenciales válidas para `git fetch/push` (el helper apunta a un binario inexistente).
4. **Versión estática rota**
   - `/vendor` vacío (faltaban todas las librerías), CSP bloqueaba estilos inline, `total is not defined` en la tabla y parámetros incorrectos en docx-preview.
   - Corregida y validada en navegador real.
5. **Errores críticos en la versión Next.js**
   - Verificación siempre 429, estadísticas siempre 500, plantilla Excel mal generada, fechas inválidas aceptadas, entre otros (detalle en `docs/diagnostico-2026-12-31.md`).

### 1.3 Actores y roles

| Actor | Necesidad | Acceso actual |
|---|---|---|
| Operador administrativo | Registrar, cargar, buscar, descargar y anular diplomas | `/panel` (acceso directo, sin credenciales). |
| Público / verificador | Confirmar autenticidad de un diploma | `/verificar` o escaneo de QR. |
| Sistema / backend | Persistir datos, generar y almacenar documentos | Supabase (service role en servidor para panel; anon para verificación). |

### 1.4 Requerimientos funcionales actualizados

| ID | Requerimiento | Estado |
|---|---|---|
| RF-001 | Acceso directo al panel mediante URL única `/panel` sin usuario/contraseña | Implementado |
| RF-002 | Redirección de `/`, `/login`, `/dashboard` a `/panel` | Implementado |
| RF-003 | Registro individual de diplomas con validación Zod | Implementado |
| RF-004 | Carga masiva desde Excel (`.xlsx`, `.xls`, ≤ 10 MB) con reporte de filas con error | Implementado |
| RF-005 | Generación de DOCX desde plantilla institucional y PDF con QR | Implementado |
| RF-006 | Almacenamiento privado de archivos en Supabase Storage | Implementado |
| RF-007 | Listado paginado (25), búsqueda por DNI/nombre/código/título y estadísticas | Implementado |
| RF-008 | Anulación lógica de diplomas (estado `anulado`) | Implementado |
| RF-009 | Verificación pública por DNI o código de verificación (QR) | Implementado |
| RF-010 | Rate limiting de 20 solicitudes/min por IP en verificación | Implementado |
| RF-011 | Descarga de plantilla Excel y DOCX/PDF | Implementado |
| RF-012 | Actualización parcial de datos de diploma/persona vía API | Implementado (sin regenerar DOCX/PDF) |
| RF-013 | Autenticación de administradores con Supabase Auth | **Deshabilitada temporalmente** por requerimiento |

### 1.5 Requerimientos no funcionales

| ID | Requerimiento | Estado / evidencia |
|---|---|---|
| RNF-001 | Compilar y tipar sin errores | `tsc --noEmit` OK; `next build` OK. |
| RNF-002 | Calidad estática | ESLint 9 OK. |
| RNF-003 | Pruebas automatizadas | 11 pruebas unitarias/integración + E2E Playwright. |
| RNF-004 | Seguridad de secretos | Service role solo en servidor; `.env.local` ignorado por Git. |
| RNF-005 | Dependencias sin vulnerabilidades conocidas | `npm audit` = 0 vulnerabilidades. |
| RNF-006 | Integridad de datos | RLS, constraints, triggers `updated_at`, validación de fechas reales. |
| RNF-007 | Despliegue reproducible | Requiere crear Supabase, configurar variables y publicar commit en Vercel. |

### 1.6 Reglas de negocio

1. El DNI debe tener 8 dígitos numéricos; en Excel numérico se restauran ceros iniciales.
2. Una persona puede tener varios diplomas.
3. `codigo_diploma` y `codigo_verificacion` son únicos.
4. Los estados válidos son `generado`, `verificado`, `anulado`.
5. Un diploma anulado no se devuelve en la verificación pública.
6. La verificación pública solo muestra datos no sensibles (sin `codigo_verificacion`).
7. Cada diploma se asocia a un administrador en `registrado_por`; sin login se usa `PANEL_ADMIN_ID` o el primer administrador activo.
8. La fecha de emisión es obligatoria y debe ser una fecha real; la fecha de evento es opcional y también real.
9. Los archivos se guardan en rutas `docx/{codigo}-{dni}.docx` y `pdf/{codigo}-{dni}.pdf`.

### 1.7 Riesgos y supuestos

| Riesgo | Impacto | Mitigación actual / recomendada |
|---|---|---|
| Panel público sin autenticación | Alto | Temporal por requerimiento. Proteger URL/red o reactivar Auth. |
| `SUPABASE_SERVICE_ROLE_KEY` expuesta | Crítico | Solo servidor; nunca `NEXT_PUBLIC_*`; rotar si hay duda. |
| Proyecto Supabase actual eliminado | Bloqueante | Crear proyecto nuevo y aplicar SQL; actualizar `.env.local`. |
| Vercel apunta a otro proyecto/app | Alto | Revisar settings del proyecto y redesplegar desde este repo. |
| Credenciales antiguas en `.env` versionados | Alto | Rotar contraseñas/secretos de Supabase y `SECRET_KEY`. |
| Dependencia `xlsx` desde CDN de SheetJS | Medio | La versión 0.20.3 corrige vulnerabilidades; verificar acceso de red en el hosting. |
| Lotes muy grandes en serverless | Medio | Límite de 10 MB por archivo; considerar límite de filas/cola asíncrona. |
| PDF resumido no idéntico al DOCX | Bajo | Si se requiere fidelidad visual, convertir DOCX→PDF o ampliar plantilla PDF. |

---

## 2. Aseguramiento de la calidad

### 2.1 Herramientas y estándares

- **TypeScript estricto** (`strict: true`).
- **ESLint 9** con `eslint-config-next` 16.5.3 (flat config en `eslint.config.mjs`).
- **Pruebas unitarias/integración:** `node:test` + `tsx`.
- **E2E:** Playwright Core con Chromium headless.
- **Base de datos:** PostgreSQL 18 local con stubs de Supabase (`auth`, `storage`, roles `anon/authenticated`) para validar SQL/RLS.
- **Auditoría de dependencias:** `npm audit --omit=dev`.
- **Dependencias clave:** Next.js 16.5.3, React 19.3.1, Supabase JS 2.117.x, docxtemplater 3.71, pdf-lib 1.17.1, Zod 4.6.6, SheetJS 0.20.3.

### 2.2 Casos de prueba automatizados (`tests/`)

| Archivo | Casos | Resultado |
|---|---|---|
| `tests/validation.test.ts` | Acepta diploma válido, normaliza vacíos, rechaza DNI inválido y fechas inexistentes, actualización parcial | 3/3 OK |
| `tests/excel-import.test.ts` | Canonicalización de encabezados, importación de la plantilla descargable real, DNI numérico con ceros, fechas Excel/DD-MM-AAAA/ISO, encabezados alternativos | 4/4 OK |
| `tests/generators.test.ts` | Formato de códigos, `buildTemplateData` (tema y fechas en español), render DOCX sin marcadores pendientes, PDF válido de 1 página con QR | 4/4 OK |
| **Total** | | **11/11 OK** |

### 2.3 Validaciones ejecutadas en esta iteración

| Validación | Comando / método | Resultado |
|---|---|---|
| Typecheck | `npm run typecheck` | OK |
| Lint | `npm run lint` | OK |
| Pruebas | `npm test` | 11/11 OK |
| Build producción | `npm run build` | OK — rutas `/`, `/panel`, `/dashboard`, `/login`, `/verificar` y APIs `/api/diplomas*`, `/api/stats`, `/api/verify` |
| Auditoría | `npm audit --omit=dev` | 0 vulnerabilidades |
| SQL + RLS | PostgreSQL 18 local + `initial_schema.sql` + 2 migraciones | Aplican sin errores; RLS, RPC, búsqueda/paginación, Storage y rate limits verificados |
| E2E Next.js (Supabase simulado) | Playwright: `/` → `/panel`, registro individual, DOCX/PDF, carga masiva con fila inválida, estadísticas, búsqueda, anulación, verificación QR/DNI, rechazo de anulado, rate limit 20/21→429, acceso sin cookies | Todo OK; 0 errores de consola, 0 peticiones fallidas |
| E2E ProyectoDiplomas | Playwright: plantilla, Excel de 3 filas, vista previa, descarga DOCX y ZIP de 3 archivos | Todo OK |
| Pruebas núcleo estáticas | `node --test tests/core.test.mjs` | 1/1 OK |

### 2.4 Verificación de flujos E2E (Next.js)

1. **Acceso directo:** `/` redirige 307 a `/panel`; `/login` y `/dashboard` también.
2. **Registro individual:** se crea persona y diploma; códigos con formato `UC-AAAA-XXXXXX` y token de 48 hex.
3. **Documentos:** DOCX descargado contiene nombres, código, tema y fecha formateada, sin marcadores `[...]`; PDF inicia con `%PDF-`.
4. **Carga masiva:** 1 fila válida + 1 inválida → mensaje `1/2 registros creados. Fallidos: 1` y advertencia `Fila 3`.
5. **Estadísticas:** total 2, generados 2; tras anular: anulados 1.
6. **Búsqueda:** filtro por nombre devuelve 1 resultado.
7. **Anulación:** cambia estado a `anulado`.
8. **Verificación pública:** por `?token=` y `?dni=` muestra “Diploma válido”; un anulado devuelve 404.
9. **Rate limiting:** solicitudes 1–20 permitidas (404 de verificación), solicitud 21 → 429.
10. **Sin sesión/cookies:** el panel y las APIs siguen respondiendo por el modo abierto.

### 2.5 Calidad del código y deuda técnica

**Buenas prácticas aplicadas**

- Validación centralizada con Zod.
- Separación `app/` (UI/API), `lib/` (lógica), `database/` (SQL), `docs/`, `tests/`.
- Cliente privilegiado aislado en `lib/supabase/admin.ts` con `server-only`.
- Errores homogéneos y sin filtrar detalles internos.
- Manejo de archivos con límite de tamaño y limpieza de archivos si falla el registro.
- Plantilla Excel generada de forma determinista con `aoa_to_sheet` y hoja `DATOS` primero.
- Pruebas que usan la plantilla real generada, no solo mocks.

**Deuda técnica / mejoras recomendadas**

1. Reactivar autenticación o proteger `/panel` con Basic Auth/VPN/allowlist cuando termine la etapa abierta.
2. Añadir auditoría de acciones administrativas (quién/cuándo/qué).
3. Regenerar DOCX/PDF cuando se actualiza un diploma (`PATCH` actualmente no regenera).
4. Añadir límite de filas por carga masiva y procesamiento asíncrono si crece el volumen.
5. Sustituir/limitar `rate_limits` con RLS más restrictiva o RPC `SECURITY DEFINER`.
6. Añadir pruebas de componentes UI y cobertura formal (por ejemplo `c8`/`vitest --coverage`).
7. Definir respaldo/restauración de Supabase y política de retención.
8. Unificar el PDF con el diseño exacto de la plantilla institucional (o convertir DOCX a PDF).
9. Configurar monitoreo de errores (Sentry) y alertas.
10. Revisar si la app estática `ProyectoDiplomas` debe integrarse o mantenerse como herramienta offline separada.

### 2.6 Criterios de aceptación

- [x] El panel entra directamente por `/panel` sin pedir credenciales.
- [x] `/`, `/login` y `/dashboard` redirigen a `/panel`.
- [x] Registro individual genera DOCX y PDF válidos y guarda registro.
- [x] Carga masiva acepta la plantilla descargable y reporta errores por fila.
- [x] Búsqueda, paginación, estadísticas y anulación funcionan.
- [x] Verificación pública por DNI/token funciona y rechaza anulados.
- [x] Build, typecheck, lint y pruebas pasan.
- [ ] Proyecto Supabase activo configurado en producción (pendiente: crear proyecto y aplicar SQL).
- [ ] Despliegue Vercel desde este repositorio verificado (pendiente: commit/push y corregir proyecto vinculado).


---

## 8. Iteración 2026-12-31 — Vista previa, manual y carga masiva

### 8.1 Nuevos requerimientos implementados

- Vista previa en vivo del diploma en el formulario individual (HTML referencial con datos actuales).
- Vista previa PDF del documento a emitir (`POST /api/diplomas/preview`) sin persistencia.
- Vista previa embebida del PDF de diplomas ya emitidos (`/api/diplomas/[id]/pdf?inline=1`).
- Manual de uso en `/manual` y `docs/MANUAL_DE_USUARIO.md`.
- Carga masiva en dos pasos: análisis previo sin emisión y confirmación posterior.
- Resumen de carga (total, válidas, con errores, duplicadas), tabla de filas, errores por fila, detección de duplicados, reporte CSV de errores y resultados por fila tras procesar.
- Límite configurable de filas por lote (`BULK_MAX_ROWS`, 300 por defecto, tope 2000).

### 8.2 Pruebas añadidas y resultados

| Suite | Casos nuevos | Resultado |
|---|---|---|
| `tests/bulk-import.test.ts` | Validación de filas/errores/duplicados, límite configurable, endpoint `masivo?mode=preview` | 3/3 OK |
| `tests/preview-api.test.ts` | PDF de vista previa válido, rechazo 422 de datos inválidos, rechazo de exceso de filas | 3/3 OK |
| Suites anteriores | validación, Excel, DOCX, PDF, códigos | 11/11 OK |
| **Total unitario/integración** | | **17/17 OK** |

E2E Playwright actualizado y ejecutado con Supabase simulado:

- Vista previa en vivo refleja los datos del formulario.
- Botón **Vista previa PDF** abre un iframe `blob:` y se cierra correctamente.
- Botón **Vista previa** de un diploma emitido carga `/api/diplomas/[id]/pdf?inline=1`.
- Carga masiva: **Analizar archivo** → `1 válida / 1 con error / 0 duplicadas`; descarga de reporte CSV; **Confirmar y generar 1 diploma** → `1/2 diplomas generados, 1 fallido`; tabla de resultados por fila.
- Página `/manual` responde 200 y contiene secciones de vista previa y carga masiva.
- Se corrigió CSP/X-Frame-Options para permitir iframes propios (`frame-src 'self' blob:`, `SAMEORIGIN`).
- Resultado final: **sin errores de consola, sin errores JS y sin peticiones fallidas de la aplicación**.

### 8.3 Deuda técnica vigente

- El procesamiento de carga masiva sigue siendo síncrono dentro de la función serverless; para lotes grandes conviene una cola/worker o límite más bajo según timeout del hosting.
- `PATCH /api/diplomas/[id]` no regenera DOCX/PDF emitidos.
- El panel sigue sin autenticación por requerimiento temporal.


### 8.4 Corrección de vista previa (plantilla institucional real)

La primera versión de la vista previa usaba un HTML referencial propio, distinto al formato institucional ya cargado en `templates/diploma-template.docx`. Se corrigió para renderizar el **DOCX real de la plantilla institucional** con `docx-preview`:

- `app/dashboard/docx-viewer.tsx`: componente reutilizable que descarga/genera un DOCX y lo renderiza en el navegador.
- `app/api/diplomas/preview/docx/route.ts`: llena la plantilla institucional con los datos del formulario (o valores de ejemplo si faltan) y devuelve el DOCX inline sin guardar nada.
- `app/dashboard/diploma-preview.tsx`: vista previa en vivo usando la plantilla real.
- La vista previa de diplomas emitidos ahora muestra el DOCX real (`/api/diplomas/[id]/docx`) en lugar del PDF resumido.
- Se ajustó el escalado del visor para mostrar la página completa en el panel lateral y en el modal.
- Pruebas añadidas: `POST /api/diplomas/preview/docx` con datos completos y parciales (2 casos nuevos, total **19/19** pruebas). E2E verificado con la plantilla renderizada en vivo, modal y vista previa de diploma emitido.


---

## 9. Revisión de los archivos de ejemplo y plantilla UC (2026-12-31)

Se revisaron:

- `/home/joseph/Descargas/DiplomasWeb-20261201T013414Z-1-001.zip` — respaldo FastAPI antiguo con 20 DOCX de ejemplo de Título Profesional (campos `carrera`, `modalidad`, `titulo_trabajo`, `asesor`, `fecha`); referencia histórica, no es la plantilla UC.
- `/home/joseph/Descargas/plantilla-diplomas-uc.xlsx` — plantilla objetivo de 11 columnas y 13 filas de ejemplo; implementada.
- `/home/joseph/Descargas/dividido_plantilla-diplomas.zip` — plantilla antigua dividida con fila de letras A..T antes de los encabezados; ahora el parser la soporta.

Resultados con `plantilla-diplomas-uc.xlsx`:

- 13 filas analizadas → **11 válidas, 2 con error (filas 13 y 14 por fechas 2024-11-32 y 2024-11-34), 0 duplicadas**.
- Advertencias de fecha de evento posterior a emisión (por ejemplo fila 5).
- Emisión de los 11 diplomas sin DNI conservando los códigos `UC-2024-001`…`UC-2024-011`.
- Verificación pública de `UC-2024-001` correcta.

Pruebas añadidas/actualizadas: `tests/excel-import.test.ts` (4 casos nuevos), fixture `tests/fixtures/plantilla-diplomas-uc.xlsx`, total **22/22 pruebas OK**; E2E con la plantilla UC completa OK.


---

## 10. Plantilla de dos páginas y configuración del evento (2026-12-31)

### Correcciones de la plantilla

- Se corrigió `templates/diploma-template.docx`: ahora tiene exactamente **2 páginas** (anverso y reverso) en lugar de 3 secciones/páginas con contenido mezclado y páginas en blanco.
- Se conservaron dimensiones originales (horizontal 15840×12240 twips) y las formas/logo originales del DOCX; solo se insertó el salto de página entre anverso y reverso y se eliminaron las secciones sobrantes.
- Prueba añadida en `tests/generators.test.ts`: valida 1 salto de página, 1 `sectPr`, dimensiones y posición anverso/reverso. Render verificado con `docx-preview` (2 páginas; página 1 sin tabla, página 2 con tabla+texto legal).

### Configuración del evento

- Nueva tabla `configuracion_evento` + migración `20261231_configuracion_evento.sql`.
- API `GET/PUT /api/configuracion`, tarjeta en `/panel`, aplicación de defaults en vista previa/emisión/carga masiva.
- Nuevos marcadores de plantilla para evento, institución, ciudad, firmante, cargo y programa.

### Análisis FESTIHACK DEVFEST

- Se revisaron 396 PDFs firmados, 2 páginas cada uno (Letter horizontal).
- Datos repetidos: Universidad Continental, Facultad Ingeniería, Programa Ingeniería de Sistemas e Informática, evento `FESTIHACK | DEVFEST - HUANCAYO 2025`, fecha evento 15/11/2025, fecha diploma 09/06/2026, ciudad Huancayo, firmante Felipe Nestor Gutarra Meza, cargo Decano Facultad de Ingeniería, tipo DIPLOMA.
- Variables: nombre completo, rol y número consecutivo 001–396; roles: 387 PARTICIPANTE, 3 ORGANIZADORA, 2 ORGANIZADOR, 3 PONENTE, 1 APOYO.
- Hallazgos de calidad: 393 nombres únicos (3 repetidos), numeración completa sin huecos, desfase de numeración de archivos en serie 2 (+9), archivo 005 con salto de línea en el reverso.
- Documento completo: `docs/ANALISIS_FESTIHACK_DEVFEST.md`.

### Pruebas actuales

- `npm test`: **27/27 OK** (incluye 4 casos nuevos de configuración del evento y 1 de plantilla de 2 páginas).
- E2E Playwright: guardar configuración del evento y verla reflejada en la vista previa; resto de flujos y plantilla UC OK.


## 11. Formato FESTIHACK en la plantilla (2027-01-01)

- Se reconstruyó `templates/diploma-template.docx` para que coincida con el formato de los PDFs FESTIHACK de referencia: logo UC arriba a la derecha, título azul, nombre con línea inferior, frase con evento/rol/fechas, bloque de firma con sello y firma, barras negras al pie; reverso con tabla de 8 filas (incluye Evento) y recuadro legal.
- Se extrajeron e incrustaron las imágenes de logo y firma desde el PDF de referencia; se conservaron dimensiones de página 792×612 pt.
- Se verificó con render real (docx-preview): exactamente 2 páginas; posiciones de logo, título, nombre, párrafo, fecha, firma, barras, tabla y texto legal ajustadas al PDF de referencia.
- Se añadieron a la configuración del evento: `firmanteOrganizacion` y `fechaFirma` (BD, API, panel) y nuevos marcadores de plantilla (`[ConectorRol]`, `[RolVisible]`, `[FirmanteOrg]`, `[FechaFirma]`, etc.).
- Pruebas: `npm test` 27/27 OK y E2E Playwright OK con la nueva plantilla y configuración.
