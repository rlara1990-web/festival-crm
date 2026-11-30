import { describe, expect, it } from 'vitest';
import { tareasSemana, type EdicionS } from '../src/shared/semana.ts';

const ed = (x: Partial<EdicionS>): EdicionS => ({ id: 'e', festival_id: 'f', anio: 2027, estado: 'por_contactar', recontactos: 0, proximo_recontacto: null,
  proxima_accion: null, proxima_accion_fecha: null, conv_apertura: null, conv_cierre: null, fecha_fin: null, experiencia: null, ...x });
const fest = [{ id: 'f', nombre: 'Waking Life', fuera_de_alcance: false }, { id: 'g', nombre: 'Hellfest', fuera_de_alcance: true }];
const hoy = '2027-01-20';

describe('tareasSemana', () => {
  it('plazo de postulación cercano con progreso', () => {
    const t = tareasSemana({ hoy, festivales: fest, ediciones: [ed({})], respuestas: [],
      postulaciones: [{ id: 'p', edicion_id: 'e', festival_id: 'f', estado: 'preparando', fecha_limite: '2027-01-31', respuestas: [{ estado: 'revisada' }, { estado: 'borrador' }] }] });
    expect(t).toHaveLength(1);
    expect(t[0]).toMatchObject({ tipo: 'plazo', urgencia: 'proximas', texto: 'Application deadline in 11 days · 1 of 2 answers reviewed' });
  });

  it('no avisa del plazo si ya se envió, ni de festivales fuera de alcance', () => {
    expect(tareasSemana({ hoy, festivales: fest, respuestas: [], ediciones: [ed({ conv_cierre: '2027-01-25', estado: 'convocatoria_enviada' }), ed({ id: 'x', festival_id: 'g', conv_cierre: '2027-01-25' })], postulaciones: [] })).toHaveLength(0);
  });

  it('convocatoria cerrando sin postulación, apertura y recontacto pendiente', () => {
    const t = tareasSemana({ hoy, festivales: fest, respuestas: [], postulaciones: [],
      ediciones: [ed({ conv_cierre: '2027-01-22', conv_apertura: '2027-01-10', estado: 'recontacto_1', recontactos: 0, proxima_accion: 'Send follow-up 1', proxima_accion_fecha: '2027-01-19' })] });
    expect(t.map((x) => x.tipo).sort()).toEqual(['plazo', 'recontacto']); // abrió hace 10 días: ya lo cubre el plazo
    expect(t.find((x) => x.tipo === 'plazo')!.texto).toMatch(/in 2 days · application not started/);
  });

  it('convocatoria que abre pronto', () => {
    const t = tareasSemana({ hoy, festivales: fest, respuestas: [], postulaciones: [], ediciones: [ed({ conv_apertura: '2027-01-25' })] });
    expect(t[0]).toMatchObject({ tipo: 'apertura', texto: 'Applications open in 5 days' });
  });

  it('respuesta por confirmar, próxima acción vencida y experiencia sin valorar', () => {
    const t = tareasSemana({ hoy, festivales: fest, postulaciones: [], respuestas: ['e'],
      ediciones: [ed({ estado: 'en_conversacion', proxima_accion: 'Call them', proxima_accion_fecha: '2027-01-15' }),
        ed({ id: 'old', anio: 2026, estado: 'aceptado', fecha_fin: '2026-06-21' })] });
    expect(t[0]).toMatchObject({ tipo: 'accion', urgencia: 'vencida', texto: 'Call them' });
    expect(t.map((x) => x.tipo)).toContain('respuesta');
    expect(t.map((x) => x.tipo)).toContain('experiencia');
  });

  it('postulación sin plazo cercano va a "en curso"', () => {
    const t = tareasSemana({ hoy: '2026-12-01', festivales: fest, ediciones: [ed({})], respuestas: [],
      postulaciones: [{ id: 'p', edicion_id: 'e', festival_id: 'f', estado: 'preparando', fecha_limite: '2027-01-31', respuestas: [] }] });
    expect(t[0]).toMatchObject({ tipo: 'postulacion', urgencia: 'curso' });
  });
});
