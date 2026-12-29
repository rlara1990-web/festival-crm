// Uso (revisión de los lunes, ver docs/vigilancia-convocatorias.md):
//   node scripts/leer-pagina.ts <url> salida.html [captura.png]
// Abre la página con el navegador sin pantalla (Chromium de Playwright), espera a que cargue el
// contenido que pinta JavaScript y guarda el HTML final en salida.html, para pasarlo luego a
// scripts/senal-pagina.ts. Antes lee el robots.txt del dominio: si prohíbe la página a nuestro
// lector o a Claude-User, no la abre (sale con código 3). No descarga imágenes, vídeo ni fuentes.
// Muestra en JSON: estado HTTP, URL final, robots, longitud del texto y los enlaces de la misma web
// (también los de menús escondidos tras un icono: si hay pocos enlaces visibles, pulsa los botones de la
// cabecera). Con captura.png, o si la página casi no tiene texto, guarda una captura con imágenes para
// mirarla: hay webs que ponen las fechas dentro de una imagen (Waking Life, 28/12/2026).
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { permitido } from '../src/shared/robots.ts';
import { textoLimpio } from '../src/shared/senales.ts';

const AGENTE = 'festival-calendar-check';
const [url, salida, capturaArg] = process.argv.slice(2);
if (!url || !/^https?:\/\//.test(url) || !salida) {
  console.error('Uso: node scripts/leer-pagina.ts <url> salida.html');
  process.exit(1);
}

// Playwright está instalado globalmente en el entorno de Claude Code (no es dependencia del proyecto)
const require = createRequire(import.meta.url);
// Tipos mínimos de lo que se usa (Playwright no es dependencia del proyecto)
interface Ruta { request(): { resourceType(): string }; abort(): Promise<void>; continue(): Promise<void> }
interface Respuesta { ok(): boolean; text(): Promise<string>; status(): number }
interface Pagina {
  evaluate<T>(f: () => T): Promise<T>;
  screenshot(o: object): Promise<void>;
  route(patron: string, f: (r: Ruta) => unknown): Promise<void>;
  goto(url: string, o: object): Promise<Respuesta | null>;
  waitForLoadState(estado: string, o: object): Promise<void>;
  waitForTimeout(ms: number): Promise<void>;
  content(): Promise<string>;
  url(): string;
}
interface Contexto { request: { get(url: string, o: object): Promise<Respuesta> }; newPage(): Promise<Pagina> }
const { chromium } = require('playwright') as { chromium: { launch(): Promise<{ newContext(o: object): Promise<Contexto>; close(): Promise<void> }> } };

const navegador = await chromium.launch();
try {
  const contexto = await navegador.newContext({ locale: 'en-GB' });
  // robots.txt del dominio (si no existe o falla, se entiende permitido, como hacen los buscadores)
  let robots = '';
  try {
    const r = await contexto.request.get(new URL('/robots.txt', url).href, { timeout: 15000 });
    if (r.ok()) robots = await r.text();
  } catch { /* sin robots.txt */ }
  const bloqueada = [AGENTE, 'Claude-User'].some((a) => !permitido(robots, url, a));
  if (bloqueada) {
    console.log(JSON.stringify({ url, robots: 'bloqueada' }));
    process.exitCode = 3;
  } else {
    const pagina = await contexto.newPage();
    // Sin imágenes salvo que se pida captura (las imágenes pueden llevar texto, p. ej. fechas)
    let conImagenes = !!capturaArg;
    await pagina.route('**/*', (ruta) => {
      const tipo = ruta.request().resourceType();
      return (tipo === 'media' || tipo === 'font' || (tipo === 'image' && !conImagenes)) ? ruta.abort() : ruta.continue();
    });
    const resp = await pagina.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    // Dar tiempo a que el JavaScript pinte el contenido (sin esperar a analíticas que nunca terminan)
    await pagina.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
    await pagina.waitForTimeout(1500);
    const html = await pagina.content();
    writeFileSync(salida, html);
    const texto = textoLimpio(html);
    const vacia = texto.length < 200;
    let captura: string | null = null;
    if (capturaArg) { await pagina.screenshot({ path: capturaArg }); captura = capturaArg; }
    else if (vacia) {
      // Recargar con imágenes para que la captura muestre lo que ve una persona
      conImagenes = true;
      await pagina.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
      await pagina.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
      await pagina.waitForTimeout(1500);
      captura = salida.replace(/\.html?$/i, '') + '.png';
      await pagina.screenshot({ path: captura });
    }
    // Enlaces de la misma web; si hay pocos, probar a abrir el menú (botones de la cabecera)
    // getAttribute + URL: en los enlaces dentro de un SVG, .href no es texto (Lisb-On, 29/12/2026)
    const enlacesDe = () => pagina.evaluate(() => [...document.querySelectorAll('a[href]')]
      .map((a) => {
        let href = '';
        try { href = new URL(a.getAttribute('href') ?? '', location.href).href; } catch { /* enlace roto */ }
        return { texto: ((a as HTMLElement).innerText || a.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 60), href };
      })
      .filter((x) => x.href.startsWith(location.origin) && !x.href.includes('#')));
    let enlaces = await enlacesDe();
    if (enlaces.length < 3) {
      // Se pulsan desde la propia página: sin imágenes, un botón que es un dibujo puede medir 0 px de alto
      const candidatos = 'button, [role=button], [aria-label*=menu i], [class*=menu i], [class*=burger i]';
      const total = await pagina.evaluate(() => document.querySelectorAll('button, [role=button], [aria-label*=menu i], [class*=menu i], [class*=burger i]').length);
      for (let i = 0; i < Math.min(total, 4); i++) {
        await pagina.evaluate(new Function(`const e = document.querySelectorAll(${JSON.stringify(candidatos)})[${i}];
          if (e && e.getBoundingClientRect().top < 150) e.click();`) as () => void).catch(() => {});
        await pagina.waitForTimeout(1200);
        enlaces = await enlacesDe();
        if (enlaces.length >= 3) break;
      }
    }
    const unicos = [...new Map(enlaces.map((e) => [e.href, e])).values()].slice(0, 60);
    console.log(JSON.stringify({ url, final: pagina.url(), estado: resp?.status() ?? null, robots: 'permitida', largo_texto: texto.length, vacia, captura, enlaces: unicos }, null, 1));
    if (resp && resp.status() >= 400) process.exitCode = 2;
  }
} finally {
  await navegador.close();
}
