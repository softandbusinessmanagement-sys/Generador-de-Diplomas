# Plan de acción y correcciones

## Implementado

1. Corregir la guía de instalación y uso para que coincida con Next.js 16 e incluya configuración de Supabase, creación del administrador, importación Excel y despliegue.
2. Ordenar archivos de soporte: plantilla DOCX en `templates/` y documentación de referencia en `docs/referencias/`.
3. Añadir plantilla Excel descargable con columnas y una fila de ejemplo.
4. Sustituir el tope fijo de 250 resultados por búsqueda de servidor y paginación de 25 resultados. Requiere aplicar la migración `20261012_admin_diplomas_search_pagination.sql`.
5. Mostrar los errores de filas que devuelve la carga masiva.
6. Quitar la opción de minificación antigua `swcMinify`; Next.js realiza la minificación de producción por defecto.
7. Fijar la ubicación de la plantilla DOCX en `templates/` para que el trazador de Next.js incluya solo ese recurso en las funciones.

## Para completar antes de desplegar

1. Aplicar las migraciones SQL pendientes en el proyecto Supabase y confirmar el bucket privado y sus políticas.
2. Configurar las variables de entorno de producción y verificar que la plantilla DOCX esté incluida en el despliegue.
3. Hacer una carga de prueba con una copia pequeña del Excel y revisar diplomas, archivos y verificación pública.

## Mejoras posteriores

- Añadir auditoría de cambios administrativos y una política de copias de seguridad.
- Considerar paginación por cursor si el volumen de datos crece mucho.
- Añadir límites de tamaño y cantidad de filas en carga masiva para proteger memoria y duración de funciones serverless.


## Iteración 2026-12-31 — Panel abierto y documentación

### Implementado

- Acceso directo al panel en `/panel` sin usuario/contraseña; `/`, `/login` y `/dashboard` redirigen a `/panel`.
- Backend del panel usando `SUPABASE_SERVICE_ROLE_KEY` solo en servidor; `registrado_por` resuelto por `PANEL_ADMIN_ID` o primer administrador activo.
- Eliminado el flujo de login (páginas/API/clientes de sesión) y simplificado `proxy.ts` a cabeceras de seguridad.
- Correcciones críticas de verificación, estadísticas, plantilla Excel, parser, fechas, tema DOCX, PATCH de persona, anulación, rate limiting y UI PDF.
- Dependencias actualizadas (Next 16.5.3, React 19.3.1, SheetJS 0.20.3); `npm audit` sin vulnerabilidades.
- Pruebas: 11 unitarias/integración + SQL/RLS en PostgreSQL local + E2E Playwright de Next.js y ProyectoDiplomas.
- Documentación: arquitectura/diseño/flujo, levantamiento/calidad, estado Git/despliegue, seguridad y requerimientos actualizados.

### Pendiente

- Crear proyecto Supabase nuevo y aplicar SQL/migraciones.
- Configurar variables de entorno (incluida `SUPABASE_SERVICE_ROLE_KEY`) en local y Vercel.
- Commit/push de los cambios y corregir la vinculación del proyecto Vercel (el dominio actual `generador-de-diplomas.vercel.app` sirve otra aplicación).
- Definir protección adicional del panel abierto (Basic Auth de hosting, VPN o reactivar Auth).


## Iteración vista previa, manual y carga masiva (2026-12-31)

- Añadida vista previa en vivo del diploma y vista previa PDF antes de emitir; vista previa embebida de diplomas existentes.
- Añadido manual de uso en `/manual` y `docs/MANUAL_DE_USUARIO.md`.
- Rediseñada la carga masiva en dos pasos con análisis previo, detección de duplicados, reporte CSV de errores y resultados por fila.
- Añadidas pruebas de validación masiva y endpoints de vista previa; 17 pruebas unitarias/integración y E2E actualizado.
- Ajustada CSP/X-Frame-Options para permitir la vista previa propia.

- **Corrección de vista previa:** se reemplazó el HTML referencial por el render real de la plantilla DOCX institucional (`docx-preview`) en la vista en vivo y en la vista previa de diplomas emitidos.


## Revisión de ejemplos UC (2026-12-31)

- Revisados el respaldo FastAPI, la plantilla UC de 11 columnas y la plantilla dividida antigua.
- Implementada la carga directa de la plantilla UC: DNI opcional, `Código Diploma` conservado, mapeo de `Tema` a título/logro y fecha de evento con alias correcto.
- Añadida migración `20261231_soporte_plantilla_uc.sql` (DNI nullable y verificación por `codigo_diploma`).
- Parser Excel reescrito para detectar la fila real de encabezados y conservar el número de fila de Excel.
- Añadidas advertencias por fecha de evento posterior a la emisión y duplicados por Código Diploma.
- Documento de revisión: `docs/REVISION_EJEMPLOS_UC.md`.


## Plantilla de dos páginas y configuración del evento (2026-12-31)

- Corregida la plantilla DOCX a 2 páginas: anverso y reverso, conservando dimensiones y logo.
- Añadida configuración del evento en el panel (tabla `configuracion_evento`, API `/api/configuracion`, tarjeta en `/panel`).
- Aplicados los valores del evento como predeterminados en vista previa, emisión individual y carga masiva.
- Revisados 396 PDFs de FESTIHACK DEVFEST y documentado el análisis en `docs/ANALISIS_FESTIHACK_DEVFEST.md`.


## Formato FESTIHACK en la vista previa y plantilla (2027-01-01)

- Plantilla DOCX reconstruida con el formato de los diplomas FESTIHACK: logo, título azul, nombre subrayado, frase con evento/rol, firma con sello, barras decorativas y reverso con tabla + texto legal.
- Nuevos campos de configuración: organización del firmante y fecha de firma digital.
- Nuevos marcadores de plantilla para rol condicional, evento, firmante y fecha de firma.
