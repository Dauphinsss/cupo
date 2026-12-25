-- Lo que quedó de verdad en la base, comparado con lo que mandó cada alumno.
-- El alumno i responde la pregunta k (en el orden del examen) con la opción (i + k) % 4.
\set ON_ERROR_STOP on
\pset tuples_only on
\pset format unaligned
with s as (select * from simulacros where titulo = 'Prueba de carga'),
u as (select id, substr(usuario, 7)::int - 1 as i from usuarios where usuario like 'carga-%'),
t as (select x.*, u.i from intentos x join s on s.id = x.simulacro_id join u on u.id = x.alumno_id),
orden as (select sp.pregunta_id, sp.orden as k, p.correcta from simulacro_preguntas sp join s on s.id = sp.simulacro_id join preguntas p on p.id = sp.pregunta_id),
esperadas as (select t.id as intento_id, o.pregunta_id, (t.i + o.k) % 4 as opcion, o.correcta from t join orden o on o.k < :respuestas)
select json_build_object(
  'alumnos', (select count(*) from u),
  'intentos', (select count(*) from t),
  'alumnosConMasDeUno', (select count(*) from (select alumno_id from t group by 1 having count(*) > 1) d),
  'entregados', (select count(*) from t where entregado is not null),
  'respuestasEsperadas', (select count(*) from u) * :respuestas,
  'respuestasGuardadas', (select count(*) from respuestas r join t on t.id = r.intento_id where r.opcion is not null),
  'respuestasDistintas', (select count(*) from esperadas e left join respuestas r using (intento_id, pregunta_id) where r.opcion is distinct from e.opcion),
  'puntajesMalCalculados', (select count(*) from t join (select intento_id, count(*) filter (where opcion = correcta) as bien from esperadas group by 1) e on e.intento_id = t.id where t.correctas is distinct from e.bien),
  'segundosEntrePrimeroYUltimo', (select round(extract(epoch from max(inicio) - min(inicio))::numeric, 2) from t));
