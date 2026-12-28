import { useEffect, useMemo, useState } from 'react';
import type { Api } from '../data/api.ts';
import type { Contacto, Edicion, Festival, Organizacion, Vinculo } from '../types.ts';
import {
  ESTADOS, EXPERIENCIAS, GENEROS, PAISES, PENDIENTES, PUBLICOS, TIPOS, aforoTexto, fechaTexto, label, siNo,
} from '../labels.ts';
import { generarXlsx, type Celda, type Columna as ColumnaXlsx } from '../../../src/shared/xlsx.ts';

interface Fila {
  f: Festival;
  e: Edicion | undefined; // edición objetivo (año más reciente)
  experiencia: string | null; // la más reciente
  email: string | null; // contacto principal
  orgs: Organizacion[]; // organizaciones vinculadas
}

type Columna = 'favorito' | 'nombre' | 'pais' | 'ciudad' | 'estado' | 'puntuacion' | 'generos' | 'acampada' | 'duracion' | 'aforo' | 'proxima' | 'experiencia' | 'pendientes';

/** En el móvil solo se ven las columnas sin `secundaria`. */
const COLUMNAS: { k: Columna; t: string; secundaria?: boolean }[] = [
  { k: 'favorito', t: '★' }, { k: 'nombre', t: 'Festival' }, { k: 'pais', t: 'Country', secundaria: true }, { k: 'ciudad', t: 'City', secundaria: true }, { k: 'estado', t: 'Status' },
  { k: 'puntuacion', t: 'Fit score' }, { k: 'generos', t: 'Genres', secundaria: true }, { k: 'acampada', t: 'Camping', secundaria: true },
  { k: 'duracion', t: 'Days', secundaria: true }, { k: 'aforo', t: 'Capacity', secundaria: true }, { k: 'proxima', t: 'Next action' },
  { k: 'experiencia', t: 'Our experience', secundaria: true }, { k: 'pendientes', t: 'Missing', secundaria: true },
];

interface Filtros {
  texto: string; pais: string; estado: string; genero: string; publico: string; tipo: string;
  acampada: string; experiencia: string; minimo: string; sinNoFoodTrucks: boolean; fuera: boolean; org: string;
  favoritos: boolean;
}

const FILTROS_INICIALES: Filtros = {
  texto: '', pais: '', estado: '', genero: '', publico: '', tipo: '', acampada: '', experiencia: '', minimo: '',
  sinNoFoodTrucks: false, fuera: false, org: '', favoritos: false,
};

const CLAVE_LOCAL = 'crm.lista.v1';
function leerLocal(): { filtros: Filtros; orden: Columna; asc: boolean } | null {
  try { const s = localStorage.getItem(CLAVE_LOCAL); return s ? JSON.parse(s) : null; } catch { return null; }
}
function guardarLocal(v: unknown) {
  try { localStorage.setItem(CLAVE_LOCAL, JSON.stringify(v)); } catch { /* sin almacenamiento */ }
}

function valorOrden(r: Fila, c: Columna): string | number {
  switch (c) {
    case 'favorito': return r.f.favorito ? 0 : 1;
    case 'nombre': return r.f.nombre.toLowerCase();
    case 'pais': return label(PAISES, r.f.pais);
    case 'ciudad': return (r.f.ciudad ?? '\uffff').toLowerCase();
    case 'estado': return r.e ? Object.keys(ESTADOS).indexOf(r.e.estado) : 99;
    case 'puntuacion': return r.e?.puntuacion ?? -1;
    case 'generos': return r.f.generos.map((g) => label(GENEROS, g)).join(', ');
    case 'acampada': return r.f.acampada == null ? 1 : r.f.acampada ? 0 : 2;
    case 'duracion': return r.e?.duracion_dias ?? -1;
    case 'aforo': return r.e?.aforo_max ?? r.e?.aforo_min ?? -1;
    case 'proxima': return r.e?.proxima_accion_fecha ?? (r.e?.proxima_accion ? '9998' : '9999');
    case 'experiencia': return r.experiencia ? Object.keys(EXPERIENCIAS).indexOf(r.experiencia) : 99;
    case 'pendientes': return r.f.campos_pendientes.length;
  }
}

