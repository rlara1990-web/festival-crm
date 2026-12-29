# Revisión de Outlook (etapa 3)

Procedimiento que sigue Claude en cada revisión programada (10:00, 15:00 y 18:00, hora de Lisboa). Proyecto Supabase `mabgenlzxpefappjlmgd`, cuenta info@mocheverde.com.

## Reglas
- Solo lectura de Outlook. Nunca enviar correos. Borradores solo si Rodrigo o Zac lo pidieron (tabla `solicitudes`) y el conector tiene Mail.ReadWrite.
- Casos claros (correo enviado a un festival, plazo vencido): se aplican solos y quedan en el historial.
- Respuestas de festivales: solo resumen + propuesta de cambio de estado (`propuestas`, tipo `cambio_estado`). Nunca cambiar el estado directamente.
- Avisos automáticos (noreply, no-reply, mailer-daemon…): se registran sin propuesta.
- No tocar `experiencia` ni datos de festivales.
- Resúmenes y notas en inglés.

## Pasos
1. Estado: ejecutar `scripts/estado-revision.sql` con `execute_sql` y guardar el JSON (el objeto `estado`) en `estado.json` (scratchpad) **completo y sin cambios**, aunque no haya correos: nunca recortarlo ni escribirlo a mano. El script lo rechaza si está incompleto.
2. Ventana: desde `ultima_revision` (o 30 días atrás si es nula) hasta ahora.
3. Correos: `outlook_email_search` con `folderName` "Sent Items" y luego "Inbox", `afterDateTime` = inicio de la ventana, paginando con `offset` hasta cubrir `totalResultCount`.
4. `mensajes.json`: un objeto por correo con `id` (id de Outlook), `conversation_id` (si se conoce), `direccion` (`enviado` / `recibido`), `fecha` (ISO), `de`, `para` (to + cc), `asunto`. Para recibidos de un festival (dominio o dirección conocidos), leer el correo y añadir `resumen` (1–2 frases en inglés) y `estado_sugerido` (`en_conversacion`, `reunion_agendada`, `convocatoria_enviada`, `aceptado`, `rechazado`; por defecto `en_conversacion`).
5. `node scripts/revision-outlook.ts estado.json mensajes.json salida.sql > informe.md`.
6. Aplicar `salida.sql` con `execute_sql` (es una transacción; los ids ya registrados no se duplican).
7. Solicitudes del botón "Ask Claude" (`solicitudes` con `estado = 'pendiente'`, de la más antigua a la más nueva). Al empezar cada una, ponerla en `en_proceso`; al terminar, `hecha` con `resultado` (1–2 frases en inglés, se ve en la ficha) y `procesado_en = now()`. Si no se puede, dejarla `pendiente` con `resultado` explicando por qué.
   - `completar_datos`: buscar los datos que faltan del festival (método de CLAUDE.md, "Búsqueda de datos") y dejarlos como propuestas. Si la búsqueda es larga, hacer como máximo 2 solicitudes de este tipo por revisión.
   - `preparar_correo`: borrador en Outlook (`outlook_create_draft`) al contacto principal (o a la gestora de comida si la hay), en el idioma del festival, siguiendo el **estilo de los correos** (abajo), con los puntos de `ajustes.mensaje_base` repartidos entre el primer correo y los recontactos, y la nota de `detalle` si la hay. En `resultado`, el asunto, el número de palabras y la frase del festival que se citó (con su URL).
   - `preparar_recontacto`: borrador de seguimiento en el mismo hilo si se conoce el último correo enviado (`outlook_create_reply_draft`), con algo nuevo según el estilo de los correos; nunca el mismo correo otra vez.

