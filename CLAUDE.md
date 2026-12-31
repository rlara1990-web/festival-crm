# Festival CRM — contexto del proyecto

## Qué es
Herramienta interna de Moche Verde (comida peruana inspirada, vendida en festivales de música en Portugal y España). Sirve para:
1. Llevar un listado de festivales y eventos con datos clave y puntuación de ajuste.
2. Seguir cada contacto (estado, notas, próxima acción) desde el primer correo hasta la respuesta y la participación.
3. Preparar correos personalizados para postular como vendedor de comida.
4. Completar datos que faltan y proponer festivales y eventos nuevos (Claude, con aprobación).

Usuarios: Rodrigo y Zac (fundadores). Comparten un solo usuario del CRM y la cuenta de Outlook de Moche Verde.

Idiomas:
- Interfaz del CRM: todo en inglés (Zac no habla español ni portugués).
- Textos generados por el sistema o por Claude que se ven en la interfaz (notas importadas, resúmenes de interacciones, comentarios, propuestas): en inglés.
- Base de datos: nombres de tablas y columnas en español (ya creadas); la interfaz traduce etiquetas y valores.
- Conversación con Rodrigo y documentación del repositorio: español.
- Correos a organizadores: español, portugués o inglés según el país.

## Decisiones ya tomadas
- Aplicación web con base de datos en Supabase, proyecto `festival-crm` (ref `mabgenlzxpefappjlmgd`, eu-west-1), separado del ERP.
- La web se aloja en la nube (no depende de ningún PC encendido). Hosting: GitHub Pages en crm.mocheverde.com (como el ERP en admin.mocheverde.com), dominio en GoDaddy. Publicación automática desde la rama main (`.github/workflows/publicar.yml`).
- Repositorio público (decisión de Rodrigo, 24/11/2026, para usar GitHub Pages como el ERP). Los datos operativos viven en Supabase, protegidos por login; no guardar en el repositorio secretos ni datos que no deban ser públicos. Este archivo es la fuente de contexto para cualquier sesión de Claude Code.
- Alcance: Portugal y España. **España en pausa desde el 09/12/2026** (decisión de Rodrigo): las tareas automáticas (vigilancia de convocatorias, recopilación de datos y festivales nuevos) solo trabajan con Portugal hasta nuevo aviso; los festivales españoles siguen en el CRM. La revisión de Outlook sigue registrando correos y respuestas de cualquier festival. Festivales de música y también otros eventos (p. ej. Web Summit). Fuera de PT/ES se marca `fuera_de_alcance` (desmarcable).
- Nada se envía sin confirmación explícita. Claude prepara borradores en Outlook; Rodrigo o Zac los revisan y envían.
- Ventas y márgenes viven en el ERP, no en el CRM. El CRM solo guarda la experiencia (clasificación) y comentarios.
- La clasificación de experiencia y el ajuste manual de la puntuación los ponen solo Rodrigo o Zac. Claude nunca los propone ni los modifica.
- Claude no escribe directamente datos de festivales: deja propuestas con fuente y fecha, que se aprueban en el CRM. Lo que no encuentra queda en blanco.
- Scraping y búsquedas: respetar robots.txt, frecuencia baja, guardar URL y fecha de cada dato.
- Datos de contacto: guardar la fecha del primer contacto y permitir marcar baja en cualquier momento.
- No incluir logística ni requisitos de cumplimiento en esta fase.

