# Vigilancia semanal de convocatorias

Tarea programada de los lunes (a partir del 07/12/2026). Objetivo: que no se escape ninguna convocatoria de food vendors.
Proyecto Supabase `mabgenlzxpefappjlmgd`. Reglas generales en CLAUDE.md (no escribir datos de festivales directamente: propuestas con fuente; textos en inglés; sin datos de Moche Verde en las peticiones a webs externas).

## Qué festivales
> **Solo Portugal** (decisión de Rodrigo, 09/12/2026): España queda en pausa en todas las tareas automáticas. Los festivales españoles siguen en el CRM, pero no se revisan ni se proponen nuevos hasta que Rodrigo lo reactive.

Temporada objetivo (año más alto) de festivales dentro de alcance cuyo estado no sea `descartado`, `rechazado`, `aceptado` ni `convocatoria_enviada`, y que cumplan una de estas condiciones:
- puntuación de 55 o más;
- `conv_url` conocida;
- ya tienen una postulación en preparación.
Excluir RFM Somnii y Vilar de Mouros (decisión de Rodrigo). Ordenar por puntuación y revisar primero los de mayor puntuación.

```sql
select f.id, f.nombre, f.pais, f.web_url, f.instagram_url, e.id as edicion_id, e.puntuacion, e.estado,
       e.conv_url, e.conv_apertura, e.conv_cierre, e.conv_metodo, e.conv_revisado_en
from festivales f join lateral (select * from ediciones where festival_id = f.id order by anio desc limit 1) e on true
where not f.fuera_de_alcance and f.pais = 'PT' and e.estado not in ('descartado','rechazado','aceptado','convocatoria_enviada')
  and f.nombre not in ('RFM Somnii','Vilar de Mouros')
  and (e.puntuacion >= 55 or e.conv_url is not null or exists (select 1 from postulaciones p where p.edicion_id = e.id and p.estado = 'preparando'))
order by e.puntuacion desc nulls last;
```

## Cómo revisar cada festival
1. Si hay `conv_url`, abrirla primero. Si no, buscar en la web oficial la página de vendedores (palabras: food, vendors, traders, food shops, restauração, comida, expositores, participate, get involved, work with us). Leer con el navegador: `node scripts/leer-pagina.ts <url> pagina.html` (ver "Cómo comparar") y buscar frases con `scripts/frases_web.py`.
2. Si no hay web o no aparece nada, una búsqueda web corta ("<festival> 2027 food vendors application" en el idioma del país). No más de una búsqueda por festival.
3. Instagram no se rastrea (bloqueado y prohibido por sus condiciones); solo se siguen enlaces públicos de la bio (Linktree y similares) si aparecen en la web.
4. Determinar: ¿la convocatoria está abierta, anunciada (con fecha de apertura) o sin novedades? Fechas de apertura y cierre, método (formulario / email) y enlace.

## Qué hacer con lo encontrado
- Datos nuevos o distintos de los guardados → propuestas (`propuestas`, tipo `dato`, tabla `ediciones`, campos `conv_url`, `conv_apertura`, `conv_cierre`, `conv_metodo`, `conv_notas`, `acepta_food_trucks`) con fuente y motivo en inglés. No duplicar propuestas pendientes iguales.
- Convocatoria **abierta** y sin postulación → además dejar un comentario de Claude en el campo `estado` de la temporada: "Applications are open (deadline …): start the application." Aparecerá en la ficha; la pantalla This week lo mostrará cuando se acepte la fecha.
- No crear postulaciones ni pedir nada a Outlook en esta tarea.

## Señales de inicio de temporada (desde el 12/12/2026)
Para los festivales a los que se escribe por correo (sin convocatoria publicada): saber cuándo empiezan a mover la temporada siguiente, para no escribir demasiado pronto (lo que pasó en 2026). Se hace en la misma revisión, después de las convocatorias.

**Qué festivales.** Solo Portugal (España en pausa). Temporada objetivo en `por_contactar` o `sin_respuesta`, dentro de alcance, con puntuación ≥ 55 o experiencia positiva / muy positiva en alguna temporada anterior (sin Somnii ni Vilar de Mouros).

**Qué páginas.** La primera vez, elegir 2 o 3 páginas por festival y guardarlas en `paginas_vigiladas` (`tipo`: `inicio`, `info` —fechas, lugar, FAQ—, `entradas`, `vendedores`). Preferir páginas de texto (info, FAQ, entradas) a una portada con solo imágenes. Antes de añadir una página, leer el `robots.txt` del dominio; si la prohíbe, no se vigila (dejar `error = 'robots.txt'`). Una petición por página y semana, con identificación genérica (sin datos de Moche Verde).

