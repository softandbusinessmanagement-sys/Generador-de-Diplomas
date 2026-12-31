> **Nota de actualización (2026-12-31):** el panel administrativo ahora es de **acceso directo sin login** en `/panel` (por requerimiento temporal). Las secciones de este documento que describen inicio de sesión, roles de acceso y `/login` quedan **reemplazadas** por el modo abierto descrito en `ARQUITECTURA_Y_DISENO.md` y `seguridad.md`. La lógica de diplomas, carga masiva y verificación pública se mantiene vigente.

# 📚 LOGICA - Sistema de Gestión y Verificación de Diplomas

**Documentación Técnica de la Lógica de Negocio y Flujos Core**

---

## 📋 TABLA DE CONTENIDOS

1. [Visión General](#1-visión-general)
2. [Actores del Sistema](#2-actores-del-sistema)
3. [Casos de Uso](#3-casos-de-uso)
4. [Requisitos Funcionales](#4-requisitos-funcionales)
5. [Requisitos No Funcionales](#5-requisitos-no-funcionales)
6. [Procesos Core](#6-procesos-core)
7. [Diagramas de Flujo](#7-diagramas-de-flujo)
8. [Reglas de Negocio](#8-reglas-de-negocio)
9. [Validaciones y Restricciones](#9-validaciones-y-restricciones)
10. [Buenas Prácticas](#10-buenas-prácticas)
11. [Anti-Patrones (Qué NO Hacer)](#11-anti-patrones-qué-no-hacer)

---

## 1. VISIÓN GENERAL

### 1.1 Propósito

El sistema **Diplomas Web UC** es una plataforma para la gestión, generación y verificación pública de diplomas, certificados y reconocimientos académicos/institucionales. Permite a administradores registrar documentos de manera individual o masiva, y a cualquier persona verificar la autenticidad de un diploma mediante un código único o DNI.

### 1.2 Alcance

| **Incluido** | **Excluido** |
|--------------|---------------|
| ✅ Gestión de diplomas | ❌ Gestión de usuarios estudiantes |
| ✅ Generación de DOCX/PDF | ❌ Emisión de certificados físicos |
| ✅ Verificación pública | ❌ Integración con sistemas externos |
| ✅ Carga masiva desde Excel | ❌ Facturación o pagos |
| ✅ Almacenamiento seguro | ❌ Notificaciones por email |
| ✅ Estadísticas básicas | ❌ Reportes avanzados |

### 1.3 Tecnologías

- **Frontend:** Next.js 16 (App Router), React 18, TypeScript
- **Backend:** Route Handlers de Next.js (Serverless)
- **Base de Datos:** Supabase PostgreSQL + RLS
- **Almacenamiento:** Supabase Storage (bucket privado)
- **Autenticación:** Supabase Auth
- **Generación de Documentos:** docxtemplater, pdf-lib, qrcode

---

## 2. ACTORES DEL SISTEMA

### 2.1 Actores Principales

| Actor | Descripción | Acceso |
|-------|-------------|--------|
| **Administrador Principal** | Tiene permisos completos: gestionar administradores, todos los diplomas | Dashboard + API |
| **Administrador Secundario** | Puede gestionar diplomas pero no administradores | Dashboard + API |
| **Público General** | Puede verificar diplomas sin autenticación | `/verificar` |

### 2.2 Jerarquía de Permisos

```
Administrador Principal
├── Gestionar administradores (CRUD)
├── Gestionar todos los diplomas
├── Ver estadísticas
└── Configurar sistema

Administrador Secundario
├── Gestionar diplomas (solo los suyos o todos según RLS)
├── Ver estadísticas
└── Ver listado de diplomas

Público
└── Verificar diplomas (solo datos públicos)
```

---

## 3. CASOS DE USO

### 3.1 Casos de Uso - Administrador

| ID | Nombre | Descripción | Prioridad |
|----|--------|-------------|-----------|
| CU-001 | Iniciar sesión | Autenticación con Supabase Auth | Alta |
| CU-002 | Registrar diploma individual | Crear diploma con formulario | Alta |
| CU-003 | Cargar diplomas masivamente | Importar desde archivo Excel | Alta |
| CU-004 | Listar diplomas | Ver todos los diplomas con paginación | Alta |
| CU-005 | Buscar diplomas | Filtrar por DNI, nombre, código, título | Alta |
| CU-006 | Descargar diploma | Obtener archivo DOCX/PDF | Alta |
| CU-007 | Anular diploma | Marcar diploma como inválido | Alta |
| CU-008 | Ver estadísticas | Métricas de diplomas por estado | Media |
| CU-009 | Gestionar administradores | CRUD de usuarios admin (solo principal) | Media |
| CU-010 | Actualizar diploma | Modificar datos de un diploma | Media |

### 3.2 Casos de Uso - Público

| ID | Nombre | Descripción | Prioridad |
|----|--------|-------------|-----------|
| CU-011 | Verificar diploma | Consultar autenticidad por DNI o código | Alta |

---

## 4. REQUISITOS FUNCIONALES

### 4.1 Requisitos por Módulo

#### 📋 Módulo de Autenticación

| ID | Requisito | Detalle |
|----|----------|---------|
| RF-001 | Autenticación segura | Uso de Supabase Auth con sesiones |
| RF-002 | Autorización por rol | Validación de roles (principal/secundario) |
| RF-003 | Cierre de sesión | Invalidar sesión de manera segura |

#### 📄 Módulo de Diplomas

| ID | Requisito | Detalle |
|----|----------|---------|
| RF-004 | Registro individual | Formulario con validación de datos |
| RF-005 | Carga masiva | Procesamiento de Excel con manejo de errores |
| RF-006 | Generación de archivos | DOCX desde plantilla + PDF con QR |
| RF-007 | Almacenamiento seguro | Archivos en bucket privado |
| RF-008 | Gestión de estados | generado, verificado, anulado |
| RF-009 | Búsqueda avanzada | Por DNI, nombre, código, título |
| RF-010 | Paginación | Listado con controles de página |

#### 🔍 Módulo de Verificación Pública

| ID | Requisito | Detalle |
|----|----------|---------|
| RF-011 | Verificación por DNI | Búsqueda en base de datos |
| RF-012 | Verificación por código | Uso de código de verificación único |
| RF-013 | Rate limiting | 20 solicitudes/minuto por IP |
| RF-014 | Datos públicos limitados | Solo información no sensible |

#### 📊 Módulo de Estadísticas

| ID | Requisito | Detalle |
|----|----------|---------|
| RF-015 | Estadísticas por estado | Conteo de diplomas generados/verificados/anulados |
| RF-016 | Resumen general | Total de diplomas |

---

## 5. REQUISITOS NO FUNCIONALES

### 5.1 Rendimiento

| ID | Requisito | Métrica |
|----|----------|---------|
| RNF-001 | Tiempo de respuesta | < 2s en consultas críticas |
| RNF-002 | Tamaño de carga | Soporte para Excel hasta 10MB |
| RNF-003 | Concurrentes | Manejo de múltiples solicitudes |

### 5.2 Seguridad

| ID | Requisito | Implementación |
|----|----------|---------------|
| RNF-004 | Validación de entrada | Zod en todos los endpoints |
| RNF-005 | Headers de seguridad | CSP, X-Frame-Options, HSTS |
| RNF-006 | RLS en BD | Políticas restrictivas en todas las tablas |
| RNF-007 | Rate limiting | Persistente con Supabase Storage |
| RNF-008 | Manejo de errores | Mensajes genéricos sin datos sensibles |

### 5.3 Escalabilidad

| ID | Requisito | Implementación |
|----|----------|---------------|
| RNF-009 | Arquitectura serverless | Route Handlers de Next.js |
| RNF-010 | Base de datos | Supabase PostgreSQL con RLS |
| RNF-011 | Almacenamiento | Supabase Storage escalable |

---

## 6. PROCESOS CORE

### 6.1 Flujo de Autenticación

```
┌─────────────────────────────────────────────────────────────┐
│                    PROCESO: AUTENTICACIÓN                         │
├─────────────────────────────────────────────────────────────┤
│                                                                  │
│  1. Usuario accede a /login                                       │
│     │                                                             │
│     ▼                                                             │
│  2. Ingresa email y contraseña                                    │
│     │                                                             │
│     ▼                                                             │
│  3. Supabase Auth valida credenciales                              │
│     │                                                             │
│     ├──► ✅ Éxito → Obtiene UUID del usuario                      │
│     │       │                                                   │
│     │       ▼                                                   │
│     │    4. Consulta tabla administradores                     │
│     │       │                                                   │
│     │       ├──► ✅ Encontrado y activo → Permite acceso         │
│     │       │       │                                               │
│     │       │       ▼                                               │
│     │       │    5. Crea sesión y redirige a /dashboard         │
│     │       │                                                           │
│     │       └──► ❌ No encontrado o inactivo → Redirige a /login │
│     │                                                           │
│     └──► ❌ Error → Muestra mensaje de error                    │
│                                                                 │
└─────────────────────────────────────────────────────────────┘
```

### 6.2 Flujo de Registro Individual de Diplomas

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    PROCESO: REGISTRO INDIVIDUAL                                   │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                                 │
│  1. Admin envía POST /api/diplomas con datos del diploma                        │
│     │                                                                             │
│     ▼                                                                             │
│  2. Middleware valida sesión (requireAdminRoute)                               │
│     │                                                                             │
│     ▼                                                                             │
│  3. Validación con Zod (diplomaCreateSchema)                                   │
│     │                                                                             │
│     ├──► ❌ Error de validación → Retorna 422 con detalles                     │
│     │                                                                             │
│     ▼                                                                             │
│  4. Normalización de datos (normalizeDiplomaInput)                              │
│     │                                                                             │
│     ▼                                                                             │
│  5. UPSERT en tabla personas (clave única: DNI)                                 │
│     │                                                                             │
│     ▼                                                                             │
│  6. Generación de códigos únicos:                                               │
│     │                                                                             │
│     ├──► buildUniqueDiplomaCode() → Verifica unicidad en BD                    │
│     │                                                                             │
│     └──► buildUniqueVerificationCode() → Verifica unicidad en BD                │
│     │                                                                             │
│     ▼                                                                             │
│  7. Generación de archivos:                                                     │
│     │                                                                             │
│     ├──► DOCX: buildDocxFromTemplate() con marcadores de plantilla             │
│     │       │                                                                   │
│     │       └──► Subida a bucket: supabase.storage.from(bucket).upload()         │
│     │                                                                           │
│     └──► PDF: buildDiplomaPdf() con QR code                                     │
│             │                                                                   │
│             └──► Subida a bucket: supabase.storage.from(bucket).upload()         │
│     │                                                                           │
│     ▼                                                                           │
│  8. Inserción en tabla diplomas con:                                          │
│     │   - persona_id, registrado_por, código_diploma, código_verificacion      │
│     │   - tipo_diploma, titulo_o_logro, estado="generado"                     │
│     │   - URLs de archivos, qr_url, metadatos                                  │
│     │                                                                           │
│     ▼                                                                           │
│  9. Retorna: id, código_diploma, código_verificacion, qrUrl                   │
│     │                                                                           │
│     ▼                                                                           │
│  10. Dashboard muestra éxito y actualiza lista                                 │
│                                                                                 │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 6.3 Flujo de Carga Masiva

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    PROCESO: CARGA MASIVA                                         │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                                 │
│  1. Admin sube archivo Excel (POST /api/diplomas/masivo)                       │
│     │                                                                             │
│     ▼                                                                             │
│  2. Middleware valida sesión                                                   │
│     │                                                                             │
│     ▼                                                                             │
│  3. Validación de archivo:                                                     │
│     │   - Extensión (.xlsx, .xls)                                               │
│     │   - Tamaño (máx 10MB)                                                    │
│     │   - Contenido (al menos 1 hoja)                                         │
│     │                                                                             │
│     ▼                                                                             │
│  4. Parseo con XLSX:                                                           │
│     │   - Conversión a JSON                                                   │
│     │   - Normalización de columnas (soporta múltiples alias)                  │
│     │                                                                             │
│     ▼                                                                             │
│  5. Procesamiento por fila:                                                   │
│     │                                                                             │
│     ├──► Para cada fila:                                                       │
│     │       1. Validación con Zod                                           │
│     │       2. Normalización de datos                                        │
│     │       3. Mismo flujo que registro individual (pasos 5-9)                 │
│     │       4. Si error → Añade a lista de warnings                         │
│     │       5. Si éxito → Incrementa contador created                         │
│     │                                                                             │
│     ▼                                                                             │
│  6. Retorna: totalRows, created, failed, warnings (errores por fila)           │
│     │                                                                             │
│     ▼                                                                             │
│  7. Dashboard muestra resumen y actualiza lista                                 │
│                                                                                 │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 6.4 Flujo de Verificación Pública

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    PROCESO: VERIFICACIÓN PÚBLICA                                  │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                                 │
│  1. Usuario accede a /verificar                                                │
│     │                                                                             │
│     ▼                                                                             │
│  2. Ingresa DNI o código de verificación                                        │
│     │                                                                             │
│     ▼                                                                             │
│  3. Validación con Zod (verifyInputSchema)                                     │
│     │   - query: string (6-100 caracteres)                                     │
│     │                                                                             │
│     ▼                                                                             │
│  4. Rate limiting (20 solicitudes/minuto por IP)                               │
│     │   - Usa tabla rate_limits en Supabase                                    │
│     │   - Fallback a memoria si falla                                          │
│     │                                                                             │
│     ▼                                                                             │
│  5. Llamada a función SQL verify_diploma (SECURITY DEFINER)                   │
│     │   - Busca por DNI o código_verificacion                                 │
│     │   - Retorna solo datos públicos                                          │
│     │   - Excluye código_verificacion (seguridad)                              │
│     │   - Filtra diplomas anulados                                             │
│     │                                                                             │
│     ▼                                                                             │
│  6. Si encontrado:                                                              │
│     │   - Retorna datos: diplomaId, códigoDiploma, estado, esValido,              │
│     │     fechaEmision, tipoDiploma, títuloLogro, carrera, modalidad,          │
│     │     institucionEmisora, beneficiarioDni, beneficiarioNombre             │
│     │                                                                             │
│     ▼                                                                             │
│  7. Si NO encontrado:                                                         │
│     │   - Retorna 404: "Diploma no encontrado o invalidado"                    │
│     │                                                                             │
│     ▼                                                                             │
│  8. Frontend muestra resultados en /verificar                                   │
│                                                                                 │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 6.5 Flujo de Generación de Documentos

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    PROCESO: GENERACIÓN DE DOCUMENTOS                             │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                                 │
│  DOCX (Plantilla):                                                            │
│  ├── Plantilla base: templates/diploma-template.docx                            │
│  ├── Marcadores: [Tipo_Doc], [Nombres], [Apellido paterno], etc.                │
│  ├── Generación:                                                             │
│  │   └── buildDocxFromTemplate() → Rellena marcadores                         │
│  │           │                                                                 │
│  │           └── Usa docxtemplater + pizzip                                   │
│  └── Path: docx/{codigoDiploma}-{dni}.docx                                    │
│                                                                                 │
│  PDF (Dinámico):                                                             │
│  ├── Generación: buildDiplomaPdf()                                            │
│  │   ├── Tamaño: A4 (842x595)                                                │
│  │   ├── Fuentes: Helvetica, HelveticaBold                                  │
│  │   ├── Contenido:                                                        │
│  │   │   ├── Institución Emisora                                           │
│  │   │   ├── "CERTIFICADO"                                               │
│  │   │   ├── Nombre del beneficiario                                      │
│  │   │   ├── Título/Logro                                                  │
│  │   │   ├── Facultad, Escuela, Carrera, Modalidad                           │
│  │   │   ├── Fechas (emisión y evento)                                      │
│  │   │   ├── Código de diploma                                            │
│  │   │   └── Código de verificación (pequeño)                              │
│  │   └── QR Code:                                                          │
│  │       ├── URL: {NEXT_PUBLIC_APP_URL}/verificar?token={codigoVerificacion}  │
│  │       └── Tamaño: 150x150 px                                            │
│  └── Path: pdf/{codigoDiploma}-{dni}.pdf                                     │
│                                                                                 │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 6.6 Flujo de Anulación de Diploma

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    PROCESO: ANULACIÓN                                         │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                                 │
│  1. Admin hace clic en "Anular" en el dashboard                               │
│     │                                                                             │
│     ▼                                                                             │
│  2. Confirmación: window.confirm("¿Seguro que desea anular este diploma?")      │
│     │                                                                             │
│     ├──► ❌ Cancelar → No hace nada                                         │
│     │                                                                             │
│     ▼                                                                             │
│  3. Envía DELETE /api/diplomas/{id}                                           │
│     │                                                                             │
│     ▼                                                                             │
│  4. Middleware valida sesión (requireAdminRoute)                               │
│     │                                                                             │
│     ▼                                                                             │
│  5. Actualiza tabla diplomas:                                                 │
│     │   - SET estado = 'anulado'                                             │
│     │   - WHERE id = {id}                                                    │
│     │                                                                             │
│     ▼                                                                             │
│  6. Retorna: { message: "Diploma anulado correctamente." }                     │
│     │                                                                             │
│     ▼                                                                             │
│  7. Dashboard muestra éxito y actualiza lista                                  │
│     │                                                                             │
│     ⚠️  NOTA: Los archivos (DOCX/PDF) NO se borran automáticamente               │
│                                                                                 │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 7. DIAGRAMAS DE FLUJO

### 7.1 Diagrama de Estados de Diplomas

```
                    ┌─────────────────┐
                    │   NUEVO DIPLOMA  │
                    └──────────┬───────┘
                               │
                               ▼
                    ┌─────────────────────────────┐
                    │           GENERADO           │
                    │  (Listo para descarga)        │
                    └──────────┬───────┬─────────┘
                               │           │
              ┌────────────────┼────────────────┐
              │                │                │
              ▼                ▼                ▼
    ┌────────────────┐  ┌─────────┐  ┌─────────────┐
    │     VERIFICADO   │  │  ...    │  │   ANULADO    │
    │  (Por tercera    │  │         │  │  (Invalidado) │
    │   parte)        │  │         │  │              │
    └────────────────┘  └─────────┘  └─────────────┘
```

### 7.2 Diagrama de Arquitectura

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              CLIENTE (Navegador)                                 │
├─────────────────────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐       │
│  │   Login     │  │  Dashboard   │  │ Verificación │  │ Plantilla    │       │
│  │   Page      │  │   Page      │  │   Page      │  │   Excel     │       │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────┘       │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           NEXT.JS (Vercel Serverless)                             │
├─────────────────────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌───────────────────────────────────────────────────────┐  │
│  │  App Router  │  │                Route Handlers                      │  │
│  │  (Pages)    │  │  ┌──────────┐  ┌──────────┐  ┌──────────┐     │  │
│  └─────────────┘  │  │ /api/     │  │ /api/     │  │ /api/     │     │  │
│                  │  │ diplomas   │  │ verify    │  │ stats     │     │  │
│                  │  └──────────┘  └──────────┘  └──────────┘     │  │
│                  │                                                   │  │
│                  │  ┌──────────┐  ┌──────────┐  ┌──────────┐     │  │
│                  │  │ /api/auth │  │ /api/     │  │ /api/     │     │  │
│                  │  │ logout    │  │ diplomas/ │  │ diplomas/ │     │  │
│                  │  └──────────┘  │ masivo    │  │ [id]      │     │  │
│                  │                 └──────────┘  └──────────┘     │  │
│                  └───────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                              SUPABASE                                             │
├─────────────────────────────────────────────────────────────────────────────┤
│  ┌─────────────────────┐  ┌─────────────────────────┐  ┌─────────────────┐  │
│  │     PostgreSQL       │  │      Auth              │  │      Storage     │  │
│  │  ┌─────────────────┐│  │  ┌─────────────────┐  │  │  ┌─────────────┐│  │
│  │  │  Tablas:        ││  │  │  Usuarios          │  │  │  │  Bucket:    ││  │
│  │  │  - personas     ││  │  │  - Administradores│  │  │  │  - diplomas ││  │
│  │  │  - diplomas     ││  │  │  - Sesiones       │  │  │  │  (Privado)  ││  │
│  │  │  - administradores││  │  └─────────────────┘  │  │  └─────────────┘│  │
│  │  │  - rate_limits  ││  │                          │  │                    │  │
│  │  └─────────────────┘│  │                          │  │                    │  │
│  │  ┌─────────────────┐│  │                          │  │                    │  │
│  │  │  Funciones SQL:  ││  │                          │  │                    │  │
│  │  │  - verify_diploma││  │                          │  │                    │  │
│  │  │  - get_admin_...││  │                          │  │                    │  │
│  │  └─────────────────┘│  │                          │  │                    │  │
│  └─────────────────────┘  └─────────────────────────┘  └─────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 8. REGLAS DE NEGOCIO

### 8.1 Reglas de Diplomas

| ID | Regla | Validación |
|----|-------|------------|
| RN-001 | DNI único por persona | UNIQUE constraint en tabla personas |
| RN-002 | Código de diploma único | UNIQUE constraint en tabla diplomas |
| RN-003 | Código de verificación único | UNIQUE constraint en tabla diplomas |
| RN-004 | Estado válido | CHECK (estado IN ('generado', 'verificado', 'anulado')) |
| RN-005 | Fecha de emisión obligatoria | NOT NULL en tabla diplomas |
| RN-006 | Tipo de diploma obligatorio | NOT NULL en tabla diplomas |
| RN-007 | Título o logro obligatorio | NOT NULL en tabla diplomas |

### 8.2 Reglas de Usuarios

| ID | Regla | Validación |
|----|-------|------------|
| RN-008 | Usuario debe ser administrador | Validación en tabla administradores |
| RN-009 | Administrador debe estar activo | campo `activo = true` |
| RN-010 | Solo principal puede gestionar administradores | Validación de rol |

### 8.3 Reglas de Verificación

| ID | Regla | Validación |
|----|-------|------------|
| RN-011 | Solo diplomas no anulados son verificables | Filtro en verify_diploma |
| RN-012 | Código de verificación no se expone | Función SQL modificada |
| RN-013 | Rate limiting de 20 solicitudes/minuto | enforceRateLimit |

---

## 9. VALIDACIONES Y RESTRICCIONES

### 9.1 Validaciones de Datos

#### Validación de DNI
```typescript
// Formato: 8 dígitos numéricos (acepta ceros iniciales)
z.string().trim().regex(/^[0-9]{8}$/, "DNI debe tener exactamente 8 dígitos")
  .transform((val) => val.padStart(8, '0'))
```

#### Validación de Fechas
```typescript
// Formato: AAAA-MM-DD
z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha debe usar formato YYYY-MM-DD")
```

#### Validación de Tipos de Diploma
```typescript
z.string().trim().min(1).max(50)
// Valores típicos: DIPLOMA, CERTIFICADO, RECONOCIMIENTO, CONSTANCIA, TITULO
```

### 9.2 Restricciones de Tamaño

| Item | Límite | Validación |
|------|--------|------------|
| Archivo Excel | 10MB | Validación en handleBulkUpload |
| Título o Logro | 255 caracteres | Zod validation |
| Descripción | 3000 caracteres | Zod validation |
| Código de diploma | 50 caracteres | Base de datos |
| Código de verificación | 100 caracteres | Base de datos |

### 9.3 Restricciones de Seguridad

| Item | Restricción | Implementación |
|------|-------------|----------------|
| Rate limiting | 20/minuto por IP | enforceRateLimit |
| CORS | Solo dominios autorizados | Middleware |
| Headers | CSP, X-Frame-Options, etc. | Middleware |
| RLS | Todas las tablas | Políticas SQL |

---

## 10. BUENAS PRÁCTICAS

### 10.1 Desarrollo

✅ **DO:**
- Usar TypeScript para tipado estricto
- Validar TODAS las entradas con Zod
- Usar transacciones en operaciones críticas
- Verificar unicidad de códigos antes de insertar
- Manejar errores con mensajes genéricos (no exponer detalles internos)
- Usar variables de entorno para credenciales
- Cachear plantillas de DOCX en memoria
- Limitar el tamaño de archivos subidos

### 10.2 Base de Datos

✅ **DO:**
- Usar RLS en todas las tablas
- Crear índices para campos de búsqueda (DNI, código, fecha)
- Usar SECURITY INVOKER en funciones públicas
- Validar constraints en BD (NOT NULL, UNIQUE, CHECK)
- Usar triggers para updated_at

### 10.3 Seguridad

✅ **DO:**
- Usar headers de seguridad en todas las respuestas
- Validar content-type en endpoints
- Usar rate limiting persistente
- No exponer tokens en respuestas
- Usar signed URLs para archivos privados
- Rotar claves periódicamente

### 10.4 Performance

✅ **DO:**
- Usar GROUP BY en lugar de múltiples queries
- Cachear resultados frecuentes
- Limitar el tamaño de paginación (máx 100)
- Usar LIMIT en todas las consultas
- Optimizar imágenes (QR code tamaño fijo)

---

## 11. ANTI-PATRONES (QUÉ NO HACER)

### 11.1 Desarrollo

❌ **DON'T:**
- Hardcodear credenciales en el código
- Committear `.env.local` a Git
- Usar service_role key en el cliente
- Ignorar validaciones de entrada
- Exponer errores de BD al cliente
- Usar any en TypeScript
- No manejar errores en Promises

### 11.2 Base de Datos

❌ **DON'T:**
- Desactivar RLS en tablas sensibles
- Usar SECURITY DEFINER sin necesidad
- No crear índices para campos de búsqueda
- Permitir NULL en campos obligatorios
- No validar unicidad de códigos

### 11.3 Seguridad

❌ **DON'T:**
- Exponer código de verificación completo
- Permitir CORS sin restricciones
- No usar rate limiting
- Usar cookies sin SameSite/Secure
- No validar content-type
- Exponer headers sensibles

### 11.4 Performance

❌ **DON'T:**
- Cargar archivos grandes sin límite
- No usar paginación en listados
- Hacer N+1 queries
- No cachear recursos estáticos
- No optimizar imágenes

---

## 12. GLOSARIO

| Término | Definición |
|---------|------------|
| **DNI** | Número de Documento de Identidad (8 dígitos) |
| **Código de Diploma** | Identificador único interno (ej: UC-2026-ABC123) |
| **Código de Verificación** | Token único para verificación pública (48 caracteres hex) |
| **RLS** | Row Level Security (Seguridad a nivel de fila en Supabase) |
| **Zod** | Librería de validación de esquemas en TypeScript |
| **JWT** | JSON Web Token (usado en autenticación Supabase) |
| **Bucket** | Contenedor de archivos en Supabase Storage |
| **QR Code** | Código de barras 2D que contiene URL de verificación |

---

## 13. REFERENCIAS

- [Documentación de Supabase](https://supabase.com/docs)
- [Next.js Documentation](https://nextjs.org/docs)
- [Zod Documentation](https://zod.dev/)
- [OWASP Security Guidelines](https://owasp.org/www-project-cheat-sheets/)

---

**Documento generado:** 2026-10-21  
**Versión:** 1.0  
**Autor:** Sistema automatizado  
**Proyecto:** Diplomas Web UC
