// robots.txt: ¿se permite leer una ruta? Reglas para nuestro agente y para "*"
// (gana el grupo más específico; dentro del grupo, la regla más larga; a igualdad, Allow).
// Soporta los comodines * y $ del estándar (RFC 9309).

interface Regla { permitir: boolean; patron: string }

function grupos(texto: string): Map<string, Regla[]> {
  const m = new Map<string, Regla[]>();
  let agentes: string[] = [];
  let enReglas = false;
  for (const bruta of texto.split(/\r?\n/)) {
    const linea = bruta.replace(/#.*/, '').trim();
    const i = linea.indexOf(':');
    if (i < 0) continue;
    const clave = linea.slice(0, i).trim().toLowerCase();
    const valor = linea.slice(i + 1).trim();
    if (clave === 'user-agent') {
      if (enReglas) { agentes = []; enReglas = false; }
      agentes.push(valor.toLowerCase());
      for (const a of agentes) if (!m.has(a)) m.set(a, []);
    } else if (clave === 'allow' || clave === 'disallow') {
      enReglas = true;
      if (clave === 'disallow' && valor === '') continue; // "Disallow:" vacío = todo permitido
      for (const a of agentes) m.get(a)!.push({ permitir: clave === 'allow', patron: valor });
    }
  }
  return m;
}

function coincide(patron: string, ruta: string): boolean {
  const ancla = patron.endsWith('$');
  const cuerpo = (ancla ? patron.slice(0, -1) : patron).split('*').map((p) => p.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*');
  return new RegExp(`^${cuerpo}${ancla ? '$' : ''}`).test(ruta);
}

/** `agente`: nombre corto de nuestro lector (se compara sin mayúsculas). */
export function permitido(robots: string, url: string, agente: string): boolean {
  const u = new URL(url);
  const ruta = (u.pathname || '/') + u.search;
  const g = grupos(robots);
  const propio = [...g.keys()].find((k) => k !== '*' && agente.toLowerCase().includes(k));
  const reglas = (propio ? g.get(propio) : g.get('*')) ?? [];
  let mejor: Regla | null = null;
  for (const r of reglas) {
    if (!coincide(r.patron, ruta)) continue;
    if (!mejor || r.patron.length > mejor.patron.length || (r.patron.length === mejor.patron.length && r.permitir)) mejor = r;
  }
  return mejor ? mejor.permitir : true;
}
