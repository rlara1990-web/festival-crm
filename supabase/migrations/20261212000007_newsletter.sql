-- Newsletter de cada festival (12/12/2026).
-- Motivo: muchos festivales no publican formulario de vendedores; la newsletter anuncia fechas, entradas
-- y cartel, que son la señal de que la temporada siguiente está en marcha y conviene escribir.
-- Claude propone el enlace (propuesta con fuente); Rodrigo o Zac se suscriben con info@mocheverde.com
-- y marcan la casilla. Con la casilla marcada, la revisión de Outlook sabe qué remitentes esperar.

alter table festivales
  add column newsletter_url      text,
  add column newsletter_suscrito boolean not null default false;

comment on column festivales.newsletter_url is 'Página de suscripción a la newsletter del festival.';
comment on column festivales.newsletter_suscrito is 'info@mocheverde.com está suscrito (lo marcan Rodrigo o Zac).';
