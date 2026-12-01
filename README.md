# Mi Tracker (versión 6 · datos protegidos)

Hábitos, asistencia, horario, calendario, tareas, diario e informes en una web sin servidor.

## Estructura (sube TODO el contenido a GitHub, con las carpetas)
```
index.html · sw.js · manifest.webmanifest · icon.svg · icon-192.png · icon-512.png
css/styles.css
js/core.js  js/extra.js  js/ui.js  js/i18n.js
```
Para actualizar una versión anterior: sustituye todos los archivos (sobre todo `index.html`, `css/styles.css`, `js/ui.js`, `js/extra.js`, `js/i18n.js` y `sw.js`) y recarga. Tus datos no se tocan (viven en el navegador).
Si en el iPhone sigue saliendo la versión antigua: cierra la app, ábrela de nuevo y recarga una vez (el `sw.js` nuevo limpia la caché anterior).

## Pasos desde Salud y calendario del iPhone
- **Pegar pasos**: un Atajo de iOS copia los pasos de Salud al portapapeles y la app los pega (botón «📋 Pegar de Salud» en Hoy y en Ajustes → Pasos y ejercicio), con vista previa, elección de día (hoy/ayer) y copia previa. Acepta un número suelto o varias líneas con fecha («12/11/2026: 8423»). La receta del Atajo está en Ajustes. (Una app instalada en la pantalla de inicio guarda sus datos aparte de Safari, por eso no se usa «abrir una dirección».)
- **Eventos del Calendario → app**: otro Atajo copia tus próximos eventos («2026-11-12 18:00 | Título | Lugar») y la app los pega (Calendario → «Calendario externo» → «📋 Pegar eventos del Calendario»), con vista previa, categoría y copia previa. Solo añade eventos nuevos: reconoce los que ya tienes (eventos, ocurrencias de repetidos, clases del horario y entregas exportadas). Los cambios y borrados hechos después en el Calendario no se reflejan. Un evento a las 00:00 se importa como de todo el día.
- **Exportar a .ics** (Calendario → «Calendario externo»): horario, eventos y entregas en un solo archivo, o solo eventos. Cada elemento lleva un identificador fijo y un número de versión que sube en cada exportación, para que Calendario actualice en vez de duplicar (no comprobado en un iPhone real: prueba primero con un calendario nuevo). Incluye repeticiones, festivos, clases canceladas, cambios de una sola clase, avisos opcionales (5 min a 1 h antes) y las entregas como eventos de todo el día. Al reimportar, lo que ya existe se reconoce y se omite.

## Aspecto acogedor
- Nuevo estilo **Acogedor** (por defecto): tonos cálidos, esquinas suaves, tipografía redondeada del iPhone, barra inferior con esquinas redondeadas y color de la barra de estado a juego. Cuatro colores principales (Terracota, Salvia, Lavanda, Miel), modo claro y oscuro cálidos, y un saludo en Hoy con tu nombre (opcional, solo se guarda en el dispositivo). **Clásico** conserva el aspecto anterior. Se cambia en Ajustes → Aspecto. Los contrastes de todas las combinaciones se comprueban automáticamente (WCAG AA). No cambia el formato de datos.

## Pasos → minutos de ejercicio
- **Ajustes → Pasos y ejercicio**: los pasos de un día (hábito «Pasos», que se crea con un botón) suman minutos al hábito de ejercicio sin apuntarlo dos veces. Referencia: ≥100 pasos/min ≈ intensidad moderada (≈3 MET; Tudor-Locke y cols., Br J Sports Med 2018). Solo cuentan los pasos por encima de una base diaria (por defecto 5.000, estimación prudente, ajustable), así que 10.000 pasos ≈ 50 min. Se puede cambiar la equivalencia y desactivar. En Hoy se ve «+ X min por N pasos». Los minutos se calculan, no se guardan. No cambia el formato de datos.

## Robustez
- Si una pantalla falla se muestra «Algo ha fallado» con salidas de emergencia (descargar copia, volver a Hoy, ir a Datos). Al abrir datos con campos con formato imposible se reparan y se avisa. El deshacer y las copias internas tienen presupuesto de memoria. Hay una prueba automática con datos corruptos al azar.

