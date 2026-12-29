import { describe, expect, it } from 'vitest';
import { agenda, anioInicial, choquesDe, clasificar, fechasDe, paresChoque, rangoTexto, resumenMes, semanasMes, type EdicionC, type FestivalC } from '../src/shared/calendario.ts';

const fe = (id: string, x: Partial<FestivalC> = {}): FestivalC => ({ id, nombre: id, pais: 'PT', ciudad: null, favorito: true, fuera_de_alcance: false, ...x });
const ed = (festival_id: string, x: Partial<EdicionC> = {}): EdicionC => ({ id: `${festival_id}-${x.anio ?? 2027}`, festival_id, anio: 2027, estado: 'por_contactar',
  puntuacion: 70, fecha_inicio: null, fecha_fin: null, fechas_texto: null, duracion_dias: null, ...x });
const fechas = (f: string, inicio: string, fin: string, x: Partial<EdicionC> = {}) => ed(f, { fecha_inicio: inicio, fecha_fin: fin, ...x });

describe('clasificar', () => {
  it('el estado manda sobre la estrella y lo rechazado no ocupa agenda', () => {
    expect(clasificar('aceptado', false)).toBe('aceptado');
    expect(clasificar('convocatoria_enviada', true)).toBe('en_curso');
    expect(clasificar('por_contactar', true)).toBe('favorito');
    expect(clasificar('sin_respuesta', false)).toBe('otro');
    expect(clasificar('rechazado', true)).toBeNull();
    expect(clasificar('descartado', true)).toBeNull();
  });
});

describe('fechasDe', () => {
  it('fecha exacta, y sin fin usa la duración', () => {
    expect(fechasDe(fechas('a', '2027-07-18', '2027-07-25'))).toEqual({ inicio: '2027-07-18', fin: '2027-07-25', estimada: false });
    expect(fechasDe(ed('a', { fecha_inicio: '2027-07-30', duracion_dias: 4 }))!.fin).toBe('2027-08-02');
  });
  it('estima con la edición anterior en el mismo día de la semana', () => {
    expect(fechasDe(ed('a', { fechas_texto: 'TBC (2026: 03/07–05/07)' }), fechas('a', '2026-07-03', '2026-07-05', { anio: 2026 })))
      .toEqual({ inicio: '2027-07-02', fin: '2027-07-04', estimada: true });
  });
  it('un rango de 2027 en el texto gana a la edición anterior', () => {
    const previa = fechas('a', '2026-06-21', '2026-07-08', { anio: 2026 });
    expect(fechasDe(ed('a', { fechas_texto: '28 Jun – 7 Jul 2027 (to confirm)' }), previa)).toEqual({ inicio: '2027-06-28', fin: '2027-07-07', estimada: true });
    expect(fechasDe(ed('a', { fechas_texto: '21–24 May 2027 (to confirm)' }))).toMatchObject({ inicio: '2027-05-21', fin: '2027-05-24' });
  });
  it('lee los días de 2026 del texto si no hay edición anterior', () => {
    expect(fechasDe(ed('a', { fechas_texto: 'Early September 2027 (to confirm; 2026: 3–5 Sep)' }))).toEqual({ inicio: '2027-09-02', fin: '2027-09-04', estimada: true });
  });
  it('sin días concretos no inventa nada', () => {
    expect(fechasDe(ed('a', { fechas_texto: 'July 2027 (concert nights; Jack Johnson on 15 July)' }))).toBeNull();
    expect(fechasDe(ed('a'))).toBeNull();
  });
});

