# Diagnóstico y recuperación del sistema de diplomas (2026-12-31)

## 1. Inventario de versiones encontradas

| Ruta | Tecnología | Estado |
| --- | --- | --- |
| `~/DiplomasWeb` | Next.js 16 + TypeScript + Supabase (Auth, PostgreSQL, Storage) | **Versión principal a retomar**. Compila y pasa pruebas tras las correcciones. |
| `~/Escritorio/ProyectoDiplomas` | HTML/CSS/JS estático (DOCX/Excel/ZIP en el navegador) | **Funcional tras completar librerías y corregir bugs**. No requiere servidor ni base de datos. |
| `~/Descargas/DiplomasWeb-20261201T013414Z-1-001/...` | FastAPI + frontend estático + PostgreSQL/Supabase | Versión antigua. Dependencias remotas caídas. Solo referencia histórica. |
| `~/Nuevo-Diplomas-web` | Esqueleto Python (solo README, requirements, .env) | Sin código; descartado. |
| `~/Descargas/DiplomasWeb-...zip`, `plantilla-diplomas-uc*.xlsx` | Respaldos y plantillas | Útiles como respaldo de plantillas, no como sistema. |

## 2. Bloqueantes de infraestructura encontrados

- **Proyectos Supabase dados de baja o inexistentes**:
  - `cbxiirgoowydaynklfiz.supabase.co` (el de `~/DiplomasWeb/.env.local`): **NXDOMAIN**.
  - `dvajtazxawnwosayposf.supabase.co` (mencionado en `ACCESO_DESARROLLO.md`): **NXDOMAIN**.
  - `orjlgzrftjrvgwdvotaw.supabase.co` (versión FastAPI): REST **NXDOMAIN** y el pooler responde `tenant/user ... not found`.
- **Backend antiguo en Railway**: `registrodediplomas-production.up.railway.app` devuelve `404 Application not found`.
- Conclusión: el código puede validarse localmente, pero para operar en producción hay que crear un proyecto Supabase nuevo (o reactivar uno existente) y aplicar el esquema.

## 3. Bugs críticos corregidos en `~/DiplomasWeb`

1. **Verificación pública siempre devolvía 429**: `enforceRateLimit` es async y no se esperaba (`await` faltante). Corregido en `app/api/verify/route.ts`.
2. **Estadísticas siempre fallaban**: se usaba `.group("estado")` y `count(*)`, API inexistente en `supabase-js`. Reescrito con consultas `count` por estado en `app/api/stats/route.ts`.
3. **Plantilla Excel descargable inservible**:
   - `scripts/generate-template.ts` generaba una fila de encabezados literal `A, B, C...` con `json_to_sheet`.
   - La hoja de instrucciones era la primera y la carga masiva leía siempre la hoja 1.
   - El parser solo reconocía encabezados tipo `dni`, no los encabezados legibles de la plantilla (`DNI (*)`, `Título o Logro (*)`, etc.).
   - Corregido: plantilla reconstruida con `aoa_to_sheet`, hoja `DATOS` primero; parser canónico en `lib/excel-import.ts` que detecta la hoja con columna DNI, normaliza tildes/espacios y acepta alias.
4. **Fechas inválidas pasaban la validación**: `2026-02-30` pasaba el regex. Añadida validación de fecha real en `lib/validation.ts`.
5. **Tema del diploma ignorado en la plantilla DOCX**: siempre se usaba `tituloLogro` para `[Tema]`. Ahora se prioriza `tema` (con respaldo en `tituloLogro`).
6. **Actualización de persona borraba datos**: `PATCH /api/diplomas/[id]` sobreescribía correo/teléfono con `null` y `dni` con `undefined` cuando no se enviaban. Ahora solo actualiza los campos presentes y maneja conflicto de DNI (409).
7. **Anulación devolvía éxito para IDs inexistentes**: ahora devuelve 404 si no actualizó ninguna fila.
8. **`/verificar?token=...` no autocargaba el token**: en Next.js 16 `searchParams` es una `Promise`; faltaba `await` en `app/verificar/page.tsx` y `app/login/page.tsx`. Corregido (además se sanea `next` para evitar open redirect).
9. **`npm run lint` roto**: `next lint` fue eliminado en Next 16. Migrado a ESLint 9 con `eslint.config.mjs`.
10. **`middleware.ts` deprecado**: migrado a `proxy.ts`; las rutas API no autenticadas ahora reciben 401 JSON en lugar de redirección HTML.
11. **`npm run init-dev` no existía y el script no podía crear el primer admin** (RLS bloquea insertar en `administradores` con anon). Ahora usa `SUPABASE_SERVICE_ROLE_KEY` vía Admin API; se añadió el script a `package.json`.
12. **Rate limiting**: el fallback en memoria creaba un `Map` nuevo en cada llamada (nunca limitaba). Ahora es un `Map` a nivel de módulo.
13. **UI del dashboard**: se agregó botón de descarga PDF (el endpoint existía pero no estaba expuesto).
14. **Dependencias**:
    - Next.js 16.4.0 tenía vulnerabilidad crítica conocida → actualizado a 16.5.3.
    - React 18 → React 19.3.1 (Next 16 lo recomienda).
    - `xlsx` 0.18.5 (npm) tiene vulnerabilidades sin fix → instalado 0.20.3 oficial de SheetJS (`cdn.sheetjs.com`); `npm audit` queda en 0.
    - Añadido `server-only` (usado por `lib/docx-template.ts` y `lib/pdf-diploma.ts` pero no declarado).

