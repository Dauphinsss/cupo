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

Fecha: 2026-12-25 00:22 UTC. 1.500 alumnos. Equipo: AMD Ryzen 7 4800H with Radeon Graphics, 16 hilos, 15 GB. k6, la web y la base compartieron la misma máquina.

| Paso | Pedidos | Mitad (p50) | p95 | p99 | Máximo | Errores |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Abrir su página en la espera | 1.500 | 62 ms | 1,51 s | 1,87 s | 1,97 s | 0 |
| Empezar | 1.500 | 4,14 s | 6,10 s | 6,30 s | 8,57 s | 0 |
| Bajar las 80 preguntas | 1.500 | 3,59 s | 5,70 s | 6,27 s | 6,45 s | 0 |
| Guardar una respuesta | 18.000 | 1,57 s | 3,08 s | 3,47 s | 4,19 s | 0 |
| Latido | 4.500 | 2,18 s | 3,07 s | 3,24 s | 3,28 s | 0 |
| Entregar y calificar | 1.500 | 1,90 s | 2,84 s | 3,08 s | 3,39 s | 0 |

Desde la hora de inicio hasta tener las preguntas: 8,18 s la mitad de los alumnos, 8,63 s el 95 % y 8,94 s el último.

Los 1.500 intentos quedaron registrados en 4,95 s, del primero al último.

Mayor uso visto: web 9,3 núcleos y 1,34 GB, y base 6,9 núcleos y 182 MB.

Comprobación en la base: 1.500 intentos, ninguno repetido, 1.500 entregados y 18.000 respuestas, todas iguales a la última que marcó cada alumno. Los puntajes coinciden.

Pedidos con error: 0.

### Qué dice

- **No se perdió nada.** Ningún pedido falló, no hubo intentos repetidos y las 18.000 respuestas quedaron como las marcó cada alumno.
- **El inicio hace fila.** Todos tenían las preguntas a los 9 segundos, no al instante. El tiempo de cada alumno corre desde que el servidor registra su inicio, y todos quedaron registrados en los primeros 5 segundos. Entonces cada uno perdió entre 3 y 9 segundos de un examen de dos horas.
- **Guardar tardó más de un segundo**, pero el alumno no lo espera: la respuesta ya está en su dispositivo y el envío va por detrás.

### Hasta dónde vale

La misma computadora simuló a los 1.500 alumnos, atendió la web y movió la base. Con todo junto usó casi todos sus hilos, así que los tiempos incluyen esa competencia. Tampoco hubo red de por medio. Un servidor dedicado puede dar mejores tiempos, y uno gratuito o chico los dará peores: hay que medir de nuevo donde se publique.

Lo siguiente que probaría es mandar las preguntas en la misma respuesta de «Empezar», para ahorrar la mitad de los pedidos en el momento más cargado.
