# Registro de cambios

## 2026-12-31 (sin Reddit en las tareas automáticas)

### Cambiado
- Quitado de la recopilación de los jueves el paso de opiniones en Reddit (añadido el 29/12/2026). Prueba del 31/12 con Boom, Paredes de Coura, Sumol y Waking Life: Reddit bloquea al rastreador de Anthropic, así que el buscador de Claude no devuelve sus hilos, y entrar a Google o Reddit con un navegador automático sería saltarse esos bloqueos. Comprobado el mismo día en una sesión local con Claude en Chrome: la extensión también tiene Reddit bloqueado (solo se ven los fragmentos de Google). Reddit solo entra como matiz sobre los asistentes: texto que pegue Rodrigo o, en sesiones locales con su Chrome, el resumen de IA de Google (decisión de Rodrigo, 31/12/2026); nunca desde tareas automáticas ni como dato duro. El resto del paso del público a partir del cartel no cambia.

## 2026-12-29 (estilo de los correos)

### Cambiado
- Borradores de correo (`docs/revision-outlook.md`, "Estilo de los correos", y CLAUDE.md): primer correo de 50–80 palabras que empieza por algo real del festival citado de su web, una prueba concreta y una sola pregunta; los puntos del mensaje base se reparten entre el primer correo y los dos recontactos, cada uno con algo nuevo. Basado en la skill cold-email de marketingskills (MIT), adaptada a festivales; ejemplo aprobado por Rodrigo para Lisb-On. El mensaje base de `ajustes` no cambia.

## 2026-12-29 (opiniones de asistentes en Reddit)

### Cambiado
- Recopilación de los jueves (`docs/recopilacion-datos.md`): en el paso del público, una búsqueda web por festival para encontrar opiniones de asistentes en Reddit (si el público es local o extranjero, si valora la comida, si es más fiesta que festival). Reddit prohíbe el acceso automático en su `robots.txt`, así que solo se usa lo que devuelve el buscador, nunca se abren sus páginas; es fuente secundaria de opinión, citada en el motivo, y no sirve para fechas ni contactos.

## 2026-12-29 (calendario)

### Añadido
- Pestaña "Calendar": un mes por tarjeta (mayo a octubre, o el año completo) con una barra por festival. Verde = aceptado, azul = en curso (contactado, en conversación o postulado), amarillo = favorito sin contactar; los demás con puntuación de 55 o más, en gris y solo al marcar "Show other festivals". Rechazados, descartados y fuera de alcance no aparecen. En el móvil, lista por mes.
- Aviso cuando dos festivales aceptados, en curso o favoritos coinciden al menos un día, en el calendario y en la ficha. Solo solapamientos (decisión de Rodrigo): los pocos días entre dos festivales los valoran Rodrigo y Zac según las distancias.
- Solo se dibujan, y solo avisan de solapamiento, los festivales con fecha exacta guardada (decisión de Rodrigo): nada de fechas estimadas. Los demás van en una lista al final, "No confirmed dates yet", y pasan al calendario al aceptar sus fechas en Review o ponerlas en la ficha.
- Resumen por mes: días comprometidos, días posibles y fines de semana libres. Lógica en `src/shared/calendario.ts`, con pruebas. Sin cambios en la base.

### Cambiado
- El email del usuario se oculta en la barra superior por debajo de 1500 px, para que quepa en una línea con la pestaña nueva.

## 2026-12-29 (revisión de portadas con captura)

### Datos
- Revisadas con captura las 31 portadas vigiladas (petición de Rodrigo). Novedad: Lisb-On 2027 el 25–26 de junio (propuesta de fechas en Review y señal "Season start"). Confirmadas, ya en el CRM: Basilar, Coala, Him Dub, Insomnia, Marés Vivas, Neopop, NOS Alive, NOS Primavera Sound, Paredes de Coura, Web Summit. Siguen con la edición 2026 en la portada: Out.Fest, Iminente, MIL, Óbidos, Sintra. FMM Sines y ZNA bloquean lectores automáticos (marcado en `paginas_vigiladas`, sin reintentar).

### Corregido
- `leer-pagina.ts` fallaba con enlaces dentro de un SVG (Lisb-On).

