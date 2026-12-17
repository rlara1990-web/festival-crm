-- Ajuste manual de la puntuación de ajuste (17/12/2026).
-- Motivo: la puntuación solo sale de los factores (género, público, aforo…) y a veces Rodrigo o Zac
-- saben algo que los factores no recogen (p. ej. O Sol da Caparica: cartel mainstream nacional en la
-- playa, parecido a RFM Somnii, puntuaba 60). El ajuste es una corrección sobre lo calculado, no una nota
-- fija, para que la puntuación siga cambiando cuando entren datos nuevos. Va en el festival porque es una
-- opinión sobre el festival y sigue valiendo en ediciones siguientes.
-- Lo ponen solo Rodrigo o Zac, con nota obligatoria; Claude nunca lo propone ni lo modifica.

alter table festivales
  add column ajuste_puntuacion smallint check (ajuste_puntuacion between -30 and 30),
  add column ajuste_motivo     text,
  add constraint ajuste_con_motivo check (coalesce(ajuste_puntuacion, 0) = 0 or nullif(trim(ajuste_motivo), '') is not null);

comment on column festivales.ajuste_puntuacion is 'Corrección manual de la puntuación (−30 a +30). Solo Rodrigo o Zac.';
comment on column festivales.ajuste_motivo is 'Por qué se ajusta la puntuación (obligatorio si hay ajuste).';

-- La puntuación de la edición pasa a ser la final (calculada + ajuste), para que la lista, los filtros,
-- "This week" y las tareas programadas usen la misma cifra. La calculada se guarda aparte.
alter table ediciones add column puntuacion_sin_ajuste smallint;
comment on column ediciones.puntuacion_sin_ajuste is 'Puntuación calculada con los factores, antes del ajuste manual del festival.';
update ediciones set puntuacion_sin_ajuste = puntuacion where puntuacion is not null;
