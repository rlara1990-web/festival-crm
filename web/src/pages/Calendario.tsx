// Calendario de la temporada: meses con una barra por festival y avisos cuando dos se pisan.
import { useEffect, useMemo, useState } from 'react';
import type { Api } from '../data/api.ts';
import type { Edicion, Festival } from '../types.ts';
import {
  agenda, anioInicial, choquesDe, paresChoque, rangoTexto, resumenMes, semanasMes, type Choque, type Clase, type Evento, type SinFecha,
} from '../../../src/shared/calendario.ts';
import { ESTADOS, MESES, PAISES, label } from '../labels.ts';
import { hoy } from '../components/ui.tsx';
import { BotonFiltros, contarActivos } from './Lista.tsx';

const CLAVE_LOCAL = 'crm.calendario.v1';
const MINIMO_OTROS = 55;
const TEMPORADA = [5, 6, 7, 8, 9, 10];
const CLASES: Record<Clase, string> = { aceptado: 'Accepted', en_curso: 'In progress', favorito: 'Favourite, not contacted yet', otro: 'Other' };

interface Filtros { pais: string; otros: boolean; completo: boolean }
const FILTROS_INICIALES: Filtros = { pais: '', otros: false, completo: false };
function leerLocal(): Filtros {
  try { const s = localStorage.getItem(CLAVE_LOCAL); return { ...FILTROS_INICIALES, ...(s ? JSON.parse(s) : {}) }; } catch { return FILTROS_INICIALES; }
}

const plural = (n: number, s: string) => `${n} ${s}${n === 1 ? '' : 's'}`;
const nombre = (x: { f: { nombre: string; favorito: boolean } }) => `${x.f.favorito ? '★ ' : ''}${x.f.nombre}`;
const choqueTexto = (c: Choque) => `${c.con.f.nombre} (${rangoTexto(c)}, ${plural(c.dias, 'day')})`;

function detalle(ev: Evento, choques: Choque[]): string {
  return [
    `${ev.f.nombre} · ${rangoTexto(ev)}${ev.estimada ? ' (estimated)' : ''}`,
    [ev.f.ciudad, label(ESTADOS, ev.e.estado), ev.e.puntuacion != null && `score ${Math.round(ev.e.puntuacion)}`].filter(Boolean).join(' · '),
    ev.estimada && ev.e.fechas_texto,
    choques.length > 0 && `Overlaps with ${choques.map(choqueTexto).join(', ')}`,
  ].filter(Boolean).join('\n');
}