## 2026-12-28 (vigilancia con navegador)

### Cambiado
- La vigilancia de los lunes abre las páginas con el navegador sin pantalla (`scripts/leer-pagina.ts`, Chromium de Playwright) en lugar de `curl`, para leer las webs que pintan el texto con JavaScript. Sin Firecrawl (decisión de Rodrigo): sin cuenta ni coste. El texto y su huella ya se guardaban en `paginas_vigiladas`; no hay cambios en la base.
- Antes de abrir cada página se comprueba su `robots.txt` para nuestro lector y para Claude-User (`src/shared/robots.ts`, con pruebas). Las webs que bloquean lectores automáticos (403) se respetan: no se insiste.
- `leer-pagina.ts` también lista los enlaces de la web (abre los menús escondidos tras un icono) y, si la página casi no tiene texto, guarda una captura con imágenes para mirarla. Motivo (Rodrigo, 28/12/2026): Waking Life tenía las fechas 2027 en la portada y no se veían, porque estaban dibujadas en la imagen. Con la captura se leyeron también las de Vinculum (16–18 julio 2027, propuesta pendiente en Review y señal "Season start"). Páginas vigiladas corregidas: Waking Life (entradas en lugar de la portada), Vinculum (`/festival/`) y DHB (`/events`).
- Prueba con las 9 páginas que fallaban: Marés Vivas pasa de vacía a 4.500 caracteres y Sónar Lisboa de 300 a 560; Basilar, Vinculum, DHB y Sonic Blast casi igual (portadas con poco texto); Afronation y Suncébeat siguen bloqueando (403). Waking Life tiene portada de solo imagen (corregido el mismo día, ver arriba).

## 2026-12-28 (móvil y accesibilidad)

### Cambiado
- Móvil (≤ 700 px): ninguna página es ya más ancha que la pantalla (antes "Sign out" quedaba cortado y los enlaces largos de Review ensanchaban la página). Barra superior compacta: navegación en una línea con desplazamiento, búsqueda a lo ancho y sin el email del usuario.
- Filtros plegables en el móvil (Festivals y Pipeline): se ve la búsqueda y un botón "Filters" con el número de filtros activos; el resto aparece al pulsarlo.
- Lista en el móvil: solo estrella, festival, estado, puntuación y próxima acción; el resto de columnas sigue en escritorio y en la exportación.
- Foco visible con teclado en enlaces, botones, estrellas y casillas; se respeta "reducir movimiento" del sistema. Revisión hecha con la checklist de UI UX Pro Max.

## 2026-12-28 (tablero del pipeline y búsqueda global)

### Añadido
- Pestaña "Pipeline": tablero con una columna por estado y una tarjeta por festival (temporada objetivo) con estrella, puntuación y próxima acción. Arrastrar una tarjeta a otra columna, o elegir "Move to…" (pensado para el móvil), cambia el estado creando la misma nota interna que "Change status" en la ficha. Filtros por país, favoritos y puntuación mínima; "No reply" y "Discarded" ocultos por defecto. Sin cambios en la base.
- Búsqueda global en la barra superior (Ctrl/Cmd+K): festivales, organizaciones, contactos, interacciones (asunto y texto) y comentarios abiertos, sin distinguir acentos ni mayúsculas, con resultados agrupados, extracto y navegación con teclado (`src/shared/busqueda.ts`, con pruebas).
- La API acepta leer todas las interacciones y todos los comentarios (sin filtro) para el índice de búsqueda.

## 2026-12-28 (favoritos)

### Añadido
- Estrella de favorito en cada festival de la lista (primera columna, ordenable) y junto al nombre en la ficha; filtro "★ Favourites only" y columna Favourite en la exportación a Excel.
- Migración `20261228000010_favoritos.sql` (aplicada en Supabase): `festivales.favorito`, booleano, por defecto falso. Va en el festival para que siga marcado en las temporadas siguientes.

## 2026-12-17 (ajuste manual de la puntuación)

