# Seguridad y protección de datos

## 1. Estado actual del acceso

- **Panel administrativo `/panel`:** acceso directo sin autenticación (requerimiento temporal). Cualquiera con la URL puede registrar, descargar, editar o anular diplomas.
- **Backend:** usa `SUPABASE_SERVICE_ROLE_KEY` únicamente en Route Handlers del servidor (`lib/supabase/admin.ts`, `server-only`), lo que permite operar con Supabase sin sesión de usuario.
- **Verificación pública `/verificar`:** abierta; usa la clave pública (`anon`) y la función SQL `verify_diploma`.
- **Supabase Auth:** el login fue retirado del flujo de la aplicación. La tabla `public.administradores` se conserva para integridad de `registrado_por`.

## 2. Controles implementados

1. **Validación de entradas:** Zod en todos los endpoints sensibles y validación de fechas reales.
2. **Errores controlados:** mensajes genéricos; sin filtrar detalles internos.
3. **Rate limiting:** 20 solicitudes/minuto por IP en `/api/verify`.
4. **Cabeceras HTTP:** CSP, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, HSTS.
5. **RLS en PostgreSQL y Storage:** políticas restrictivas para `anon`/`authenticated`; el panel usa service role en servidor.
6. **RPC de verificación:** `verify_diploma` es `SECURITY DEFINER`, devuelve solo campos públicos y excluye anulados.
7. **Secretos:** `.env.local` ignorado por Git; `service_role` nunca en `NEXT_PUBLIC_*`.
8. **Carga de archivos:** extensión y tamaño máximo (10 MB) validados en servidor.
9. **Dependencias:** Next.js 16.5.3, React 19, SheetJS 0.20.3; `npm audit --omit=dev` sin vulnerabilidades.

## 3. Riesgos del modo sin login y recomendaciones

| Riesgo | Mitigación recomendada |
|---|---|
| Acceso público al panel | Proteger `/panel` y `/api/diplomas*`, `/api/stats` con Basic Auth en el hosting, VPN/allowlist o reactivar Supabase Auth. |
| `service_role` con privilegios totales | Mantenerla solo en el servidor, rotarla si se filtra y limitar quién accede a variables de entorno. |
| Sin trazabilidad de acciones | Añadir auditoría (crear/editar/anular/carga masiva) con fecha y actor. |
| `rate_limits` accesible por anon | Mover el registro a una RPC `SECURITY DEFINER` o restringir políticas. |
| Credenciales antiguas filtradas en respaldos | Rotar contraseñas/secretos de Supabase y `SECRET_KEY` de versiones anteriores. |

## 4. Estrategia de despliegue seguro (recomendada)

1. Mantener `productionBrowserSourceMaps: false` y minificación de Next.js.
2. Lógica de negocio y claves privadas solo del lado servidor.
3. Configurar variables de entorno por ambiente en Vercel.
4. Activar monitoreo/alertas y respaldos de Supabase.
5. Reactivar autenticación cuando termine la etapa de acceso directo.