## Workflow
1. Completar datos: Claude busca y deja propuestas; se aprueban o rechazan en el CRM.
2. Priorizar: lista con búsqueda, orden y filtros por cualquier campo. La web abre en "This week" (30/11/2026): plazos de convocatorias a 14 días, aperturas, recontactos por enviar, respuestas por confirmar, próximas acciones, experiencias sin valorar y postulaciones en curso (`src/shared/semana.ts`). La revisión de las 9:39 avisa de lo mismo. Pestaña "Pipeline" (28/12/2026, idea tomada de Atomic CRM): tablero con una columna por estado; arrastrar una tarjeta (o "Move to…" en el móvil) cambia el estado con una nota interna, igual que en la ficha. Pestaña "Calendar" (29/12/2026, `src/shared/calendario.ts`): meses con una barra por festival (verde aceptado, azul en curso, amarillo favorito sin contactar) para ver si es factible comprometerse. Solo dibuja fechas confirmadas (fecha exacta guardada), nunca estimadas. Hay un solo equipo: se avisa, también en la ficha, solo cuando dos festivales se solapan; los pocos días entre dos festivales no se avisan, los valoran Rodrigo y Zac según las distancias. Búsqueda global en la barra (Ctrl/Cmd+K, `src/shared/busqueda.ts`): festivales, organizaciones, contactos, interacciones y comentarios, sin acentos ni mayúsculas.
3. Preparar correo: Claude redacta un borrador personalizado por festival (idioma del país, algo propio del festival) a partir del mensaje base, y lo deja en Borradores de Outlook. No hay plantillas fijas.
4. Envío: Rodrigo o Zac editan y envían desde Outlook (cualquier dispositivo).
5. Detección: Claude revisa Outlook (Enviados y Bandeja de entrada) a las 10:00, 15:00 y 18:00 (hora de Lisboa). Reconoce los correos por la dirección del contacto del festival y el identificador del hilo de Outlook.
   - Casos claros (correo enviado a un festival, recontacto vencido sin respuesta) → Claude cambia el estado solo y lo registra.
   - Respuestas de festivales → Claude resume y deja una propuesta de cambio de estado para confirmar.
6. Seguimiento: a los 2 días hábiles sin respuesta (lunes a viernes, sin festivos) → Recontacto 1; otros 2 días → Recontacto 2; otros 2 días → Sin respuesta.
7. Conversación: si responden pasa a En conversación; una reunión (Zoom u otra) es una interacción de tipo reunión, con fecha, hora, enlace y notas; con confirmación se crea el evento en el calendario de Outlook.
8. Convocatoria: cuando un festival abre su formulario, se crea la postulación en la ficha (sección Application); Claude lee el formulario y pre-rellena las respuestas reutilizando postulaciones anteriores; Rodrigo y Zac completan, revisan, envían en la web del festival y la marcan enviada (fecha esperada de decisión como próxima acción).
9. Resultado: Aceptado o Rechazado. El motivo va como comentario sobre el estado.
10. Después del festival: experiencia + comentario (Rodrigo o Zac).
11. Año siguiente: se crea la edición nueva y hereda lo que siga siendo válido.
12. Nuevos festivales y eventos: Claude los propone con fuentes; si se aceptan entran como Por contactar.

### Mensaje base para los correos
Correo de acercamiento: presentarnos, explicar el concepto y la comida, que entregamos un buen producto, que no hacemos esperar a los clientes (quieren aprovechar el tiempo viendo a sus artistas) sin descuidar el servicio, y la sostenibilidad (envases biodegradables, cubiertos de madera, ingredientes locales cuando es posible). Incluir web, Instagram y teléfono de contacto (ver "Datos de Moche Verde para los correos").
Estilo (29/12/2026, decisión de Rodrigo tras ver un ejemplo para Lisb-On): primer correo corto (50–80 palabras) que empieza por algo real del festival citado de su web, una prueba concreta (dónde estuvimos) y una sola pregunta; los demás puntos van en los recontactos, cada uno con algo nuevo (menú o dossier, sostenibilidad, y una salida amable). Datos de contacto en la firma. Detalle en `docs/revision-outlook.md` ("Estilo de los correos"), tomado de la skill cold-email de marketingskills.

## Pipeline (estados de cada edición)
```
Por contactar → Esperando respuesta → Recontacto 1 → Recontacto 2 → Sin respuesta
                       ↓ (responden, en cualquier punto)
                  En conversación → Reunión agendada → Convocatoria enviada → Aceptado / Rechazado
Descartado: decisión nuestra, en cualquier momento.
```
Rechazado = lo deciden ellos. Descartado = lo decidimos nosotros. Sin respuesta = nos ignoraron.

