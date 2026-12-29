// Calendario de la temporada: qué festivales caen en qué días y cuáles se pisan.
// Solo hay un equipo, así que dos festivales el mismo día son un choque. Los días libres entre dos
// festivales no se valoran: eso lo deciden Rodrigo y Zac según las distancias.

export interface FestivalC { id: string; nombre: string; pais: string | null; ciudad: string | null; favorito: boolean; fuera_de_alcance: boolean }
export interface EdicionC {
  id: string; festival_id: string; anio: number; estado: string; puntuacion: number | null;
  fecha_inicio: string | null; fecha_fin: string | null; fechas_texto: string | null; duracion_dias: number | null;
}

/** aceptado = concretado; en_curso = contactado o postulado; favorito = con estrella y sin contactar; otro = el resto. */
export type Clase = 'aceptado' | 'en_curso' | 'favorito' | 'otro';
export interface Rango { inicio: string; fin: string }
export interface Evento extends Rango { f: FestivalC; e: EdicionC; clase: Clase; estimada: boolean }
/** Sin días que se puedan dibujar. mes: 1–12 si el texto lo dice, o null. */
export interface SinFecha { f: FestivalC; e: EdicionC; clase: Clase; mes: number | null }
export interface Choque extends Rango { con: Evento; dias: number }

const EN_CURSO = ['esperando_respuesta', 'recontacto_1', 'recontacto_2', 'en_conversacion', 'reunion_agendada', 'convocatoria_enviada'];
const ORDEN: Record<Clase, number> = { aceptado: 0, en_curso: 1, favorito: 2, otro: 3 };
const DIA = 86_400_000;
const MES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const RE_MES = `(${MES.join('|')})[a-z]*`;

