# Recopilación mensual de datos

Tarea programada el día 3 de cada mes (desde el 03/01/2027). Objetivo: completar poco a poco los datos que faltan de los festivales con mejor puntuación, igual que las tandas manuales (lotes 1–9).
Proyecto Supabase `mabgenlzxpefappjlmgd`. Reglas generales en CLAUDE.md: no escribir datos de festivales directamente (solo propuestas con fuente), textos en inglés, sin datos de Moche Verde en las peticiones a webs externas, no rastrear Instagram, lo que no se encuentra queda en blanco y lo contradictorio no se propone. La experiencia nunca se propone.

## Primero: web y contacto de Portugal (desde el 12/12/2026)
Petición de Rodrigo: la web oficial y un contacto no pueden faltar. En cada ejecución, **antes** de la lista de abajo y sin tope de 10 ni de puntuación, revisar todos los festivales portugueses dentro de alcance (estado distinto de `descartado`) que no tengan `web_url` o no tengan ningún contacto activo, salvo los que ya tengan una propuesta pendiente de ese dato:

```sql
select f.id, f.nombre, f.web_url, f.formulario_contacto_url, e.id as edicion_id, e.conv_url,
       exists (select 1 from contactos c where c.festival_id = f.id and c.baja_en is null) as tiene_contacto
from festivales f join lateral (select * from ediciones where festival_id = f.id order by anio desc limit 1) e on true
where f.pais = 'PT' and not f.fuera_de_alcance and e.estado <> 'descartado' and f.nombre not in ('RFM Somnii','Vilar de Mouros')
  and ((f.web_url is null and not exists (select 1 from propuestas p where p.registro_id = f.id and p.campo = 'web_url' and p.estado = 'pendiente'))
    or (not exists (select 1 from contactos c where c.festival_id = f.id and c.baja_en is null)
        and not exists (select 1 from propuestas p where p.registro_id = f.id and p.tabla = 'contactos' and p.estado = 'pendiente')))
order by f.nombre;
```

- **Web**: una búsqueda web por festival (nombre + ciudad + "site oficial"). Antes de proponerla, abrirla y comprobar que es del festival: título y texto con el nombre del festival. Hay dominios caducados que ahora son otra cosa (en diciembre de 2026, osoldacaparica.pt era un casino y northmusicfestival.com un hotel de Cape Cod): esos no se proponen y se dice en el informe. Si la web no carga desde aquí (conexión cortada), puede proponerse si el índice del buscador muestra páginas del propio dominio con el nombre del festival, diciéndolo en el motivo.
- **Contacto**: página de contacto de la web oficial (con Playwright si carga con JavaScript). Preferir, por este orden: correo de vendedores o restauração, producción, una persona concreta, la promotora o la gestora de comida; un correo genérico (info@, geral@) solo si no hay otro, diciendo en el motivo que es genérico. Si en vez de correo hay un formulario para restaurantes o vendedores, proponerlo como `ediciones.conv_url` con `conv_metodo = formulario`. Desconfiar de datos de plantilla (p. ej. teléfono "000 000 000").
- **Webs guardadas**: en la misma ejecución, abrir la `web_url` de los portugueses con puntuación ≥ 55 y comprobar que sigue siendo del festival. Si ya no lo es, dejar un comentario de Claude en el campo `web_url` ("This domain no longer belongs to the festival (now …). Checked on …") y buscar la nueva.
- Lo que no aparezca queda en blanco y va al informe.

## Qué festivales (resto de datos)
Temporada objetivo (año más alto) de festivales dentro de alcance, estado distinto de `descartado`, `rechazado` y `aceptado`, puntuación de 55 o más, con algún campo vacío de la lista de abajo, y sin propuestas de Claude en los últimos 60 días (para no repetir lo ya investigado). Excluir RFM Somnii y Vilar de Mouros. Como máximo **10 festivales por ejecución**, los de mayor puntuación primero.