### Estilo de los correos (desde el 29/12/2026, decisión de Rodrigo)
Tomado de la skill `cold-email` de [marketingskills](https://github.com/coreyhaines31/marketingskills) (MIT), adaptado a festivales. Ejemplo aprobado: Lisb-On (calor y cambio al Parque Eduardo VII en 2026, fechas 2027).
- **Primer correo corto:** 50–80 palabras sin contar la firma (nunca más de 100). Asunto de 3 a 7 palabras, en minúsculas, sobre su festival, sin reclamos.
- **Primera frase con algo real del festival**, con al menos tres palabras tal como aparecen en su web, cartel o anuncio (fechas nuevas, cambio de sede, cómo llaman a su público, lo que piden a los vendedores). Guardar la URL en el `resultado`. Si al quitar esa frase el correo sigue funcionando igual, no vale. Si no se encuentra nada real, una pregunta directa sobre su oferta de comida, nunca elogios genéricos.
- **De ahí, a nuestro argumento** (comer bien sin perderse los conciertos, servicio rápido) y **una prueba concreta** en lugar de adjetivos: dónde estuvimos y cómo fue (Waking Life, NOS Primavera Sound, Paredes de Coura, solo los que valoramos bien).
- **Una sola pregunta fácil de contestar** al final (p. ej. "¿Tiene sentido que hablemos de vuestra oferta de comida para 2027?"). Web, Instagram y teléfono, solo en la firma.
- **Recontacto 1** (unas 30 palabras, mismo hilo): algo nuevo, como el menú, una foto o el dossier (enlace o adjunto de Documents) y la sostenibilidad (envases biodegradables, cubiertos de madera, ingredientes locales cuando se puede).
- **Recontacto 2** (una o dos frases): salida amable que pida cuándo abren la selección de vendedores, para escribir entonces.
- Sin palabras de spam ("grátis", "garantizado", "100 %"), sin signos de exclamación seguidos, sin fórmulas de IA del tipo "no es X, es Y". Natural, como una nota entre colegas.
- Antes de un primer correo a una dirección genérica (info@, geral@), buscar una persona concreta o la gestora de comida (lección de 2026).
   - `preparar_postulacion`: abrir el formulario de la postulación (`postulaciones.formulario_url` de esa edición; si no hay postulación, crearla con el enlace de `detalle` o `ediciones.conv_url`). Leer todas las preguntas (con `curl` y `scripts/frases_web.py`; si el formulario se carga con JavaScript, con Playwright) e insertarlas en `postulacion_respuestas` en orden, con `ayuda` = opciones, límite de caracteres u obligatoria. No duplicar preguntas que ya estén. Pre-rellenar cada respuesta reutilizando las **postulaciones anteriores** (todas las de `postulacion_respuestas`, preferir la respuesta revisada más reciente a una pregunta equivalente), adaptada al festival (idioma del formulario, si ya estuvimos allí, días, lo que no aplica) y a los datos de Moche Verde en `ajustes`, con `estado = 'borrador'`. Si no hay base para responder, dejarla vacía (`estado = 'vacia'`) y dejar un comentario (`comentarios`, autor `claude`, tabla `postulacion_respuestas`, campo `respuesta`) cuando haya algo que revisar; nunca inventar datos (precios, medidas, potencia, matrícula). Claude nunca envía el formulario.
   - `otro`: hacer lo que pide `detalle` si está dentro de las reglas; si no, explicarlo en `resultado`.
8. Avisos de plazos (solo en la revisión de las 9:39, una vez al día): con la misma lógica que la pantalla "This week" (`src/shared/semana.ts`), revisar las temporadas objetivo y postulaciones y listar en el informe: convocatorias que cierran en 14 días o menos (con el progreso de la postulación si la hay), convocatorias que abren en 14 días o menos, recontactos por enviar, respuestas por confirmar y experiencias sin valorar. Si hay algún plazo a 7 días o menos, empezar el informe con él para que llegue en la notificación al móvil.
9. Terminar con el informe (en español, breve). Si no hubo novedades, decirlo en una línea.

## Seguimiento
Reglas en `src/shared/seguimiento.ts`: 2 días hábiles (lunes a viernes, sin festivos) → Recontacto 1 → Recontacto 2 → Sin respuesta. El estado solo avanza a Recontacto 2 o Sin respuesta si el recontacto anterior se envió de verdad.