const ms = (iso: string) => Date.parse(`${iso.slice(0, 10)}T00:00:00Z`);
export const sumarDias = (iso: string, n: number) => new Date(ms(iso) + n * DIA).toISOString().slice(0, 10);
export const diasEntre = (a: string, b: string) => Math.round((ms(b) - ms(a)) / DIA) + 1; // ambos incluidos
/** 0 = lunes … 6 = domingo */
export const diaSemana = (iso: string) => (new Date(ms(iso)).getUTCDay() + 6) % 7;
const fechaIso = (anio: number, mes: number, dia: number) => `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;

/** null = decidido que no (ellos o nosotros): no ocupa agenda. */
export function clasificar(estado: string, favorito: boolean): Clase | null {
  if (estado === 'rechazado' || estado === 'descartado') return null;
  if (estado === 'aceptado') return 'aceptado';
  if (EN_CURSO.includes(estado)) return 'en_curso';
  return favorito ? 'favorito' : 'otro';
}

/** Lee "21–24 May", "28 Jun – 7 Jul" o "03/09–06/09" al principio del texto. */
function leerRango(texto: string, anio: number): Rango | null {
  let v: [number, number, number, number] | null = null; // día y mes de inicio, día y mes de fin
  const nMes = (s: string) => MES.indexOf(s) + 1;
  let m = texto.match(new RegExp(`^\\s*(\\d{1,2})(?:\\s+${RE_MES})?\\s*[–-]\\s*(\\d{1,2})\\s+${RE_MES}`));
  if (m) v = [Number(m[1]), nMes(m[2] ?? m[4]!), Number(m[3]), nMes(m[4]!)];
  else if ((m = texto.match(/^\s*(\d{1,2})\/(\d{1,2})\s*[–-]\s*(\d{1,2})\/(\d{1,2})/))) v = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])];
  if (!v) return null;
  const r = { inicio: fechaIso(anio, v[1], v[0]), fin: fechaIso(anio, v[3], v[2]) };
  return Number.isNaN(ms(r.inicio)) || Number.isNaN(ms(r.fin)) || r.fin < r.inicio ? null : r;
}

const rangoExacto = (e: EdicionC): Rango | null => {
  if (!e.fecha_inicio) return null;
  const fin = e.fecha_fin ?? sumarDias(e.fecha_inicio, Math.max(1, Math.ceil(e.duracion_dias ?? 1)) - 1);
  return { inicio: e.fecha_inicio.slice(0, 10), fin: fin < e.fecha_inicio ? e.fecha_inicio.slice(0, 10) : fin.slice(0, 10) };
};

/**
 * Días que ocupa una edición. Sin fecha exacta se estima: primero un rango del propio año escrito en el texto
 * y, si no, los días del año anterior movidos 52 semanas (mismo día de la semana).
 */
export function fechasDe(e: EdicionC, anterior?: EdicionC): (Rango & { estimada: boolean }) | null {
  const exacta = rangoExacto(e);
  if (exacta) return { ...exacta, estimada: false };
  const texto = e.fechas_texto ?? '';
  const propio = new RegExp(`^[^(]*\\b${e.anio}\\b`).test(texto) ? leerRango(texto, e.anio) : null;
  if (propio) return { ...propio, estimada: true };
  const previo = texto.split(`${e.anio - 1}:`)[1];
  const base = (anterior && rangoExacto(anterior)) ?? (previo ? leerRango(previo, e.anio - 1) : null);
  return base ? { inicio: sumarDias(base.inicio, 364), fin: sumarDias(base.fin, 364), estimada: true } : null;
}

/** Eventos de un año. Quedan fuera los de fuera de alcance, los rechazados o descartados y los que no tienen edición ese año. */
export function agenda(festivales: FestivalC[], ediciones: EdicionC[], anio: number): { eventos: Evento[]; sinFecha: SinFecha[] } {
  const porClave = new Map(ediciones.map((e) => [`${e.festival_id}|${e.anio}`, e]));
  const eventos: Evento[] = [], sinFecha: SinFecha[] = [];
  for (const f of festivales) {
    const e = porClave.get(`${f.id}|${anio}`);
    const clase = e && clasificar(e.estado, f.favorito);
    if (!e || !clase || (f.fuera_de_alcance && clase !== 'aceptado')) continue;
    if (!e.fecha_inicio && /^no edition/i.test(e.fechas_texto ?? '')) continue;
    const r = fechasDe(e, porClave.get(`${f.id}|${anio - 1}`));
    if (r) eventos.push({ f, e, clase, ...r });
    else {
      const m = (e.fechas_texto ?? '').match(new RegExp(`\\b${RE_MES}`)); // con mayúscula: "may" no es mayo
      sinFecha.push({ f, e, clase, mes: m ? MES.indexOf(m[1]!) + 1 : null });
    }
  }
  eventos.sort((a, b) => ORDEN[a.clase] - ORDEN[b.clase] || a.inicio.localeCompare(b.inicio) || a.f.nombre.localeCompare(b.f.nombre));
  return { eventos, sinFecha };
}

/** Festivales aceptados, en curso o favoritos que coinciden al menos un día con este. Aceptados primero. */
export function choquesDe(ev: Evento, eventos: Evento[]): Choque[] {
  return eventos.filter((o) => o.f.id !== ev.f.id && o.clase !== 'otro' && o.inicio <= ev.fin && ev.inicio <= o.fin).map((con) => {
    const inicio = con.inicio > ev.inicio ? con.inicio : ev.inicio, fin = con.fin < ev.fin ? con.fin : ev.fin;
    return { con, inicio, fin, dias: diasEntre(inicio, fin) };
  });
}

/** Cada par que se pisa, una sola vez, por fecha. */
export function paresChoque(eventos: Evento[]): (Choque & { ev: Evento })[] {
  const lista = eventos.filter((e) => e.clase !== 'otro');
  return lista.flatMap((ev, i) => choquesDe(ev, lista.slice(i + 1)).map((c) => ({ ...c, ev })))
    .sort((a, b) => a.inicio.localeCompare(b.inicio));
}

export interface Segmento { ev: Evento; desde: number; hasta: number; carril: number; sigue: boolean; viene: boolean }
export interface SemanaC { dias: (string | null)[]; segmentos: Segmento[]; carriles: number }

/** Semanas (lunes a domingo) de un mes con las barras repartidas en carriles para que no se tapen. */
export function semanasMes(anio: number, mes: number, eventos: Evento[]): SemanaC[] {
  const primero = fechaIso(anio, mes, 1);
  const ultimo = new Date(Date.UTC(anio, mes, 0)).toISOString().slice(0, 10);
  const out: SemanaC[] = [];
  for (let lunes = sumarDias(primero, -diaSemana(primero)); lunes <= ultimo; lunes = sumarDias(lunes, 7)) {
    const dias = Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i)).map((d) => (d >= primero && d <= ultimo ? d : null));
    const validos = dias.filter((d): d is string => d != null);
    const ini = validos[0]!, fin = validos[validos.length - 1]!;
    const segmentos: Segmento[] = [];
    for (const ev of eventos) {
      if (ev.inicio > fin || ev.fin < ini) continue;
      const desde = diaSemana(ev.inicio > ini ? ev.inicio : ini), hasta = diaSemana(ev.fin < fin ? ev.fin : fin);
      let carril = 0;
      while (segmentos.some((s) => s.carril === carril && s.desde <= hasta && desde <= s.hasta)) carril++;
      segmentos.push({ ev, desde, hasta, carril, viene: ev.inicio < ini, sigue: ev.fin > fin });
    }
    out.push({ dias, segmentos, carriles: Math.max(0, ...segmentos.map((s) => s.carril + 1)) });
  }
  return out;
}

/** Días comprometidos (aceptados), posibles (en curso o favoritos, sin contar los comprometidos) y fines de semana sin nada. */
export function resumenMes(anio: number, mes: number, eventos: Evento[]): { comprometidos: number; posibles: number; findesLibres: number } {
  const en = (d: string, cs: Clase[]) => eventos.some((e) => cs.includes(e.clase) && e.inicio <= d && d <= e.fin);
  const r = { comprometidos: 0, posibles: 0, findesLibres: 0 };
  const n = new Date(Date.UTC(anio, mes, 0)).getUTCDate();
  for (let i = 1; i <= n; i++) {
    const d = fechaIso(anio, mes, i);
    if (en(d, ['aceptado'])) r.comprometidos++;
    else if (en(d, ['en_curso', 'favorito'])) r.posibles++;
    // El fin de semana cuenta en el mes de su sábado
    if (diaSemana(d) === 5 && ![d, sumarDias(d, 1)].some((x) => en(x, ['aceptado', 'en_curso', 'favorito']))) r.findesLibres++;
  }
  return r;
}

/** Año que se abre por defecto: el primero con algún festival por celebrarse. */
export function anioInicial(ediciones: EdicionC[], hoy: string): number {
  const futuros = ediciones.filter((e) => (rangoExacto(e)?.fin ?? '') >= hoy).map((e) => e.anio);
  if (futuros.length) return Math.min(...futuros);
  return ediciones.length ? Math.max(...ediciones.map((e) => e.anio)) : Number(hoy.slice(0, 4));
}

/** "18–24 Jul", "30 Jul – 2 Aug" */
export function rangoTexto({ inicio, fin }: Rango): string {
  const p = (d: string) => ({ d: Number(d.slice(8, 10)), m: MES[Number(d.slice(5, 7)) - 1] });
  const a = p(inicio), b = p(fin);
  if (inicio === fin) return `${a.d} ${a.m}`;
  return a.m === b.m ? `${a.d}–${b.d} ${b.m}` : `${a.d} ${a.m} – ${b.d} ${b.m}`;
}