### Añadido
- Ajuste manual de la puntuación por festival (−30 a +30) con nota obligatoria, solo para Rodrigo o Zac. Migración `20261217000009_ajuste_puntuacion.sql` (aplicada en Supabase): `festivales.ajuste_puntuacion`, `festivales.ajuste_motivo` y `ediciones.puntuacion_sin_ajuste`.
- `calcularPuntuacion` acepta el ajuste y devuelve también la puntuación base (`aplicarAjuste`, con pruebas). `ediciones.puntuacion` guarda la final.
- Ficha: la sección Fit score se puede editar para poner el ajuste y su nota, y muestra "calculated X → Y". Lista: marca ✎ y la nota en el tooltip.

## 2026-12-17 (público a partir del cartel)

### Cambiado
- Recopilación semanal (`docs/recopilacion-datos.md`): nuevo paso "Público a partir del cartel" para deducir `perfil_publico` y `notas_publico` del cartel más reciente (idioma y origen de los artistas, mainstream frente a curaduría, patrocinadores, señales tipo Somnii o Vilar de Mouros), siempre como dato deducido con la URL del cartel como fuente.

### Datos
- Propuesta de `notas_publico` para O Sol da Caparica a partir del cartel de 2026: público nacional y lusófono, mainstream, ambiente de playa parecido a RFM Somnii.

## 2026-12-12 (webs y contactos de Portugal)

### Datos
- 16 propuestas (`data/propuestas/lote-10-webs-contactos.json`, cargadas en Supabase): web oficial de 11 festivales portugueses (Festival MED, MOGA, MIL, Mercado Medieval de Óbidos, Out Jazz, Coala, Ageas Cooljazz, Guimarães Jazz, Rock in Rio, Sumol Summer Fest, Avante), 3 contactos genéricos (Iminente, Guimarães Jazz, Boom) y el formulario de restaurantes de ZNA Gathering como convocatoria.
- Sin web encontrada: North (dominio caducado), O Sol da Caparica (dominio ahora de un casino), Sudoeste, DHB, Festival da Comida Continente y Sacred Soul (no parece existir).

### Cambiado
- Recopilación semanal (`docs/recopilacion-datos.md`): primero web y contacto de todos los portugueses que no los tengan, sin tope ni puntuación mínima; comprobación de que las webs guardadas siguen siendo del festival; regla de proponer la web oficial cuando se usa como fuente, con consulta de control.
- `scripts/generar-propuestas.ts` avisa cuando un lote usa la web oficial como fuente y el festival no tiene web (`pareceWebOficial` en `src/shared/propuestas.ts`, con pruebas).

## 2026-12-12 (señales de inicio de temporada)

### Añadido
- Migración `20261212000008_senales_temporada.sql` (aplicada en Supabase): campo `festivales.mes_contacto` (mes en que conviene escribir), tablas `paginas_vigiladas` (2–3 páginas por festival con la última foto del texto) y `senales` (fechas, entradas, cartel, vendedores o newsletter de la temporada siguiente), con RLS del equipo.
- `src/shared/senales.ts`: limpieza del HTML y detección de señales nuevas frente a la revisión anterior (es/pt/en; ignora copyright y lo que ya estaba). `scripts/senal-pagina.ts` para la revisión de los lunes. Pruebas en `tests/senales.test.ts`.
- "This week": tarea "Season start" (señal reciente o mes habitual → buen momento para escribir; más de 21 días o mes pasado sin escribir → vencida; señal reciente con Sin respuesta → otro intento). Pruebas en `tests/semana.test.ts`.
- Ficha: sección "Season signals" (con "Dismiss"), campo "Best month to write" y etiqueta "Generic" en correos info@ / geral@.
- `mes_contacto` se puede proponer (tipo mes, 1–12).
- Procedimiento de los lunes (`docs/vigilancia-convocatorias.md`) ampliado con la vigilancia de páginas, las newsletters y los correos genéricos.

### Datos
- 11 propuestas de `mes_contacto` a partir del calendario de 2026 en Outlook (Waking Life y NOS Alive diciembre; Vinculum, NOS Primavera, Paredes de Coura y Marés Vivas enero; Ebrovision y Low febrero; Vida y Basilar marzo; Aquasella abril).

## 2026-12-12 (newsletter y fechas reales de la temporada 2026)

