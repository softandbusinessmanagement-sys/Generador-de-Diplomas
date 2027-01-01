# Diplomas Web UC

Sistema de generación, gestión y verificación de diplomas para la Universidad Continental, construido con Next.js 16, TypeScript, Supabase (PostgreSQL + Storage) y desplegable en Vercel.

## Acceso actual (panel abierto, sin login)

- **Panel administrativo (dirección única):** `/panel`
- **Verificación pública:** `/verificar` (acepta `?token=` para el QR o `?dni=`)
- `/`, `/login` y `/dashboard` redirigen a `/panel`.

> El panel no pide usuario ni contraseña. El backend usa `SUPABASE_SERVICE_ROLE_KEY` solo del lado servidor para operar con Supabase. Protégelo a nivel de URL/red o vuelve a activar autenticación cuando corresponda.

## Estructura

- `app/`: páginas (`/panel`, `/verificar`) y Route Handlers de la API.
- `lib/`: validación, acceso a Supabase, generación de DOCX/PDF, importación Excel y rate limiting.
- `database/`: esquema inicial y migraciones SQL incrementales.
- `templates/`: plantilla DOCX usada al generar diplomas.
- `public/templates/`: plantilla Excel descargable.
- `tests/`: pruebas automatizadas (`node:test` + `tsx`).
- `docs/`: arquitectura, diseño, flujo de trabajo, levantamiento, calidad, seguridad, diagnóstico y estado de Git/despliegue.

## Inicio local

1. Instala Node.js compatible con Next.js 16 y ejecuta `npm install`.
2. Copia `.env.example` a `.env.local` y configura:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` (clave pública/anon)
   - `SUPABASE_SERVICE_ROLE_KEY` (**obligatoria** para el panel abierto; solo servidor)
   - `NEXT_PUBLIC_APP_URL` (por ejemplo `http://localhost:3000`)
   - `SUPABASE_STORAGE_DIPLOMAS_BUCKET=diplomas`
   - `PANEL_ADMIN_ID` (opcional; si falta se usa el primer administrador activo)
3. En Supabase SQL Editor ejecuta en orden:
   - `database/initial_schema.sql`
   - `database/migrations/20260930_add_rol_to_diplomas.sql`
   - `database/migrations/20261012_admin_diplomas_search_pagination.sql`
   - `database/migrations/20261231_soporte_plantilla_uc.sql` (DNI opcional y verificación por Código Diploma)
   - `database/migrations/20261231_configuracion_evento.sql` (configuración del evento en el panel)
4. Crea un usuario en Supabase Auth y agrega su perfil en `public.administradores` (necesario para `registrado_por`; no se usa login):

   ```sql
   INSERT INTO public.administradores (id, nombres, apellidos, correo, rol, activo)
   VALUES ('UUID_DEL_USUARIO_AUTH', 'Nombre', 'Apellido', 'admin@ejemplo.edu', 'principal', true);
   ```

   Alternativa: `npm run init-dev` (requiere `SUPABASE_SERVICE_ROLE_KEY` en `.env.local`).
5. Confirma que exista el bucket privado `diplomas` con sus políticas (incluidas en el esquema inicial).
6. La plantilla DOCX está en `templates/diploma-template.docx`. Conserva sus marcadores entre corchetes (`[Nombres]`, `[Tema]`, etc.).
7. Inicia con `npm run dev` y abre `http://localhost:3000/panel`.

## Uso

1. Abre `/panel` (manual dentro de la aplicación: `/manual`).
2. Revisa **Configuración del evento e institución**: evento, fechas, facultad, programa, ciudad y firmante se reutilizan por defecto en la vista previa y las emisiones.
3. **Registro individual:** completa el formulario, revisa la **vista previa en vivo de la plantilla DOCX institucional** (anverso y reverso, 2 páginas), usa **Ampliar vista previa** si deseas verla en grande, y pulsa **Registrar diploma**.
3. **Carga masiva en dos pasos:**
   - Descarga la plantilla Excel, completa la hoja `DATOS` y súbela.
   - Pulsa **Analizar archivo** para ver el resumen (válidas / con errores / duplicadas), la tabla de filas y descargar el reporte CSV de errores si lo hay.
   - Revisa y pulsa **Confirmar y generar N diplomas**.
4. Busca por DNI, nombre, código o título; usa la paginación de 25 resultados.
5. Usa **Vista previa** para ver el DOCX real de un diploma emitido (plantilla institucional); descarga DOCX/PDF o anula el registro.
6. Verifica públicamente en `/verificar` (o escaneando el QR del PDF).

La **plantilla UC oficial** (`plantilla-diplomas-uc.xlsx`) con columnas `Tipo_Doc`, `Nombres`, `Apellido Paterno`, `Apellido Materno`, `Rol`, `Tema`, `Escuela Profesional`, `Facultad`, `Fecha de Emisión`, `Fecha de Evento` y `Código Diploma` también se importa directamente: el DNI es opcional, se conserva el `Código Diploma` si viene informado y se puede verificar por ese código. Ver `docs/REVISION_EJEMPLOS_UC.md`.

La plantilla Excel descargable incluye una fila de ejemplo en la hoja `DATOS` (primera hoja). Las columnas obligatorias son `dni`, `nombres`, `apellido_paterno`, `tipo_diploma`, `titulo_o_logro` y `fecha_emision`. El importador acepta tanto encabezados legibles (`DNI (*)`, `Título o Logro (*)`) como canónicos (`dni`, `titulo_o_logro`). Fechas: `AAAA-MM-DD`, `DD/MM/AAAA` o fecha válida de Excel. Elimina o reemplaza la fila de ejemplo antes de importar.

## Pruebas y calidad

```bash
npm run typecheck
npm run lint
npm test
npm run build
npm audit --omit=dev
```

## Documentación

- [Arquitectura, diseño y flujo de trabajo](docs/ARQUITECTURA_Y_DISENO.md)
- [Levantamiento, pruebas y calidad](docs/LEVANTAMIENTO_Y_CALIDAD.md)
- [Estado de Git y despliegue](docs/ESTADO_GIT_Y_DESPLIEGUE.md)
- [Diagnóstico inicial y correcciones](docs/diagnostico-2026-12-31.md)
- [Manual de usuario](docs/MANUAL_DE_USUARIO.md)
- [Guía de acceso y configuración](ACCESO_DESARROLLO.md)
- [Seguridad](docs/seguridad.md)
- [Requerimientos](docs/requerimientos-sistema.md)
- [Lógica de negocio](docs/LOGICA.md)
- [Revisión de ejemplos y plantillas UC](docs/REVISION_EJEMPLOS_UC.md)
- [Análisis FESTIHACK DEVFEST](docs/ANALISIS_FESTIHACK_DEVFEST.md)
- [Plan de acción](docs/plan-accion.md)
