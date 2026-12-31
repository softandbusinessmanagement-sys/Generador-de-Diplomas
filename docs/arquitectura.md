# Arquitectura actual (resumen)

La documentación completa de arquitectura, diseño y flujo de trabajo está en:

- **[ARQUITECTURA_Y_DISENO.md](ARQUITECTURA_Y_DISENO.md)**

Resumen:

- **Frontend/Backend:** Next.js 16 (App Router + Route Handlers), TypeScript, React 19.
- **Datos y archivos:** Supabase PostgreSQL (RLS, RPC) + Storage privado `diplomas`.
- **Acceso al panel:** directo por URL única `/panel`, sin login (modo temporal solicitado).
  - El backend usa `SUPABASE_SERVICE_ROLE_KEY` solo del lado servidor.
  - `registrado_por` se resuelve con `PANEL_ADMIN_ID` o el primer administrador activo.
- **Rutas:** `/` → `/panel`; `/login` y `/dashboard` → `/panel`; `/verificar` pública.
- **Generación:** DOCX con plantilla + docxtemplater; PDF con pdf-lib + QR; carga masiva con SheetJS.
- **Verificación pública:** RPC `verify_diploma` (solo datos públicos, excluye anulados) + rate limiting.
- **Despliegue:** Vercel (proyecto vinculado en `.vercel/repo.json`; ver estado en `ESTADO_GIT_Y_DESPLIEGUE.md`).
- **Migración histórica:** la versión FastAPI/PostgreSQL anterior quedó obsoleta y sus servicios en la nube están caídos.