```sql
select f.id, f.nombre, f.pais, f.web_url, f.ciudad, f.generos, f.perfil_publico, f.acampada,
       e.id as edicion_id, e.anio, e.puntuacion, e.fecha_inicio, e.fecha_fin, e.fechas_texto, e.duracion_dias, e.aforo_min, e.aforo_max
from festivales f join lateral (select * from ediciones where festival_id = f.id order by anio desc limit 1) e on true
where not f.fuera_de_alcance and e.estado not in ('descartado','rechazado','aceptado')
  and f.nombre not in ('RFM Somnii','Vilar de Mouros') and e.puntuacion >= 55
  and (f.web_url is null or f.ciudad is null or cardinality(f.generos) = 0 or cardinality(f.perfil_publico) = 0 or f.acampada is null
       or e.fecha_inicio is null or e.duracion_dias is null or e.aforo_max is null)
  and not exists (select 1 from propuestas p where p.registro_id in (f.id, e.id) and p.obtenido_en > now() - interval '60 days')
order by e.puntuacion desc nulls last
limit 10;
```

## Regla de la web oficial
Siempre que una propuesta use como fuente la web oficial de un festival que no tiene `web_url`, proponer también `festivales.web_url` en la misma tanda (en 2026 se usaron coalafestival.pt, outjazz.pt, festadoavante.pcp.pt y otras como fuente sin guardarlas como web). Al terminar cada ejecución, comprobarlo con:

```sql
select distinct f.nombre, p.fuente_url
from propuestas p join festivales f on f.id = p.registro_id or f.id = (select festival_id from ediciones where id = p.registro_id)
where f.web_url is null and p.fuente_url is not null and p.obtenido_en > now() - interval '1 day'
  and not exists (select 1 from propuestas q where q.registro_id = f.id and q.campo = 'web_url' and q.estado = 'pendiente');
```
`scripts/generar-propuestas.ts` avisa de lo mismo en los lotes (función `pareceWebOficial`).

## Qué buscar
Solo los campos vacíos: `web_url`, `ciudad`, `generos`, `perfil_publico`, `acampada`, `newsletter_url` (tabla `festivales`; la newsletter es la página o formulario de suscripción de la web oficial, sin suscribirse nunca); `fecha_inicio`, `fecha_fin`, `duracion_dias`, `aforo_min`, `aforo_max` (tabla `ediciones`, la temporada objetivo). Si no hay fechas confirmadas, `fechas_texto` con lo esperable ("Mid-July 2027 (to confirm; 2026: 15–19 Jul)") solo si el texto actual está vacío o dice menos.
Valores permitidos: los de `src/shared/propuestas.ts` (`validarPropuesta`); géneros y públicos con las claves de la tabla de puntuación de CLAUDE.md y su criterio de géneros. Aforo: por día, no total. Fechas en formato `AAAA-MM-DD`.

## Cómo buscar
1. Web oficial primero: `curl -sL --compressed` con una identificación genérica y `python3 -I scripts/frases_web.py pagina.html 'patrón'` (muchas webs guardan el texto en scripts). Si carga con JavaScript, Playwright.
2. Si no basta, como mucho dos búsquedas web por festival. Las fuentes secundarias se aceptan diciéndolo en el motivo.
3. Frecuencia baja con cada sitio; respetar robots.txt.

## Cómo dejar las propuestas
Directamente en Supabase con SQL (sirve también para festivales que no están en el CSV), una sentencia por dato, sin duplicar propuestas pendientes iguales:

```sql
insert into propuestas (tipo, tabla, registro_id, campo, valor_propuesto, valor_actual, motivo, fuente_url)
select 'dato', '<tabla>', '<festival_id o edicion_id>', '<campo>', '<valor JSON>'::jsonb,
       (select to_jsonb(<campo>) from <tabla> where id = '<id>'), '<motivo en inglés>', '<url>'
where not exists (select 1 from propuestas where estado = 'pendiente' and registro_id = '<id>' and campo = '<campo>' and valor_propuesto = '<valor JSON>'::jsonb);
```

El motivo (en inglés) dice qué dice la fuente, si es secundaria o deducida, y si el festival se parece a Somnii (fiesta de playa con público joven local) o a Vilar de Mouros (público rock). Si un festival no tiene edición el año objetivo, proponerlo en `fechas_texto` ("No edition in 2027 …") y decirlo en el informe: descartar la temporada lo deciden Rodrigo o Zac.

## Informe
En español, breve: primero webs y contactos de Portugal (propuestos, no encontrados, dominios caducados), luego festivales revisados, número de propuestas, lo importante primero (festivales sin edición, fechas confirmadas, cambios de sede o de formato) y la lista de lo que quedó sin encontrar. Si no hubo festivales que revisar, una línea.