export function Calendario({ api }: { api: Api }) {
  const [datos, setDatos] = useState<{ fs: Festival[]; eds: Edicion[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [anio, setAnio] = useState<number | null>(null);
  const [filtros, setFiltros] = useState<Filtros>(leerLocal);
  const [verFiltros, setVerFiltros] = useState(false);

  useEffect(() => {
    Promise.all([api.festivales(), api.ediciones()])
      .then(([fs, eds]) => { setDatos({ fs, eds }); setAnio(anioInicial(eds, hoy())); })
      .catch((e: Error) => setError(e.message));
  }, [api]);
  useEffect(() => { try { localStorage.setItem(CLAVE_LOCAL, JSON.stringify(filtros)); } catch { /* sin almacenamiento */ } }, [filtros]);
  const set = <K extends keyof Filtros>(k: K, v: Filtros[K]) => setFiltros((p) => ({ ...p, [k]: v }));

  const v = useMemo(() => {
    if (!datos || anio == null) return null;
    const { eventos, sinFecha } = agenda(datos.fs, datos.eds, anio);
    const visible = (x: Evento | SinFecha) => (!filtros.pais || x.f.pais === filtros.pais) &&
      (x.clase !== 'otro' || (filtros.otros && (x.e.puntuacion ?? -1) >= MINIMO_OTROS));
    const vistos = eventos.filter(visible);
    // Un festival fuera de mayo–octubre no puede quedar escondido
    const enMes = (m: number) => vistos.some((x) => Number(x.inicio.slice(5, 7)) <= m && m <= Number(x.fin.slice(5, 7)));
    const meses = Object.keys(MESES).map(Number).filter((m) => filtros.completo || TEMPORADA.includes(m) || enMes(m));
    // Los avisos y el resumen usan siempre toda la agenda: un filtro no debe esconder un choque
    return { eventos, vistos, sinFecha: sinFecha.filter(visible), meses, pares: paresChoque(eventos),
      choques: new Map(vistos.map((x) => [x.f.id, choquesDe(x, eventos)])) };
  }, [datos, anio, filtros]);

  if (error) return <p className="error">{error}</p>;
  if (!v || !datos || anio == null) return <p className="tenue">Loading calendar…</p>;
  const anios = [...new Set(datos.eds.map((e) => e.anio))].sort();
  const sinMes = v.sinFecha.filter((x) => x.mes == null || !v.meses.includes(x.mes));

  return (
    <section className="calendario">
      <div className="titulo-fila">
        <h1>Calendar <span className="tenue">· season {anio}</span></h1>
        <div className="cal-leyenda">
          {(Object.keys(CLASES) as Clase[]).filter((c) => c !== 'otro' || filtros.otros).map((c) => <span key={c} className={`cal-barra cal-${c}`}>{CLASES[c]}</span>)}
          <span className="cal-barra cal-otro cal-estimada">Estimated dates</span>
        </div>
      </div>
      <div className={`filtros plegable sin-busqueda${verFiltros ? ' abiertos' : ''}`}>
        <select value={anio} aria-label="Season" onChange={(e) => setAnio(Number(e.target.value))}>
          {anios.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
        <select value={filtros.pais} aria-label="Country" onChange={(e) => set('pais', e.target.value)}>
          <option value="">All countries</option>
          {Object.entries(PAISES).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
        </select>
        <label className="check"><input type="checkbox" checked={filtros.otros} onChange={(e) => set('otros', e.target.checked)} />Show other festivals (score {MINIMO_OTROS}+)</label>
        <label className="check"><input type="checkbox" checked={filtros.completo} onChange={(e) => set('completo', e.target.checked)} />Full year</label>
        <BotonFiltros abiertos={verFiltros} activos={contarActivos(filtros, FILTROS_INICIALES)} cambiar={setVerFiltros} />
      </div>
      {v.pares.length > 0 && (
        <div className="cal-choques">
          <b>⚠ {plural(v.pares.length, 'overlap')}</b>
          <ul>{v.pares.map((c) => (
            <li key={`${c.ev.f.id}${c.con.f.id}`}>
              <a href={`#/festival/${c.ev.f.id}`}>{c.ev.f.nombre}</a> and <a href={`#/festival/${c.con.f.id}`}>{c.con.f.nombre}</a>: {rangoTexto(c)}, {plural(c.dias, 'day')}
              {(c.ev.estimada || c.con.estimada) && <span className="tenue"> (estimated dates)</span>}
            </li>
          ))}</ul>
        </div>
      )}
      <div className="cal-meses">
        {v.meses.map((m) => <Mes key={m} anio={anio} mes={m} eventos={v.vistos} todos={v.eventos} choques={v.choques} sinFecha={v.sinFecha.filter((x) => x.mes === m)} />)}
      </div>
      {sinMes.length > 0 && <SinDia titulo="No date yet" lista={sinMes} />}
    </section>
  );
}

function Mes({ anio, mes, eventos, todos, choques, sinFecha }: {
  anio: number; mes: number; eventos: Evento[]; todos: Evento[]; choques: Map<string, Choque[]>; sinFecha: SinFecha[];
}) {
  const r = resumenMes(anio, mes, todos);
  const semanas = semanasMes(anio, mes, eventos);
  const delMes = [...new Set(semanas.flatMap((s) => s.segmentos.map((x) => x.ev)))].sort((a, b) => a.inicio.localeCompare(b.inicio));
  const fecha = hoy();
  return (
    <section className="tarjeta cal-mes">
      <h2>{MESES[mes]}</h2>
      <p className="tenue cal-resumen" title="Committed = accepted. Possible = in progress or favourite. Free weekend = none of those on Saturday or Sunday.">
        {plural(r.comprometidos, 'day')} committed · {r.posibles} possible · {plural(r.findesLibres, 'free weekend')}
      </p>
      <div className="cal-rejilla">
        <div className="cal-semana cal-cab">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <span key={d}>{d}</span>)}</div>
        {semanas.map((s, i) => (
          <div key={i} className="cal-semana" style={{ gridTemplateRows: `18px repeat(${Math.max(1, s.carriles)}, minmax(22px, auto))` }}>
            {s.dias.map((d, j) => (
              <span key={j} className={`cal-dia${d ? '' : ' fuera'}${j > 4 ? ' finde' : ''}${d === fecha ? ' hoy' : ''}`} style={{ gridColumn: j + 1, gridRow: `1 / span ${Math.max(1, s.carriles) + 1}` }}>
                {d && Number(d.slice(8))}
              </span>
            ))}
            {s.segmentos.map(({ ev, desde, hasta, carril, viene, sigue }) => (
              <a key={ev.f.id} href={`#/festival/${ev.f.id}`} title={detalle(ev, choques.get(ev.f.id) ?? [])}
                className={`cal-barra cal-${ev.clase}${ev.estimada ? ' cal-estimada' : ''}${viene ? ' viene' : ''}${sigue ? ' sigue' : ''}`}
                style={{ gridColumn: `${desde + 1} / ${hasta + 2}`, gridRow: carril + 2 }}>
                {(choques.get(ev.f.id)?.length ?? 0) > 0 && '⚠ '}{nombre(ev)}
              </a>
            ))}
          </div>
        ))}
      </div>
      <ul className="lista-simple cal-lista">
        {delMes.map((ev) => {
          const c = choques.get(ev.f.id) ?? [];
          return (
            <li key={ev.f.id}>
              <a href={`#/festival/${ev.f.id}`} className={`cal-barra cal-${ev.clase}${ev.estimada ? ' cal-estimada' : ''}`}>{nombre(ev)}</a>
              <span className="tenue">{rangoTexto(ev)}{ev.estimada && ' (estimated)'}</span>
              {c.length > 0 && <span className="cal-aviso">⚠ {c.map(choqueTexto).join(', ')}</span>}
            </li>
          );
        })}
        {delMes.length === 0 && <li className="tenue">Nothing on the agenda</li>}
      </ul>
      {sinFecha.length > 0 && <SinDia titulo="Exact days unknown" lista={sinFecha} />}
    </section>
  );
}

function SinDia({ titulo, lista }: { titulo: string; lista: SinFecha[] }) {
  return (
    <div className="cal-sin-dia">
      <span className="tenue">{titulo}:</span>
      {lista.map((x) => <a key={x.f.id} href={`#/festival/${x.f.id}`} className={`cal-barra cal-${x.clase} cal-estimada`} title={x.e.fechas_texto ?? 'Dates unknown'}>{nombre(x)}</a>)}
    </div>
  );
}

/** Aviso en la ficha: con qué festivales aceptados, en curso o favoritos coincide esta temporada. */
export function AvisoChoques({ api, festivales, edicion }: { api: Api; festivales: Festival[]; edicion: Edicion }) {
  const [choques, setChoques] = useState<Choque[]>([]);
  useEffect(() => {
    let vigente = true;
    api.ediciones().then((eds) => {
      const { eventos } = agenda(festivales, eds, edicion.anio);
      const ev = eventos.find((x) => x.f.id === edicion.festival_id);
      if (vigente) setChoques(ev ? choquesDe(ev, eventos).map((c) => ({ ...c, con: { ...c.con, estimada: c.con.estimada || ev.estimada } })) : []);
    }).catch(() => { /* el aviso es secundario: la ficha sigue funcionando */ });
    return () => { vigente = false; };
  }, [api, festivales, edicion]);
  if (choques.length === 0) return null;
  return (
    <p className="cal-choques">⚠ Overlaps with {choques.map((c, i) => (
      <span key={c.con.f.id}>{i > 0 && ' · '}<a href={`#/festival/${c.con.f.id}`}>{c.con.f.nombre}</a> ({CLASES[c.con.clase].split(',')[0]!.toLowerCase()}): {rangoTexto(c)}, {plural(c.dias, 'day')}{c.con.estimada && ', estimated dates'}</span>
    ))}. <a href="#/calendario">Calendar</a></p>
  );
}
