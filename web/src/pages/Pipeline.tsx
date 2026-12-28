// Tablero del pipeline: una columna por estado y una tarjeta por festival (temporada objetivo).
// Arrastrar una tarjeta a otra columna cambia el estado igual que "Change status" en la ficha:
// crea una nota interna con el estado resultante y la base actualiza la edición.
import { useEffect, useMemo, useState } from 'react';
import type { Api } from '../data/api.ts';
import type { Edicion, Estado, Festival } from '../types.ts';
import { ESTADOS, PAISES, fechaTexto, label } from '../labels.ts';
import { BotonFiltros, Estrella, Puntuacion, contarActivos } from './Lista.tsx';

interface Tarjeta { f: Festival; e: Edicion }

const CERRADOS: Estado[] = ['sin_respuesta', 'descartado'];
const CLAVE_LOCAL = 'crm.pipeline.v1';

interface Filtros { pais: string; favoritos: boolean; minimo: string; cerrados: boolean }
const FILTROS_INICIALES: Filtros = { pais: '', favoritos: false, minimo: '', cerrados: false };

function leerLocal(): Filtros {
  try { const s = localStorage.getItem(CLAVE_LOCAL); return { ...FILTROS_INICIALES, ...(s ? JSON.parse(s) : {}) }; } catch { return FILTROS_INICIALES; }
}