export function Lista({ api }: { api: Api }) {
  const guardado = leerLocal();
  const [filas, setFilas] = useState<Fila[] | null>(null);
  const [organizaciones, setOrganizaciones] = useState<Organizacion[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [filtros, setFiltros] = useState<Filtros>({ ...FILTROS_INICIALES, ...guardado?.filtros });
  const [orden, setOrden] = useState<Columna>(guardado?.orden ?? 'puntuacion');
  const [asc, setAsc] = useState<boolean>(guardado?.asc ?? false);
  const [verFiltros, setVerFiltros] = useState(false);

  useEffect(() => {
    Promise.all([api.festivales(), api.ediciones(), api.contactos(), api.organizaciones(), api.vinculos()])
      .then(([fs, eds, cs, orgs, vs]) => { setOrganizaciones(orgs); setFilas(fs.map((f) => armarFila(f, eds, cs, orgs, vs))); })
      .catch((e: Error) => setError(e.message));
  }, [api]);

  useEffect(() => guardarLocal({ filtros, orden, asc }), [filtros, orden, asc]);

  const visibles = useMemo(() => {
    if (!filas) return [];
    const t = filtros.texto.trim().toLowerCase();
    const min = filtros.minimo === '' ? null : Number(filtros.minimo);
    const r = filas.filter(({ f, e, experiencia, email, orgs }) =>
      (filtros.fuera || !f.fuera_de_alcance) &&
      (!filtros.favoritos || f.favorito) &&
      (!t || f.nombre.toLowerCase().includes(t) || (f.ciudad ?? '').toLowerCase().includes(t) || (email ?? '').includes(t)) &&
      (!filtros.pais || f.pais === filtros.pais) &&
      (!filtros.estado || e?.estado === filtros.estado) &&
      (!filtros.genero || f.generos.includes(filtros.genero)) &&
      (!filtros.publico || f.perfil_publico.includes(filtros.publico)) &&
      (!filtros.tipo || f.tipo === filtros.tipo) &&
      (!filtros.acampada || siNo(f.acampada) === filtros.acampada) &&
      (!filtros.experiencia || experiencia === filtros.experiencia) &&
      (min == null || (e?.puntuacion ?? -1) >= min) &&
      (!filtros.org || orgs.some((o) => o.id === filtros.org)) &&
      (!filtros.sinNoFoodTrucks || e?.acepta_food_trucks !== false));
    return r.sort((a, b) => {
      const x = valorOrden(a, orden), y = valorOrden(b, orden);
      const c = x < y ? -1 : x > y ? 1 : a.f.nombre.localeCompare(b.f.nombre);
      return asc ? c : -c;
    });
  }, [filas, filtros, orden, asc]);

  const set = <K extends keyof Filtros>(k: K, v: Filtros[K]) => setFiltros((p) => ({ ...p, [k]: v }));
  async function alternarFavorito(id: string, valor: boolean) {
    const cambiar = (v: boolean) => setFilas((p) => p && p.map((r) => (r.f.id === id ? { ...r, f: { ...r.f, favorito: v } } : r)));
    cambiar(valor);
    try { await api.actualizarFestival(id, { favorito: valor }); } catch (e) { cambiar(!valor); setError((e as Error).message); }
  }
  const clicOrden = (c: Columna) => { if (c === orden) setAsc(!asc); else { setOrden(c); setAsc(c === 'favorito' || c === 'nombre' || c === 'pais' || c === 'ciudad' || c === 'proxima'); } };
  const anio = filas?.[0]?.e?.anio;

  if (error) return <p className="error">{error}</p>;
  if (!filas) return <p className="tenue">Loading festivals…</p>;

  return (
    <section>
      <div className="titulo-fila">
        <h1>Festivals {anio ? <span className="tenue">· season {Math.max(...filas.map((r) => r.e?.anio ?? 0))}</span> : null}</h1>
        <span className="tenue">{visibles.length} of {filas.length}
          <button className="btn-sec exportar" disabled={visibles.length === 0} onClick={() => exportarExcel(visibles)}
            title="Download the rows shown (current filters and sort) as an Excel file">Export to Excel</button></span>
      </div>

      <div className={`filtros plegable${verFiltros ? ' abiertos' : ''}`}>
        <input placeholder="Search name, city or email…" value={filtros.texto} onChange={(e) => set('texto', e.target.value)} />
        <Selector valor={filtros.pais} cambiar={(v) => set('pais', v)} vacio="All countries" opciones={PAISES} />
        <Selector valor={filtros.estado} cambiar={(v) => set('estado', v)} vacio="All statuses" opciones={ESTADOS} />
        <Selector valor={filtros.genero} cambiar={(v) => set('genero', v)} vacio="All genres" opciones={GENEROS} />
        <Selector valor={filtros.publico} cambiar={(v) => set('publico', v)} vacio="All audiences" opciones={PUBLICOS} />
        <Selector valor={filtros.tipo} cambiar={(v) => set('tipo', v)} vacio="All event types" opciones={TIPOS} />
        <Selector valor={filtros.acampada} cambiar={(v) => set('acampada', v)} vacio="Camping: any" opciones={{ Yes: 'Camping: yes', No: 'Camping: no', Unknown: 'Camping: unknown' }} />
        <Selector valor={filtros.experiencia} cambiar={(v) => set('experiencia', v)} vacio="Any experience" opciones={EXPERIENCIAS} />
        {organizaciones.length > 0 && <Selector valor={filtros.org} cambiar={(v) => set('org', v)} vacio="Any organisation" opciones={Object.fromEntries(organizaciones.map((o) => [o.id, o.nombre]))} />}
        <input className="corto" type="number" min={0} max={100} placeholder="Min score" value={filtros.minimo} onChange={(e) => set('minimo', e.target.value)} />
        <label className="check"><input type="checkbox" checked={filtros.favoritos} onChange={(e) => set('favoritos', e.target.checked)} />★ Favourites only</label>
        <label className="check"><input type="checkbox" checked={filtros.sinNoFoodTrucks} onChange={(e) => set('sinNoFoodTrucks', e.target.checked)} />Hide “no food trucks”</label>
        <label className="check"><input type="checkbox" checked={filtros.fuera} onChange={(e) => set('fuera', e.target.checked)} />Show out of scope</label>
        <button className="btn-sec" onClick={() => setFiltros(FILTROS_INICIALES)}>Clear</button>
        <BotonFiltros abiertos={verFiltros} activos={contarActivos(filtros, FILTROS_INICIALES, ['texto'])} cambiar={setVerFiltros} />
      </div>

      <div className="tabla-scroll">
        <table className="tabla">
          <thead>
            <tr>{COLUMNAS.map(({ k, t, secundaria }) => (
              <th key={k} onClick={() => clicOrden(k)} className={[orden === k ? 'activa' : '', secundaria ? 'col-sec' : ''].join(' ').trim() || undefined}>
                {t}{orden === k ? (asc ? ' ▲' : ' ▼') : ''}
              </th>
            ))}</tr>
          </thead>
          <tbody>
            {visibles.map(({ f, e, experiencia, orgs }) => (
              <tr key={f.id} onClick={() => { location.hash = `#/festival/${f.id}`; }}>
                <td className="estrella-celda"><Estrella activa={f.favorito} cambiar={(v) => alternarFavorito(f.id, v)} /></td>
                <td><a href={`#/festival/${f.id}`}>{f.nombre}</a>{f.fuera_de_alcance && <span className="etiqueta gris">Out of scope</span>}
                  {orgs.length > 0 && <div className="tenue via">via {orgs.map((o) => o.nombre).join(', ')}</div>}</td>
                <td className="col-sec">{label(PAISES, f.pais)}</td>
                <td className="col-sec">{f.ciudad ?? <span className="tenue">—</span>}</td>
                <td>{e ? <span className={`estado estado-${e.estado}`}>{label(ESTADOS, e.estado)}</span> : '—'}</td>
                <td><Puntuacion e={e} f={f} /></td>
                <td className="generos col-sec">{f.generos.map((g) => label(GENEROS, g)).join(', ') || '—'}</td>
                <td className="col-sec">{siNo(f.acampada)}</td>
                <td className="col-sec">{e?.duracion_dias ?? '—'}</td>
                <td className="col-sec">{e ? aforoTexto(e.aforo_min, e.aforo_max) : '—'}</td>
                <td className="proxima">{e?.proxima_accion ? <>{e.proxima_accion_fecha && <b>{fechaTexto(e.proxima_accion_fecha)} </b>}{e.proxima_accion}</> : '—'}</td>
                <td className="col-sec">{experiencia ? <span className={`exp exp-${experiencia}`}>{label(EXPERIENCIAS, experiencia).split(' (')[0]}</span> : '—'}</td>
                <td className="col-sec" title={f.campos_pendientes.map((p) => label(PENDIENTES, p)).join(', ')}>{f.campos_pendientes.length || '✓'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {visibles.length === 0 && <p className="tenue vacio">No festivals match these filters.</p>}
      </div>
    </section>
  );
}

const COLUMNAS_XLSX: ColumnaXlsx[] = [
  { titulo: 'Favourite', ancho: 9 }, { titulo: 'Festival', ancho: 30 }, { titulo: 'Country', ancho: 10 }, { titulo: 'City', ancho: 16 },
  { titulo: 'Season', ancho: 8 }, { titulo: 'Status', ancho: 20 }, { titulo: 'Fit score', ancho: 9 },
  { titulo: 'Score coverage %', ancho: 10 }, { titulo: 'Genres', ancho: 28 }, { titulo: 'Camping', ancho: 9 },
  { titulo: 'Days', ancho: 6 }, { titulo: 'Capacity', ancho: 12 }, { titulo: 'Next action date', ancho: 12, fecha: true },
  { titulo: 'Next action', ancho: 40 }, { titulo: 'Our experience', ancho: 14 }, { titulo: 'Via organisation', ancho: 20 },
  { titulo: 'Main contact email', ancho: 28 }, { titulo: 'Website', ancho: 30 }, { titulo: 'Out of scope', ancho: 8 },
  { titulo: 'Missing fields', ancho: 30 },
];

function filasExcel(filas: Fila[]): Celda[][] {
  return filas.map(({ f, e, experiencia, email, orgs }) => [
    f.favorito ? 'Yes' : null, f.nombre, label(PAISES, f.pais), f.ciudad, e?.anio, e ? label(ESTADOS, e.estado) : null,
    e?.puntuacion, e?.puntuacion == null ? null : e.puntuacion_cobertura,
    f.generos.map((g) => label(GENEROS, g)).join(', '), siNo(f.acampada), e?.duracion_dias,
    e && (e.aforo_min != null || e.aforo_max != null) ? aforoTexto(e.aforo_min, e.aforo_max) : null,
    e?.proxima_accion_fecha, e?.proxima_accion,
    experiencia ? label(EXPERIENCIAS, experiencia).split(' (')[0] : null,
    orgs.map((o) => o.nombre).join(', '), email, f.web_url, f.fuera_de_alcance ? 'Yes' : null,
    f.campos_pendientes.map((p) => label(PENDIENTES, p)).join(', '),
  ]);
}

function exportarExcel(filas: Fila[]) {
  const bytes = generarXlsx('Festivals', COLUMNAS_XLSX, filasExcel(filas));
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `festivals-${new Date().toISOString().slice(0, 10)}.xlsx`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function armarFila(f: Festival, eds: Edicion[], cs: Contacto[], orgs: Organizacion[], vs: Vinculo[]): Fila {
  const propias = eds.filter((e) => e.festival_id === f.id).sort((a, b) => a.anio - b.anio);
  const principal = cs.find((c) => c.festival_id === f.id && c.principal && !c.baja_en);
  return {
    f,
    e: propias[propias.length - 1],
    experiencia: [...propias].reverse().find((e) => e.experiencia)?.experiencia ?? null,
    email: principal?.email ?? null,
    orgs: orgs.filter((o) => vs.some((v) => v.festival_id === f.id && v.organizacion_id === o.id)),
  };
}

export function Puntuacion({ e, f }: { e: Edicion | undefined; f?: Festival }) {
  if (!e || e.puntuacion == null) return <span className="tenue" title="Not enough data to score">—</span>;
  const nivel = e.puntuacion >= 70 ? 'alta' : e.puntuacion >= 55 ? 'media' : 'baja';
  const ajustada = e.puntuacion_sin_ajuste != null && e.puntuacion_sin_ajuste !== e.puntuacion;
  const titulo = `Based on ${e.puntuacion_cobertura ?? 0}% real data; missing factors count as neutral`
    + (ajustada ? `\nManually adjusted: calculated ${e.puntuacion_sin_ajuste} → ${e.puntuacion}${f?.ajuste_motivo ? `\n${f.ajuste_motivo}` : ''}` : '');
  return (
    <span className={`punt punt-${nivel}`} title={titulo}>
      {e.puntuacion}{ajustada && <span className="punt-ajuste">✎</span>}<small>{e.puntuacion_cobertura ?? 0}%</small>
    </span>
  );
}

/** Estrella de favorito; no abre la ficha al hacer clic. */
export function Estrella({ activa, cambiar }: { activa: boolean; cambiar: (v: boolean) => void }) {
  return (
    <button type="button" className={`estrella${activa ? ' activa' : ''}`} aria-pressed={activa}
      title={activa ? 'Remove from favourites' : 'Add to favourites'}
      onClick={(ev) => { ev.stopPropagation(); ev.preventDefault(); cambiar(!activa); }}>
      {activa ? '★' : '☆'}
    </button>
  );
}

/** Cuántos filtros difieren de los iniciales (sin contar los de `ignorar`). */
export function contarActivos<T extends object>(f: T, iniciales: T, ignorar: (keyof T)[] = []): number {
  return (Object.keys(iniciales) as (keyof T)[]).filter((k) => !ignorar.includes(k) && f[k] !== iniciales[k]).length;
}

/** Botón que en el móvil muestra u oculta los filtros (en escritorio no se ve). */
export function BotonFiltros({ abiertos, activos, cambiar }: { abiertos: boolean; activos: number; cambiar: (v: boolean) => void }) {
  return (
    <button type="button" className="btn-sec btn-filtros" aria-expanded={abiertos} onClick={() => cambiar(!abiertos)}>
      {abiertos ? 'Hide filters' : 'Filters'}{activos > 0 && <span className="contador">{activos}</span>}
    </button>
  );
}

function Selector({ valor, cambiar, vacio, opciones }: {
  valor: string; cambiar: (v: string) => void; vacio: string; opciones: Record<string, string>;
}) {
  return (
    <select value={valor} onChange={(e) => cambiar(e.target.value)}>
      <option value="">{vacio}</option>
      {Object.entries(opciones).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
    </select>
  );
}