### Añadido
- Campos `newsletter_url` y `newsletter_suscrito` en `festivales` (migración `20261212000007_newsletter.sql`, aplicada en Supabase). En la ficha: enlace "Subscribe with info@mocheverde.com" y casilla "Subscribed". Claude puede proponer `newsletter_url` (también en la recopilación mensual); la suscripción la hacen Rodrigo o Zac.

### Datos
- Fecha real, asunto e identificador de Outlook de 27 interacciones importadas (los correos de acercamiento de la temporada 2026, comprobados en Enviados) y fecha de las respuestas de NOS Alive y Aquasella. Waking Life, Parallel y Transition pasan de "nota interna" a "correo enviado". Quedan sin fecha 15 (formularios web, mensajes de Instagram y la respuesta de Him Dub).
- Calendario de la temporada 2026 resumido en CLAUDE.md.

## 2026-12-12 (exportar a Excel)

### Añadido
- Botón "Export to Excel" en la lista de festivales: descarga un .xlsx con las filas visibles (filtros y orden actuales), sin el detalle de cada ficha. Columnas: las de la tabla más temporada, cobertura de la puntuación, fecha de próxima acción (como fecha de Excel), organización, email del contacto principal, web y fuera de alcance. Cabecera fija y con filtros.
- `src/shared/xlsx.ts`: generador mínimo de .xlsx sin dependencias (el paquete `xlsx` de npm está desactualizado y tiene vulnerabilidades conocidas). Pruebas en `tests/xlsx.test.ts`.

## 2026-12-09 (España en pausa)

### Cambiado
- Las tareas automáticas de vigilancia de convocatorias y de recopilación de datos y festivales nuevos solo trabajan con Portugal (decisión de Rodrigo). La revisión de Outlook no cambia.

## 2026-12-09 (recopilación semanal y festivales nuevos)

### Cambiado
- La recopilación de datos pasa de mensual a semanal (jueves 11:43) y en cada ejecución propone también hasta 5 festivales o eventos nuevos en PT/ES, con prioridad para España.

## 2026-12-07 (recopilación mensual)

### Añadido
- Tarea programada mensual de recopilación de datos (`docs/recopilacion-datos.md`), día 3 de cada mes.

## 2026-11-30 (aforo al aceptar propuestas)

### Corregido
- Aceptar un aforo mínimo o máximo que dejaba el par al revés (p. ej. máximo 40.000 con mínimo 100.000 de la carga inicial) fallaba con `ediciones_check1`. Ahora el otro extremo se iguala al valor aceptado y se lee la edición actual antes de escribir. Pruebas en `tests/aceptar-propuesta.test.ts`.

## 2026-11-30 (lote 9: público, acampada y fechas)

### Datos
- 15 propuestas para los 20 portugueses con mejor puntuación: fechas 2027 de FMM Sines y MOGA, acampada (FMM, Neopop, Basilar sí; Sintra, MIL, Sónar, Brunch Electronik no), público de Neopop (mixto) y Andanças sin edición en 2027.
- Temporada 2027 de Andanças marcada como Descartado (decisión de Rodrigo), con comentario sobre el estado.

## 2026-11-30 (público y aforo de nuestros festivales)

### Datos
- Propuestas con lo que contó Rodrigo: aforo diario de Waking Life, NOS Primavera Sound y Paredes de Coura (antes figuraba el total), perfil de público de Waking Life (turista internacional), Primavera y Paredes (mixto), acampada de Primavera (no) y notas de público de los tres y de Vilar de Mouros. Resumen en CLAUDE.md.

## 2026-11-30 (vigilancia de convocatorias)

### Añadido
- `docs/vigilancia-convocatorias.md`: procedimiento de la revisión semanal de convocatorias (lunes, desde el 07/12/2026).

## 2026-11-30 (pantalla This week y avisos de plazos)

### Añadido
- Pantalla "This week" (inicio del CRM): plazos de convocatorias en los próximos 14 días con el progreso de la postulación, aperturas de convocatoria, recontactos por enviar, respuestas por confirmar, próximas acciones, experiencias sin valorar y postulaciones en curso; contadores de Review, pedidos a Claude y vencidos. Lógica en `src/shared/semana.ts` con pruebas.
- Procedimiento de revisión: en la de las 9:39, avisos de plazos (los de 7 días o menos, al principio del informe para la notificación).

