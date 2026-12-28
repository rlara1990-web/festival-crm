import { describe, expect, it } from 'vitest';
import { aceptarPropuesta } from '../web/src/data/propuestas.ts';
import type { Api } from '../web/src/data/api.ts';
import type { Contacto, Edicion, Interaccion, Propuesta } from '../web/src/types.ts';
import { CONFIG_INICIAL } from '../src/scoring/default-config.ts';

/** API falsa en memoria; `fallarEn` simula un corte de conexión en una llamada concreta. */
function apiFalsa(fallarEn?: string) {
  const contactos: Contacto[] = [];
  const interacciones: Interaccion[] = [];
  const fuentes: string[] = [];
  const resueltas: string[] = [];
  let fallo = fallarEn;
  const quizasFalla = (nombre: string) => { if (fallo === nombre) { fallo = undefined; throw new Error('Failed to fetch'); } };
  const festival = { id: 'f1', nombre: 'X', pais: 'PT', ciudad: null, tipo: 'musica', generos: [], perfil_publico: [], notas_publico: null, web_url: null,
    formulario_contacto_url: null, instagram_url: null, newsletter_url: null, newsletter_suscrito: false, mes_contacto: null, idioma_correo: 'pt', fuera_de_alcance: false, campos_pendientes: [], notas: null, acampada: null, parecido_a: [], ajuste_puntuacion: null, ajuste_motivo: null, favorito: false };
  const edicion = { id: 'e1', festival_id: 'f1', anio: 2027 } as Edicion;
  const api = {
    festivales: async () => [festival], ediciones: async () => [edicion], vinculos: async () => [], config: async () => CONFIG_INICIAL,
    contactos: async () => contactos.map((c) => ({ ...c })),
    interacciones: async () => interacciones.map((i) => ({ ...i })),
    crearContacto: async (c: Contacto) => { contactos.push({ ...c, id: String(contactos.length) }); quizasFalla('crearContacto'); },
    crearInteraccion: async (i: Interaccion) => { interacciones.push({ ...i, id: 'i', creado_en: '' }); quizasFalla('crearInteraccion'); },
    existeFuente: async (f: { tabla: string; registro_id: string; campo: string | null; valor: string }) => fuentes.includes(JSON.stringify(f)),
    crearFuente: async (f: { tabla: string; registro_id: string; campo: string | null; valor: string }) => {
      fuentes.push(JSON.stringify({ tabla: f.tabla, registro_id: f.registro_id, campo: f.campo, valor: f.valor })); quizasFalla('crearFuente');
    },
    resolverPropuesta: async (id: string) => { resueltas.push(id); },
    actualizarFestival: async () => {}, actualizarEdicion: async () => {},
  } as unknown as Api;
  return { api, contactos, interacciones, fuentes, resueltas };
}

const base = { valor_actual: null, motivo: 'From website', fuente_url: 'https://x.pt', obtenido_en: '', estado: 'pendiente', resuelto_en: null } as const;
const pContacto: Propuesta = { ...base, id: 'p1', tipo: 'dato', tabla: 'contactos', registro_id: 'f1', campo: 'nuevo', valor_propuesto: { email: 'Food@X.pt' } };
const pEstado: Propuesta = { ...base, id: 'p2', tipo: 'cambio_estado', tabla: 'ediciones', registro_id: 'e1', campo: 'estado', valor_propuesto: { estado: 'en_conversacion', asunto: 'Reply: Hello' } };
const eds = [{ id: 'e1', festival_id: 'f1' } as Edicion];

describe('aceptarPropuesta se puede reintentar sin duplicar', () => {
  it('contacto: corte tras crear el contacto y reintento', async () => {
    const f = apiFalsa('crearFuente');
    await expect(aceptarPropuesta(f.api, pContacto, eds)).rejects.toThrow();
    await aceptarPropuesta(f.api, pContacto, eds);
    expect(f.contactos).toHaveLength(1);
    expect(f.contactos[0]!.email).toBe('food@x.pt');
    expect(f.fuentes).toHaveLength(1);
    expect(f.resueltas).toEqual(['p1']);
  });

  it('cambio de estado: corte tras crear la nota y reintento', async () => {
    const f = apiFalsa('crearInteraccion');
    await expect(aceptarPropuesta(f.api, pEstado, eds)).rejects.toThrow();
    await aceptarPropuesta(f.api, pEstado, eds);
    expect(f.interacciones).toHaveLength(1);
    expect(f.interacciones[0]!.estado_resultante).toBe('en_conversacion');
  });

  it('aceptar dos veces la misma propuesta no duplica', async () => {
    const f = apiFalsa();
    await aceptarPropuesta(f.api, pContacto, eds);
    await aceptarPropuesta(f.api, pContacto, eds);
    expect(f.contactos).toHaveLength(1);
    expect(f.fuentes).toHaveLength(1);
  });
});

import { aceptarFestivalNuevo } from '../web/src/data/propuestas.ts';
import type { Festival } from '../web/src/types.ts';

