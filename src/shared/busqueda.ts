// Búsqueda global (Ctrl/Cmd+K): busca a la vez en festivales, organizaciones, contactos,
// interacciones, comentarios y notas. Sin distinguir acentos ni mayúsculas; todas las palabras
// de la consulta tienen que aparecer en el mismo registro.

export type TipoResultado = 'festival' | 'organizacion' | 'contacto' | 'interaccion' | 'comentario';

export interface Documento {
  tipo: TipoResultado;
  id: string;
  /** Texto principal del resultado (nombre, asunto…) */
  titulo: string;
  /** Contexto corto (festival al que pertenece, fecha…) */
  subtitulo: string | null;
  /** Enlace de la web (hash) */
  enlace: string;
  /** Campos donde se busca */
  campos: (string | null | undefined)[];
  /** Fecha para ordenar dentro del grupo (más reciente primero) */
  fecha?: string | null;
}

export interface Resultado {
  doc: Documento;
  /** Fragmento del texto donde está la coincidencia, si no está en el título */
  extracto: string | null;
  puntos: number;
}

export function normalizar(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function palabras(consulta: string): string[] {
  return normalizar(consulta).split(/\s+/).map((p) => p.trim()).filter((p) => p.length > 0);
}

/** Fragmento de ~120 caracteres alrededor de la primera palabra encontrada. */
export function extracto(texto: string, terminos: string[], largo = 120): string | null {
  const n = normalizar(texto);
  let pos = -1;
  for (const t of terminos) { const i = n.indexOf(t); if (i >= 0 && (pos < 0 || i < pos)) pos = i; }
  if (pos < 0) return null;
  const ini = Math.max(0, pos - Math.floor(largo / 3));
  const fin = Math.min(texto.length, ini + largo);
  const plano = texto.slice(ini, fin).replace(/\s+/g, ' ').trim();
  return `${ini > 0 ? '…' : ''}${plano}${fin < texto.length ? '…' : ''}`;
}

/** Busca en el índice; devuelve como mucho `limite` resultados por tipo. */
export function buscar(indice: Documento[], consulta: string, limite = 6): Resultado[] {
  const terminos = palabras(consulta);
  if (terminos.length === 0 || terminos.join('').length < 2) return [];
  const porTipo = new Map<TipoResultado, Resultado[]>();
  for (const doc of indice) {
    const titulo = normalizar(doc.titulo);
    const textos = doc.campos.filter((c): c is string => !!c);
    const todo = normalizar([doc.titulo, ...textos].join(' \n '));
    if (!terminos.every((t) => todo.includes(t))) continue;
    const enTitulo = terminos.filter((t) => titulo.includes(t)).length;
    const empiezaTitulo = titulo.startsWith(terminos[0]!) ? 1 : 0;
    let ext: string | null = null;
    if (enTitulo < terminos.length) {
      for (const c of textos) { const e = extracto(c, terminos.filter((t) => !titulo.includes(t))); if (e) { ext = e; break; } }
    }
    const lista = porTipo.get(doc.tipo) ?? [];
    lista.push({ doc, extracto: ext, puntos: enTitulo * 10 + empiezaTitulo * 5 });
    porTipo.set(doc.tipo, lista);
  }
  const orden: TipoResultado[] = ['festival', 'organizacion', 'contacto', 'interaccion', 'comentario'];
  return orden.flatMap((t) => (porTipo.get(t) ?? [])
    .sort((a, b) => b.puntos - a.puntos || (b.doc.fecha ?? '').localeCompare(a.doc.fecha ?? '') || a.doc.titulo.localeCompare(b.doc.titulo))
    .slice(0, limite));
}
