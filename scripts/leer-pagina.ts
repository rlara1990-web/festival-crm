// Uso (revisión de los lunes, ver docs/vigilancia-convocatorias.md):
//   node scripts/leer-pagina.ts <url> salida.html
// Abre la página con el navegador sin pantalla (Chromium de Playwright), espera a que cargue el
// contenido que pinta JavaScript y guarda el HTML final en salida.html, para pasarlo luego a
// scripts/senal-pagina.ts. Antes lee el robots.txt del dominio: si prohíbe la página a nuestro
// lector o a Claude-User, no la abre (sale con código 3). No descarga imágenes, vídeo ni fuentes.
// Muestra en JSON: estado HTTP, URL final, robots y longitud del texto.
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { permitido } from '../src/shared/robots.ts';
import { textoLimpio } from '../src/shared/senales.ts';

const AGENTE = 'festival-calendar-check';
const [url, salida] = process.argv.slice(2);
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
    await pagina.route('**/*', (ruta) => (['image', 'media', 'font'].includes(ruta.request().resourceType()) ? ruta.abort() : ruta.continue()));
    const resp = await pagina.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    // Dar tiempo a que el JavaScript pinte el contenido (sin esperar a analíticas que nunca terminan)
    await pagina.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
    await pagina.waitForTimeout(1500);
    const html = await pagina.content();
    writeFileSync(salida, html);
    const texto = textoLimpio(html);
    console.log(JSON.stringify({ url, final: pagina.url(), estado: resp?.status() ?? null, robots: 'permitida', largo_texto: texto.length, vacia: texto.length < 200 }));
    if (resp && resp.status() >= 400) process.exitCode = 2;
  }
} finally {
  await navegador.close();
}
