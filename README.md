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

## Búsqueda ampliada, rutina paso a paso y versión mínima
- **Búsqueda** (la lupa): ahora encuentra también sesiones, temas, piezas (y compositor), proyectos, objetivos, recordatorios, plantillas, diario, notas semanales y notas de ánimo, además de hábitos, asignaturas, clases, tareas (con sus subtareas y etiquetas) y eventos. Se buscan **todas las palabras, en cualquier orden y sin importar tildes ni mayúsculas**; muestra los 60 primeros y su total. «Abrir» lleva al formulario o a la pantalla correspondiente.
- **▶ Paso a paso** en cada rutina de Hoy: un hábito sí/no cada vez, con botones grandes (✓ Hecho, ✗ Hoy no, Saltar, Atrás), barra de progreso y resumen final. Solo recorre lo que falta de hoy (sin los que no aplican ese día ni los archivados).
- **Versión mínima** de un hábito de cantidad (formulario del hábito): si ese día marcas **energía 1 o 2** en «¿Cómo estás?», basta con esa cantidad para darlo por cumplido (también en hábitos con frecuencia semanal o mensual). En Hoy aparece «🌱 poca energía: basta con N». No se aplica a hábitos «como máximo» ni a totales semanales o mensuales. No cambia el formato de datos.

## Tipos de evento editables
- Los tipos de evento son ahora una **lista que tú editas**: Examen, Concierto y Otro vienen de serie (se puede cambiar su nombre e icono, pero no borrarlos) y puedes crear los tuyos. En el formulario de un evento, **escribe el nombre de un tipo nuevo y se crea y se guarda solo** (si ya existe, lo reutiliza). En Calendario → «Tipos de evento»: filtrar por tipo, ver cuántos eventos tiene cada uno, renombrar, cambiar el icono, darle un **aviso propio al exportar** al Calendario del iPhone y borrar (sus eventos pasan a «Otro», con copia previa). Cada evento se exporta con su tipo como categoría. Las antiguas «categorías» se han fundido con los tipos (migración automática). Formato de datos versión 11.

## Ánimo y energía
- En Hoy, **«¿Cómo estás?»**: ánimo y energía de 1 a 5 con un toque (otro toque en el mismo valor lo quita), más una nota corta opcional. Se puede registrar un día pasado, se puede ocultar en Ajustes → Qué se ve en Hoy y se borra con «Borrar solo los registros diarios». El balance semanal y la comparación de periodos muestran medias y su cambio respecto a la semana anterior; es descriptivo, sin valoraciones ni consejos médicos.

## Recordatorios para el Calendario
- **Ajustes → Recordatorios**: defines qué recordar, la hora, los días (todos, lunes a viernes, fines de semana o un día), un hábito relacionado opcional y fechas de inicio y fin. Una web instalada no puede lanzar avisos fiables en iOS, así que la app los **exporta como eventos repetidos de 10 minutos con una alarma a la hora exacta** (`.ics`, solo recordatorios o dentro del archivo «Todo») y es el Calendario del iPhone quien avisa. Llevan identificador y versión para que, al volver a exportar y abrir, se actualicen en vez de duplicarse (no comprobado en un iPhone real; haz la primera prueba con un calendario propio). Al reimportar un `.ics` de la app, los recordatorios se reconocen y no se duplican. Formato de datos versión 10 (migración automática).

## Metrónomo
- En **Estudio → Repertorio** (y desde el botón «+» → 🥁 Metrónomo): 30–300 ♩/min con ±1, ±5 y deslizador, «👆 Marcar tempo» (media de los últimos toques), 1–12 pulsos por compás con acento, subdivisiones (corcheas, tresillos, semicorcheas), volumen y puntos que marcan el pulso sin sonido. Con una pieza elegida ofrece su tempo actual y su objetivo, y «Guardar ♩=N en una sesión» abre la sesión con la pieza, el tempo y el instrumento. Funciona sin conexión (Web Audio, con planificación adelantada para no desajustarse), se para si la app pasa a segundo plano y recuerda tu configuración. **En el iPhone** el audio web puede quedar en silencio con el interruptor de silencio: se reproduce un audio vacío en bucle para evitarlo, pero no está probado en un iPhone real. No cambia el formato de datos.