## 4. Validación ejecutada

- `npx tsc --noEmit`: OK.
- `npx eslint .`: OK.
- `npm test`: **11 pruebas OK** (validación, importación Excel con plantilla real, DOCX renderizado sin marcadores pendientes, PDF válido con QR, códigos).
- `npm run build`: OK con Next.js 16.5.3 (14 rutas generadas).
- **SQL/RLS en PostgreSQL 18 local** con esquema Supabase mínimo (stubs `auth`, `storage`, roles `anon`/`authenticated`):
  - `initial_schema.sql` + 2 migraciones aplican sin errores.
  - RLS: anon no ve ni inserta diplomas/personas; admin activo ve todo; usuario autenticado no admin no ve nada.
  - `verify_diploma` funciona por DNI y por código de verificación; oculta anulados; devuelve solo datos públicos.
  - `get_admin_diplomas_page` pagina, cuenta total, busca por nombre y DNI parcial; anon no puede ejecutarla.
  - Políticas de Storage permiten solo a administradores activos; bucket `diplomas` privado.
  - `rate_limits` permite insertar/contar con anon.
- **E2E Playwright de `~/DiplomasWeb`** con Supabase simulado local (Auth + REST + RPC + Storage): login, dashboard, registro individual, DOCX/PDF descargados y verificados, carga masiva con fila inválida reportada, estadísticas, búsqueda, anulación, verificación pública por token/DNI, rechazo de anulado, rate limit (20 permitidas / 21 → 429), logout y re-protección de rutas. Sin errores de consola ni peticiones fallidas.
- **E2E Playwright de `~/Escritorio/ProyectoDiplomas`**: plantilla detectada, Excel importado, vista previa renderizada, descarga DOCX individual y ZIP de 3 documentos con marcadores reemplazados. Ver `tests/core.test.mjs` OK.

## 5. Correcciones en `~/Escritorio/ProyectoDiplomas`

- `js/table.js`: `total` se usaba fuera de su bloque (`ReferenceError: total is not defined`) al importar Excel; corregido.
- `js/docx.js`: `docx-preview.renderAsync` recibía las opciones como `styleContainer`; corregido pasando `null` y las opciones en el cuarto argumento.
- `index.html`: CSP bloqueaba estilos inline (`style-src 'self'`), rompiendo estilos y vista previa; añadido `'unsafe-inline'` y `font-src`.
- `vendor/`: estaban vacías todas las librerías (la app no podía abrir DOCX ni Excel). Añadidas JSZip, PizZip, docxtemplater, SheetJS 0.20.3 y docx-preview, con licencias y manifiesto.

## 6. Seguridad / credenciales

- El respaldo FastAPI (`~/Descargas/DiplomasWeb-...`) tiene `.env` versionado en Git con `DB_PASSWORD`, `SECRET_KEY` y `SUPABASE_SERVICE_ROLE_KEY`. `~/Nuevo-Diplomas-web/.env` también está versionado. Aunque esos proyectos estén dados de baja, **rotar cualquier credencial que se haya reutilizado**.
- `ACCESO_DESARROLLO.md` contenía URL y clave publishable de un proyecto eliminado; se reemplazó por placeholders.
- `.env.local` no está versionado (`.gitignore` correcto). No usar `service_role` en variables `NEXT_PUBLIC_*`.

## 7. Pasos pendientes para poner en producción

1. Crear un proyecto Supabase nuevo.
2. Ejecutar en SQL Editor: `database/initial_schema.sql` y las migraciones en orden (`database/migrations/*.sql`).
3. Confirmar bucket privado `diplomas` y políticas.
4. Crear usuario en Supabase Auth y su fila en `public.administradores` (manual o `npm run init-dev` con `SUPABASE_SERVICE_ROLE_KEY`).
5. Configurar `.env.local` (y las variables del hosting):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_APP_URL` (URL pública real para el QR)
   - `SUPABASE_STORAGE_DIPLOMAS_BUCKET=diplomas`
6. Ejecutar `npm run dev`, probar login, registrar un diploma, descargar DOCX/PDF y verificar con QR.
7. Desplegar (Vercel u otro) con las mismas variables y la plantilla `templates/diploma-template.docx` incluida.

## 8. Limitaciones conocidas

- `xlsx` se instala desde `https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz`; verificar que el entorno de despliegue permita descargarlo en `npm install`.
- El PATCH de un diploma no regenera automáticamente el DOCX/PDF ya emitidos.
- La plantilla Excel se regenera en `prebuild` (sobrescribe `public/templates/plantilla-diplomas.xlsx`).
- El PDF es una versión resumida generada con `pdf-lib`; el DOCX usa la plantilla institucional.
- `ProyectoDiplomas` no puede insertar imágenes dinámicas (`[Logo]`/`[Firma]`) porque el módulo de imágenes de docxtemplater es de pago; la plantilla UC actual no usa esos marcadores.