describe('agenda', () => {
  it('separa los que no tienen día y quita los que no tienen edición, rechazados o fuera de alcance', () => {
    const r = agenda([fe('a'), fe('b'), fe('c'), fe('d'), fe('e'), fe('g')], [
      fechas('a', '2027-07-01', '2027-07-03'), ed('b', { fechas_texto: 'Sundays from May to September' }),
      ed('c', { fechas_texto: 'No edition in 2027 (biennial)' }), fechas('d', '2027-07-01', '2027-07-03', { estado: 'rechazado' }),
      ed('e', { fechas_texto: 'dates may move' }),
    ], 2027);
    expect(r.eventos.map((x) => x.f.id)).toEqual(['a']);
    expect(r.sinFecha.map((x) => [x.f.id, x.mes])).toEqual([['b', 5], ['e', null]]);
    expect(agenda([fe('a', { fuera_de_alcance: true })], [fechas('a', '2027-07-01', '2027-07-03')], 2027).eventos).toHaveLength(0);
  });
});

describe('choques', () => {
  const { eventos } = agenda([fe('fmm'), fe('boom'), fe('paredes'), fe('himdub'), fe('otro', { favorito: false })], [
    fechas('fmm', '2027-07-16', '2027-07-24'), fechas('boom', '2027-07-18', '2027-07-25', { estado: 'convocatoria_enviada' }),
    fechas('paredes', '2027-08-18', '2027-08-21'), fechas('himdub', '2027-08-22', '2027-08-29'), fechas('otro', '2027-07-15', '2027-07-18'),
  ], 2027);
  it('avisa solo si comparten algún día; días seguidos no son choque', () => {
    const p = paresChoque(eventos);
    expect(p).toHaveLength(1);
    expect(p[0]).toMatchObject({ inicio: '2027-07-18', fin: '2027-07-24', dias: 7 });
  });
  it('un festival cualquiera choca con los relevantes, pero no al revés', () => {
    const de = (id: string) => choquesDe(eventos.find((e) => e.f.id === id)!, eventos).map((c) => c.con.f.id);
    expect(de('otro').sort()).toEqual(['boom', 'fmm']);
    expect(de('fmm')).toEqual(['boom']);
  });
  it('compartir solo el último día es un choque de 1 día', () => {
    const r = agenda([fe('a'), fe('b')], [fechas('a', '2027-06-10', '2027-06-13'), fechas('b', '2027-06-13', '2027-06-15')], 2027).eventos;
    expect(paresChoque(r)[0]!.dias).toBe(1);
  });
});

describe('mes', () => {
  const { eventos } = agenda([fe('a'), fe('b')], [fechas('a', '2027-07-30', '2027-08-02', { estado: 'aceptado' }), fechas('b', '2027-08-01', '2027-08-08')], 2027);
  it('semanas de lunes a domingo, barras cortadas por mes y en carriles distintos', () => {
    const s = semanasMes(2027, 8, eventos); // 1 de agosto de 2027 = domingo
    expect(s).toHaveLength(6);
    expect(s[0]!.dias.filter(Boolean)).toEqual(['2027-08-01']);
    expect(s[0]!.segmentos.map((x) => [x.ev.f.id, x.desde, x.hasta, x.carril, x.viene, x.sigue])).toEqual([['a', 6, 6, 0, true, true], ['b', 6, 6, 1, false, true]]);
    expect(s[1]!.carriles).toBe(2);
  });
  it('resumen: no cuenta dos veces un día y el fin de semana va con su sábado', () => {
    expect(resumenMes(2027, 8, eventos)).toEqual({ comprometidos: 2, posibles: 6, findesLibres: 3 });
    expect(resumenMes(2027, 7, eventos)).toEqual({ comprometidos: 2, posibles: 0, findesLibres: 4 });
  });
});

it('anioInicial y rangoTexto', () => {
  const eds = [fechas('a', '2026-07-01', '2026-07-03', { anio: 2026 }), fechas('a', '2027-07-01', '2027-07-03'), ed('a', { anio: 2028 })];
  expect(anioInicial(eds, '2026-12-29')).toBe(2027);
  expect(anioInicial(eds, '2027-12-29')).toBe(2028);
  expect(rangoTexto({ inicio: '2027-07-18', fin: '2027-07-24' })).toBe('18–24 Jul');
  expect(rangoTexto({ inicio: '2027-07-30', fin: '2027-08-02' })).toBe('30 Jul – 2 Aug');
});