## Modo examen
- En **Estudio → Exámenes**: para cada evento de tipo «Examen» de los próximos 90 días, ves los días que faltan, cuántos temas de su asignatura están «preparados» (3 o más repasos seguidos bien; una referencia sencilla, no una predicción de nota) y el estado de cada uno. **«Ajustar repasos al examen»** adelanta al día anterior los repasos que caían después (con copia previa) y enlaza los temas con el examen, de modo que sus siguientes repasos tampoco pasan de ahí; pasado el examen, vuelven al ritmo normal. Una sugerencia en Hoy avisa de los exámenes de las próximas 2 semanas con temas por reforzar (se puede apagar en Ajustes). La subpestaña «Temas y repasos» pasa a llamarse «Repasos». No cambia el formato de datos.

## Plan de práctica de hoy
- En **Estudio → Repertorio**: dices cuánto tiempo tienes (15 a 150 min) y la app reparte los minutos entre tus piezas en curso, en bloques de 5 (mínimo 10 por pieza, hasta 4 piezas). Pesa más: actuación cercana, muchos días sin practicar (o nunca practicada), piezas en aprendizaje y tempo lejos del objetivo; las «listas para tocar» solo piden mantenimiento. Cada línea explica por qué. «Registrar» abre la sesión ya rellena (hoy, minutos, práctica, pieza e instrumento) y «Registrar todo el plan» crea las sesiones (previa confirmación; omite las piezas sin instrumento). Al practicar, el plan se recalcula. Es una propuesta calculada en tu dispositivo, no una norma. No cambia el formato de datos.

## Captura rápida
- Un botón **«+»** siempre visible (abajo a la derecha, sobre la barra en el móvil) abre un menú para añadir en dos toques: tarea, sesión de estudio, evento, tema para repasar, pegar pasos de Salud (si existe el hábito de pasos) y pausar hábitos. Los formularios se abren con el día que estás viendo en Hoy (o hoy, desde otras pantallas). Se puede ocultar en Ajustes → Aspecto. No se imprime y se oculta con el bloqueo por PIN. No cambia el formato de datos.

## Copia en Archivos / iCloud y pausas
- **Datos → «📤 Guardar en Archivos / iCloud»** (aparece en el iPhone si el navegador permite compartir archivos): abre el menú de compartir de iOS para guardar la copia directamente en Archivos o iCloud Drive. Si cancelas no pasa nada; si falla, se descarga el archivo. El aviso «Exportar ahora» también lo usa.
- **Pausas de varios días** (Ajustes → Pausas, o «⏸ Pausar hábitos» en Hoy): durante una pausa, los días sin registrar de los hábitos elegidos (todos o una categoría) no cuentan como fallo ni rompen la racha, y las metas semanales se ajustan a los días disponibles. Si apuntas algo en un día de pausa, cuenta con normalidad. Formato de datos versión 9 (migración automática).

## Publicar una nueva versión
- `npm run release` ejecuta todas las pruebas (si falla alguna, no cambia nada), sube el número de versión de la caché sin conexión en `sw.js` y crea `dist/mi-tracker-vN.zip` con solo los archivos de la app. Después sube su contenido al repositorio de GitHub Pages. `--dry` simula sin escribir nada.

## Rendimiento
- Los cálculos repetidos (clases de un día, cumplimiento de hábitos, horas…) se guardan en memoria **solo mientras se pinta una pantalla** y luego se descartan, así que nunca se usa un resultado antiguo. Con 15 meses de uso intenso, el Dashboard pasó de unos 870 ms a unos 370 ms (180 ms ya en caliente) en un PC; en el iPhone no está medido. Las utilidades de fechas usan aritmética UTC (sin horarios de verano). Una prueba compara los resultados con y sin caché en todos los hábitos, tramos y pantallas.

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
