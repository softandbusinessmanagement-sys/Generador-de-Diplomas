# Análisis del lote FESTIHACK DEVFEST — Huancayo 2025

**Archivo revisado:** `/home/joseph/Descargas/FESTIHACK DEVFEST-20260612T152032Z-3-001(1).zip`  
**Contenido:** 396 archivos `.pdf`, todos firmados digitalmente, en una carpeta `FESTIHACK DEVFEST`.  
**Fecha del análisis:** 2026-12-31

---

## 1. Inventario de documentos

| Dato | Valor |
|---|---|
| Total de PDF | **396** |
| Páginas por PDF | **2** (anverso + reverso) |
| Tamaño de página | Letter horizontal, **792 × 612 pts** |
| Firma digital | Presente en todo el lote |
| Serie de archivos 1 | `1. FESTIHACK DEVFEST 001 - 009-1..9-signed.pdf` → **9 archivos** (diplomas 001–009) |
| Serie de archivos 2 | `2. FESTIHACK DEVFEST 010 - 0396-1..387-signed.pdf` → **387 archivos** (diplomas 010–396) |
| Numeración `Diploma N°` | **001 a 396**, completa, sin huecos y sin duplicados |
| Relación archivo ↔ número | Serie 1: número = archivo; Serie 2: número = archivo + 9 |

### Anverso (página 1)

Contenido variable:
- Título del documento: `DIPLOMA` (396/396).
- Nombre del beneficiario (una línea).
- Frase de participación:
  - Roles 001–009: `Por su participación como {ROL} en el «{EVENTO}», organizado por el Programa Académico de {PROGRAMA} de la Facultad de {FACULTAD} de la Universidad Continental, desarrollado el {FECHA_EVENTO}.`
  - Participantes 010–396: `Por su participación en el «{EVENTO}», ...` (sin el rol).
- Lugar y fecha de emisión: `Huancayo, 09 de junio de 2026`.
- Bloque de firma digital: `Firmado por FELIPE NESTOR GUTARRA MEZA`, `O = UNIVERSIDAD CONTINENTAL SOCIEDAD ANONIMA CERRADA`, `T = DECANO FACULTAD DE INGENIERIA`, `Date: 11/06/2026 17:xx` (25 marcas de tiempo entre 17:27 y 17:55; todas del día 11/06/2026).

### Reverso (página 2)

Tabla de 8 filas + texto legal (Art. 141-A del Código Civil):

| Campo | Ejemplo | ¿Repetido? |
|---|---|---|
| Institución | `UNIVERSIDAD CONTINENTAL` | Sí, 396/396 |
| Facultad | `INGENIERÍA` | Sí, 396/396 |
| Fecha del Diploma | `09 de junio de 2026` | Sí, 396/396 |
| Fecha de Evento | `15 de noviembre de 2025` | Sí, 396/396 |
| Evento | `FESTIHACK \| DEVFEST - HUANCAYO 2025` | Sí, 396/396 |
| Diploma N° | `001` … `396` | Variable, consecutivo |
| Otorgado a | nombre completo | Variable |
| Diploma como | `PARTICIPANTE`, `ORGANIZADORA`, `ORGANIZADOR`, `PONENTE`, `APOYO` | Variable |

---

## 2. Datos repetidos (configurables por evento)

| Dato | Valor detectado en el lote | Frecuencia |
|---|---|---|
| Institución | `UNIVERSIDAD CONTINENTAL` | 396 |
| Facultad | `INGENIERÍA` | 396 |
| Programa académico / Escuela | `Ingeniería de Sistemas e Informática` | 396 |
| Evento | `FESTIHACK \| DEVFEST - HUANCAYO 2025` | 396 |
| Fecha del evento | `15 de noviembre de 2025` (`2025-11-15`) | 396 |
| Fecha del diploma / emisión | `09 de junio de 2026` (`2026-06-09`) | 396 |
| Ciudad | `Huancayo` | 396 |
| Tipo de documento | `DIPLOMA` | 396 |
| Firmante | `FELIPE NESTOR GUTARRA MEZA` | 396 |
| Cargo del firmante | `DECANO FACULTAD DE INGENIERIA` | 396 |
| Organización del firmante | `UNIVERSIDAD CONTINENTAL SOCIEDAD ANONIMA CERRADA` | 396 |

