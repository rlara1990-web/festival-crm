// "This week": lo que hay que hacer, sacado de las temporadas, postulaciones, propuestas y pedidos a Claude.
// Textos en inglés (se muestran en la web).

export interface EdicionS {
  id: string; festival_id: string; anio: number; estado: string; recontactos: number; proximo_recontacto: string | null;
  proxima_accion: string | null; proxima_accion_fecha: string | null; conv_apertura: string | null; conv_cierre: string | null;
  fecha_fin: string | null; experiencia: string | null;
}
export interface FestivalS { id: string; nombre: string; fuera_de_alcance: boolean; mes_contacto?: number | null }
/** Señal de inicio de temporada (tabla `senales`). detectada_en: fecha o fecha y hora ISO. */
export interface SenalS { festival_id: string; detalle: string; detectada_en: string; descartada: boolean }
export interface PostulacionS { id: string; edicion_id: string; festival_id: string; estado: string; fecha_limite: string | null; respuestas: { estado: string }[] }

export type TipoTarea = 'plazo' | 'apertura' | 'recontacto' | 'respuesta' | 'accion' | 'experiencia' | 'postulacion' | 'espera' | 'temporada';
export type Urgencia = 'vencida' | 'semana' | 'proximas' | 'curso';
export interface Tarea { tipo: TipoTarea; festival_id: string; festival: string; fecha: string | null; texto: string; urgencia: Urgencia }

const DIA = 86400000;
export const diasEntre = (desde: string, hasta: string) => Math.round((Date.parse(`${hasta}T12:00:00Z`) - Date.parse(`${desde}T12:00:00Z`)) / DIA);
const sumar = (f: string, n: number) => new Date(Date.parse(`${f}T12:00:00Z`) + n * DIA).toISOString().slice(0, 10);
function urgencia(hoy: string, fecha: string | null): Urgencia {
  if (!fecha) return 'semana';
  const d = diasEntre(hoy, fecha);
  return d < 0 ? 'vencida' : d <= 7 ? 'semana' : 'proximas';
}
const cuando = (hoy: string, fecha: string) => {
  const d = diasEntre(hoy, fecha);
  return d < 0 ? `${-d} day${d === -1 ? '' : 's'} ago` : d === 0 ? 'today' : d === 1 ? 'tomorrow' : `in ${d} days`;
};
const MESES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** Días que una señal cuenta como "buen momento"; después, "ya vamos tarde". Pasados MAX_SENAL días, se ignora. */
export const DIAS_SENAL = 21;
const MAX_SENAL = 120;
const AVANZADOS = new Set(['aceptado', 'rechazado', 'descartado', 'sin_respuesta']);

/**
 * Tareas para la pantalla "This week". `horizonte` = días hacia delante para plazos (por defecto 14).
 * `respuestas` = ids de ediciones con un cambio de estado propuesto por Claude pendiente de confirmar.
 * `senales` = señales de inicio de temporada (tabla `senales`); con `mes_contacto` del festival dan las tareas "Season start".
 */
