-- Favoritos (28/12/2026, petición de Rodrigo).
-- Motivo: marcar con una estrella los festivales en los que se quiere poner foco y filtrar la lista por ellos.
-- Va en el festival (no en la edición) para que siga marcado en las temporadas siguientes.
-- Lo marcan Rodrigo o Zac; Claude no lo cambia.

alter table festivales add column favorito boolean not null default false;
comment on column festivales.favorito is 'Marcado con estrella en la lista (Rodrigo o Zac).';
