// Señales de inicio de temporada de un festival (cambios en su web o newsletter que detecta Claude los lunes).
import { useCallback, useEffect, useState } from 'react';
import type { Api } from '../data/api.ts';
import type { Senal } from '../types.ts';
import { TIPOS_SENAL, fechaTexto, label } from '../labels.ts';
import { Enlace, Seccion } from './ui.tsx';

export function SeccionSenales({ api, festivalId }: { api: Api; festivalId: string }) {
  const [lista, setLista] = useState<Senal[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const cargar = useCallback(async () => setLista(await api.senales(festivalId)), [api, festivalId]);
  useEffect(() => { cargar().catch((e: Error) => setError(e.message)); }, [cargar]);

  if (!lista || (lista.length === 0 && !error)) return null;
  return (
    <Seccion titulo="Season signals">
      {error && <p className="error">{error}</p>}
      <p className="tenue">Changes Claude found on their website or newsletter that suggest the next season is getting started.</p>
      <ul className="senales">
        {lista.map((s) => (
          <li key={s.id}>
            <span className="etiqueta">{label(TIPOS_SENAL, s.tipo)}</span> {s.detalle}
            <div className="tenue">{fechaTexto(s.detectada_en.slice(0, 10))}{s.fuente_url && <> · <Enlace url={s.fuente_url} /></>}
              {' · '}<button className="btn-sec btn-chico" onClick={() => { api.descartarSenal(s.id).then(cargar).catch((e: Error) => setError(e.message)); }}>Dismiss</button>
            </div>
          </li>
        ))}
      </ul>
    </Seccion>
  );
}