## 2026-11-30 (contactos, tanda 2)

### Añadido
- `data/propuestas/lote-08-contactos.json`: 7 contactos propuestos para festivales portugueses de la lista, y método y notas de la convocatoria de Afronation (formulario).

## 2026-11-29 (postulaciones sin banco de respuestas)

### Cambiado
- Se quita el banco de respuestas de la web (pestaña Answers, "Save to bank" y sugerencias): resultaba enredado. Cada festival tiene su postulación y Claude reutiliza las respuestas de postulaciones anteriores al pre-rellenar una nueva. La tabla `banco_respuestas` queda en la base como referencia (sin cambios de estructura).
- La postulación a Boom 2027 se guarda como una postulación más (enviada, 38 respuestas del correo de confirmación).
- Procedimiento de revisión actualizado para `preparar_postulacion`.

## 2026-11-28 (postulaciones y banco de respuestas)

### Añadido
- Migración `20261128000006_postulaciones.sql`: tablas `postulaciones`, `postulacion_respuestas` y `banco_respuestas` (solo equipo), y tipo de solicitud `preparar_postulacion`.
- Ficha → sección "Application 2027": enlace y fecha límite del formulario, preguntas y respuestas que se guardan al salir del campo, estado por respuesta (empty / draft / reviewed), barra de progreso, comentarios por respuesta, sugerencias del banco, "Save to bank", "Copy all answers", "Ask Claude to pre-fill" y "Mark as submitted" (la temporada pasa a Application sent).
- Pestaña "Answers": banco de respuestas reutilizables (buscar, crear, editar, borrar).
- `src/shared/postulaciones.ts` (progreso, estado tras editar, sugerencias del banco) con pruebas.
- Procedimiento de revisión: cómo procesar `preparar_postulacion`.

### Corregido
- La barra de navegación se desbordaba en móvil al añadir pestañas.
- Los comentarios de las respuestas de una postulación no se cargaban en la ficha.

### Datos
- Banco de respuestas: 17 respuestas a partir de la postulación a Boom 2027 (solo en Supabase; incluye datos fiscales).
- Postulación de Waking Life 2027 creada con sus 39 preguntas pre-rellenadas (fecha límite 31/01/2027) y 7 comentarios de Claude sobre lo que hay que revisar.

## 2026-11-27 (contactos de eventos nuevos)

### Añadido
- `data/propuestas/lote-07-contactos.json`: 10 contactos propuestos para 9 de los 14 eventos nuevos.

## 2026-11-27 (búsqueda de datos, tanda 6)

### Añadido
- Lote 6 de propuestas (`data/propuestas/lote-06.json`): 15 datos para los últimos 4 festivales portugueses de la lista.

## 2026-11-27 (puntuación)

### Cambiado
- Público "joven local": 50 → 30 (en Supabase y en `src/scoring/default-config.ts`), por la experiencia de RFM Somnii. Ningún festival tenía ese público asignado, así que no cambió ninguna puntuación existente.

## 2026-11-27 (búsqueda de datos, tanda 5)

### Añadido
- Lote 5 de propuestas (`data/propuestas/lote-05.json`): 26 datos para 10 festivales portugueses.

## 2026-11-27 (etapa 4: festivales y eventos nuevos)

### Añadido
- Review: sección "New festivals & events" con una tarjeta por evento (lugar, tipo, fechas 2027, aforo, géneros, público, acampada, contacto, motivo y fuente). Al aceptar se crea el festival con su temporada 2027 en Por contactar; se puede reintentar sin duplicar.
- `scripts/generar-festivales-nuevos.ts` y primer lote `data/propuestas/nuevos-01.json`: 14 eventos en Portugal, cargados en Supabase.
- El contador de Review incluye los festivales nuevos.

## 2026-11-27 (búsqueda de datos, tanda 4)

### Añadido
- Lote 4 de propuestas (`data/propuestas/lote-04.json`): 36 datos para 9 festivales portugueses. Sacred Soul: sin resultados en ninguna fuente.

## 2026-11-27 (mejoras de la web)

