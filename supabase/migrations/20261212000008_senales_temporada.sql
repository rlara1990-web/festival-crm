-- Señales de inicio de temporada (12/12/2026).
-- Motivo: muchos festivales no publican convocatoria y se les escribe por correo; en 2026 escribimos
-- demasiado pronto a la mayoría. Claude vigila cada lunes 2–3 páginas de cada festival (inicio, info,
-- entradas, vendedores) y, cuando aparece algo nuevo (fechas 2027, entradas a la venta, cartel,
-- página de vendedores), deja una señal. La pantalla "This week" avisa de que es buen momento para escribir.

-- Mes en que conviene escribir a cada festival (1–12), según la temporada anterior.
-- Lo propone Claude (propuesta con fuente) o lo ponen Rodrigo o Zac.
alter table festivales
  add column mes_contacto smallint check (mes_contacto between 1 and 12);
comment on column festivales.mes_contacto is 'Mes en que conviene escribir (según cuándo respondieron la temporada anterior).';

-- Páginas que vigila Claude: se eligen una vez por festival y se guarda la última foto del texto.
create table paginas_vigiladas (
  id           uuid primary key default gen_random_uuid(),
  festival_id  uuid not null references festivales (id) on delete cascade,
  url          text not null,
  tipo         text not null check (tipo in ('inicio', 'info', 'entradas', 'vendedores', 'otra')),
  texto        text,                -- texto limpio de la última revisión (para comparar)
  hash         text,                -- sha256 del texto
  revisado_en  timestamptz,
  cambiado_en  timestamptz,         -- última vez que el texto cambió
  error        text,                -- última revisión fallida (404, bloqueada por robots.txt…)
  creado_en    timestamptz not null default now(),
  unique (festival_id, url)
);

-- Señales detectadas (texto en inglés: se muestra en la web).
create table senales (
  id           uuid primary key default gen_random_uuid(),
  festival_id  uuid not null references festivales (id) on delete cascade,
  edicion_id   uuid references ediciones (id) on delete set null,
  tipo         text not null check (tipo in ('fechas', 'entradas', 'cartel', 'vendedores', 'newsletter', 'otro')),
  detalle      text not null,
  fuente_url   text,
  detectada_en timestamptz not null default now(),
  descartada   boolean not null default false
);
create index senales_festival_idx on senales (festival_id, detectada_en desc);

alter table paginas_vigiladas enable row level security;
alter table senales enable row level security;
create policy solo_equipo on paginas_vigiladas for all to authenticated using ((select public.es_equipo())) with check ((select public.es_equipo()));
create policy solo_equipo on senales for all to authenticated using ((select public.es_equipo())) with check ((select public.es_equipo()));
