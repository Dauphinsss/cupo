# Cupo

Simulacros de examen de ingreso para institutos preuniversitarios de Cochabamba. El alumno rinde desde el celular con el reloj del servidor, sigue aunque se corte internet y al entregar sabe qué estudiar. El instituto arma los exámenes, mira la sala en vivo y descubre qué preguntas no sirven.

![Portada de Cupo: un alumno dibujado con los círculos de una hoja de respuestas, junto a un examen que se responde solo](docs/capturas/portada.jpg)

> Es un proyecto independiente. No pertenece a ninguna universidad. Los institutos, alumnos y puntajes son inventados. Los formatos parten de las [convocatorias 2027](docs/convocatorias-2027.md) y dicen qué publicó cada facultad y qué propuso Cupo.

## Probarlo

Hace falta Docker.

```bash
docker compose up --build
```

Abre http://localhost:3300 y toca **Rendir un simulacro**, o entra a `/entrar` y elige **Probar como docente**. Con usuario y clave:

| Instituto | Usuario | Clave |
| --- | --- | --- |
| Instituto Jacarandá o Academia Ceibo | `docente` | `cupo-demo` |
| Instituto Jacarandá o Academia Ceibo | `alumno` | `cupo-demo` |

Para ver la sala en vivo con movimiento, usa el simulador de la sección [Desarrollo](#desarrollo).

## Qué hace

| Alumno | Instituto |
| --- | --- |
| Ve cuántos días faltan para su examen, y practica 10 preguntas o rinde el completo | Banco de preguntas con fórmulas e imágenes |
| Sigue respondiendo sin internet, incluso si recarga la página | Importa desde Excel o CSV, con los errores de cada fila antes de guardar |
| Ve su nota sobre 100, si pasó la mínima, el resultado por tema y la explicación de cada pregunta | Arma exámenes por cantidad de preguntas por tema, mezclados para cada alumno |
| Repasa lo que falló al día siguiente, a los 3 días, a la semana y a los 16 días | Sala en vivo: quién empezó, por dónde va y quién se quedó sin señal |
| Aparece en el ranking con apodo, nunca con su nombre | Análisis de cada pregunta, temas flojos por alumno e informe en PDF |

![Examen en curso sin conexión](docs/capturas/examen.jpg)

![Inicio del panel del instituto](docs/capturas/panel.jpg)

![Sala en vivo del instituto](docs/capturas/sala.jpg)

![Análisis de preguntas](docs/capturas/analisis.jpg)

<p>
  <img src="docs/capturas/celular-inicio.jpg" width="24%" alt="El inicio en un celular, con los días que faltan para el examen de Medicina">
  <img src="docs/capturas/celular-examen.jpg" width="24%" alt="El examen en un celular">
  <img src="docs/capturas/celular-resultado.jpg" width="24%" alt="El resultado en un celular, con la nota sobre 100">
  <img src="docs/capturas/celular-sala.jpg" width="24%" alt="La sala en vivo en un celular">
</p>

## Decisiones técnicas

**El inicio simultáneo no pasa por la base.** Las preguntas de un simulacro se arman una vez y se sirven desde memoria. Al empezar, el servidor escribe una sola fila y devuelve un permiso firmado; con él se baja el examen sin ninguna consulta. La mezcla de cada alumno sale de un número al azar guardado en su intento, así que la calcula el navegador y el servidor puede repetirla.

**Las respuestas viven primero en el dispositivo.** El examen es una clase sin React ([motor.ts](src/examen/motor.ts)) que guarda en IndexedDB y luego envía. Cada respuesta lleva un número que solo crece, y la base descarta las más viejas: un envío atrasado no pisa a uno nuevo y reintentar no hace daño.

**El reloj es del servidor.** El navegador solo lo muestra. Toma el mayor avance entre dos relojes, porque uno se frena si el celular duerme y el otro se puede atrasar a mano. Las respuestas marcadas sin señal se aceptan hasta 10 minutos después del límite, y el docente ve que llegaron tarde.

**Un instituto no puede leer a otro, aunque el código se equivoque.** Todas las tablas tienen seguridad por filas de PostgreSQL y la aplicación entra con un rol que no puede saltársela. Cada pedido fija su instituto con `set local`, que termina con la transacción. Las claves foráneas incluyen el instituto, para que una fila no apunte a otro.

**La sala usa Server-Sent Events y un solo sondeo por simulacro.** Una consulta por segundo alimenta a todos los que miran y se envían solo los cambios. No hace falta avisar en cada respuesta, y funciona con varios procesos porque la verdad está en la base.

**Las respuestas correctas se abren al cerrar el simulacro.** Si se vieran al entregar, el primero en terminar podría pasarlas. En las prácticas se ven al instante, y el docente puede cambiarlo.

**Los formatos dicen de dónde salen.** Cada facultad guarda su fuente, la fecha en que se revisó y dos listas: lo confirmado y lo propuesto. Así el instituto sabe qué verificar cuando sale una convocatoria nueva.

**En celular se usa con el pulgar.** El menú va abajo y las preguntas también cambian al deslizar de lado. Ese gesto solo cuenta si es claramente horizontal, para no estorbar al bajar. En monitores grandes la aplicación crece entera.

**El análisis no opina sin datos.** La discriminación compara al 27 % con mejor nota y al 27 % con peor nota, sin contar la propia pregunta. Pide al menos 10 exámenes, y un solo alumno de diferencia no alcanza para dudar de la clave. Si el docente corrige una respuesta, los exámenes ya entregados se recalculan.

## Prueba de carga

1.500 alumnos empiezan el mismo examen en el mismo instante, responden 12 preguntas cada uno y entregan a la vez. Medido con k6 el 24 de diciembre de 2026 en una sola computadora (Ryzen 7 4800H, 16 hilos), que además simulaba a los alumnos y movía la base.

| Paso | Mitad (p50) | p95 | Máximo | Errores |
| --- | ---: | ---: | ---: | ---: |
| Empezar | 4,14 s | 6,10 s | 8,57 s | 0 de 1.500 |
| Bajar las 80 preguntas | 3,59 s | 5,70 s | 6,45 s | 0 de 1.500 |
| Guardar una respuesta | 1,57 s | 3,08 s | 4,19 s | 0 de 18.000 |
| Entregar y calificar | 1,90 s | 2,84 s | 3,39 s | 0 de 1.500 |

Al revisar la base había 1.500 intentos, ninguno repetido, y las 18.000 respuestas coincidían con lo que marcó cada alumno. No se perdió nada, pero el inicio no es instantáneo: el último tuvo las preguntas a los 8,9 segundos.

El método completo está en [docs/carga.md](docs/carga.md). Se repite con `npm run carga`.

## Pruebas

| Prueba | Qué cubre | Resultado |
| --- | --- | --- |
| Unitarias | Puntaje, análisis, mezcla, repaso, importación, el examen con cortes simulados y el cálculo de cada pregunta numérica | 473 de 473 |
| Integración, con PostgreSQL real | Que un instituto no pueda leer ni cambiar nada de otro en ninguna tabla, inicios repetidos, envíos viejos, entregas tardías, recalificación | 109 de 109 |
| Navegador, contra la versión de Docker | Rendir con corte de internet y recarga sin señal, sala en vivo, importación, PDF, teclado, toque en celular y accesibilidad (WCAG AA con axe) | 46 pasan; 4 no aplican a ese tamaño de pantalla |

Las pruebas de aislamiento recorren las tablas desde el catálogo de PostgreSQL: si alguien agrega una sin protección, fallan. La integración continua está en [ci.yml](.github/workflows/ci.yml).

## Desarrollo

```bash
npm ci
npm run base        # PostgreSQL en Docker, migraciones y datos de ejemplo
npm run dev         # http://localhost:3300
```

| Comando | Qué hace |
| --- | --- |
| `npm run prueba` | Unitarias |
| `npm run prueba:integracion` | Contra un PostgreSQL real, en una base aparte |
| `npm run build` y luego `npx playwright test` | Navegador, en computadora y celular |
| `npx tsx scripts/simular-sala.ts --alumnos 38 --segundos 60` | Mueve alumnos ficticios para ver la sala con vida |
| `npm run lint` y `npm run typecheck` | Reglas y tipos |

```
contenido/        277 preguntas propias, con el cálculo que verifica las numéricas, y los formatos 2027
drizzle/          migraciones
src/dominio/      reglas puras: puntaje, mezcla, análisis, repaso, reloj, importación
src/examen/       el examen en el navegador, con y sin internet
src/servidor/     sesiones, intentos, sala, análisis, banco, informe
src/portada/      la portada y el dibujo con círculos (WebGL)
pruebas/          unitarias, de integración y de navegador
carga/            prueba con k6
```

Las variables para publicarlo están en [.env.example](.env.example).

## Límites conocidos

- Para **empezar** hace falta internet. Sin señal se puede seguir, no arrancar.
- Una práctica y un simulacro programado pueden compartir preguntas del mismo banco. Si importa, conviene armar el programado con preguntas nuevas.
- El límite de intentos al iniciar sesión se cuenta en cada proceso, no entre todos.
- No envía correos ni recupera claves: el docente las cambia desde la ficha del alumno.

## Contenido y créditos

Las preguntas son originales. De los exámenes publicados por la universidad se tomó la estructura y el nivel, no los enunciados.

La foto del Tunari es de [Rolando Claure](https://commons.wikimedia.org/wiki/File:Panorama_urbano_con_el_Cerro_Tunari,_Cochabamba.jpg), con licencia [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.es); aquí aparece dibujada con círculos, y esa adaptación conserva la misma licencia. Las demás fotos son de Unsplash y los videos de Mixkit. La lista completa está en [docs/CREDITOS.md](docs/CREDITOS.md).
