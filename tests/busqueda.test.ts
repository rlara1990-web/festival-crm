import { describe, expect, it } from 'vitest';
import { buscar, extracto, normalizar, type Documento } from '../src/shared/busqueda.ts';

const doc = (x: Partial<Documento> & Pick<Documento, 'tipo' | 'id' | 'titulo'>): Documento =>
  ({ subtitulo: null, enlace: '#/', campos: [], ...x });

const indice: Documento[] = [
  doc({ tipo: 'festival', id: 'f1', titulo: 'Paredes de Coura', campos: ['Paredes de Coura', 'Rock, Indie'] }),
  doc({ tipo: 'festival', id: 'f2', titulo: 'Festival Músicas do Mundo', campos: ['Sines'] }),
  doc({ tipo: 'interaccion', id: 'i1', titulo: 'Food vendors 2027', subtitulo: 'Paredes de Coura', fecha: '2026-12-01',
    campos: ['Olá, as inscrições para food trucks abrem em maio. Cumprimentos, SPOT'] }),
  doc({ tipo: 'interaccion', id: 'i2', titulo: 'Re: proposal', fecha: '2026-12-10', campos: ['Food trucks are welcome'] }),
  doc({ tipo: 'contacto', id: 'c1', titulo: 'Hélène Martins', campos: ['helene@example.com'] }),
];

describe('búsqueda global', () => {
  it('normaliza acentos y mayúsculas', () => {
    expect(normalizar('Músicas ÉLÈVE')).toBe('musicas eleve');
    expect(buscar(indice, 'musicas').map((r) => r.doc.id)).toEqual(['f2']);
    expect(buscar(indice, 'HELENE').map((r) => r.doc.id)).toEqual(['c1']);
  });
  it('exige todas las palabras en el mismo registro', () => {
    expect(buscar(indice, 'food trucks maio').map((r) => r.doc.id)).toEqual(['i1']);
    expect(buscar(indice, 'paredes trucks').map((r) => r.doc.id)).toEqual([]);
  });
  it('agrupa por tipo, festivales primero, y ordena por fecha dentro del grupo', () => {
    const r = buscar(indice, 'food');
    expect(r.map((x) => x.doc.id)).toEqual(['i1', 'i2']);
    expect(buscar(indice, 'trucks').map((x) => x.doc.id)).toEqual(['i2', 'i1']);
  });
  it('devuelve un extracto cuando la coincidencia no está en el título', () => {
    const [r] = buscar(indice, 'maio');
    expect(r!.extracto).toContain('abrem em maio');
    expect(buscar(indice, 'paredes')[0]!.extracto).toBeNull();
  });
  it('ignora consultas demasiado cortas', () => {
    expect(buscar(indice, 'a')).toEqual([]);
    expect(buscar(indice, '   ')).toEqual([]);
  });
  it('recorta el extracto con puntos suspensivos', () => {
    const e = extracto('x'.repeat(200) + ' clave ' + 'y'.repeat(200), ['clave'], 60)!;
    expect(e.startsWith('…') && e.endsWith('…')).toBe(true);
    expect(e).toContain('clave');
  });
});
