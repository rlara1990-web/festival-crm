// "This week": lo que hay que hacer, sacado de las temporadas, postulaciones, propuestas y pedidos a Claude.
// Textos en inglés (se muestran en la web).

export interface EdicionS {
  id: string; festival_id: string; anio: number; estado: string; recontactos: number; proximo_recontacto: string | null;
  proxima_accion: string | null; proxima_accion_fecha: string | null; conv_apertura: string | null; conv_cierre: string | null;
  fecha_fin: string | null; experiencia: string | null;
}
export interface FestivalS { id: string; nombre: string; fuera_de_alcance: boolean }
export interface PostulacionS { id: string; edicion_id: string; festival_id: string; estado: string; fecha_limite: string | null; respuestas: { estado: string }[] }

export type TipoTarea = 'plazo' | 'apertura' | 'recontacto' | 'respuesta' | 'accion' | 'experiencia' | 'postulacion' | 'espera';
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
const AVANZADOS = new Set(['aceptado', 'rechazado', 'descartado', 'sin_respuesta']);

/**
 * Tareas para la pantalla "This week". `horizonte` = días hacia delante para plazos (por defecto 14).
 * `respuestas` = ids de ediciones con un cambio de estado propuesto por Claude pendiente de confirmar.
 */
export function tareasSemana(p: {
  hoy: string; festivales: FestivalS[]; ediciones: EdicionS[]; postulaciones: PostulacionS[]; respuestas: string[]; horizonte?: number;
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
