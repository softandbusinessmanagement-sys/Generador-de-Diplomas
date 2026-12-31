# Estado de Git, repositorio y despliegue

**Fecha de revisión:** 2026-12-31  
**Repositorio local:** `/home/joseph/DiplomasWeb`

---

## 1. Estado de Git (local)

| Dato | Valor |
|---|---|
| Rama | `main` (sigue a `origin/main`) |
| Último commit local/remoto conocido | `f8d460e` — `chore: actualizar .gitignore para ignorar .env.local` (2026-10-21) |
| Remoto `origin` | `https://github.com/JosephH-19/DiplomasWeb.git` |
| Remoto `previous` | mismo URL que `origin` |
| Repositorio GitHub | Privado (API pública responde 404) |
| Credenciales Git | Helper apunta a `/tmp/raffle-tools/.../gh` (no existe); `gh` no está instalado. No se pudo hacer `fetch`/`push` ni consultar el remoto. |
| Cambios locales | **Sí, sin commit**. Incluye correcciones de código, tests, documentación y configuración. |

### 1.1 Resumen de cambios locales pendientes de commit

- API y lógica: `app/api/**`, `lib/**`, `proxy.ts`, `middleware.ts` eliminado, `app/panel/page.tsx`, redirecciones de `/`, `/login`, `/dashboard`.
- Panel abierto sin login: service role server-side, resolución de `registrado_por`.
- Plantilla Excel y parser: `scripts/generate-template.ts`, `lib/excel-import.ts`, `public/templates/plantilla-diplomas.xlsx`.
- Configuración: `package.json`, `package-lock.json`, `eslint.config.mjs`, `.env.example`, `next.config.mjs`.
- Documentación: `README.md`, `ACCESO_DESARROLLO.md`, `docs/**`.
- Pruebas: `tests/**`.
- Eliminados: login/auth antiguo (`app/login/login-form.tsx`, `app/api/auth/**`, `lib/auth.ts`, clientes Supabase de sesión).

> Los cambios **no están commiteados ni subidos**. Cualquier despliegue conectado a `origin/main` seguirá usando el commit `f8d460e` (versión anterior con login y errores conocidos).

---

## 2. Estado de despliegue

### 2.1 Configuración de Vercel en el proyecto

`.vercel/repo.json` (ignorado por Git según `.gitignore`):

```json
{
  "remoteName": "origin",
  "projects": [
    {
      "id": "prj_1rE0mhSNv4L6zZIAtGOCrp1IfdGq",
      "name": "generador-de-diplomas",
      "directory": ".",
      "orgId": "team_Cp9lNBYS2YLqHmpcvjEBWF09"
    }
  ]
}
```

### 2.2 Verificación pública del dominio

| URL comprobada | Resultado |
|---|---|
| `https://generador-de-diplomas.vercel.app/` | HTTP 200, `server: Vercel`. HTML: `<title>Diploma Generator</title>`, importa React desde `aistudiocdn.com`, estilos con `font-dancing-script`. **No es esta aplicación Next.js.** |
| `https://generador-de-diplomas.vercel.app/login` | 404 |
| `https://generador-de-diplomas.vercel.app/verificar` | 404 |
| `https://generador-de-diplomas.vercel.app/api/stats` | 404 |
| `https://generador-de-diplomas.vercel.app/panel` | 404 |
| `https://registrodediplomas-production.up.railway.app/` | 404 `Application not found` (backend FastAPI antiguo) |
| `cbxiirgoowydaynklfiz.supabase.co` | NXDOMAIN (proyecto Supabase del `.env.local`) |
| `dvajtazxawnwosayposf.supabase.co` | NXDOMAIN |
| `orjlgzrftjrvgwdvotaw.supabase.co` | NXDOMAIN (proyecto FastAPI antiguo) |

### 2.3 Conclusión del estado de despliegue

1. El dominio público `generador-de-diplomas.vercel.app` **no corresponde al repositorio `DiplomasWeb`** ni a la versión funcional recuperada. Parece otro proyecto (posiblemente el generador React antiguo publicado con AI Studio/Vercel).
2. El proyecto Vercel vinculado en `.vercel/repo.json` se llama `generador-de-diplomas`; hay que revisar en el panel de Vercel si ese proyecto está conectado a `JosephH-19/DiplomasWeb`, cuál es su rama de producción y si el dominio correcto es otro.
3. Aunque estuviera conectado, el repositorio remoto no tiene las correcciones: el último commit es `f8d460e` y todo el trabajo actual está sin commit/push.
4. No hay evidencia de un despliegue activo de la versión Next.js recuperada.

---

## 3. Acciones recomendadas para alinear Git y despliegue

1. **Revisar y commitear los cambios locales** (cuando estés de acuerdo):
   ```bash
   cd /home/joseph/DiplomasWeb
   git status
   git add .
   git commit -m "feat: panel abierto sin login, correcciones y documentación"
   ```
2. **Configurar credenciales de GitHub** (instalar `gh` o corregir el helper de git) y subir:
   ```bash
   git push origin main
   ```
3. **En Vercel:**
   - Confirmar que el proyecto `generador-de-diplomas` (o crear uno nuevo) está conectado a `JosephH-19/DiplomasWeb`, rama `main`, directorio raíz `.`.
   - Configurar variables de entorno de Production/Preview/Development:
     - `NEXT_PUBLIC_SUPABASE_URL`
     - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
     - `SUPABASE_SERVICE_ROLE_KEY` (obligatoria para el panel abierto)
     - `NEXT_PUBLIC_APP_URL` (dominio público correcto para el QR)
     - `SUPABASE_STORAGE_DIPLOMAS_BUCKET=diplomas`
     - `PANEL_ADMIN_ID` (opcional)
   - Redesplegar desde el commit nuevo.
4. **Crear un proyecto Supabase nuevo** (los actuales no existen) y ejecutar:
   - `database/initial_schema.sql`
   - `database/migrations/20260930_add_rol_to_diplomas.sql`
   - `database/migrations/20261012_admin_diplomas_search_pagination.sql`
   - Crear usuario en Auth y su fila en `public.administradores` (o definir `PANEL_ADMIN_ID`).
   - Confirmar bucket privado `diplomas`.
5. **Verificación post-despliegue**
   - `GET /` → redirección a `/panel`.
   - `GET /panel` → 200 con formulario y listado.
   - `POST /api/verify` con un DNI inexistente → 404 JSON.
   - Registrar un diploma de prueba, descargar DOCX/PDF y verificar por QR.
6. **Seguridad:** este modo deja el panel sin autenticación. Si el dominio será público, considerar protección adicional (Basic Auth en Vercel/Cloudflare, VPN o reactivar Supabase Auth).

---

## 4. Nota sobre credenciales

- `.env.local` no está versionado (ignorado correctamente).
- El respaldo antiguo FastAPI y `Nuevo-Diplomas-web` tienen `.env` versionado con credenciales; aunque los proyectos estén caídos, se recomienda rotar cualquier clave reutilizada.
- No se encontró token de GitHub/Vercel en el entorno para operar los servicios automáticamente.
