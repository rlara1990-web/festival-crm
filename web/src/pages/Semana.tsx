// Inicio: lo que hay que hacer esta semana (plazos, recontactos, respuestas, postulaciones, próximas acciones).
import { useEffect, useState } from 'react';
import type { Api } from '../data/api.ts';
import { tareasSemana, type Tarea, type TipoTarea, type Urgencia } from '../../../src/shared/semana.ts';
import { fechaTexto } from '../labels.ts';
import { hoy } from '../components/ui.tsx';

const GRUPOS: { u: Urgencia; titulo: string; vacio?: string }[] = [
  { u: 'vencida', titulo: 'Overdue' },
  { u: 'semana', titulo: 'This week', vacio: 'Nothing due this week.' },
  { u: 'proximas', titulo: 'Next two weeks' },
  { u: 'curso', titulo: 'Applications in progress' },
];
const ICONO: Record<TipoTarea, string> = {
  plazo: 'Deadline', apertura: 'Applications', recontacto: 'Follow-up', respuesta: 'Reply', accion: 'Next action',
  experiencia: 'Experience', postulacion: 'Application', espera: 'Waiting', temporada: 'Season start',
};

interface Datos { tareas: Tarea[]; review: number; pedidos: number }

export function Semana({ api }: { api: Api }) {
  const [d, setD] = useState<Datos | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const [festivales, ediciones, postulaciones, propuestas, pedidos, senales] = await Promise.all([
        api.festivales(), api.ediciones(), api.postulaciones(), api.propuestas('pendiente'), api.solicitudesPendientes(), api.senales(),
      ]);
      const respuestas = propuestas.filter((p) => p.tipo === 'cambio_estado' && p.registro_id).map((p) => p.registro_id!);
      const tareas = tareasSemana({ hoy: hoy(), festivales, ediciones, postulaciones, respuestas, senales });
      setD({ tareas, review: propuestas.length, pedidos: pedidos.length });
    })().catch((e: Error) => setError(e.message));
  }, [api]);

  if (error) return <p className="error">{error}</p>;
  if (!d) return <p className="tenue">Loading…</p>;

  return (
    <section className="semana">
      <div className="titulo-fila"><h1>This week</h1><span className="tenue">{fechaTexto(hoy())}</span></div>
      <div className="resumen-semana">
        <a className="tarjeta cifra" href="#/propuestas"><b>{d.review}</b><span>to review</span></a>
        <div className="tarjeta cifra"><b>{d.pedidos}</b><span>requests waiting for Claude</span></div>
        <div className="tarjeta cifra"><b>{d.tareas.filter((t) => t.urgencia === 'vencida').length}</b><span>overdue</span></div>
      </div>
      {GRUPOS.map((g) => {
        const lista = d.tareas.filter((t) => t.urgencia === g.u);
        if (lista.length === 0 && !g.vacio) return null;
        return (
          <section key={g.u} className={`tarjeta seccion grupo-${g.u}`}>
            <div className="seccion-cab"><h2>{g.titulo} <span className="tenue">· {lista.length}</span></h2></div>
            {lista.length === 0 ? <p className="tenue">{g.vacio}</p> : (
              <ul className="tareas">
                {lista.map((t, i) => (
                  <li key={`${t.festival_id}-${t.tipo}-${i}`}>
                    <span className={`etiqueta tarea-${t.tipo}`}>{ICONO[t.tipo]}</span>
                    <a href={`#/festival/${t.festival_id}`}><b>{t.festival}</b></a>
                    <span>{t.texto}</span>
                    {t.fecha && <span className="tenue">{fechaTexto(t.fecha)}</span>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
      <p className="tenue">Deadlines appear here 14 days ahead. "Season start" means Claude saw new dates, tickets, line-up or vendor info on their website (or it is the month they usually answer): a good moment to write. Claude also mentions these in its scheduled checks.</p>
    </section>
  );
}