## 3. Datos variables por beneficiario

| Dato | Observación |
|---|---|
| Nombre completo | 396 registros / **393 nombres únicos** |
| Rol / `Diploma como` | `PARTICIPANTE`: 387; `ORGANIZADORA`: 3; `ORGANIZADOR`: 2; `PONENTE`: 3; `APOYO`: 1 |
| Número de diploma | Consecutivo 001–396 |
| Fecha/hora de firma | 25 variantes de hora el 11/06/2026 (firma por lotes) |

### Roles y rangos

- **001–009** (organización/logística y ponentes):
  - 001 ORGANIZADORA — Maria Gabriela Camborda Zamudio
  - 002 ORGANIZADORA — Sandra Chávez Huamanchumo
  - 003 ORGANIZADOR — Jan Kenny Mendez Guillen
  - 004 ORGANIZADOR — Yan Francis Casayco Contreras
  - 005 ORGANIZADORA — Julissa Tifany Riveros Quispe
  - 006 PONENTE — Luis Eduardo Perez Pacherrez
  - 007 PONENTE — Felix Gonzalo Castro Cubas
  - 008 PONENTE — Pedro Francisco Dominguez Aspilcueta
  - 009 APOYO — Cristopher Marti Mendez Herrera
- **010–396**: 387 `PARTICIPANTE`.

### Hallazgos de calidad de datos

1. **Nombres repetidos (3 casos):**
   - `Pedro Francisco Dominguez Aspilcueta`: 008 (`PONENTE`) y 0335 (`PARTICIPANTE`) — podría ser participación doble legítima (ponente y participante).
   - `Franklin Leonardo Cachuan Quispe`: 015 y 0162, ambos `PARTICIPANTE` — probable duplicado.
   - `Luis Alberto Rojas Lopez`: 029 y 0272, ambos `PARTICIPANTE` — probable duplicado.
2. **Archivo 005:** en el reverso el nombre aparece en la línea superior a `Otorgado a :` por un salto de línea del PDF; el anverso sí está correcto. No afecta los datos, solo presentación.
3. **Frase de anverso:** solo los roles 001–009 muestran “como {ROL}”; los participantes no lo muestran. El reverso siempre muestra el rol.
4. **Numeración:** los archivos vienen divididos en dos series con sufijos independientes; el número real del diploma no coincide con el sufijo del archivo en la serie 2 (desfase de +9).
5. **Firma:** la fecha de emisión (`09/06/2026`) es distinta de la fecha de firma digital (`11/06/2026`); conviene guardar ambas o usar la fecha de emisión como fecha del diploma.

---

## 4. Mejoras implementadas en el sistema

### 4.1 Configuración del evento en el panel

Se añadió la tabla `public.configuracion_evento` (una sola fila, `id = 1`) y la sección **“Configuración del evento e institución”** en `/panel`:

- Institución, Facultad, Programa académico / Escuela.
- Evento (nombre), Fecha del evento, Fecha del diploma / emisión.
- Ciudad, Firmante (nombre), Cargo del firmante, Tipo de documento por defecto.

Los valores se guardan con `PUT /api/configuracion` y se consultan con `GET /api/configuracion`. Se aplican automáticamente:

- En la **vista previa** del documento (plantilla DOCX).
- En la **emisión individual** cuando el formulario deja campos vacíos.
- En la **carga masiva** cuando el Excel no trae tipo, facultad, escuela, evento, fecha de evento o fecha de emisión.
- Nuevos marcadores disponibles para plantillas personalizadas: `[Evento]`, `[Institucion]`, `[Ciudad]`, `[Firmante]`, `[NombreFirmante]`, `[CargoFirmante]`, `[Programa]`.

