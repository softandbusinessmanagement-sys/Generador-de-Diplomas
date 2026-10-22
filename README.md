# Diplomas Web UC

Sistema de gestión y verificación de diplomas, certificados y reconocimientos construido con Next.js 16, TypeScript y Supabase.

## 📁 Estructura

- `app/`: páginas, dashboard y Route Handlers de la API.
- `lib/`: autenticación, acceso a Supabase, validación y generación de documentos.
- `database/`: esquema inicial y migraciones SQL incrementales.
- `scripts/`: scripts de utilidad (generación de plantillas, inicialización de desarrollo).
- `templates/`: plantilla DOCX usada al generar diplomas.
- `public/templates/`: archivos descargables desde la aplicación, incluida la plantilla Excel.
- `docs/`: requerimientos, arquitectura, seguridad, diagramas y referencias técnicas.

## 🚀 Inicio Rápido

### 1. Configuración inicial

```bash
# Clonar e instalar dependencias
npm install

# Copiar variables de entorno
cp .env.example .env.local

# Configurar variables en .env.local (ver .env.example)
```

### 2. Configurar Base de Datos (Supabase)

Ejecuta en **Supabase SQL Editor** en este orden:

1. **Esquema inicial:**
   ```bash
   -- Ejecutar: database/initial_schema.sql
   ```

2. **Migraciones:**
   ```bash
   -- Ejecutar migraciones en orden de fecha:
   -- database/migrations/20260930_add_rol_to_diplomas.sql
   -- database/migrations/20261012_admin_diplomas_search_pagination.sql
   ```

3. **Crear usuario administrador:**
   - Ve a **Supabase → Authentication → Users → Add User**
   - Crea un usuario con email y contraseña
   - Copia el **UUID** del usuario creado
   - Ejecuta en SQL Editor:
     ```sql
     INSERT INTO public.administradores (id, nombres, apellidos, correo, rol, activo)
     VALUES ('UUID_DEL_USUARIO', 'Admin', 'Principal', 'admin@ejemplo.com', 'principal', true);
     ```

O **usa el script de inicialización:**
```bash
npm run init-dev
# Sigue las instrucciones para crear usuario automáticamente
```

### 3. Configurar Storage

El bucket `diplomas` se crea automáticamente con el schema. Verifica que:
- Exista el bucket **`diplomas`** (privado)
- Las políticas estén configuradas (incluidas en el schema)

### 4. Plantillas

- **DOCX:** `templates/diploma-template.docx` (con marcadores entre corchetes)
- **Excel:** `public/templates/plantilla-diplomas.xlsx` (descargable desde dashboard)

### 5. Iniciar la aplicación

```bash
npm run dev
# Abre: http://localhost:3000
```

## 📝 Uso

### Acceso Administrativo
1. Inicia sesión en `/login` con el usuario administrador
2. **Dashboard** (`/dashboard`):
   - Registrar diplomas **individualmente** (formulario)
   - **Carga masiva** desde Excel
   - Buscar por DNI, nombre, código o título
   - Anular diplomas
   - Descargar archivos DOCX/PDF

### Verificación Pública
- Accede a `/verificar`
- Ingresa **DNI** o **código de verificación** (del QR)
- El sistema muestra los datos públicos del diploma

### Plantilla Excel para Carga Masiva

**📥 Descargar plantilla:**
- Desde el dashboard: "Descargar plantilla Excel"
- O directamente: `/templates/plantilla-diplomas.xlsx`

**📝 Campos requeridos (obligatorios):**
| Campo | Ejemplo | Descripción |
|-------|---------|-------------|
| `dni` | `12345678` | DNI (8 dígitos, acepta ceros iniciales) |
| `nombres` | `Juan Carlos` | Nombres completos |
| `apellido_paterno` | `García` | Apellido paterno |
| `tipo_diploma` | `CERTIFICADO` | Tipo: DIPLOMA, CERTIFICADO, RECONOCIMIENTO, CONSTANCIA, TITULO |
| `titulo_o_logro` | `Certificado de Participación` | Título del reconocimiento |
| `fecha_emision` | `2026-10-21` | Fecha de emisión (AAAA-MM-DD) |

