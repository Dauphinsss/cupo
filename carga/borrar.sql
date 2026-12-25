-- Al borrar los alumnos y el simulacro se van también sus intentos, respuestas, repasos y sesiones.
\set ON_ERROR_STOP on
delete from simulacros where titulo = 'Prueba de carga';
delete from usuarios where usuario like 'carga-%';