### Añadido
- Ask Claude en la ficha: pedir datos, primer correo, recontacto u otra cosa, con nota opcional; se ve el estado y el resultado. Claude los procesa en cada revisión programada (`docs/revision-outlook.md`, paso 7).
- Comentarios en cualquier dato de la ficha (temporada, festival, temporadas pasadas, email de contactos): marca con el número, globo para leer, añadir y resolver.
- Documentos: pestaña Documents (todos, generales o por festival) y sección en la ficha. Archivos en Supabase Storage (bucket privado), máximo 50 MB.

### Cambiado
- Aceptar propuestas se puede reintentar sin duplicar contactos, fuentes ni notas de cambio de estado (pruebas en `tests/aceptar-propuesta.test.ts`).
- Mensaje base de los correos: sostenibilidad.

## 2026-11-26 (etapa 3: revisión de Outlook)

### Añadido
- `src/shared/seguimiento.ts`: reglas de recontacto (2 días hábiles → Recontacto 1 → Recontacto 2 → Sin respuesta).
- `scripts/revision-outlook.ts` y `scripts/estado-revision.sql`: detectan correos enviados y respuestas de festivales (por dirección del contacto o dominio), registran interacciones, aplican plazos vencidos y dejan propuestas de cambio de estado para las respuestas. Los avisos automáticos (noreply) se registran sin propuesta; los contactos dados de baja se ignoran.
- `docs/revision-outlook.md`: procedimiento de las revisiones programadas.

## 2026-11-26 (búsqueda de datos, tanda 2)

### Añadido
- Lote 3 de propuestas (`data/propuestas/lote-03.json`): 44 datos para los festivales 11–20, la mayoría de webs oficiales.

## 2026-11-24 (búsqueda de datos)

### Añadido
- Columna City en la lista de festivales (ordenable).
- Lotes 1 y 2 de propuestas (`data/propuestas/`): 41 datos para los 10 festivales con mejor puntuación, 24 con la web oficial como fuente.
- `scripts/frases_web.py`: extrae frases relevantes de una página descargada (incluido texto dentro de scripts).

## 2026-11-24 (bandeja de revisión)

### Añadido
- Pestaña Review: propuestas de Claude agrupadas por festival, con valor actual, propuesto, fuente y motivo.
  Aceptar copia el dato, registra la fuente en `fuentes_dato` y recalcula puntuación y pendientes; rechazar lo descarta.
- Aviso en la ficha del festival cuando tiene propuestas pendientes; contador en la navegación.
- `src/shared/propuestas.ts`: campos que se pueden proponer y su validación (con pruebas). La experiencia no se puede proponer.
- `scripts/generar-propuestas.ts`: convierte un lote de datos encontrados (JSON en `data/propuestas/`) en SQL validado.

## 2026-11-24 (publicación)

### Añadido
- Solo el usuario info@mocheverde.com puede leer o escribir datos (`supabase/migrations/20261124000005_solo_equipo.sql`,
  función `es_equipo()`), además de tener desactivado el registro de usuarios en Supabase.
- Publicación automática en GitHub Pages (`.github/workflows/publicar.yml`): al cambiar `main` se ejecutan las
  pruebas, se compila la web y se publica en crm.mocheverde.com (`web/public/CNAME`).

### Cambiado
- Hosting: GitHub Pages en lugar de Cloudflare Pages (todo en el mismo lugar que el ERP). Repositorio público.
- Comentario de experiencia de RFM Somnii acortado (sin referencia a la productora), en el código y en Supabase.

## 2026-11-24 (organizaciones)

### Añadido
- Organizaciones (`supabase/migrations/20261124000004_organizaciones.sql`): empresas que gestionan la comida de
  varios festivales, productoras o agencias, vinculadas a festivales con un rol. Contactos e interacciones
  pueden pertenecer a una organización. Motivo: la misma empresa gestiona la comida de Paredes de Coura y
  NOS Primavera Sound y ofrece postulaciones a distintos eventos.
- Web: pestaña Organisations (lista y ficha con festivales, contactos e historial), sección Organisations en la
  ficha del festival, "Who to contact" indica la gestora, filtro por organización en la lista.
- Las piezas comunes de la interfaz pasan a `web/src/components/`.

## 2026-11-24 (web, etapa 1b)