## Modelo de datos
Fuente de verdad: `supabase/migrations/` (cinco migraciones del 24/11/2026, una del 28/11/2026, dos del 12/12/2026, una del 17/12/2026 y una del 28/12/2026, aplicadas en Supabase).
Acceso: registro de usuarios desactivado en Supabase; un único usuario compartido, info@mocheverde.com. Las políticas RLS solo dejan pasar a los emails de `es_equipo()` (para añadir a alguien, nueva migración que actualice esa lista). Lo marcado **(v2)** está implementado en la base y en la interfaz (comentarios, Ask Claude y documentos desde el 27/11/2026).
Datos cargados en Supabase el 24/11/2026 (`supabase/seed.sql`): 72 festivales, 143 ediciones, 31 contactos, 45 interacciones, 2 comentarios, 72 fuentes. La carga se niega a ejecutarse si ya hay festivales.

- `festivales`: nombre, país ISO, ciudad, tipo, géneros, perfil de público, web, formulario de contacto, redes, idioma de correo, `fuera_de_alcance`, `campos_pendientes`, notas. **(v2)** `acampada` (sí / no / desconocido), `parecido_a` (lista de festivales, solo referencia, no puntúa). `newsletter_url` y `newsletter_suscrito` (12/12/2026): Claude propone el enlace; Rodrigo o Zac se suscriben con info@ y marcan la casilla (Claude nunca se suscribe). `mes_contacto` (12/12/2026): mes en que conviene escribir según la temporada anterior (propuesta de Claude). `favorito` (28/12/2026): estrella en la lista y en la ficha, con filtro "Favourites only"; la marcan Rodrigo o Zac, Claude no la cambia.
- `ediciones`: una por festival y año. Fechas (o `fechas_texto`), duración, aforo min/max, estado, próxima acción, convocatoria (apertura, cierre, método, URL, exclusividad, coste, prioridad a antiguos, food trucks, fuente y fecha de revisión), puntuación con detalle. **(v2)** quitar ventas/resultado/margen/notas de resultados; añadir `experiencia` (muy positiva, positiva, neutra, negativa, muy negativa) y `comentario_experiencia`; nuevos estados del pipeline; contador de recontactos y fecha del próximo recontacto.
- `contactos`: nombre, rol, email, teléfono, canal preferido, primer contacto, baja, `verificar` + motivo. **(v2)** `principal` (a quién escribir cuando hay varios).
- `interacciones`: tipo, fecha, asunto, cuerpo, enlace a Outlook, estado resultante. **(v2)** tipo `reunion` (con hora y enlace); identificadores de mensaje e hilo de Outlook; origen (detectado por Claude / manual).
- **(v2)** `comentarios`: comentario sobre cualquier campo de cualquier registro, estilo Google Docs (marca visible y tooltip). Autor: Rodrigo/Zac o Claude. Sustituye al campo separado de comentarios de Claude.
- **(v2)** `propuestas`: dato propuesto por Claude (registro, campo, valor, fuente URL, fecha, estado pendiente/aceptada/rechazada). También festivales/eventos nuevos y cambios de estado a partir de respuestas.
- **(v2)** `documentos`: repositorio de archivos (dossier, menús, fotos) en Supabase Storage, general o ligado a un festival.
- **(v2)** `solicitudes`: pedidos a Claude hechos desde el CRM (botón "Pedir a Claude": completar datos, preparar correo o recontacto). Claude los procesa en la siguiente revisión; para algo inmediato se le pide en una conversación.
- **(v2)** `ajustes`: mensaje base de correo, web/Instagram/teléfono de Moche Verde, días de recontacto (2 hábiles).
- `organizaciones` y `festival_organizacion` (24/11/2026): empresas que gestionan la comida de varios festivales (p. ej. la misma para Paredes de Coura y NOS Primavera Sound), productoras o agencias, vinculadas a festivales con un rol (`gestion_comida`, `productora`, `otro`). Contactos e interacciones pueden ser de un festival o de una organización; una interacción de la organización puede referirse a un festival y cambiar el estado de su edición. Si un festival tiene gestora de comida, la ficha indica que se contacta a través de ella.
- `postulaciones` y `postulacion_respuestas` (28/11/2026): formularios de food vendors de cada festival. Una postulación por edición (enlace al formulario, fecha límite, estado preparando / enviada / descartada, fecha de envío y de decisión esperada) con sus preguntas y respuestas (estado vacía / borrador / revisada, comentarios por respuesta). No hay banco de respuestas visible (decisión de Rodrigo, 29/11/2026: más simple por festival): Claude pre-rellena las postulaciones nuevas (solicitud `preparar_postulacion`) reutilizando las respuestas revisadas más recientes de postulaciones anteriores, y Rodrigo o Zac revisan y envían. Al marcarla enviada, la temporada pasa a Convocatoria enviada. La tabla `banco_respuestas` sigue en la base solo como referencia de Claude (17 textos de la postulación a Boom, incluida una versión alternativa del concepto de Zac); no se muestra en la web.
- Postulaciones cargadas: Boom 2027 (enviada el 05/11/2026, copiada del correo de confirmación) y Waking Life 2027 (en preparación, 39 preguntas, fecha límite 31/01/2027).
- `puntuacion_config`: único lugar de pesos y afinidades (una fila activa). Cálculo en `src/scoring/score.ts`.
- `fuentes_dato`: procedencia de cada dato (CSV, manual, scraping) con URL y fecha.

