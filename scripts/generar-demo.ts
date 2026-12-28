// Uso: npm run demo-data
// Genera web/src/data/demo-data.ts (no se sube al repositorio) con los datos de la importación,
// para probar la interfaz en local con ?demo sin conectarse a Supabase.
import { readFileSync, writeFileSync } from 'node:fs';
import { ARCHIVO_CSV, importar } from '../src/import/importar.ts';
import { CONFIG_INICIAL } from '../src/scoring/default-config.ts';

const r = importar(readFileSync(ARCHIVO_CSV, 'utf8'), CONFIG_INICIAL);
const ahora = '2026-11-24T12:00:00.000Z';
const nulos = (o: object, campos: string[]) => ({ ...Object.fromEntries(campos.map((c) => [c, null])), ...o });

const datos = {
  festivales: r.festivales.map((f) => ({ newsletter_suscrito: false, favorito: false, ...nulos(f, ['ciudad', 'instagram_url', 'newsletter_url', 'mes_contacto', 'ajuste_puntuacion', 'ajuste_motivo']) })),
  ediciones: r.ediciones.map((e) => ({
    ...nulos(e, ['conv_apertura', 'conv_cierre', 'conv_metodo', 'conv_url', 'exclusividad', 'coste_tipo', 'coste_notas',
      'prioridad_antiguos', 'acepta_food_trucks', 'conv_notas', 'conv_fuente_url', 'conv_revisado_en', 'proxima_accion',
      'proxima_accion_fecha', 'experiencia', 'comentario_experiencia', 'proximo_recontacto']),
    recontactos: 0,
  })),
  contactos: r.contactos.map((c) => nulos(c, ['nombre', 'rol', 'primer_contacto_en', 'baja_en', 'organizacion_id'])),
  interacciones: r.interacciones.map((i) => ({ ...i, organizacion_id: null, creado_en: ahora })),
  comentarios: r.comentarios.map((c) => ({ ...c, resuelto: false, creado_en: ahora })),
  config: CONFIG_INICIAL,
  organizaciones: [],
  vinculos: [],
  propuestas: [] as object[],
};

// Propuestas de ejemplo (solo demo) para probar la bandeja de revisión
const waking = r.festivales.find((f) => f.nombre === 'Waking Life')!;
const waking27 = r.ediciones.find((e) => e.festival_id === waking.id && e.anio === 2027)!;
const prop = (i: number, tabla: string, registro_id: string, campo: string, valor: unknown, actual: unknown, motivo: string) => ({
  id: `00000000-0000-4000-8000-00000000000${i}`, tipo: 'dato', tabla, registro_id, campo, valor_propuesto: valor,
  valor_actual: actual, motivo, fuente_url: 'https://example.org/demo-source', obtenido_en: ahora, estado: 'pendiente', resuelto_en: null,
});
datos.propuestas.push(
  prop(1, 'festivales', waking.id, 'acampada', true, null, 'Demo: the website mentions a camping area.'),
  prop(2, 'festivales', waking.id, 'ciudad', 'Crato', null, 'Demo: location shown on the website.'),
  prop(3, 'contactos', waking.id, 'nuevo', { email: 'food@example.org', rol: 'Food vendors' }, null, 'Demo: contact for food vendors.'),
  prop(4, 'ediciones', waking27.id, 'aforo_max', 12000, 10000, 'Demo: capacity announced for 2027.'),
);
// Festivales nuevos de ejemplo: los dos primeros del lote nuevos-01
const nuevos = JSON.parse(readFileSync('data/propuestas/nuevos-01.json', 'utf8')) as { fuente_url: string; por_que: string }[];
nuevos.slice(0, 2).forEach(({ fuente_url, ...v }, i) => datos.propuestas.push({
  id: `00000000-0000-4000-8000-00000000010${i}`, tipo: 'festival_nuevo', tabla: null, registro_id: null, campo: null, valor_propuesto: v,
  valor_actual: null, motivo: v.por_que, fuente_url, obtenido_en: ahora, estado: 'pendiente', resuelto_en: null,
}));
// Señal de inicio de temporada de ejemplo (solo demo)
const hoyDemo = new Date().toISOString().slice(0, 10);
const coala = r.festivales.find((f) => f.nombre.startsWith('Coala')) ?? waking;
(datos as Record<string, unknown>).senales = [{ id: '00000000-0000-4000-8000-000000000200', festival_id: coala.id, edicion_id: null, tipo: 'fechas',
  detalle: 'Dates announced: "4, 5 e 6 de setembro 2027"', fuente_url: 'https://example.org/demo-source', detectada_en: `${hoyDemo}T08:00:00Z`, descartada: false }];
writeFileSync('web/src/data/demo-data.ts', `// Generado por scripts/generar-demo.ts. No editar.\nexport const DATOS = ${JSON.stringify(datos)};\n`);
console.log(`Demo: ${datos.festivales.length} festivales`);