## Sugerencias para hoy (asistente local) y reglas
- En **Hoy** aparece «Sugerencias para hoy» con hasta 5 avisos calculados solo con tus datos en el dispositivo (no se envía nada): entregas que se acercan (con las horas que quedan), tareas atrasadas, repasos pendientes, piezas sin practicar, objetivos vencidos y hábitos de la semana por debajo de tu mínimo. Las urgentes van primero, tocar una sugerencia lleva a su pantalla y «Posponer» la oculta hasta mañana.
- En **Ajustes → Sugerencias y avisos** activas o apagas cada regla y ajustas los umbrales (días de aviso de entregas, días sin practicar, mínimo de cumplimiento). El bloque también se puede ocultar desde «Qué se ve en Hoy». No cambia el formato de datos.

## Estadísticas comparativas
- **Informe → Comparar**: compara dos periodos (este mes frente al anterior, esta semana frente a la anterior, últimos 30 días frente a los 30 anteriores, o dos meses a elegir). Muestra horas de clase, estudio y hábitos de tiempo, sesiones, cumplimiento de hábitos, sueño, asistencia, entregas y repasos, con el cambio en verde, rojo o neutro; además los hábitos que más han mejorado y bajado, y las horas por asignatura.
- Si el periodo actual está a medias, por defecto se compara con los mismos días del otro (se puede desmarcar). No cambia el formato de datos.

## Etiquetas
- Tareas y sesiones de estudio pueden llevar **etiquetas** (campo «Etiquetas», separadas por comas). Se muestran como #etiqueta, se pueden filtrar en Tareas y en Estudio, la búsqueda global las encuentra y las sesiones tienen un reparto de horas «Por etiqueta».
- En **Ajustes → Etiquetas** puedes renombrarlas (si el nuevo nombre ya existe, se unen) o quitarlas; antes se guarda una copia recuperable. No cambia el formato de datos (campo opcional).

## Plantillas de tareas
- En **Tareas**: «+ Desde plantilla» crea una tarea con las subtareas de una lista de pasos reutilizable (preparar un examen, entregar un trabajo…). Las plantillas se crean y editan al final de Tareas, y cualquier tarea existente puede guardarse como plantilla desde su formulario. Los datos de ejemplo traen dos; tus datos actuales no se tocan.
- Formato de datos versión 8 (migración automática).

## Personalizar Hoy
- En **Ajustes → Qué se ve en Hoy** puedes ocultar bloques (asistencia, repasos, sesiones, estudio por tu cuenta, diario) y categorías de hábitos. Lo oculto sigue guardado y contando en los cálculos. «Mostrar todo» lo restaura. No cambia el formato de datos.

## Bloque G · balance semanal
- En **Informe** hay ahora dos vistas: Mensual y **Semanal**. El balance semanal muestra horas de clase, de estudio y de hábitos de tiempo (sumando lo apuntado a mano y las sesiones), cumplimiento de hábitos, sueño medio, asistencia, entregas, repasos, objetivos vencidos, proyectos activos y la próxima semana. Compara con la semana anterior en los mismos días.
- **Notas de la semana**: qué ha ido bien, qué mejorar y el foco de la siguiente.
- **Copiar resumen**: genera un texto con las cifras de la semana (sin diario ni nombres de hábitos) para pegarlo donde quieras; no se envía a ningún sitio.
- Formato de datos versión 7 (migración automática).

## Bloque F · calendario ampliado
- **Eventos que se repiten**: cada día, semana, mes o año (cada N), con fin en una fecha o tras un número de veces. Puedes quitar solo una ocurrencia sin tocar el resto. Los meses cortos usan su último día (día 31 → 28/30) y el 29 de febrero pasa al 28 en años no bisiestos.
- **Categorías de eventos** propias (nombre e icono) y filtro por categoría en el calendario.
- **Importar .ics** (Google Calendar, Apple Calendar, Outlook) con vista previa, sin duplicar lo ya importado y con copia previa. Se admiten repeticiones diarias, semanales (incluidos varios días), mensuales y anuales; las reglas más complejas se importan solo como primera fecha y se avisa. **Exportar eventos (.ics)** para llevarlos a otro calendario.
- Formato de datos versión 6 (migración automática).

