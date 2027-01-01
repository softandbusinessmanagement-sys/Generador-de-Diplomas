# Requerimientos del sistema (actualizado 2026-12-31)

> Levantamiento detallado y criterios de aceptación en `docs/LEVANTAMIENTO_Y_CALIDAD.md`.

## 1. Requerimientos funcionales

| ID | Requerimiento | Prioridad | Estado |
|---|---|---|---|
| RF-001 | Acceso directo al panel mediante dirección única `/panel`, sin usuario/contraseña | Alta | Implementado |
| RF-002 | Redirigir `/`, `/login` y `/dashboard` a `/panel` | Alta | Implementado |
| RF-003 | Registro individual de diplomas con validación de datos | Alta | Implementado |
| RF-004 | Carga masiva desde Excel (`.xlsx`, `.xls`) con reporte de errores por fila | Alta | Implementado |
| RF-005 | Generación de DOCX desde plantilla institucional y PDF con QR | Alta | Implementado |
| RF-006 | Verificación pública por DNI o token de verificación | Alta | Implementado |
| RF-007 | Listado paginado, búsqueda (DNI, nombre, código, título) y anulación | Alta | Implementado |
| RF-008 | Estadísticas de diplomas por estado | Media | Implementado |
| RF-009 | Descarga de DOCX/PDF y plantilla Excel | Alta | Implementado |
| RF-010 | Actualización parcial de diploma/persona vía API | Media | Implementado |
| RF-011 | Autenticación de administradores con Supabase Auth | Media | Deshabilitada temporalmente |
| RF-012 | Vista previa en vivo del diploma en el formulario y vista previa PDF antes de emitir | Alta | Implementado |
| RF-013 | Vista previa del PDF de diplomas ya emitidos desde el listado | Alta | Implementado |
| RF-014 | Manual de uso dentro de la aplicación (`/manual`) y en `docs/MANUAL_DE_USUARIO.md` | Media | Implementado |
| RF-015 | Carga masiva en dos pasos: analizar sin emitir y luego confirmar | Alta | Implementado |
| RF-016 | Validación previa con resumen, errores por fila, detección de duplicados y reporte CSV | Alta | Implementado |
| RF-017 | Límite configurable de filas por lote (`BULK_MAX_ROWS`) y resultados por fila | Media | Implementado |
| RF-018 | Importar la plantilla UC de 11 columnas sin DNI y conservar `Código Diploma` | Alta | Implementado |
| RF-019 | Verificación pública por DNI, código de verificación o código de diploma | Alta | Implementado |
| RF-020 | Soportar archivos Excel antiguos con fila de letras `A, B, C...` antes de encabezados | Media | Implementado |
| RF-021 | Advertir fecha de evento posterior a emisión sin bloquear la emisión | Baja | Implementado |
| RF-022 | Configurar en el panel los datos repetitivos del evento (institución, facultad, programa, evento, fechas, ciudad, firmante, tipo) | Alta | Implementado |
| RF-023 | Aplicar la configuración del evento como predeterminada en vista previa, emisión individual y carga masiva | Alta | Implementado |
| RF-024 | Plantilla institucional de 2 páginas (anverso y reverso) conservando dimensiones y logo | Alta | Implementado |
| RF-025 | Plantilla con formato FESTIHACK (logo, DIPLOMA, firma, barras decorativas, tabla de reverso con Evento y texto legal) | Alta | Implementado |
| RF-026 | Configurar organización del firmante y fecha de firma digital en el panel | Media | Implementado |

## 2. Requerimientos no funcionales

| ID | Requerimiento | Prioridad |
|---|---|---|
| RNF-001 | Despliegue serverless en Vercel | Alta |
| RNF-002 | Persistencia en Supabase PostgreSQL con RLS y Storage privado | Alta |
| RNF-003 | Validación y manejo de errores sin filtrar información sensible | Alta |
| RNF-004 | Tiempo de respuesta objetivo < 2s en consultas críticas | Alta |
| RNF-005 | Escalabilidad horizontal por arquitectura stateless | Media |
| RNF-006 | Trazabilidad de cambios con `created_at`/`updated_at` | Alta |
| RNF-007 | Pruebas automatizadas y build reproducible | Alta |
| RNF-008 | Secretos solo en variables de entorno | Alta |

## 3. Base de datos

1. Tablas: `personas`, `diplomas`, `administradores`, `rate_limits`.
2. Relación `administradores.id → auth.users.id`; `diplomas.registrado_por → administradores.id`.
3. Índices por `dni`, `codigo_verificacion`, `fecha_emision`, `estado`.
4. Trigger `updated_at`.
5. RLS habilitado; bucket privado `diplomas`.
6. Funciones `verify_diploma` y `get_admin_diplomas_page`.

## 4. Seguridad de la información

1. Service role solo en servidor para el panel abierto.
2. Clave pública/anon solo para verificación y rate limiting.
3. Rate limiting en verificación pública.
4. Cabeceras de seguridad HTTP.
5. Rotar credenciales históricas expuestas en respaldos.
