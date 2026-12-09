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
1. Si hay `conv_url`, abrirla primero. Si no, buscar en la web oficial la página de vendedores (palabras: food, vendors, traders, food shops, restauração, comida, expositores, participate, get involved, work with us). Usar `curl` + `scripts/frases_web.py`; si la web carga con JavaScript, Playwright.
2. Si no hay web o no aparece nada, una búsqueda web corta ("<festival> 2027 food vendors application" en el idioma del país). No más de una búsqueda por festival.
3. Instagram no se rastrea (bloqueado y prohibido por sus condiciones); solo se siguen enlaces públicos de la bio (Linktree y similares) si aparecen en la web.
4. Determinar: ¿la convocatoria está abierta, anunciada (con fecha de apertura) o sin novedades? Fechas de apertura y cierre, método (formulario / email) y enlace.

## Qué hacer con lo encontrado
- Datos nuevos o distintos de los guardados → propuestas (`propuestas`, tipo `dato`, tabla `ediciones`, campos `conv_url`, `conv_apertura`, `conv_cierre`, `conv_metodo`, `conv_notas`, `acepta_food_trucks`) con fuente y motivo en inglés. No duplicar propuestas pendientes iguales.
- Convocatoria **abierta** y sin postulación → además dejar un comentario de Claude en el campo `estado` de la temporada: "Applications are open (deadline …): start the application." Aparecerá en la ficha; la pantalla This week lo mostrará cuando se acepte la fecha.
- No crear postulaciones ni pedir nada a Outlook en esta tarea.

## Informe
En español, breve, ordenado por urgencia:
1. **Abiertas ahora** (con fecha límite y enlace) — al principio, para que llegue en la notificación.
2. **Anunciadas** (abren pronto, con fecha).
3. Cambios menores (enlaces nuevos, método).
4. Festivales sin información (solo el número; la lista completa solo si alguno de puntuación ≥ 65 sigue sin web de vendedores).
Si no hay novedades: una línea.