**📋 Campos opcionales:**
| Campo | Ejemplo | Descripción |
|-------|---------|-------------|
| `apellido_materno` | `López` | Apellido materno |
| `correo` | `juan@example.com` | Email del beneficiario |
| `telefono` | `987654321` | Teléfono |
| `rol` | `Ponente` | Rol: Ponente, Participante, Organizador, etc. |
| `categoria` | `Académico` | Categoría del reconocimiento |
| `facultad` | `Ingeniería` | Facultad |
| `escuelaProfesional` | `Ingeniería de Sistemas` | Escuela profesional |
| `carrera` | `Ingeniería de Software` | Carrera |
| `modalidad` | `Virtual` | Modalidad: Presencial, Virtual, Semipresencial |
| `tema` | `Congreso de Tecnología` | Tema del evento |
| `fecha_evento` | `2026-10-20` | Fecha del evento (AAAA-MM-DD) |
| `numeroResolucion` | `R.D. N° 123-2026` | Número de resolución |
| `descripcion` | `Por participación activa...` | Descripción adicional |
| `observaciones` | `Aprobado por consejo` | Observaciones internas |

**⚠️ Importante:**
- La **primera fila** es el encabezado (NO eliminar)
- La **segunda fila** es un ejemplo (DEBE eliminarse antes de cargar)
- Los **campos obligatorios** no pueden estar vacíos
- Las **fechas** deben ser AAAA-MM-DD o formato válido de Excel

## 🔧 Variables de Entorno

Copia `.env.example` a `.env.local` y configura:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_tu_clave_anon

# URL base para enlaces QR (cambiar en producción)
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Nombre del bucket de storage (opcional, por defecto: diplomas)
SUPABASE_STORAGE_DIPLOMAS_BUCKET=diplomas
```

**⚠️ Seguridades:**
- NUNCA uses `service_role` key en variables `NEXT_PUBLIC_*`
- NUNCA compartas `.env.local` en Git
- El bucket debe ser **PRIVADO**

## 🚀 Despliegue

### 1. Configurar variables de entorno en Vercel
Añade las mismas variables del `.env.example` en:
**Vercel → Project → Settings → Environment Variables**

### 2. Aplicar migraciones SQL
Ejecuta todas las migraciones antes de desplegar:
- `database/initial_schema.sql`
- `database/migrations/*.sql` (en orden de fecha)

### 3. Configurar Storage
- El bucket `diplomas` debe existir y ser **PRIVADO**
- Sube la plantilla DOCX a `templates/diploma-template.docx`

### 4. Desplegar
```bash
vercel
# O desde el dashboard de Vercel
```

## 🔐 Seguridad

El sistema incluye:
- ✅ Autenticación con Supabase Auth
- ✅ Autorización por roles (principal/secundario)
- ✅ Validación de datos con Zod
- ✅ Headers de seguridad (CSP, X-Frame-Options, HSTS)
- ✅ Rate limiting en verificación pública
- ✅ RLS (Row Level Security) en todas las tablas
- ✅ Funciones SQL con SECURITY DEFINER controlado

## 📊 Estadísticas

El dashboard muestra:
- Total de diplomas
- Diplomas por estado (generado, verificado, anulado)
- Búsqueda paginada con filtros

## 📚 Documentación

- 📋 [Requerimientos](docs/requerimientos-sistema.md)
- 🏗️ [Arquitectura](docs/arquitectura.md)
- 🔒 [Seguridad](docs/seguridad.md)
- 📊 [Diagramas](docs/diagramas/)
- 📖 [Documentación Técnica](docs/referencias/documentacion-tecnica.docx)
- 🎯 [Plan de Acción](docs/plan-accion.md)

## 🛠️ Scripts Disponibles

| Script | Descripción |
|--------|-------------|
| `npm run dev` | Iniciar servidor de desarrollo |
| `npm run build` | Construir para producción |
| `npm run start` | Iniciar servidor de producción |
| `npm run lint` | Ejecutar linter |
| `npm run typecheck` | Verificar tipos TypeScript |
| `npm run generate:template` | Generar plantilla Excel |
| `npm run init-dev` | Crear usuario administrador de prueba |

## 📞 Soporte

Para problemas:
1. Revisa la consola del navegador (F12)
2. Verifica los logs del servidor
3. Consulta la documentación

## 📜 Licencia

Proyecto académico - Universidad Continental
