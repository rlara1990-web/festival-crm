import { describe, expect, it } from 'vitest';
import { estadoTrasEditar, progreso } from '../src/shared/postulaciones.ts';

describe('postulaciones', () => {
  it('progreso cuenta revisadas, borradores y vacías', () => {
    const r = progreso([
      { pregunta: 'a', respuesta: 'x', estado: 'revisada' }, { pregunta: 'b', respuesta: 'y', estado: 'borrador' },
      { pregunta: 'c', respuesta: null, estado: 'vacia' },
    ]);
    expect(r).toMatchObject({ total: 3, revisadas: 1, borrador: 1, vacias: 1, lista: false });
    expect(progreso([{ pregunta: 'a', respuesta: 'x', estado: 'revisada' }]).lista).toBe(true);
  });

  it('editar una respuesta revisada la devuelve a borrador; vaciarla la deja vacía', () => {
    expect(estadoTrasEditar('nuevo texto', 'revisada')).toBe('borrador');
    expect(estadoTrasEditar('texto', 'vacia')).toBe('borrador');
    expect(estadoTrasEditar('  ', 'borrador')).toBe('vacia');
  });

});
