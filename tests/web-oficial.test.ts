import { describe, expect, it } from 'vitest';
import { pareceWebOficial } from '../src/shared/propuestas.ts';

describe('pareceWebOficial', () => {
  it('reconoce el dominio propio del festival', () => {
    expect(pareceWebOficial('Coala Festival', 'https://coalafestival.pt/pt')).toBe(true);
    expect(pareceWebOficial('Out Jazz', 'https://www.outjazz.pt/')).toBe(true);
    expect(pareceWebOficial('Mercado Medieval de Óbidos', 'https://mercadomedievalobidos.pt/')).toBe(true);
    expect(pareceWebOficial('Guimarães Jazz', 'https://www.guimaraesjazz.pt/')).toBe(true);
  });
  it('no confunde prensa, guías ni webs de entradas', () => {
    expect(pareceWebOficial('Coala Festival', 'https://www.timeout.com/lisbon/coala')).toBe(false);
    expect(pareceWebOficial('Rock in Rio', 'https://www.rtp.pt/noticias/rock-in-rio')).toBe(false);
    expect(pareceWebOficial('Festival MED', 'https://www.visitportugal.com/pt-pt/node/156028')).toBe(false);
    expect(pareceWebOficial('Festival MED', 'no es una url')).toBe(false);
  });
});