## Puntuación de ajuste (implementada)
Media ponderada 0–100. Un factor sin dato cuenta como neutro (50, `valor_faltante` en `puntuacion_config`): ni suma ni resta. Se guarda la cobertura (% del peso con datos reales) como indicador de confianza. Sin experiencia, género, público ni aforo no se puntúa. Solo se puntúa la edición objetivo (2027), con la experiencia más reciente.
Ajuste manual (17/12/2026): `festivales.ajuste_puntuacion` (−30 a +30) con nota obligatoria en `ajuste_motivo`, para lo que los factores no recogen (p. ej. O Sol da Caparica, cartel mainstream nacional en la playa, parecido a Somnii). Se suma a lo calculado y el resultado queda en 0–100; `ediciones.puntuacion` es la final (la que usan la lista, los filtros, "This week" y los umbrales de las tareas) y `puntuacion_sin_ajuste` la calculada. Va en el festival y sigue valiendo en ediciones siguientes. Se pone en la ficha (sección Fit score); la lista lo marca con ✎.
Motivo del neutro (24/11/2026): repartiendo el peso, festivales con pocos datos (p. ej. Him Dub, solo aforo y duración) quedaban por encima de Waking Life.

| Factor | Peso | Valores |
|---|---|---|
| Experiencia propia (la más reciente) | 30 | muy positiva 100, positiva 80, neutra 50, negativa 25, muy negativa 0 |
| Género (media de sus géneros) | 20 | world 90, indie 85, electrónica 80, hippie 75, cultural 75, latino 75, alternativo 75, reggae/dub 70, pop 65, hip hop 60, afrobeat 60, psicodelia 60, jazz 60, ópera 40, blues 40, industrial 35, rock 35, steampunk 30, punk 20, metal 10 |
| Público | 15 | turista internacional 90, mixto 75, familias 60, joven local 30 (antes 50; bajado el 27/11/2026 por la experiencia de Somnii), nicho subcultura 15 |
| Acampada | 10 | sí 100, no 40 |
| Duración | 10 | 1 día 30, 2 días 50, 3 días 70, 4–5 días 85, 6+ días 100 |
| Tipo | 10 | música 90, otro 40, gastronomía 30, comida vegana 30 |
| Aforo | 5 | <5k 40, 5–10k 60, 10–30k 90, 30–60k 80, >60k 65 |

