# Prueba de carga

La pregunta que responde: ¿qué pasa si 1.500 alumnos empiezan el mismo examen en el mismo segundo?

## Cómo repetirla

Hace falta Docker y Node. Con la máquina libre, porque k6, la web y la base comparten el mismo equipo:

```bash
npm run carga          # 1.500 alumnos
npm run carga -- 200   # un ensayo más chico
```

El comando levanta una copia aparte de Cupo (proyecto `cupo-carga`, puerto 3390, volúmenes propios), la mide, revisa la base y borra todo. Después de compilar la imagen, la medición dura alrededor de un minuto. El informe queda en `carga/salida/informe.md`.

## Qué hace cada alumno

1. Ya tiene la sesión abierta. Entrar con usuario y clave queda fuera, porque los alumnos entran antes de la hora.
2. Abre su página en algún momento de la espera, repartido con los demás.
3. A la hora exacta empieza, a la vez que todos, y baja las 80 preguntas.
4. Responde 12 preguntas, una cada 2,5 segundos en promedio. En cada una cambia de opinión: manda dos marcas y debe quedar la segunda.
5. Manda 3 latidos.
6. Entrega dentro de una ventana de 3 segundos, junto con todos.

Es más duro que un examen real. Con 80 preguntas en dos horas, un alumno responde una cada minuto y medio, y aquí lo hace unas 36 veces más rápido. Tampoco reintenta: la aplicación sí lo hace, así que aquí cada error cuenta.

## Qué se comprueba

Los tiempos no bastan. Al terminar, `carga/comprobar.sql` compara la base con lo que mandó cada alumno:

- hay exactamente un intento por alumno;
- todos quedaron entregados;
- están las 12 respuestas de cada uno, y cada una es la última que marcó;
- el puntaje guardado coincide con esas respuestas.

Si algo no cuadra, el comando termina con error.

## Por qué aguanta el inicio

- **Las preguntas no salen de la base.** Se arman una vez y se sirven desde memoria. Si llegan mil pedidos a la vez, todos esperan la misma consulta.
- **Bajar el examen no consulta nada.** Al empezar, el alumno recibe un permiso firmado, y con eso basta para entregarle el contenido.
- **Empezar es una sola fila.** La mezcla de cada alumno sale de un número al azar guardado en su intento, así que no hay que escribir 80 preguntas por persona.
- **Varios procesos atienden a la vez.** Node usa un solo hilo, así que el contenedor arranca uno por núcleo, hasta 4 (`PROCESOS`). Pueden ser varios porque el estado está en PostgreSQL y no en la memoria de uno.
- **Empezar dos veces no duplica.** Lo impide una restricción única de la base, no una revisión previa.

## Resultados

Pendiente de medir con 1.500 alumnos y la máquina libre. Aquí va el contenido de `carga/salida/informe.md`, salga como salga.
