export const metadata = {
  title: "Manual de uso — Diplomas Web UC",
  description: "Guía de uso del sistema de generación y verificación de diplomas."
};

export default function ManualPage() {
  return (
    <main className="container grid" style={{ gap: "1rem", maxWidth: 980 }}>
      <section className="card row" style={{ justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <p className="eyebrow">Universidad Continental</p>
          <h1>Manual de uso</h1>
          <p className="muted">Sistema de generación, gestión y verificación de diplomas.</p>
        </div>
        <div className="row">
          <a className="button primary" href="/panel">Ir al panel</a>
          <a className="button secondary" href="/verificar">Verificar diploma</a>
        </div>
      </section>

      <article className="card manual grid" style={{ gap: "0.35rem" }}>
        <h2>1. Acceso al panel</h2>
        <p>
          El panel administrativo está disponible directamente en <code>/panel</code>. No requiere usuario ni
          contraseña en esta etapa. Las direcciones <code>/</code>, <code>/login</code> y{" "}
          <code>/dashboard</code> también llevan al panel.
        </p>
        <p>
          <strong>Importante:</strong> cualquier persona que conozca la dirección puede administrar diplomas.
          No comparta el enlace públicamente sin protección adicional.
        </p>

        <h2>2. Configurar el evento y la institución</h2>
        <p>
          En la sección <strong>Configuración del evento e institución</strong> del panel se guardan los datos
          que se repiten en todos los documentos de un evento: institución, facultad, programa académico,
          nombre del evento, fechas del evento y de emisión, ciudad, firmante, cargo y tipo de documento por
          defecto.
        </p>
        <ul>
          <li>Estos valores se usan como predeterminados en la vista previa y al emitir cuando el formulario o el Excel no traen esos datos.</li>
          <li>Ejemplo real: <code>FESTIHACK | DEVFEST - HUANCAYO 2025</code>, evento del 15/11/2025, emisión 09/06/2026, facultad Ingeniería, programa Ingeniería de Sistemas e Informática, ciudad Huancayo.</li>
          <li>La plantilla institucional tiene exactamente <strong>2 páginas</strong>: anverso (logo, DIPLOMA, nombre, frase, firma y barras decorativas) y reverso (tabla de datos y texto legal), conservando dimensiones y logo.</li>
        </ul>

        <h2>3. Registrar un diploma individual</h2>
        <ol>
          <li>Complete el formulario <strong>Registrar diploma individual</strong>.</li>
          <li>
            Los campos obligatorios son: <strong>DNI</strong> (8 dígitos), <strong>tipo de documento</strong>,{" "}
            <strong>nombres</strong>, <strong>apellido paterno</strong>, <strong>fecha de emisión</strong> y{" "}
            <strong>título o logro</strong>.
          </li>
          <li>
            Mientras escribe, la columna derecha muestra la <strong>vista previa real de la plantilla DOCX
            institucional</strong> con el tipo, nombre, rol, tema, facultad, escuela y fechas.
          </li>
          <li>
            Use <strong>Ampliar vista previa</strong> para ver la plantilla institucional completa en un modal
            antes de registrarlo. Los campos vacíos muestran valores de ejemplo y el código aparece como
            VISTA-PREVIA.
          </li>
          <li>
            Haga clic en <strong>Registrar diploma</strong>. El sistema genera el DOCX institucional y el PDF con
            código QR, los guarda y muestra el mensaje de confirmación.
          </li>
        </ol>

        <h2 id="carga-masiva">4. Carga masiva desde Excel</h2>
        <p>
          La carga masiva trabaja en <strong>dos pasos</strong>: primero analiza el archivo sin emitir nada y
          muestra una vista previa con errores; después usted confirma la generación.
        </p>
        <ol>
          <li>
            Haga clic en <strong>Descargar plantilla Excel</strong>. Se descarga{" "}
            <code>plantilla-diplomas.xlsx</code> con la hoja <strong>DATOS</strong> (primera hoja), una fila de
            ejemplo y hojas de instrucciones y campos.
          </li>
          <li>
            Complete la hoja <strong>DATOS</strong>. Elimine o reemplace la fila de ejemplo. Un mismo DNI puede
            tener varios diplomas; cada fila genera un documento.
          </li>
          <li>Guarde el archivo como <code>.xlsx</code> o <code>.xls</code> (máximo 10 MB).</li>
          <li>En el panel, seleccione el archivo y haga clic en <strong>Analizar archivo</strong>.</li>
          <li>
            Revise el resumen: total de filas, filas válidas, filas con errores y duplicadas. La tabla muestra
            la fila, DNI, beneficiario, tipo, título/tema, fecha y el estado.
          </li>
          <li>
            Si hay errores, corrija el Excel y vuelva a analizarlo, o descargue el{" "}
            <strong>reporte de errores CSV</strong>.
          </li>
          <li>
            Si hay filas válidas, haga clic en <strong>Confirmar y generar N diplomas</strong>. Las filas con
            errores o duplicadas no se emiten.
          </li>
          <li>
            Al finalizar verá el resultado por fila (generado o no generado) y el listado general se
            actualizará.
          </li>
        </ol>

        <h3>Columnas reconocidas</h3>
        <div className="table-scroll">
          <table className="table">
            <thead>
              <tr>
                <th>Columna en la plantilla</th>
                <th>Obligatoria</th>
                <th>Descripción</th>
              </tr>
            </thead>
            <tbody>
              <tr><td>DNI (*)</td><td>Sí</td><td>8 dígitos. Si Excel lo guarda como número se restauran ceros iniciales.</td></tr>
              <tr><td>Nombres (*)</td><td>Sí</td><td>Nombres del beneficiario.</td></tr>
              <tr><td>Apellido Paterno (*)</td><td>Sí</td><td>Apellido paterno.</td></tr>
              <tr><td>Apellido Materno</td><td>No</td><td>Apellido materno.</td></tr>
              <tr><td>Tipo de Diploma (*)</td><td>Sí</td><td>Por ejemplo: CERTIFICADO, DIPLOMA, RECONOCIMIENTO, CONSTANCIA, TITULO.</td></tr>
              <tr><td>Título o Logro (*)</td><td>Sí</td><td>Título, logro o reconocimiento.</td></tr>
              <tr><td>Fecha de Emisión (*)</td><td>Sí</td><td>Fecha real en formato AAAA-MM-DD, DD/MM/AAAA o fecha de Excel.</td></tr>
              <tr><td>Rol/Participación</td><td>No</td><td>Ponente, participante, organizador, etc.</td></tr>
              <tr><td>Tema/Evento</td><td>No</td><td>Tema del evento. Si falta se usa el título o logro.</td></tr>
              <tr><td>Facultad, Escuela Profesional, Carrera, Modalidad, Categoría, Fecha del Evento, Número de Resolución, Correo, Teléfono, Descripción, Observaciones</td><td>No</td><td>Datos adicionales para el registro y los documentos.</td></tr>
            </tbody>
          </table>
        </div>
        <p className="muted">
          El importador reconoce tanto los encabezados legibles de la plantilla (<code>DNI (*)</code>,{" "}
          <code>Título o Logro (*)</code>) como encabezados canónicos (<code>dni</code>,{" "}
          <code>titulo_o_logro</code>).
        </p>

        <h3>Plantilla UC oficial (11 columnas)</h3>
        <p>
          También se puede cargar directamente el Excel de trabajo UC con las columnas:{" "}
          <code>Tipo_Doc</code>, <code>Nombres</code>, <code>Apellido Paterno</code>,{" "}
          <code>Apellido Materno</code>, <code>Rol</code>, <code>Tema</code>,{" "}
          <code>Escuela Profesional</code>, <code>Facultad</code>, <code>Fecha de Emisión</code>,{" "}
          <code>Fecha de Evento</code> y <code>Código Diploma</code>.
        </p>
        <ul>
          <li>En esta plantilla el <strong>DNI no es obligatorio</strong>; si no viene, la persona se registra sin DNI.</li>
          <li>
            Si el Excel trae <strong>Código Diploma</strong>, se conserva ese código para el DOCX/PDF y la
            verificación pública; si falta, el sistema genera <code>UC-AAAA-XXXXXX</code>.
          </li>
          <li>También se aceptan archivos antiguos cuya fila 1 sea <code>A, B, C…</code> y los encabezados reales estén en la fila 2.</li>
          <li>Se marcan advertencias (sin bloquear) cuando la fecha del evento es posterior a la fecha de emisión.</li>
        </ul>

        <h2>5. Listado, búsqueda y anulación</h2>
        <ul>
          <li>Busque por DNI, nombre, código de diploma, código de verificación o título.</li>
          <li>Use <strong>Anterior</strong> y <strong>Siguiente</strong> para navegar de 25 en 25.</li>
          <li>
            <strong>Vista previa</strong> muestra el DOCX real del diploma ya emitido con la plantilla
            institucional; <strong>DOCX</strong> y <strong>PDF</strong> descargan los archivos.
          </li>
          <li>
            <strong>Anular</strong> marca el diploma como anulado: deja de ser válido en la verificación
            pública, pero el registro y los archivos no se eliminan.
          </li>
        </ul>

        <h2>6. Verificación pública</h2>
        <p>
          Cualquier persona puede entrar a <code>/verificar</code> e ingresar un DNI o el código de
          verificación del QR. El QR del PDF abre automáticamente{" "}
          <code>/verificar?token=CODIGO</code> y realiza la consulta. Si el diploma está anulado o no existe,
          se muestra “Diploma no encontrado o invalidado”.
        </p>
        <p>El endpoint público permite hasta 20 consultas por minuto por dirección IP.</p>

        <h2>7. Errores frecuentes</h2>
        <ul>
          <li><strong>“El archivo no contiene una hoja con columna DNI válida”</strong>: revise que la hoja tenga el encabezado DNI y datos debajo.</li>
          <li><strong>“El archivo supera el límite de 10 MB”</strong>: divida el archivo o reduzca columnas vacías.</li>
          <li><strong>“Máximo permitido de filas”</strong>: divida el Excel en lotes más pequeños.</li>
          <li><strong>“Fecha no válida”</strong>: use una fecha real; por ejemplo 2026-02-30 no existe.</li>
          <li><strong>“Registro duplicado en el archivo”</strong>: dos filas tienen el mismo DNI, tipo, título, fecha y tema; elimine o corrija una.</li>
          <li><strong>El panel no guarda datos</strong>: revise que <code>SUPABASE_SERVICE_ROLE_KEY</code> esté configurada en el servidor y que el proyecto Supabase tenga el esquema aplicado.</li>
        </ul>

        <h2>8. Recomendaciones de uso</h2>
        <ul>
          <li>Revise siempre la vista previa antes de registrar o confirmar una carga masiva.</li>
          <li>Descargue y conserve los reportes de errores para corregir los Excel.</li>
          <li>No publique la URL <code>/panel</code>; el acceso es abierto en esta etapa.</li>
          <li>Para soporte técnico consulte <code>docs/ARQUITECTURA_Y_DISENO.md</code> y <code>docs/MANUAL_DE_USUARIO.md</code>.</li>
        </ul>
      </article>
    </main>
  );
}