Criterio de géneros (acordado el 27/11/2026): **world** = festival con mezcla de músicas tradicionales o de raíz de muchas partes del mundo y sus fusiones (p. ej. FMM Sines, Festival MED, Andanças); **latino**, **afrobeat** o **cultural** = festival centrado en una sola escena (p. ej. Afronation es afrobeat, no world).
Referencias de Rodrigo: Waking Life y Paredes de Coura (música con acampada) fueron los mejores; Basilar es pequeño pero internacional y bien curado como Waking Life.
Público de los festivales donde estuvimos (Rodrigo, 30/11/2026; propuestas en `notas_publico`):
- Waking Life: muy internacional y joven (mucho berlinés), consciente de lo que come, foodie. Unas 15.000 personas por día.
- NOS Primavera Sound: mayoría portuguesa, más sofisticado y de más edad, foodie. Sin acampada. Unas 40.000 por día.
- Paredes de Coura: el más joven (universitario portugués, de izquierda), consciente de lo que come, valora lo vegetariano. Unas 30.000–40.000 por día.
- Vilar de Mouros (contraste): público mayor, menos sofisticado, más familiar, rock / pop punk.
Lección: "joven local" no es malo en sí (Paredes es joven y local y fue de los mejores; se marca "mixto" para no penalizarlo, decisión de Rodrigo); lo que no funciona es la fiesta de playa (Somnii) y el público poco interesado en la comida (Vilar).
Señales de mal ajuste (Rodrigo, 27/11/2026), para evaluar festivales parecidos al proponer o comentar:
- RFM Somnii: en realidad era una fiesta electrónica de playa con público joven local, no un festival. Malas ventas y operación tediosa.
- Vilar de Mouros: público de rock / pop punk que no encaja con nuestra comida.
Al proponer festivales nuevos o datos, decir en el motivo si un festival se parece a estos (p. ej. fiestas de playa con público joven: Medusa, Weekend Beach, Arenal Sound, Sumol Summer Fest). No se investigan más datos de Somnii ni Vilar de Mouros.

