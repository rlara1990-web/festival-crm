import { describe, expect, it } from 'vitest';
import { detectarSenales, esCorreoGenerico, textoLimpio } from '../src/shared/senales.ts';

describe('textoLimpio', () => {
  it('quita scripts, estilos y etiquetas, decodifica entidades y no repite líneas', () => {
    const html = `<html><head><style>.a{}</style><script>var x = "2027";</script></head><body>
      <h1>Festival &amp; Friends</h1><p>Lisboa&nbsp;&#8211; 2027</p><p>Festival &amp; Friends</p><!-- oculto --><div>ok</div></body></html>`;
    expect(textoLimpio(html)).toBe('Festival & Friends\nLisboa – 2027');
  });
});

describe('detectarSenales', () => {
  const base = 'Welcome\nTickets\nSee you next year\n© 2026 Festival';
  const s = (actual: string, anterior: string | null = base, tipoPagina: 'inicio' | 'vendedores' = 'inicio') =>
    detectarSenales({ anterior, actual, anio: 2027, tipoPagina });

  it('fechas, entradas y cartel nuevos', () => {
    const r = s(`${base}\n16 – 19 July 2027\nEarly bird tickets on sale now\nFirst names announced: Moderat`);
    expect(r.map((x) => x.tipo)).toEqual(['fechas', 'entradas', 'cartel']);
    expect(r[0].detalle).toBe('Dates announced: "16 – 19 July 2027"');
  });

  it('en portugués y español', () => {
    expect(s(`${base}\nDe 2 a 5 de julho de 2027`).map((x) => x.tipo)).toEqual(['fechas']);
    expect(s(`${base}\nBilhetes já à venda`).map((x) => x.tipo)).toEqual(['entradas']);
    expect(s(`${base}\nAbonos a la venta para 2027`).map((x) => x.tipo)).toEqual(['entradas']);
    expect(s(`${base}\nPrimeros nombres del cartel`).map((x) => x.tipo)).toEqual(['cartel']);
    expect(s(`${base}\nCandidaturas para restauração abertas`).map((x) => x.tipo)).toEqual(['vendedores']);
  });

  it('lo que ya estaba, el copyright del año nuevo y el menú de entradas no cuentan', () => {
    expect(s(base)).toEqual([]);
    expect(s(`${base}\n© 2027 Festival. All rights reserved`)).toEqual([]);
    expect(s(`${base}\nTickets info`)).toEqual([]);
  });

  it('primera revisión: solo las líneas con el año objetivo', () => {
    expect(s('Line-up 2026\nTickets', null)).toEqual([]);
    expect(s('Line-up 2026\n10-12 June 2027', null).map((x) => x.tipo)).toEqual(['fechas']);
  });

  it('cualquier cambio en la página de vendedores', () => {
    expect(s('Apply here\nDeadline: 31 January', 'Apply here', 'vendedores')).toEqual([
      { tipo: 'vendedores', detalle: 'The vendor page changed: "Deadline: 31 January"' },
    ]);
  });
});

describe('esCorreoGenerico', () => {
  it('reconoce info@ y geral@ pero no personas ni áreas de comida', () => {
    expect(esCorreoGenerico('info@festival.pt')).toBe(true);
    expect(esCorreoGenerico('Geral@festival.pt')).toBe(true);
    expect(esCorreoGenerico('food@festival.pt')).toBe(false);
    expect(esCorreoGenerico('ana.silva@festival.pt')).toBe(false);
    expect(esCorreoGenerico(null)).toBe(false);
  });
});