export function tareasSemana(p: {
  hoy: string; festivales: FestivalS[]; ediciones: EdicionS[]; postulaciones: PostulacionS[]; respuestas: string[]; horizonte?: number; senales?: SenalS[];
}): Tarea[] {
  const h = p.horizonte ?? 14;
  const limite = sumar(p.hoy, h);
  const fest = new Map(p.festivales.map((f) => [f.id, f]));
  const out: Tarea[] = [];
  const add = (e: { festival_id: string }, t: Omit<Tarea, 'festival_id' | 'festival'>) => {
    const f = fest.get(e.festival_id);
    if (f && !f.fuera_de_alcance) out.push({ ...t, festival_id: f.id, festival: f.nombre });
  };
  const postPorEdicion = new Map(p.postulaciones.map((x) => [x.edicion_id, x]));
  // Temporada objetivo de cada festival = la del año más alto
  const objetivo = new Map<string, EdicionS>();
  for (const e of p.ediciones) if (!objetivo.has(e.festival_id) || objetivo.get(e.festival_id)!.anio < e.anio) objetivo.set(e.festival_id, e);

  // Última señal vigente de cada festival
  const senal = new Map<string, { fecha: string; detalle: string }>();
  for (const x of p.senales ?? []) {
    const fecha = x.detectada_en.slice(0, 10);
    if (x.descartada || fecha > p.hoy || diasEntre(fecha, p.hoy) > MAX_SENAL) continue;
    if (!senal.has(x.festival_id) || senal.get(x.festival_id)!.fecha < fecha) senal.set(x.festival_id, { fecha, detalle: x.detalle });
  }
  const mesHoy = Number(p.hoy.slice(5, 7));

  for (const e of objetivo.values()) {
    const post = postPorEdicion.get(e.id);
    // Plazo de la convocatoria (de la postulación o de la temporada)
    const cierre = post?.fecha_limite ?? e.conv_cierre;
    const enviada = post?.estado === 'enviada' || ['convocatoria_enviada', 'aceptado', 'rechazado', 'descartado'].includes(e.estado);
    if (cierre && !enviada && post?.estado !== 'descartada' && cierre <= limite && diasEntre(p.hoy, cierre) >= -7) {
      const prog = post ? ` · ${post.respuestas.filter((r) => r.estado === 'revisada').length} of ${post.respuestas.length} answers reviewed` : ' · application not started';
      add(e, { tipo: 'plazo', fecha: cierre, urgencia: urgencia(p.hoy, cierre), texto: `Application deadline ${cuando(p.hoy, cierre)}${prog}` });
    }
    // Apertura de la convocatoria
    if (e.conv_apertura && !post && e.conv_apertura <= limite && diasEntre(p.hoy, e.conv_apertura) >= -7) {
      add(e, { tipo: 'apertura', fecha: e.conv_apertura, urgencia: urgencia(p.hoy, e.conv_apertura),
        texto: e.conv_apertura <= p.hoy ? 'Applications are open: start the application' : `Applications open ${cuando(p.hoy, e.conv_apertura)}` });
    }
    // Recontactos a enviar (el plazo venció y aún no se envió)
    const n = e.estado === 'recontacto_1' && e.recontactos < 1 ? 1 : e.estado === 'recontacto_2' && e.recontactos < 2 ? 2 : 0;
    if (n) add(e, { tipo: 'recontacto', fecha: e.proxima_accion_fecha, urgencia: 'semana', texto: `Send follow-up ${n} (no reply yet)` });
    // Esperando respuesta: recontacto próximo
    if (['esperando_respuesta', 'recontacto_1', 'recontacto_2'].includes(e.estado) && !n && e.proximo_recontacto && e.proximo_recontacto <= sumar(p.hoy, 7)) {
      add(e, { tipo: 'espera', fecha: e.proximo_recontacto, urgencia: urgencia(p.hoy, e.proximo_recontacto),
        texto: `Waiting for reply · follow-up due ${cuando(p.hoy, e.proximo_recontacto)} if they don't answer` });
    }
    // Respuesta recibida pendiente de confirmar
    if (p.respuestas.includes(e.id)) add(e, { tipo: 'respuesta', fecha: null, urgencia: 'semana', texto: 'They replied: confirm the new status in Review' });
    // Próxima acción con fecha cercana (si no la cubre ya otra tarea)
    if (e.proxima_accion && e.proxima_accion_fecha && e.proxima_accion_fecha <= sumar(p.hoy, 7) && !n && !AVANZADOS.has(e.estado)) {
      add(e, { tipo: 'accion', fecha: e.proxima_accion_fecha, urgencia: urgencia(p.hoy, e.proxima_accion_fecha), texto: e.proxima_accion });
    }
    // Inicio de temporada: señal en su web o el mes en que suelen responder (no si ya hay postulación: se entra por el formulario)
    const conPostulacion = !!post && post.estado !== 'descartada';
    const s = senal.get(e.festival_id);
    const mes = fest.get(e.festival_id)?.mes_contacto;
    if (!conPostulacion && e.estado === 'por_contactar') {
      if (s) {
        const d = diasEntre(s.fecha, p.hoy);
        add(e, d <= DIAS_SENAL
          ? { tipo: 'temporada', fecha: s.fecha, urgencia: 'semana', texto: `Season is starting · ${s.detalle} · good time to write` }
          : { tipo: 'temporada', fecha: s.fecha, urgencia: 'vencida', texto: `Season started ${d} days ago and we haven't written yet · ${s.detalle}` });
      } else if (mes && mesHoy === mes) {
        add(e, { tipo: 'temporada', fecha: null, urgencia: 'semana', texto: `${MESES[mes - 1]} is the usual time to write to them` });
      } else if (mes && mesHoy === (mes % 12) + 1) {
        add(e, { tipo: 'temporada', fecha: null, urgencia: 'vencida', texto: `The usual time to write was ${MESES[mes - 1]}: write now` });
      }
    } else if (!conPostulacion && e.estado === 'sin_respuesta' && s && diasEntre(s.fecha, p.hoy) <= DIAS_SENAL) {
      add(e, { tipo: 'temporada', fecha: s.fecha, urgencia: 'semana', texto: `New activity on their website: worth one more try · ${s.detalle}` });
    }
    // Postulación en preparación (sin plazo cercano: va a "en curso")
    if (post?.estado === 'preparando' && !(cierre && cierre <= limite)) {
      const rev = post.respuestas.filter((r) => r.estado === 'revisada').length;
      add(e, { tipo: 'postulacion', fecha: cierre, urgencia: 'curso',
        texto: `Application in progress · ${rev} of ${post.respuestas.length} answers reviewed${cierre ? ` · deadline ${cierre}` : ''}` });
    }
  }
  // Experiencia sin valorar en temporadas aceptadas ya terminadas
  for (const e of p.ediciones) {
    if (e.estado === 'aceptado' && !e.experiencia && e.fecha_fin && e.fecha_fin < p.hoy) {
      add(e, { tipo: 'experiencia', fecha: e.fecha_fin, urgencia: 'semana', texto: `Rate our ${e.anio} experience (festival is over)` });
    }
  }
  const orden: Record<Urgencia, number> = { vencida: 0, semana: 1, proximas: 2, curso: 3 };
  return out.sort((a, b) => orden[a.urgencia] - orden[b.urgencia] || (a.fecha ?? '9999').localeCompare(b.fecha ?? '9999') || a.festival.localeCompare(b.festival));
}