**Cómo comparar.** Para cada página:
1. Abrir la página con el navegador sin pantalla, en un directorio nuevo: `node scripts/leer-pagina.ts <url> pagina.html` (desde el 28/12/2026; antes era `curl`, que dejaba vacías las webs que pintan el texto con JavaScript). El script lee antes el `robots.txt` y no abre la página si la prohíbe a nuestro lector o a Claude-User (código 3: `error = 'robots.txt'`); no descarga imágenes, vídeo ni fuentes. Una carga por página y semana.
   - Estado 403 o 429, o una página de "verificando que eres humano": la web no quiere lectores automáticos. No insistir ni intentar saltarlo (otro agente, reintentos): guardar `error = '403 blocked'` y, si el festival importa, mirar si hay otra página suya o una fuente secundaria (prensa, agenda cultural).
   - Texto casi vacío (`"vacia": true`) con estado 200: la portada es una imagen. El script guarda entonces una captura con imágenes (`"captura"`): **mirarla siempre**, porque hay webs que ponen las fechas dibujadas (Waking Life "16–21 junho 2027" y Vinculum "July 16–18 2027", vistas así el 28/12/2026, que el texto no recogía). Lo que se lea en la captura vale como señal y como propuesta, diciendo en el motivo que se leyó de la imagen de la web oficial. Para comparar una portada así entre semanas, pasar `captura.png` como tercer argumento y mirar la imagen en lugar del texto.
   - El JSON trae `"enlaces"`: las páginas de la misma web, incluidos los menús escondidos tras un icono (el script los abre). Usarlos para elegir las páginas vigiladas: entradas (suele llevar las fechas: "Next convergence lakeside: 16 to 21 June 2027"), info o FAQ, y la de vendedores (food shops, get involved, participate). Si una página vigilada tiene poco texto y hay otra mejor, cambiarla.
2. Escribir el `texto` guardado de la revisión anterior en un archivo (si es nulo, usar `-`) y ejecutar
   `node scripts/senal-pagina.ts pagina.html anterior.txt 2027 <tipo> actual.txt`.
   Devuelve el hash, si cambió y las señales (fechas 2027, entradas a la venta, cartel, información para vendedores; en la primera revisión solo cuenta lo que menciona 2027).
3. Actualizar la página: `texto` = contenido de `actual.txt`, `hash`, `revisado_en = now()`, `cambiado_en = now()` si cambió, `error = null` (o el error si falló: 404, bloqueo, tiempo de espera).
4. Por cada señal, leer la frase en su contexto: si es ruido (fechas de otro evento, un menú, el año del copyright), no se guarda. Si vale, insertar en `senales` (`festival_id`, `edicion_id` de la temporada objetivo, `tipo`, `detalle` en inglés tal como lo da el script o mejorado, `fuente_url`). No repetir una señal del mismo tipo para el mismo festival si hay otra no descartada de los últimos 60 días.
5. Si la señal trae un dato (fechas 2027, aforo), además dejar la propuesta correspondiente (`ediciones.fecha_inicio`, `fecha_fin`…), como siempre.

**Newsletters.** En las revisiones de Outlook, un correo de la newsletter de un festival (remitente con el dominio de su web) que anuncie fechas, entradas o cartel de 2027 también es una señal (`tipo = 'newsletter'`, `fuente_url` = enlace del correo si lo hay, si no el `newsletter_url` del festival). Si un festival no tiene `newsletter_url` y su web tiene formulario de suscripción, proponerlo (`festivales.newsletter_url`); nunca suscribirse.

**Mes de contacto.** `festivales.mes_contacto` (1–12) es el mes en que conviene escribir según la temporada anterior. Lo propone Claude con fuente (el correo de respuesta en Outlook) y lo aceptan Rodrigo o Zac.

**Qué muestra la web.** En "This week", tarea "Season start": señal de los últimos 21 días y temporada en Por contactar → buen momento para escribir; más de 21 días sin escribir → vencida; mes de contacto actual → buen momento; mes siguiente sin escribir → vencida; señal reciente y temporada en Sin respuesta → otro intento. Las señales se ven y se descartan en la ficha ("Season signals").

**Correos genéricos.** Al preparar un correo para un festival que solo tiene info@ / geral@ (la web los marca como "Generic"), buscar antes una persona concreta o la gestora de comida: en 2026 los genéricos casi nunca contestaron.

## Informe
En español, breve, ordenado por urgencia:
1. **Abiertas ahora** (con fecha límite y enlace) — al principio, para que llegue en la notificación.
2. **Anunciadas** (abren pronto, con fecha).
3. **Buen momento para escribir**: festivales con señales nuevas esta semana (qué se vio y dónde).
4. Cambios menores (enlaces nuevos, método) y páginas vigiladas que fallaron.
5. Festivales sin información (solo el número; la lista completa solo si alguno de puntuación ≥ 65 sigue sin web de vendedores).
Si no hay novedades: una línea.
