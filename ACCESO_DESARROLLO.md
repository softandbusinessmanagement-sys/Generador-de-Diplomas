# 🔐 Acceso para Desarrollo Local

## ⚠️ IMPORTANTE: Sin credenciales por defecto

Este sistema **NO incluye credenciales de acceso predefinidas** por razones de seguridad. Debes crearlas tú mismo siguiendo estos pasos:

---

## 📋 Opción 1: Crear usuario manualmente (Recomendado)

### Paso 1: Crear usuario en Supabase Auth
1. Ve a [Supabase Dashboard](https://app.supabase.com/)
2. Selecciona tu proyecto
3. Ve a **Authentication → Users**
4. Haz clic en **"Add User"**
5. Completa los datos:
   - Email: `admin@localhost.com` (o el que prefieras)
   - Password: `admin123` (o la que prefieras)
   - Confirm Password: `admin123`
6. Haz clic en **"Add User"**

### Paso 2: Obtener el UUID del usuario
1. En la lista de usuarios, haz clic en el usuario que acabas de crear
2. Copia el valor de **"ID"** (es un UUID como: `a1b2c3d4-e5f6-7890-abcd-ef1234567890`)

### Paso 3: Añadir como administrador
1. Ve a **SQL Editor** en Supabase
2. Ejecuta esta consulta (reemplaza el UUID):
```sql
INSERT INTO public.administradores (id, nombres, apellidos, correo, rol, activo)
VALUES (
  'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  'Admin',
  'Principal',
  'admin@localhost.com',
  'principal',
  true
);
```

### Paso 4: Iniciar sesión
1. Ejecuta la aplicación: `npm run dev`
2. Abre http://localhost:3000/login
3. Inicia sesión con:
   - Email: `admin@localhost.com`
   - Contraseña: `admin123`

---

## 📋 Opción 2: Usar script de inicialización (Automático)

Ejecuta el script de inicialización:

```bash
npm run init-dev
```

El script te pedirá:
- Email
- Contraseña
- Nombres
- Apellidos
- Rol (principal/secundario)

Y creará automáticamente el usuario y su perfil de administrador.

---

## 📋 Opción 3: Credenciales de prueba para demostración

Si solo quieres probar el sistema **SIN crear usuario real**, puedes usar estos datos de ejemplo:

### Configuración de entorno (`.env.local`):
```env
NEXT_PUBLIC_SUPABASE_URL=https://dvajtazxawnwosayposf.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_adUCtKx1a-qm4sbWCfZnBw_7JvZsdFB
NEXT_PUBLIC_APP_URL=http://localhost:3000
SUPABASE_STORAGE_DIPLOMAS_BUCKET=diplomas
```

> ⚠️ **ADVERTENCIA:** Estas credenciales son de tu propio proyecto Supabase (del .env.local que tenías). Si no son tuyas o no quieres usarlas, **NO las uses** y crea tus propias credenciales.

### Crear usuario en tu proyecto Supabase:
1. Ve a tu proyecto en Supabase: https://app.supabase.com/project/dvajtazxawnwosayposf
2. Sigue los pasos de la **Opción 1** para crear un usuario
3. Usa ese usuario para iniciar sesión

---

## 🚨 Reglas de Seguridad

✅ **Haz esto:**
- Crea credenciales separadas para desarrollo y producción
- Usa contraseñas fuertes
- Guarda las credenciales en un lugar seguro
- NUNCA compartas `.env.local` en Git

❌ **NO hagas esto:**
- No uses credenciales de producción en desarrollo
- No compartas credenciales con nadie
- No guardes credenciales en el código
- No uses la service_role key en el cliente

---

## 📝 Verificación de configuración

Para verificar que todo está configurado correctamente:

1. **Verifica que el bucket existe:**
   ```sql
   SELECT * FROM storage.buckets WHERE name = 'diplomas';
   ```

2. **Verifica que hay usuarios:**
   ```sql
   SELECT * FROM auth.users;
   ```

3. **Verifica que hay administradores:**
   ```sql
   SELECT * FROM public.administradores;
   ```

4. **Verifica que la plantilla DOCX existe:**
   ```bash
   ls -la templates/diploma-template.docx
   ```

5. **Verifica que la plantilla Excel existe:**
   ```bash
   ls -la public/templates/plantilla-diplomas.xlsx
   ```

---

## 🎯 Problemas comunes

### "No se pudo conectar a Supabase"
- Verifica que `.env.local` tenga las variables correctas
- Verifica que el proyecto Supabase esté activo
- Verifica que la URL y ANON_KEY sean correctas

### "Usuario no encontrado"
- Verifica que el usuario esté creado en Supabase Auth
- Verifica que el usuario esté en la tabla `administradores`
- Verifica que el UUID sea correcto

### "Bucket no encontrado"
- Ejecuta el `initial_schema.sql` para crear el bucket
- Verifica en Supabase Storage que exista el bucket `diplomas`

### "Plantilla no encontrada"
- Verifica que `templates/diploma-template.docx` exista
- Verifica que el archivo tenga los marcadores correctos (entre corchetes)

---

## 📞 Soporte

Si tienes problemas:
1. Revisa la consola del navegador (F12 → Console)
2. Revisa los logs del servidor (terminal donde ejecutaste `npm run dev`)
3. Verifica la documentación en `/docs/`
4. Consulta el README.md
