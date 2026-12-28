import { describe, expect, it } from 'vitest';
import { permitido } from '../src/shared/robots.ts';

const A = 'festival-calendar-check';
describe('robots.txt', () => {
  it('sin reglas o con Disallow vacío, todo permitido', () => {
    expect(permitido('', 'https://x.pt/info', A)).toBe(true);
    expect(permitido('User-agent: *\nDisallow:', 'https://x.pt/info', A)).toBe(true);
  });
  it('respeta Disallow para todos', () => {
    const r = 'User-agent: *\nDisallow: /wp-admin/\nDisallow: /privado';
    expect(permitido(r, 'https://x.pt/wp-admin/x', A)).toBe(false);
    expect(permitido(r, 'https://x.pt/privado/info', A)).toBe(false);
    expect(permitido(r, 'https://x.pt/info', A)).toBe(true);
  });
  it('Disallow: / bloquea todo salvo Allow más largo', () => {
    const r = 'User-agent: *\nDisallow: /\nAllow: /info';
    expect(permitido(r, 'https://x.pt/', A)).toBe(false);
    expect(permitido(r, 'https://x.pt/info/faq', A)).toBe(true);
  });
  it('comodines * y $', () => {
    const r = 'User-agent: *\nDisallow: /*.pdf$\nDisallow: /*?lang=';
    expect(permitido(r, 'https://x.pt/a/b.pdf', A)).toBe(false);
    expect(permitido(r, 'https://x.pt/a/b.pdf?x=1', A)).toBe(true);
    expect(permitido(r, 'https://x.pt/tickets?lang=pt', A)).toBe(false);
  });
  it('el grupo propio tiene prioridad sobre *', () => {
    const r = 'User-agent: *\nDisallow: /\n\nUser-agent: festival-calendar-check\nAllow: /';
    expect(permitido(r, 'https://x.pt/info', A)).toBe(true);
    const r2 = 'User-agent: *\nAllow: /\n\nUser-agent: Festival-Calendar-Check\nDisallow: /';
    expect(permitido(r2, 'https://x.pt/info', A)).toBe(false);
  });
  it('varios agentes comparten grupo; los bots de IA no nos afectan', () => {
    const r = 'User-agent: GPTBot\nUser-agent: CCBot\nDisallow: /\n\nUser-agent: *\nDisallow: /admin';
    expect(permitido(r, 'https://x.pt/info', A)).toBe(true);
    expect(permitido(r, 'https://x.pt/admin', A)).toBe(false);
  });
});
