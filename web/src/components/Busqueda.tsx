// Búsqueda global en la barra superior (Ctrl/Cmd+K). El índice se carga al abrirla
// y se refresca si tiene más de dos minutos.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Api } from '../data/api.ts';
import { buscar, type Documento, type TipoResultado } from '../../../src/shared/busqueda.ts';
import { PAISES, fechaTexto, label } from '../labels.ts';

const GRUPOS: Record<TipoResultado, string> = {
  festival: 'Festivals', organizacion: 'Organisations', contacto: 'Contacts', interaccion: 'Emails & interactions', comentario: 'Comments',
};
const VIGENCIA_MS = 2 * 60 * 1000;

async function cargarIndice(api: Api): Promise<Documento[]> {
  const [festivales, organizaciones, contactos, interacciones, comentarios] = await Promise.all([
    api.festivales(), api.organizaciones(), api.contactos(), api.interacciones(), api.comentarios(),
  ]);
  const nombreFest = new Map(festivales.map((f) => [f.id, f.nombre]));
  const nombreOrg = new Map(organizaciones.map((o) => [o.id, o.nombre]));
  const dueno = (festival_id: string | null, organizacion_id: string | null) =>
    festival_id ? { nombre: nombreFest.get(festival_id) ?? null, enlace: `#/festival/${festival_id}` }
      : organizacion_id ? { nombre: nombreOrg.get(organizacion_id) ?? null, enlace: `#/organizacion/${organizacion_id}` }
      : { nombre: null, enlace: '#/' };
  // Los comentarios apuntan a un registro de cualquier tabla: se resuelve el festival u organización cuando se puede
  const contactoPorId = new Map(contactos.map((c) => [c.id, c]));
  const docs: Documento[] = [
    ...festivales.map((f): Documento => ({
      tipo: 'festival', id: f.id, titulo: f.nombre, subtitulo: [f.ciudad, f.pais ? label(PAISES, f.pais) : null].filter(Boolean).join(', ') || null,
      enlace: `#/festival/${f.id}`, campos: [f.ciudad, f.notas, f.notas_publico, f.web_url, f.ajuste_motivo],
    })),
    ...organizaciones.map((o): Documento => ({
      tipo: 'organizacion', id: o.id, titulo: o.nombre, subtitulo: null, enlace: `#/organizacion/${o.id}`, campos: [o.notas, o.web_url],
    })),
    ...contactos.map((c): Documento => {
      const d = dueno(c.festival_id, c.organizacion_id);
      return {
        tipo: 'contacto', id: c.id, titulo: c.nombre || c.email || c.telefono || 'Contact',
        subtitulo: [c.rol, d.nombre].filter(Boolean).join(' · ') || null, enlace: d.enlace,
        campos: [c.email, c.telefono, c.rol],
      };
    }),
    ...interacciones.map((i): Documento => {
      const d = dueno(i.festival_id, i.organizacion_id);
      return {
        tipo: 'interaccion', id: i.id, titulo: i.asunto || d.nombre || 'Interaction',
        subtitulo: [i.asunto ? d.nombre : null, fechaTexto(i.fecha)].filter((x) => x && x !== '—').join(' · ') || null,
        enlace: d.enlace, campos: [i.cuerpo], fecha: i.fecha ?? i.creado_en,
      };
    }),
    ...comentarios.filter((c) => !c.resuelto).map((c): Documento => {
      let enlace = '#/';
      let nombre: string | null = null;
      if (c.tabla === 'festivales') ({ enlace, nombre } = dueno(c.registro_id, null));
      else if (c.tabla === 'organizaciones') ({ enlace, nombre } = dueno(null, c.registro_id));
      else if (c.tabla === 'contactos') { const k = contactoPorId.get(c.registro_id); if (k) ({ enlace, nombre } = dueno(k.festival_id, k.organizacion_id)); }
      return {
        tipo: 'comentario', id: c.id, titulo: c.texto.length > 90 ? `${c.texto.slice(0, 90)}…` : c.texto,
        subtitulo: [c.autor === 'claude' ? 'Claude' : 'Team', nombre].filter(Boolean).join(' · '), enlace, campos: [c.texto], fecha: c.creado_en,
      };
    }),
  ];
  return docs;
}

export function Busqueda({ api }: { api: Api }) {
  const [abierta, setAbierta] = useState(false);
  const [consulta, setConsulta] = useState('');
  const [indice, setIndice] = useState<{ docs: Documento[]; en: number } | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activo, setActivo] = useState(0);
  const entrada = useRef<HTMLInputElement>(null);
  const caja = useRef<HTMLDivElement>(null);

  const abrir = useCallback(() => {
    setAbierta(true);
    setTimeout(() => entrada.current?.focus(), 0);
    if ((!indice || Date.now() - indice.en > VIGENCIA_MS) && !cargando) {
      setCargando(true); setError(null);
      cargarIndice(api).then((docs) => setIndice({ docs, en: Date.now() }))
        .catch((e: Error) => setError(e.message)).finally(() => setCargando(false));
    }
  }, [api, indice, cargando]);

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); abrir(); }
      else if (e.key === 'Escape') setAbierta(false);
    };
    const fuera = (e: MouseEvent) => { if (caja.current && !caja.current.contains(e.target as Node)) setAbierta(false); };
    addEventListener('keydown', tecla); addEventListener('mousedown', fuera);
    return () => { removeEventListener('keydown', tecla); removeEventListener('mousedown', fuera); };
  }, [abrir]);

  const resultados = useMemo(() => (indice ? buscar(indice.docs, consulta) : []), [indice, consulta]);
  useEffect(() => setActivo(0), [consulta]);

  const ir = (enlace: string) => { location.hash = enlace; setAbierta(false); setConsulta(''); };
  const tactil = typeof matchMedia !== 'undefined' && matchMedia('(hover: none)').matches;
  const mac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

  return (
    <div className="busqueda" ref={caja}>
      <input ref={entrada} type="search" placeholder={tactil ? 'Search everything…' : `Search everything… (${mac ? '⌘' : 'Ctrl'}+K)`} value={consulta}
        onFocus={abrir} onChange={(e) => { setConsulta(e.target.value); setAbierta(true); }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setActivo((a) => Math.min(a + 1, resultados.length - 1)); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setActivo((a) => Math.max(a - 1, 0)); }
          else if (e.key === 'Enter' && resultados[activo]) ir(resultados[activo]!.doc.enlace);
        }} />
      {abierta && consulta.trim().length >= 2 && (
        <div className="busqueda-panel">
          {error && <p className="error">{error}</p>}
          {cargando && !indice && <p className="tenue">Loading…</p>}
          {indice && resultados.length === 0 && <p className="tenue">No results for “{consulta}”.</p>}
          {resultados.map((r, i) => (
            <div key={`${r.doc.tipo}-${r.doc.id}`}>
              {(i === 0 || resultados[i - 1]!.doc.tipo !== r.doc.tipo) && <div className="busqueda-grupo">{GRUPOS[r.doc.tipo]}</div>}
              <a href={r.doc.enlace} className={`busqueda-item${i === activo ? ' activo' : ''}`}
                onMouseEnter={() => setActivo(i)} onClick={(e) => { e.preventDefault(); ir(r.doc.enlace); }}>
                <span className="busqueda-titulo">{r.doc.titulo}</span>
                {r.doc.subtitulo && <span className="tenue"> · {r.doc.subtitulo}</span>}
                {r.extracto && <div className="busqueda-extracto">{r.extracto}</div>}
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