## Datos acordados para la carga inicial
- Experiencia 2026: Waking Life muy positiva; Paredes de Coura muy positiva; NOS Primavera Sound positiva; RFM Somnii muy negativa (malas ventas, en la playa, operación tediosa); Vilar de Mouros muy negativa (público no adecuado: rock, pop punk). Los cinco en estado Aceptado en 2026.
- Basilar: no participamos. Rechazado en 2026 (decidieron no ir con nosotros: pocos food vendors y menú muy acotado). Género electrónica, público internacional, parecido a Waking Life.
- Boom Festival: formulario enviado el 05/11/2026 (https://www.boomfestival.org/participate/food-vendors-chaishops); la decisión se comunica en febrero.

## Datos de partida y problemas conocidos
El archivo `data/festivals_2026_original.csv` es la lista original del año pasado. La importación (`src/import/`, `npm run seed`) ya resuelve:
- Fechas de 2026 ya pasadas: se guardan como historial; la temporada objetivo es 2027.
- Columnas desplazadas, saltos de línea entre comillas, varios correos en una celda, URLs de formularios en la columna de email.
- Correo repetido rrhh@holika.es (Holika y Bilbao BBK Live): marcado para verificar.
- Datos faltantes: quedan como "pendiente de revisar", nunca inventados.
- Correcciones por festival documentadas en `src/import/overrides.ts` (NOS Alive, Him Dub, Aquasella, Vilar de Mouros, etc.).

## Código
- `src/scoring/`: puntuación (compartida por la importación y la web). `src/shared/`: lógica compartida (campos pendientes).
- `src/import/` y `scripts/generar-seed.ts`: importación del CSV y carga inicial.
- `web/`: aplicación (React + Vite). `npm run dev` para desarrollo; `npm run build` genera `dist/` (GitHub Pages).
  Modo demo local sin Supabase: `npm run demo-data` y abrir `http://127.0.0.1:5173/?demo`.
- Pruebas: `npm test`. Tipos: `npm run typecheck`.

## Búsqueda de datos (etapa 2)
- Entorno "Festival CRM" con acceso a internet sin restricción (aprobado por Rodrigo el 24/11/2026). La herramienta WebFetch puede seguir sin resolver dominios: leer las webs con `curl` y extraer frases con `python3 -I scripts/frases_web.py pagina.html 'patrón'` (muchas webs de festivales guardan el texto dentro de scripts: buscar ahí también).
- Cada lote va en `data/propuestas/lote-NN.json` y se convierte con `node scripts/generar-propuestas.ts` (valida y no duplica). Preferir la web oficial como fuente; si solo hay fuentes secundarias, decirlo en el motivo. Lo contradictorio no se propone.
- Lote 1 y 2 (24/11/2026): 10 festivales con mejor puntuación, 41 propuestas.
- Lote 3 (26/11/2026): festivales 11–20 (Arenal Sound, ZNA, Medusa, Rototom, Suncébeat, FIB, Neopop, Vida, NOS Alive, Holika), 44 propuestas.
- Lote 4 (27/11/2026): 10 festivales portugueses (Insomnia, Boom, Him Dub, Lisb-On, Elétrico, Vinculum, Yard, Jardins do Marquês, Afronation; Sacred Soul sin resultados), 36 propuestas.
- Lote 5 (27/11/2026): 10 festivales portugueses más (Kalorama, Coala, Sudoeste, Festival F, Mares Vivas, Rock in Rio, North, Avante, Guimarães Jazz, OperaFest), 26 propuestas. Rock in Rio no tiene edición en 2027 (siguiente en 2028); Marés Vivas pasó a Matosinhos como MEO Marés; Sudoeste sin confirmar.
- Lote 6 (27/11/2026): Sonic Blast, Out Fest, Festival Vapor, DHB Portugal, 15 propuestas. Con esto, todos los portugueses de la lista están investigados (salvo Somnii y Vilar de Mouros, por decisión de Rodrigo). España queda para más adelante (8 festivales sin investigar).
- Lote 9 (30/11/2026): público, acampada y fechas 2027 de los 20 portugueses mejor puntuados, 15 propuestas (`lote-09.json` con el generador; `lote-09-nuevos.json` para Andanças, Sónar y Brunch, cargado directamente). Andanças no tiene edición en 2027. FMM Sines 2027: 16–24 julio (oficial). MOGA 2027: 2–6 junio (fuente secundaria). Sin datos de público para ZNA, Him Dub, Insomnia, Suncébeat, Sintra, MIL y MOGA (cifra de 60 % de extranjeros sin fuente verificable); sin fechas 2027 para ZNA, Basilar, Sónar, Sintra, MIL, Brunch y DHB.
- No poner datos de Moche Verde (correo, teléfono) en las peticiones a webs externas: usar una identificación genérica.
- Reddit (31/12/2026): bloqueado para Claude por todas las vías (el buscador no tiene sus hilos, la extensión de Claude en Chrome no abre reddit.com y su robots.txt prohíbe el acceso automático). No intentar abrir Reddit. Sí valen, como matiz sobre los asistentes (ambiente, opinión sobre la comida, local o extranjero) y nunca como dato duro (fechas, aforo, contactos): el texto de hilos que pegue Rodrigo, y en sesiones locales con el Chrome de Rodrigo, la página de resultados de Google con su resumen de IA (AI Overview). Nunca desde tareas automáticas. Se guarda indicando la fuente ("Google AI Overview summarising Reddit threads" o "Reddit, pasted by Rodrigo", con la búsqueda, la fecha y el enlace del hilo si lo hay); si el festival ya tiene `notas_publico`, como comentario, sin sustituirla.

## Nuevos festivales y eventos (etapa 4)
- Cada lote va en `data/propuestas/nuevos-NN.json` (campos de `FestivalNuevo` en `src/shared/propuestas.ts` más `fuente_url`; `por_que` explica en inglés por qué encaja) y se convierte con `node scripts/generar-festivales-nuevos.ts` (valida y no propone lo que ya está en la lista o pendiente).
- En Review aparecen como tarjetas; al aceptar se crea el festival, su temporada 2027 en Por contactar, el contacto y la fuente.
- Lote nuevos-01 (27/11/2026): 14 eventos en Portugal (Andanças, Festival MED, Web Summit, Sónar Lisboa, Mercado Medieval de Óbidos, Viagem Medieval, Ageas Cooljazz, Sumol Summer Fest, Iminente, Out Jazz, Festival da Comida Continente, O Sol da Caparica, Brunch Electronik, MotoGP Portimão). Descartados: Bons Sons (bienal, próxima 2028), Super Bock Super Rock (ya no es festival de verano), Comic Con (sin edición en 2027), Milhões de Festa y Festival Forte (sin ediciones recientes).

- Contactos de los 14 aceptados (`data/propuestas/lote-07-contactos.json`, 27/11/2026): 10 contactos para 9 eventos, cargados directamente en Supabase (el generador solo conoce los festivales del CSV). Sin contacto público: Festival MED (lo organiza la Câmara de Loulé), Web Summit (vendedores elegidos vía su partner hub), Iminente, Festival da Comida Continente y O Sol da Caparica.
- Contactos de festivales portugueses de la lista (`data/propuestas/lote-08-contactos.json`, 30/11/2026): 7 contactos (Coala, FMM Sines, Out Fest, Festival Vapor, Avante, Sudoeste vía su promotora, Kalorama con fuente débil) y el formulario de vendedores de Afronation. Sin correo público: ZNA Gathering, Festival de Sintra, MIL, Yard (solo formulario web), Festival F, Guimarães Jazz (solo teléfono del CCVF), DHB Portugal.

## Calendario de la temporada 2026 (revisado en Outlook el 12/12/2026)
Para decidir cuándo escribir a cada festival. Correos de acercamiento: tanda del 02/12/2025 (unos 20, PT y ES), segunda tanda el 06/01/2026 (reenvío a los portugueses sin respuesta y primeros correos a Coala, Suncébeat, Elétrico, Jardins do Marquês, OperaFest), recontacto general el 09/03/2026 y correos nuevos el 09/04/2026 (FMM Sines, Lisb-On).
- Responden pronto (diciembre): Waking Life (proceso el mismo día, aceptados en febrero), NOS Alive (prioridad a antiguos), Aquasella ("convocatoria en abril"), Him Dub (sin food trucks).
- Enero–marzo, casi siempre tras un recontacto: Vinculum (06/01, "chegou na altura certa", reunión), Marés Vivas vía PEV Entertainment (~14/01), SPOT (gestora de NOS Primavera y Paredes, enero; Primavera aceptado a principios de marzo, inscripciones de Paredes el 14/05), Ebrovision (11/02), Low vía Producciones Baltimore (febrero, llegó a spam), Jardins do Marquês (~09/03, fechas incompatibles), Vida (13/03), Basilar (marzo, escribiendo a una persona concreta; rechazo el 14/04).
- Nos escribieron ellos: Braver / MOT (Somnii y conciertos, marzo), SPOT (Serralves em Festa, abril), Elétrico (finales de abril).
- Sin respuesta vista: Neopop, Rock in Rio, North, MOGA, FIB, Holika, Parallel, Transition, Coala, Suncébeat, OperaFest y los correos genéricos de Lisb-On y Somnii.
Lecciones: diciembre es temprano para la mayoría pero no para todos (el momento va por festival); los correos genéricos (info@, geral@) rara vez contestan, una persona concreta o la gestora sí; reenviar el mismo correo como nuevo no sirve más que un recontacto.

## Vigilancia semanal de convocatorias (30/11/2026)
- Tarea programada los lunes a partir del 07/12/2026 (procedimiento en `docs/vigilancia-convocatorias.md`): revisa las páginas de vendedores de los festivales portugueses (España en pausa desde el 09/12/2026) con puntuación ≥ 55 o convocatoria conocida, deja propuestas con fechas y enlaces y avisa al móvil de las convocatorias abiertas. Petición de Rodrigo: no perder ninguna convocatoria.
- Señales de inicio de temporada (12/12/2026, misma tarea): para los festivales a los que se escribe por correo, Claude vigila 2–3 páginas de cada uno (`paginas_vigiladas`, respetando robots.txt) y guarda en `senales` lo nuevo: fechas 2027, entradas, cartel, información para vendedores; también las newsletters que lleguen a Outlook. "This week" muestra "Season start" cuando es buen momento para escribir (señal de menos de 21 días o `mes_contacto`) y lo marca vencido si pasa el momento sin escribir. Motivo: en 2026 escribimos demasiado pronto a la mayoría.

## Recopilación semanal de datos y festivales nuevos (07/12/2026, semanal desde el 09/12/2026)
- Tarea programada los jueves a las 11:43 a partir del 10/12/2026 (procedimiento en `docs/recopilacion-datos.md`): hasta 10 festivales con puntuación ≥ 55 y campos vacíos (web, ciudad, géneros, público, acampada, fechas, duración, aforo), sin propuestas en los últimos 60 días, y hasta 5 festivales o eventos nuevos en Portugal (España en pausa), sin repetir los existentes ni los ya propuestos o rechazados. Deja propuestas con fuente directamente en Supabase. 52 festivales cumplían la condición al crearla.
- Desde el 12/12/2026 (petición de Rodrigo: la web y un contacto no pueden faltar): cada ejecución empieza por todos los portugueses sin web o sin contacto, sin tope; comprueba que las webs guardadas siguen siendo del festival (dominios caducados: North, O Sol da Caparica); y siempre que la fuente sea la web oficial de un festival sin web, se propone también como `web_url`. Lote 10 (12/12/2026): 11 webs, 3 contactos y el formulario de restaurantes de ZNA.

## Etapas
1. Base: modelo v2, carga de datos, CRM web (login, lista con filtros, ficha, comentarios, propuestas, documentos), hosting.
2. Completar datos: Claude propone los datos que faltan con fuentes.
3. Outlook: revisiones 10:00, 15:00 y 18:00, registro de enviados, recontactos, propuestas a partir de respuestas, borradores personalizados, reuniones.
4. Nuevos festivales y eventos en PT/ES.

## Datos de Moche Verde para los correos
- Web: mocheverde.com
- Instagram: @moche.verde
- Teléfono: +351 916 273 966 (Rodrigo). Solo este número: Zac no habla portugués y no queremos perder un lead por teléfono.

## Outlook (verificado el 24/11/2026)
- El conector de Microsoft 365 está conectado a info@mocheverde.com (cuenta correcta).
- Escritura habilitada el 26/11/2026 (consentimiento de administrador en Entra para "M365 MCP Server for Claude"): Mail.ReadWrite y Calendars.ReadWrite para borradores y eventos. El consentimiento incluye Mail.Send, pero Claude nunca envía: las herramientas de envío deben estar bloqueadas en claude.ai.
- El tenant de Moche Verde se administra en entra.microsoft.com con info@mocheverde.com (usar ventana privada si redirige a otro tenant).
- Revisiones en hora de Lisboa.
- Los borradores de recontacto se preparan solo cuando Rodrigo o Zac lo piden, no automáticamente.

## Pendiente de decidir
- Activar el agente al momento (29/11/2026, idea de Rodrigo, aplazada): que un pedido nuevo en el CRM ("Ask Claude", "Start application") despierte a Claude sin esperar a la revisión de las 9:39 / 14:39 / 17:39. Opciones: webhook de Supabase que dispare la tarea programada (no está claro que claude.ai lo permita de forma segura) o un agente propio con la API de Anthropic (pago por uso aparte, acceso a Outlook por otra vía, un par de días de trabajo). Decidir tras unas semanas de uso real; mientras tanto, "Run now" en la tarea programada para lo urgente.

- Newsletters como señal en la revisión de Outlook (12/12/2026, aplazado por Rodrigo): que `docs/revision-outlook.md` registre en `senales` (tipo `newsletter`) las newsletters de festivales que anuncien fechas, entradas o cartel de la temporada siguiente. Hoy solo lo dice el procedimiento de los lunes, que no lee Outlook.

## Preferencias de trabajo
- Antes de cambiar la estructura de datos, explicar el cambio y su motivo.
- Avanzar por pasos y confirmar con Rodrigo antes de cada paso relevante.
- Pruebas automáticas para la puntuación de ajuste y la importación.
- Mantener un registro de cambios en `CHANGELOG.md`.
- Commits pequeños con mensajes claros.