Migración: `database/migrations/20261231_configuracion_evento.sql`  
Tabla incluida también en `database/initial_schema.sql`.

### 4.2 Plantilla reconstruida con el formato FESTIHACK (2 páginas)

Se reconstruyó `templates/diploma-template.docx` con el formato exacto de los diplomas FESTIHACK revisados:

- **Página 1 = anverso:**
  - Logo de la Universidad Continental arriba a la derecha.
  - Título `DIPLOMA` azul centrado.
  - “otorgado a:” y nombre completo centrado con línea inferior.
  - Frase: “Por su participación [como ROL] en el «EVENTO», organizado por el Programa Académico de … de la Facultad de … de la Universidad Continental, desarrollado el [Fecha de evento].” El rol se muestra en el anverso solo cuando no es `PARTICIPANTE`.
  - Fecha “Huancayo, [Fecha de emisión]”.
  - Bloque de firma con sello + firma escaneada (imágenes extraídas del PDF de referencia), texto `Firmado por`, nombre, organización, cargo y fecha de firma.
  - Barras negras decorativas al pie (imagen a ancho completo de página).
- **Página 2 = reverso:**
  - Tabla de 8 filas: Institución, Facultad, Fecha del Diploma, Fecha de Evento, Evento, Diploma N° / Código, Otorgado a, Diploma como.
  - Recuadro de texto legal (Art. 141-A) al pie.
- Dimensiones exactas: **792 × 612 pt (11 × 8.5 in, Letter horizontal)**.
- Render verificado con `docx-preview`: 2 páginas; anverso y reverso separados.
- Marcadores nuevos: `[ConectorRol]`, `[RolVisible]`, `[Evento]`, `[Institucion]`, `[Firmante]`, `[CargoFirmante]`, `[FirmanteOrg]`, `[FechaFirma]`, entre otros.
- Configuración ampliada en el panel con **Organización del firmante** y **Fecha de firma digital**.

### 4.3 Datos que el sistema ya puede tomar de una lista tipo FESTIHACK

Con la configuración del evento guardada, un Excel de participantes solo necesita:

`Nombres`, `Apellido Paterno`, `Apellido Materno`, `Rol` y opcionalmente `Código Diploma` / `Diploma N°` y `DNI`.

El sistema completa automáticamente: tipo de documento, facultad, programa, evento, fechas, institución y datos de firma (para plantillas que usen esos marcadores). El número de diploma del Excel (`Diploma N°`) se reconoce como `Código Diploma` y se conserva.

---

## 5. Recomendaciones / pendientes

1. **Numeración automática de diplomas por evento:** hoy el consecutivo se toma de `Código Diploma` / `Diploma N°` del Excel o se genera un código aleatorio. Se podría agregar en configuración un prefijo y número inicial (por ejemplo `001`) para autogenerar el consecutivo.
2. **Plantilla específica FESTIHACK:** los PDF revisados usan una variante de texto (sin rol en el anverso para participantes y fila `Evento` en el reverso). Se puede cargar una plantilla DOCX por evento con los nuevos marcadores, o agregar condicionales en la plantilla.
3. **Detección de duplicados por nombre y rol:** el sistema ya detecta duplicados por `Código Diploma`/DNI/datos; conviene advertir también por nombre normalizado + rol + evento para evitar casos como 015/0162 y 029/0272.
4. **Reporte de firmas:** registrar fecha/hora de firma si se requiere trazabilidad (el lote muestra 25 horas distintas de firma para un mismo día).
5. **Datos de ejemplo:** los nombres y roles del lote pueden usarse para pruebas de carga masiva; el análisis completo de campos está en este documento.
