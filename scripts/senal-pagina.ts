// Uso (revisión de los lunes, ver docs/vigilancia-convocatorias.md):
//   node scripts/senal-pagina.ts pagina.html anterior.txt|- 2027 inicio|info|entradas|vendedores|otra salida.txt
// Lee el HTML descargado (curl o Playwright) y el texto de la revisión anterior (de paginas_vigiladas.texto; "-" si no hay),
// escribe el texto limpio en salida.txt y muestra en JSON: hash, si cambió y las señales detectadas.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { detectarSenales, textoLimpio, type TipoPagina } from '../src/shared/senales.ts';

const [html, anteriorRuta, anio, tipo, salida] = process.argv.slice(2);
const TIPOS = ['inicio', 'info', 'entradas', 'vendedores', 'otra'];
if (!html || !anteriorRuta || !/^\d{4}$/.test(anio ?? '') || !TIPOS.includes(tipo ?? '') || !salida) {
  console.error('Uso: node scripts/senal-pagina.ts pagina.html anterior.txt|- 2027 inicio|info|entradas|vendedores|otra salida.txt');
  process.exit(1);
}
const actual = textoLimpio(readFileSync(html, 'utf8'));
const anterior = anteriorRuta === '-' ? null : readFileSync(anteriorRuta, 'utf8');
writeFileSync(salida, actual);
const hash = createHash('sha256').update(actual).digest('hex');
console.log(JSON.stringify({
  hash, lineas: actual.split('\n').length, vacia: actual.length < 200,
  cambio: anterior != null && anterior !== actual,
  senales: detectarSenales({ anterior, actual, anio: Number(anio), tipoPagina: tipo as TipoPagina }),
}, null, 1));