### Añadido
- Aplicación web en inglés (`web/`, React + Vite, hosting estático): login, lista de festivales y ficha.
- Lista: búsqueda, orden por cualquier columna y filtros (país, estado, género, público, tipo, acampada,
  experiencia, puntuación mínima, ocultar "sin food trucks", mostrar fuera de alcance). Recuerda los filtros.
- Ficha: temporada objetivo (estado, próxima acción, fechas, aforo, convocatoria), datos del festival,
  puntuación con desglose y cobertura, temporadas pasadas con experiencia, contactos (principal, alta, baja,
  verificar) e historial (registrar actividad, cambio de estado con motivo).
- Al guardar se recalculan la puntuación y los campos pendientes (`web/src/data/recalcular.ts`,
  `src/shared/pendientes.ts` con pruebas).
- Comentarios existentes visibles como marca con tooltip (crear comentarios: etapa 1c).
- Modo demo solo en desarrollo (`npm run demo-data`, luego `npm run dev` y abrir `/?demo`); no se publica.

## 2026-11-24 (modelo v2)

### Cambiado
- Pipeline nuevo: por contactar, esperando respuesta, recontacto 1 y 2, sin respuesta, en conversación,
  reunión agendada, convocatoria enviada, aceptado, rechazado, descartado.
- Ediciones: se quitan ventas, resultado y margen (viven en el ERP); se añaden experiencia, comentario de
  experiencia, contador y fecha de recontacto.
- Puntuación con siete factores: experiencia 30, género 20, público 15, acampada 10, duración 10, tipo 10, aforo 5.
  Solo se puntúa la edición objetivo (2027), con la experiencia más reciente.
- Textos generados por la importación, en inglés (la interfaz será en inglés).

- Puntuación: los factores sin dato cuentan como neutros (50) en vez de repartir su peso; se guarda la cobertura.
  Motivo: con el reparto, Him Dub (solo aforo, duración y tipo) quedaba primero, por encima de Waking Life.
  Resultado 2027: Waking Life 82, Paredes de Coura 75, NOS Primavera Sound 72, RFM Somnii 48, Vilar de Mouros 41.
- La carga inicial se genera en lotes de 40 filas por sentencia.

- Datos cargados en Supabase (proyecto festival-crm): 72 festivales, 143 ediciones, 31 contactos, 45 interacciones.

### Añadido
- Festivales: acampada y "parecido a". Contactos: contacto principal. Interacciones: reuniones, hilo de Outlook y origen.
- Tablas nuevas: comentarios, propuestas, documentos (con bucket privado de Storage), solicitudes y ajustes.
- Experiencias 2026 dadas por Rodrigo (Waking Life, Paredes de Coura, NOS Primavera Sound, RFM Somnii, Vilar de Mouros)
  y Basilar (rechazado, parecido a Waking Life).

## 2026-11-24

### Añadido
- Esquema inicial de base de datos (`supabase/migrations/20261124000001_esquema_inicial.sql`):
  festivales, ediciones, contactos, interacciones, puntuacion_config y fuentes_dato. RLS: solo usuarios autenticados.
- Separación Festival / Edición: los datos que cambian cada año (fechas, aforo, convocatoria, estado,
  puntuación, resultados) viven en la edición. Motivo: preparar 2027 sin perder el historial de 2026.
- Puntuación de ajuste (`src/scoring/`): media ponderada de género (35), público (30), aforo (20) y tipo (15).
  Si falta un factor, su peso se reparte entre los demás y se marca "datos incompletos"; con solo el tipo no se puntúa.
  Valores iniciales propuestos, pendientes de afinar.
- Importación del CSV original (`src/import/`, `npm run seed`): genera `supabase/seed.sql` y
  `data/informe_importacion.md`. Crea ediciones 2026 (historial) y 2027 (por contactar).
- Boom Festival añadido a mano: solicitud enviada el 05/11/2026, decisión en febrero.
- Vilar de Mouros 2026: ventas 4.900 €, resultado −3.100 € (margen −63,3 %, calculado).
- Festivales fuera de Portugal y España marcados `fuera_de_alcance` (17), desmarcables.
- Pruebas automáticas de puntuación, limpieza, importación y generación SQL (`npm test`).
