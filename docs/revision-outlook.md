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
   - `preparar_correo`: borrador en Outlook (`outlook_create_draft`) al contacto principal (o a la gestora de comida si la hay), en el idioma del festival, con el mensaje base de `ajustes.mensaje_base` y los datos de Moche Verde, algo propio del festival y la nota de `detalle` si la hay. En `resultado`, el asunto y que está en Borradores.
   - `preparar_recontacto`: borrador de seguimiento breve, respondiendo en el mismo hilo si se conoce el último correo enviado (`outlook_create_reply_draft`).
   - `preparar_postulacion`: abrir el formulario de la postulación (`postulaciones.formulario_url` de esa edición; si no hay postulación, crearla con el enlace de `detalle` o `ediciones.conv_url`). Leer todas las preguntas (con `curl` y `scripts/frases_web.py`; si el formulario se carga con JavaScript, con Playwright) e insertarlas en `postulacion_respuestas` en orden, con `ayuda` = opciones, límite de caracteres u obligatoria. No duplicar preguntas que ya estén. Pre-rellenar cada respuesta reutilizando las **postulaciones anteriores** (todas las de `postulacion_respuestas`, preferir la respuesta revisada más reciente a una pregunta equivalente), adaptada al festival (idioma del formulario, si ya estuvimos allí, días, lo que no aplica) y a los datos de Moche Verde en `ajustes`, con `estado = 'borrador'`. Si no hay base para responder, dejarla vacía (`estado = 'vacia'`) y dejar un comentario (`comentarios`, autor `claude`, tabla `postulacion_respuestas`, campo `respuesta`) cuando haya algo que revisar; nunca inventar datos (precios, medidas, potencia, matrícula). Claude nunca envía el formulario.
   - `otro`: hacer lo que pide `detalle` si está dentro de las reglas; si no, explicarlo en `resultado`.
8. Avisos de plazos (solo en la revisión de las 9:39, una vez al día): con la misma lógica que la pantalla "This week" (`src/shared/semana.ts`), revisar las temporadas objetivo y postulaciones y listar en el informe: convocatorias que cierran en 14 días o menos (con el progreso de la postulación si la hay), convocatorias que abren en 14 días o menos, recontactos por enviar, respuestas por confirmar y experiencias sin valorar. Si hay algún plazo a 7 días o menos, empezar el informe con él para que llegue en la notificación al móvil.
9. Terminar con el informe (en español, breve). Si no hubo novedades, decirlo en una línea.

## Seguimiento
Reglas en `src/shared/seguimiento.ts`: 2 días hábiles (lunes a viernes, sin festivos) → Recontacto 1 → Recontacto 2 → Sin respuesta. El estado solo avanza a Recontacto 2 o Sin respuesta si el recontacto anterior se envió de verdad.