export function Pipeline({ api }: { api: Api }) {
  const [tarjetas, setTarjetas] = useState<Tarjeta[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [filtros, setFiltros] = useState<Filtros>(leerLocal);
  const [arrastrando, setArrastrando] = useState<string | null>(null);
  const [sobre, setSobre] = useState<Estado | null>(null);
  const [verFiltros, setVerFiltros] = useState(false);

  useEffect(() => {
    Promise.all([api.festivales(), api.ediciones()]).then(([fs, eds]) => {
      const objetivo = new Map<string, Edicion>();
      for (const e of eds) { const o = objetivo.get(e.festival_id); if (!o || e.anio > o.anio) objetivo.set(e.festival_id, e); }
      setTarjetas(fs.filter((f) => objetivo.has(f.id)).map((f) => ({ f, e: objetivo.get(f.id)! })));
    }).catch((e: Error) => setError(e.message));
  }, [api]);
  useEffect(() => { try { localStorage.setItem(CLAVE_LOCAL, JSON.stringify(filtros)); } catch { /* sin almacenamiento */ } }, [filtros]);

  const set = <K extends keyof Filtros>(k: K, v: Filtros[K]) => setFiltros((p) => ({ ...p, [k]: v }));
  const estados = (Object.keys(ESTADOS) as Estado[]).filter((s) => filtros.cerrados || !CERRADOS.includes(s));

  const columnas = useMemo(() => {
    const min = filtros.minimo === '' ? null : Number(filtros.minimo);
    const visibles = (tarjetas ?? []).filter(({ f, e }) => !f.fuera_de_alcance &&
      (!filtros.pais || f.pais === filtros.pais) && (!filtros.favoritos || f.favorito) &&
      (min == null || (e.puntuacion ?? -1) >= min));
    const m = new Map<Estado, Tarjeta[]>(estados.map((s) => [s, []]));
    for (const t of visibles) m.get(t.e.estado)?.push(t);
    for (const l of m.values()) l.sort((a, b) => Number(b.f.favorito) - Number(a.f.favorito) || (b.e.puntuacion ?? -1) - (a.e.puntuacion ?? -1) || a.f.nombre.localeCompare(b.f.nombre));
    return m;
  }, [tarjetas, filtros, estados]);

  async function mover(edicionId: string, destino: Estado) {
    const t = tarjetas?.find((x) => x.e.id === edicionId);
    if (!t || t.e.estado === destino) return;
    const origen = t.e.estado;
    const cambiar = (s: Estado) => setTarjetas((p) => p && p.map((x) => (x.e.id === edicionId ? { ...x, e: { ...x.e, estado: s } } : x)));
    cambiar(destino);
    try {
      await api.crearInteraccion({
        festival_id: t.f.id, organizacion_id: null, edicion_id: t.e.id, contacto_id: null, tipo: 'nota_interna',
        fecha: new Date().toISOString().slice(0, 10), asunto: `Status: ${label(ESTADOS, origen)} → ${label(ESTADOS, destino)}`,
        cuerpo: 'Moved on the pipeline board.', estado_resultante: destino, origen: 'manual',
      });
      setAviso(`${t.f.nombre}: ${label(ESTADOS, destino)}`);
      setTimeout(() => setAviso(null), 2500);
    } catch (e) {
      cambiar(origen);
      setError((e as Error).message);
    }
  }

  async function alternarFavorito(id: string, v: boolean) {
    const cambiar = (x: boolean) => setTarjetas((p) => p && p.map((t) => (t.f.id === id ? { ...t, f: { ...t.f, favorito: x } } : t)));
    cambiar(v);
    try { await api.actualizarFestival(id, { favorito: v }); } catch (e) { cambiar(!v); setError((e as Error).message); }
  }

  if (!tarjetas) return error ? <p className="error">{error}</p> : <p className="tenue">Loading pipeline…</p>;
  const anio = Math.max(...tarjetas.map((t) => t.e.anio));
  const total = [...columnas.values()].reduce((s, l) => s + l.length, 0);

  return (
    <section className="pipeline">
      <div className="titulo-fila">
        <h1>Pipeline <span className="tenue">· season {anio}</span></h1>
        <span className="tenue">{total} festivals</span>
      </div>
      <div className={`filtros plegable sin-busqueda${verFiltros ? ' abiertos' : ''}`}>
        <select value={filtros.pais} onChange={(e) => set('pais', e.target.value)}>
          <option value="">All countries</option>
          {Object.entries(PAISES).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
        </select>
        <input className="corto" type="number" min={0} max={100} placeholder="Min score" value={filtros.minimo} onChange={(e) => set('minimo', e.target.value)} />
        <label className="check"><input type="checkbox" checked={filtros.favoritos} onChange={(e) => set('favoritos', e.target.checked)} />★ Favourites only</label>
        <label className="check"><input type="checkbox" checked={filtros.cerrados} onChange={(e) => set('cerrados', e.target.checked)} />Show “No reply” and “Discarded”</label>
        <button className="btn-sec" onClick={() => setFiltros(FILTROS_INICIALES)}>Clear</button>
        <BotonFiltros abiertos={verFiltros} activos={contarActivos(filtros, FILTROS_INICIALES)} cambiar={setVerFiltros} />
      </div>
      {aviso && <p className="ok">{aviso}</p>}
      {error && <p className="error">{error}</p>}
      <div className="tablero">
        {estados.map((s) => {
          const lista = columnas.get(s) ?? [];
          return (
            <div key={s} className={`columna${sobre === s ? ' sobre' : ''}`}
              onDragOver={(ev) => { if (arrastrando) { ev.preventDefault(); setSobre(s); } }}
              onDragLeave={() => setSobre((x) => (x === s ? null : x))}
              onDrop={(ev) => { ev.preventDefault(); setSobre(null); setArrastrando(null); const id = ev.dataTransfer.getData('text/plain'); if (id) void mover(id, s); }}>
              <div className="columna-cab"><span className={`estado estado-${s}`}>{label(ESTADOS, s)}</span><span className="tenue">{lista.length}</span></div>
              {lista.map(({ f, e }) => (
                <article key={e.id} className={`tarjeta-kb${arrastrando === e.id ? ' arrastrando' : ''}`} draggable
                  onDragStart={(ev) => { ev.dataTransfer.setData('text/plain', e.id); ev.dataTransfer.effectAllowed = 'move'; setArrastrando(e.id); }}
                  onDragEnd={() => { setArrastrando(null); setSobre(null); }}>
                  <div className="tarjeta-kb-cab">
                    <Estrella activa={f.favorito} cambiar={(v) => alternarFavorito(f.id, v)} />
                    <a href={`#/festival/${f.id}`} className="tarjeta-kb-nombre">{f.nombre}</a>
                    <Puntuacion e={e} f={f} />
                  </div>
                  <div className="tenue tarjeta-kb-sub">{[f.ciudad, label(PAISES, f.pais)].filter((x) => x && x !== '—').join(', ')}</div>
                  {e.proxima_accion && <div className="tarjeta-kb-accion">{e.proxima_accion_fecha && <b>{fechaTexto(e.proxima_accion_fecha)} </b>}{e.proxima_accion}</div>}
                  <select className="tarjeta-kb-mover" value="" aria-label="Move to" onChange={(ev) => { if (ev.target.value) void mover(e.id, ev.target.value as Estado); }}>
                    <option value="">Move to…</option>
                    {(Object.keys(ESTADOS) as Estado[]).filter((x) => x !== s).map((x) => <option key={x} value={x}>{label(ESTADOS, x)}</option>)}
                  </select>
                </article>
              ))}
            </div>
          );
        })}
      </div>
    </section>
  );
}
