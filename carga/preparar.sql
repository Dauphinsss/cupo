-- Crea N alumnos con la sesión ya abierta y un simulacro que abre en unos segundos.
-- Entrar con usuario y clave queda fuera de la medición: en la vida real los alumnos entran antes de la hora.
\set ON_ERROR_STOP on
\pset tuples_only on
\pset format unaligned
begin;
create temp table fichas_carga as
  select uuidv7() as id, i.id as instituto_id, 'carga-' || lpad(n::text, 5, '0') as usuario, n,
         encode(sha256(convert_to(gen_random_uuid()::text || gen_random_uuid()::text, 'utf8')), 'hex') as token
  from institutos i, generate_series(1, :alumnos) n where i.slug = 'jacaranda';
insert into usuarios (id, instituto_id, rol, usuario, nombre, apodo)
  select id, instituto_id, 'alumno', usuario, 'Alumno de carga ' || n, 'Carga ' || n from fichas_carga;
insert into sesiones (huella, instituto_id, usuario_id, vence)
  select encode(sha256(convert_to(token, 'utf8')), 'hex'), instituto_id, id, now() + interval '1 hour' from fichas_carga;

create temp table sim_carga as
  select uuidv7() as id, f.instituto_id, f.id as facultad_id, f.minutos, date_trunc('second', now()) + make_interval(secs => :espera) as abre
  from facultades f join institutos i on i.id = f.instituto_id where i.slug = 'jacaranda' and f.nombre = 'Ciencias y Tecnología';
insert into simulacros (id, instituto_id, facultad_id, titulo, modo, abre, cierra, minutos, puntos_correcta, puntos_incorrecta)
  select id, instituto_id, facultad_id, 'Prueba de carga', 'programado', abre, abre + interval '3 hours', minutos, 1, 0 from sim_carga;
-- 80 preguntas, como un examen largo.
insert into simulacro_preguntas (instituto_id, simulacro_id, pregunta_id, orden)
  select s.instituto_id, s.id, p.id, row_number() over (order by p.codigo) - 1
  from sim_carga s join lateral (select id, codigo from preguntas where instituto_id = s.instituto_id and activa order by codigo limit 80) p on true;
commit;
analyze usuarios, sesiones, simulacros, simulacro_preguntas;
select json_build_object(
  'simulacro', (select id from sim_carga),
  'inicio', (select (extract(epoch from abre) * 1000)::bigint from sim_carga),
  'galletas', (select json_agg(instituto_id || '.' || token order by n) from fichas_carga));