## Bloque E · temas, repasos y repertorio
- **Estudio** tiene ahora tres subpestañas: Sesiones, Temas y repasos, Repertorio.
- **Temas y repasos**: apunta lo que estudias y la app programa los repasos a 1, 3, 7, 14, 30, 60 y 120 días. «Bien» avanza, «Regular» repite con la mitad de espera y «Mal» vuelve al principio. Lo que toca aparece en Hoy («Repasos de hoy»).
- **Repertorio**: piezas con estado, tempo objetivo y fecha de actuación. Al registrar una sesión puedes elegir la pieza y el tempo alcanzado; se ve el tiempo dedicado y la evolución del tempo.
- Formato de datos versión 5 (migración automática).

## Bloque D · proyectos y objetivos
- Nueva sección **Proyectos** (en «Más»): proyectos con fecha límite y objetivos medibles. Un objetivo puede medirse con horas de trabajo (las que ya apuntas a mano y en sesiones, de una asignatura o de un hábito), con las tareas hechas del proyecto, o a mano.
- Las tareas tienen un campo opcional «Proyecto». Borrar un proyecto borra sus objetivos pero conserva sus tareas, y antes guarda una copia recuperable.
- Formato de datos versión 4 (migración automática). Los proyectos y objetivos guardan su fecha de modificación.

## Bloque C · sesiones de estudio
- Nueva sección **Estudio** (en «Más») y grupo «Sesiones de estudio y práctica» en Hoy. Cada sesión (fecha, minutos, asignatura o hábito de práctica, tipo, objetivo y notas) se apunta una vez y suma a las horas de la asignatura o a los minutos del hábito de ese día.
- Lo que ya apuntabas a mano no se toca ni se convierte; se suma a lo manual. Las clases (asistencia) siguen separadas.
- Los instrumentos son tus hábitos de práctica con unidad en minutos u horas; desde el formulario puedes crear uno nuevo.
- El formato de datos pasa a la versión 3 (migración automática con copia previa).

## Cambios de la versión 6 (bloques A y B)
- **Datos protegidos**: una carga fallida nunca sobrescribe tus datos (modo recuperación); versión del formato con migraciones; copias internas recuperables (diarias y antes de importar, restaurar o borrar); importación con validación, vista previa y opción de importar solo una parte; aviso y recordatorio de copia; errores de almacenamiento visibles.
- **Pruebas**: carpeta `tests/`. Para ejecutarlas: `npm install` y `npm test` (no hace falta subirla a GitHub Pages).
- Archivos nuevos: `js/storage.js`, `js/backup.js`, `package.json`, `tests/`. Actualiza también `index.html`, `sw.js`, `js/ui.js`, `js/extra.js`, `js/core.js`, `css/styles.css`.
- Tus datos actuales se conservan: misma clave de almacenamiento y mismo campo `v:1`. Al abrir la v6 por primera vez se guarda una copia del formato anterior antes de migrar.

## Cambios de la versión 5
- Horario en cuadrícula legible en el móvil: columnas anchas (se desliza en horizontal), columna de horas fija, texto más grande, atajos para saltar a cada día y ajustes de ancho de columna y alto de hora (⚙ «Qué se ve en el horario»).

## Cambios de la versión 4
- Inicio: sin el texto de seguimiento; fecha visible, editable y con flechas.
- Cronómetro eliminado de la interfaz (tus datos antiguos no se pierden).
- Registro de hábitos en grupos desplegables independientes (se recuerda cuáles abres o cierras).
- Selectores de fecha y hora en hoja con Aceptar / Cancelar (ya no se cierran solos).
- Navegación: barra inferior fija en móvil (Hoy, Horario, Tareas, Dashboard, Más) y menú superior en ordenador.
- iPhone: áreas seguras e indicador inferior, sin scrolls anidados ni scroll horizontal, campos de 16 px (sin zoom), sin bloquear gestos del sistema.
- Diseño móvil renovado: controles de 44 px, tablas como tarjetas, calendario compacto, hojas inferiores.

## Tus datos
Viven solo en el navegador. Haz copias desde «Datos». No subas nunca tu copia JSON a un repositorio público.
