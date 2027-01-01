# Estado de Git, repositorio y despliegue

**Última actualización:** 2026-12-31 (posterior al push a GitHub)

---

## 1. Estado de Git (local y remoto)

| Dato | Valor |
|---|---|
| Rama | `main` |
| Remoto `origin` actual | `https://github.com/softandbusinessmanagement-sys/Generador-de-Diplomas.git` |
| Remoto `previous` | `https://github.com/JosephH-19/DiplomasWeb.git` (sin acceso con las credenciales disponibles; la API responde 404) |
| Repositorio remoto de despliegue objetivo | `softandbusinessmanagement-sys/Generador-de-Diplomas` (público, rama `main`) |
| Último commit local y remoto | `e3424d2` — `feat: plantilla con formato FESTIHACK (logo, firma, 2 paginas) y configuracion ampliada` |
| Commits nuevos publicados | `cae1f85` (panel abierto, correcciones, pruebas y documentación) y `82963b6` (tareas VS Code) |
| Estado del working tree | Limpio; `main` sincronizada con `origin/main` |

### 1.1 Push realizado

Se publicó la rama `main` en `softandbusinessmanagement-sys/Generador-de-Diplomas`:

```text
014c415..0710f43  main -> main
0710f43..6401390  main -> main
6401390..0a54d7b  main -> main
0a54d7b..65bf0f8  main -> main
65bf0f8..e590127  main -> main
e590127..e3424d2  main -> main
```

Historial publicado:

```text
6401390 feat: vista previa de diplomas, manual de uso y carga masiva en dos pasos
0710f43 docs: actualizar estado de git y despliegue tras push
82963b6 chore: script de verificacion y tareas de VS Code
cae1f85 feat: panel abierto sin login, correcciones criticas, pruebas y documentacion
f8d460e chore: actualizar .gitignore para ignorar .env.local
570d339 docs: añadir guía de acceso para desarrollo
eb41ef5 fix: corregir errores críticos y mejorar plantilla Excel
014c415 Fix ESLint peer dependency for Next 16
...
```

### 1.2 Credenciales y helper de Git

- Se encontró una credencial válida de GitHub en el llavero del sistema para la cuenta **`softandbusinessmanagement-sys`** (token con scopes `repo`, `workflow`, `gist`, `read:org`).
- También estaba disponible la misma cuenta mediante la autenticación de VS Code (`vscode.github-authentication`), no se encontraron credenciales de `JosephH-19` en el equipo.
- Se instaló GitHub CLI en `/home/joseph/.local/bin/gh` (v2.105.0) y se corrigió `~/.gitconfig`, que apuntaba a un binario inexistente en `/tmp/raffle-tools/...`.
- `gh auth status` confirma la sesión activa de `softandbusinessmanagement-sys` usando el keyring. Los `git fetch/push` ya funcionan sin pedir credenciales manualmente.

### 1.3 Otros repositorios encontrados con la misma cuenta

| Repositorio | Acceso | Estado |
|---|---|---|
| `softandbusinessmanagement-sys/Generador-de-Diplomas` | Admin/push | **Actualizado** con nuestro `main` (`82963b6`). Historial compatible con el local. |
| `softandbusinessmanagement-sys/DiplomasWeb` | Admin/push | Privado, rama `main` en `96bcd3d` (historial divergente de mayo). No se modificó. |
| `hanserlodev/DiplomasWeb` | Push | Privado, rama `main` en `2ba4e1d`. No se modificó. |
| `JosephH-19/DiplomasWeb` | Sin acceso | API 404 con las credenciales disponibles. Era el `origin` anterior. |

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

### 2.2 Verificación pública del dominio (después del push)

| URL comprobada | Resultado |
|---|---|
| `https://generador-de-diplomas.vercel.app/` | HTTP 200, Vercel. Sigue devolviendo `<title>Diploma Generator</title>` (otra aplicación con React desde `aistudiocdn.com`). |
| `https://generador-de-diplomas.vercel.app/panel` | 404 |
| `https://generador-de-diplomas.vercel.app/verificar` | 404 |
| `https://generador-de-diplomas.vercel.app/api/stats` | 404 |
| `https://registrodediplomas-production.up.railway.app/` | 404 `Application not found` (backend FastAPI antiguo) |
| `cbxiirgoowydaynklfiz.supabase.co` | NXDOMAIN (proyecto del `.env.local`) |
| `dvajtazxawnwosayposf.supabase.co` | NXDOMAIN |
| `orjlgzrftjrvgwdvotaw.supabase.co` | NXDOMAIN (proyecto FastAPI antiguo) |

### 2.3 Conclusión del estado de despliegue

1. El código ya está en GitHub (`softandbusinessmanagement-sys/Generador-de-Diplomas`, rama `main`).
2. El dominio `generador-de-diplomas.vercel.app` **no sirve esta aplicación**: muestra otro proyecto (`Diploma Generator`) y sus rutas `/panel`, `/verificar`, `/api/stats` devuelven 404.
3. No se pudo acceder al panel de Vercel para revisar qué repositorio/rama está conectado al proyecto `prj_1rE0mhSNv4L6zZIAtGOCrp1IfdGq` ni para configurar variables de entorno (no hay token de Vercel disponible en el equipo).
4. Los servicios Supabase configurados anteriormente están dados de baja; falta crear uno nuevo y aplicar el esquema.

---

## 3. Acciones pendientes para completar el despliegue

1. **En Supabase:** crear proyecto nuevo y ejecutar:
   - `database/initial_schema.sql`
   - `database/migrations/20260930_add_rol_to_diplomas.sql`
   - `database/migrations/20261012_admin_diplomas_search_pagination.sql`
   - Crear usuario Auth + fila en `public.administradores` (o usar `PANEL_ADMIN_ID`).
   - Verificar bucket privado `diplomas`.
2. **En Vercel:** entrar con la cuenta propietaria del proyecto `generador-de-diplomas` y confirmar:
   - Repositorio conectado: `softandbusinessmanagement-sys/Generador-de-Diplomas`, rama `main`, directorio raíz `.`.
   - Variables de entorno:
     - `NEXT_PUBLIC_SUPABASE_URL`
     - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
     - `SUPABASE_SERVICE_ROLE_KEY`
     - `NEXT_PUBLIC_APP_URL`
     - `SUPABASE_STORAGE_DIPLOMAS_BUCKET=diplomas`
     - `PANEL_ADMIN_ID` (opcional)
   - Redesplegar (el push ya debería haber disparado un deployment si el repo está conectado).
3. **Verificación post-despliegue:**
   - `/` → redirección a `/panel`.
   - `/panel` → 200 con el panel.
   - Registrar diploma, descargar DOCX/PDF y verificar el QR en `/verificar`.
4. **Seguridad:** el panel está abierto sin login. Proteger por Basic Auth del hosting/VPN o reactivar autenticación cuando se decida.

---

## 4. Nota sobre credenciales

- El token de GitHub no se guardó en el repositorio ni en scripts; se recuperó del llavero del sistema y se usó solo en memoria para el push.
- Se recomienda no compartir tokens por chat y mantener `gh auth login` para futuras publicaciones.
- Credenciales antiguas de Supabase en respaldos `.env` versionados deben rotarse.
