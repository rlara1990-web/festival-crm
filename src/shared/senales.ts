// Señales de inicio de temporada: comparar el texto de una página de un festival con la revisión anterior
// y detectar lo que indica que ya se mueve la temporada siguiente (fechas, entradas, cartel, vendedores).
// Funciones puras: las usa scripts/senal-pagina.ts (revisión de los lunes) y las pruebas.
// Los textos de las señales van en inglés (se muestran en la web).

export type TipoSenal = 'fechas' | 'entradas' | 'cartel' | 'vendedores' | 'newsletter' | 'otro';
export type TipoPagina = 'inicio' | 'info' | 'entradas' | 'vendedores' | 'otra';
export interface SenalDetectada { tipo: TipoSenal; detalle: string }

const MAX_TEXTO = 100_000;

const ENTIDADES: Record<string, string> = { amp: '&', nbsp: ' ', quot: '"', apos: "'", lt: '<', gt: '>', ndash: '–', mdash: '—', hellip: '…' };

/** Texto legible de una página HTML: una frase o bloque por línea, sin scripts ni estilos, sin repetidos. */
export function textoLimpio(html: string): string {
  const t = html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|noscript|svg|template|iframe)\b[\s\S]*?<\/\1\s*>/gi, ' ')
    .replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/tr|\/section|\/article|\/header|\/footer|\/button|\/a|\/span|\/td|\/th|p|div|li|h[1-6]|section|article)\b[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, n: string) => ENTIDADES[n.toLowerCase()] ?? m);
  const vistas = new Set<string>();
  const lineas: string[] = [];
  for (const bruta of t.split('\n')) {
    const l = bruta.replace(/\s+/g, ' ').trim();
    if (l.length < 3 || vistas.has(l)) continue;
    vistas.add(l);
    lineas.push(l);
  }
  return lineas.join('\n').slice(0, MAX_TEXTO);
}

const MESES = /\b(jan(uary|eiro)?|enero|feb(ruary)?|fev(ereiro)?|febrero|march|mar[çc]o|marzo|april|abril|may|maio|mayo|june?|junho|junio|july|julho|julio|august|agosto|september|setembro|septiembre|october|outubro|octubre|november|novembro|noviembre|december|dezembro|diciembre)\b/i;
const DIAS = /\b\d{1,2}\s*(?:[-–/.]|a|to|al|e|y|and)\s*\d{1,2}\b/;
const PIE = /©|copyright|all rights|todos os direitos|derechos reservados|cookies?|privacy|privacidad|privacidade/i;
const REGLAS: { tipo: TipoSenal; patron: RegExp; detalle: string }[] = [
  { tipo: 'vendedores', detalle: 'Food vendor information',
    patron: /food[\s-]?(vendors?|trucks?|traders?|stalls?|court|market)|traders|restaura[çc][aã]o|vendedores|expositores|concession|street[\s-]?food|mercadillo|hosteler[ií]a|comerciantes|bancas?\b/i },
  { tipo: 'fechas', detalle: 'Dates announced', patron: /./ }, // con el año objetivo y un mes o días (ver abajo)
  { tipo: 'entradas', detalle: 'Tickets on sale',
    patron: /early[\s-]?bird|bilhetes?|ingressos?|entradas?|tickets?|abonos?|passes?\b|preventa|pr[ée]-?venda/i },
  { tipo: 'cartel', detalle: 'Line-up announced',
    patron: /line[\s-]?up|cartaz|cartel\b|primeiros nomes|primeros nombres|first (names|artists)|confirmad[oa]s|headliners?/i },
];

const recorte = (l: string) => (l.length > 140 ? `${l.slice(0, 137)}…` : l);

/**
 * Señales en el texto actual de una página frente a la revisión anterior.
 * Solo cuentan las líneas nuevas. En la primera revisión (sin anterior) solo cuentan las que mencionan el año objetivo.
 * Como mucho una señal por tipo. Las líneas de pie de página (copyright, cookies) no cuentan.
 */
export function detectarSenales(p: { anterior: string | null; actual: string; anio: number; tipoPagina: TipoPagina }): SenalDetectada[] {
  const anio = String(p.anio);
  const antes = new Set((p.anterior ?? '').split('\n'));
  let nuevas = p.actual.split('\n').filter((l) => l && !antes.has(l) && !PIE.test(l));
  if (p.anterior == null) nuevas = nuevas.filter((l) => l.includes(anio));
  const out: SenalDetectada[] = [];
  for (const r of REGLAS) {
    const l = nuevas.find((x) => r.tipo === 'fechas'
      ? x.includes(anio) && (MESES.test(x) || DIAS.test(x.replace(anio, '')))
      : r.patron.test(x) && (r.tipo !== 'entradas' || x.includes(anio) || /venda|venta|sale|disponí|disponi|compra|buy|now|já|ya\b/i.test(x)));
    if (l) out.push({ tipo: r.tipo, detalle: `${r.detalle}: "${recorte(l)}"` });
  }
  // Cualquier cambio en la página de vendedores es señal, aunque no use las palabras de arriba
  if (p.tipoPagina === 'vendedores' && p.anterior != null && nuevas.length && !out.some((s) => s.tipo === 'vendedores')) {
    out.push({ tipo: 'vendedores', detalle: `The vendor page changed: "${recorte(nuevas[0])}"` });
  }
  return out;
}

/** Correo genérico (info@, geral@…): en 2026 casi nunca contestaron; mejor buscar una persona concreta. */
export function esCorreoGenerico(email: string | null | undefined): boolean {
  if (!email) return false;
  return /^(info|geral|general|hello|hola|ola|contact|contacto|contato|contacts|mail|email|festival|office|admin|comunicacao|comunicacion|press|imprensa|prensa|bilheteira|tickets)@/i.test(email.trim());
}