describe('aceptarFestivalNuevo', () => {
  function api2(fallarEn?: string) {
    const festivales: Festival[] = []; const ediciones: Edicion[] = []; const contactos: Contacto[] = []; const fuentes: string[] = [];
    let fallo = fallarEn;
    const api = {
      festivales: async () => festivales.map((f) => ({ ...f })),
      ediciones: async (fid?: string) => ediciones.filter((e) => !fid || e.festival_id === fid),
      contactos: async () => contactos, vinculos: async () => [], config: async () => CONFIG_INICIAL,
      crearFestival: async (f: Festival) => { const id = `f${festivales.length}`; festivales.push({ ...f, campos_pendientes: f.campos_pendientes ?? [], id }); return id; },
      crearEdicion: async (e: Edicion) => { ediciones.push({ ...e, id: `e${ediciones.length}` }); if (fallo === 'crearEdicion') { fallo = undefined; throw new Error('Failed to fetch'); } return 'e'; },
      crearContacto: async (c: Contacto) => { contactos.push({ ...c, id: 'c' }); },
      existeFuente: async (f: object) => fuentes.includes(JSON.stringify(f)),
      crearFuente: async (f: { tabla: string; registro_id: string; campo: string | null; valor: string }) => { fuentes.push(JSON.stringify({ tabla: f.tabla, registro_id: f.registro_id, campo: f.campo, valor: f.valor })); },
      resolverPropuesta: async () => {}, actualizarFestival: async () => {}, actualizarEdicion: async () => {},
    } as unknown as Api;
    return { api, festivales, ediciones, contactos, fuentes };
  }
  const p: Propuesta = { ...base, id: 'n1', tipo: 'festival_nuevo', tabla: null, registro_id: null, campo: null,
    valor_propuesto: { nombre: 'Web Summit', pais: 'PT', tipo: 'otro', ciudad: 'Lisboa', aforo_max: 70000, fecha_inicio: '2027-11-08', fecha_fin: '2027-11-11',
      contacto: { email: 'Partners@WebSummit.com' }, por_que: 'Large international audience.' } };

  it('crea festival, temporada 2027 por contactar, contacto y fuente', async () => {
    const f = api2();
    await aceptarFestivalNuevo(f.api, p);
    expect(f.festivales).toHaveLength(1);
    expect(f.festivales[0]).toMatchObject({ nombre: 'Web Summit', pais: 'PT', idioma_correo: 'pt' });
    expect(f.ediciones[0]).toMatchObject({ anio: 2027, estado: 'por_contactar', aforo_max: 70000 });
    expect(f.contactos[0]!.email).toBe('partners@websummit.com');
    expect(f.fuentes).toHaveLength(1);
  });

  it('reintento tras un corte no duplica', async () => {
    const f = api2('crearEdicion');
    await expect(aceptarFestivalNuevo(f.api, p)).rejects.toThrow();
    await aceptarFestivalNuevo(f.api, p);
    expect(f.festivales).toHaveLength(1);
    expect(f.ediciones).toHaveLength(1);
    expect(f.contactos).toHaveLength(1);
  });
});

describe('aceptarPropuesta mantiene aforo_min ≤ aforo_max', () => {
  function apiAforo(min: number, max: number) {
    const edicion = { id: 'e1', festival_id: 'f1', anio: 2027, aforo_min: min, aforo_max: max } as Edicion;
    const f = apiFalsa();
    const escritos: Partial<Edicion>[] = [];
    Object.assign(f.api, {
      ediciones: async () => [{ ...edicion }],
      actualizarEdicion: async (_id: string, c: Partial<Edicion>) => { escritos.push(c); Object.assign(edicion, c); },
    });
    return { api: f.api, escritos, edicion };
  }
  const pAforo = (campo: string, v: number): Propuesta => ({ ...base, id: campo, tipo: 'dato', tabla: 'ediciones', registro_id: 'e1', campo, valor_propuesto: v });

  it('bajar el máximo por debajo del mínimo baja también el mínimo', async () => {
    const f = apiAforo(100000, 100000);
    await aceptarPropuesta(f.api, pAforo('aforo_max', 40000), eds);
    expect(f.escritos[0]).toEqual({ aforo_max: 40000, aforo_min: 40000 });
    await aceptarPropuesta(f.api, pAforo('aforo_min', 30000), eds);
    expect([f.edicion.aforo_min, f.edicion.aforo_max]).toEqual([30000, 40000]);
  });

  it('subir el mínimo por encima del máximo sube también el máximo', async () => {
    const f = apiAforo(10000, 10000);
    await aceptarPropuesta(f.api, pAforo('aforo_min', 15000), eds);
    expect(f.escritos[0]).toEqual({ aforo_min: 15000, aforo_max: 15000 });
  });

  it('si el par sigue en orden solo cambia el campo propuesto', async () => {
    const f = apiAforo(5000, 20000);
    await aceptarPropuesta(f.api, pAforo('aforo_max', 15000), eds);
    expect(f.escritos[0]).toEqual({ aforo_max: 15000 });
  });
});
