# Acceso y configuración local

## Modo actual: panel abierto sin login

El panel administrativo se abre directamente en:

```
http://localhost:3000/panel
```

No se solicita usuario ni contraseña. Las rutas `/`, `/login` y `/dashboard` redirigen a `/panel`. La verificación pública está en `/verificar`.

> ⚠️ Cualquier persona que conozca la URL puede administrar diplomas. Para producción, protege la ruta con red/VPN/Basic Auth o vuelve a activar autenticación.

## 1. Variables de entorno (`.env.local`)

Copia `.env.example` y completa:

```env
NEXT_PUBLIC_SUPABASE_URL=https://TU-PROYECTO.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=TU_CLAVE_PUBLICA
SUPABASE_SERVICE_ROLE_KEY=TU_SERVICE_ROLE_KEY
NEXT_PUBLIC_APP_URL=http://localhost:3000
SUPABASE_STORAGE_DIPLOMAS_BUCKET=diplomas
# PANEL_ADMIN_ID=UUID_DE_PUBLIC_ADMINISTRADORES
```

- `SUPABASE_SERVICE_ROLE_KEY` es obligatoria para el panel abierto. Se usa únicamente en el servidor (Route Handlers); **nunca** debe llevar prefijo `NEXT_PUBLIC_`.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` se usa en `/api/verify` y rate limiting.
- `PANEL_ADMIN_ID` es opcional: si no se define, se usa el primer administrador activo de `public.administradores` como `registrado_por`.

## 2. Base de datos Supabase

En SQL Editor ejecuta en este orden:

1. `database/initial_schema.sql`
2. `database/migrations/20260930_add_rol_to_diplomas.sql`
3. `database/migrations/20261012_admin_diplomas_search_pagination.sql`
4. `database/migrations/20261231_soporte_plantilla_uc.sql` (DNI opcional y verificación por Código Diploma)
5. `database/migrations/20261231_configuracion_evento.sql` (tabla de configuración del evento)

Luego crea un usuario en **Authentication → Users** y su perfil administrador:

```sql
INSERT INTO public.administradores (id, nombres, apellidos, correo, rol, activo)
VALUES ('UUID_DEL_USUARIO_AUTH', 'Admin', 'Principal', 'admin@ejemplo.edu', 'principal', true);
```

El usuario Auth no se usa para iniciar sesión en el panel; solo es necesario para satisfacer la llave foránea `diplomas.registrado_por`.

También puedes ejecutar `npm run init-dev` (requiere `SUPABASE_SERVICE_ROLE_KEY` en `.env.local`), que crea usuario Auth + fila en `administradores`.

Verifica que exista el bucket privado `diplomas` con sus políticas.

## 3. Ejecutar

```bash
npm install
npm run dev
```

Abre `http://localhost:3000/panel`.

## 4. Verificación rápida

```sql
SELECT * FROM storage.buckets WHERE name = 'diplomas';
SELECT * FROM public.administradores;
```

```bash
ls -la templates/diploma-template.docx
ls -la public/templates/plantilla-diplomas.xlsx
```

Si `/panel` muestra error de configuración, revisa que `NEXT_PUBLIC_SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` estén definidas y que el proyecto Supabase exista (los proyectos anteriores están dados de baja).

## 5. Comandos de calidad

```bash
npm run typecheck
npm run lint
npm test
npm run build
```
