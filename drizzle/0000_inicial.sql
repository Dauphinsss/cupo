CREATE TYPE "public"."modo" AS ENUM('practica', 'programado');--> statement-breakpoint
CREATE TYPE "public"."rol" AS ENUM('alumno', 'docente');--> statement-breakpoint
CREATE TABLE "facultades" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"instituto_id" uuid NOT NULL,
	"nombre" text NOT NULL,
	"minutos" smallint NOT NULL,
	"puntos_correcta" real DEFAULT 1 NOT NULL,
	"puntos_incorrecta" real DEFAULT 0 NOT NULL,
	"plan" jsonb NOT NULL,
	CONSTRAINT "facultades_por_instituto" UNIQUE("instituto_id","nombre"),
	CONSTRAINT "facultades_ref" UNIQUE("instituto_id","id")
);
--> statement-breakpoint
ALTER TABLE "facultades" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "imagenes" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"instituto_id" uuid NOT NULL,
	"tipo" text NOT NULL,
	"bytes" "bytea" NOT NULL,
	CONSTRAINT "imagenes_ref" UNIQUE("instituto_id","id")
);
--> statement-breakpoint
ALTER TABLE "imagenes" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "institutos" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"slug" text NOT NULL,
	"nombre" text NOT NULL,
	"color" text NOT NULL,
	CONSTRAINT "institutos_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "institutos" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "intentos" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"instituto_id" uuid NOT NULL,
	"simulacro_id" uuid NOT NULL,
	"alumno_id" uuid NOT NULL,
	"numero" smallint DEFAULT 1 NOT NULL,
	"semilla" integer NOT NULL,
	"inicio" timestamp with time zone DEFAULT now() NOT NULL,
	"limite" timestamp with time zone NOT NULL,
	"visto" timestamp with time zone DEFAULT now() NOT NULL,
	"respondidas" smallint DEFAULT 0 NOT NULL,
	"entregado" timestamp with time zone,
	"tarde" boolean DEFAULT false NOT NULL,
	"correctas" smallint,
	"incorrectas" smallint,
	"puntaje" real,
	CONSTRAINT "intentos_unicos" UNIQUE("simulacro_id","alumno_id","numero"),
	CONSTRAINT "intentos_ref" UNIQUE("instituto_id","id")
);
--> statement-breakpoint
ALTER TABLE "intentos" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "materias" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"instituto_id" uuid NOT NULL,
	"nombre" text NOT NULL,
	"orden" smallint DEFAULT 0 NOT NULL,
	CONSTRAINT "materias_por_instituto" UNIQUE("instituto_id","nombre"),
	CONSTRAINT "materias_ref" UNIQUE("instituto_id","id")
);
--> statement-breakpoint
ALTER TABLE "materias" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "preguntas" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"instituto_id" uuid NOT NULL,
	"tema_id" uuid NOT NULL,
	"codigo" text NOT NULL,
	"enunciado" text NOT NULL,
	"imagen_id" uuid,
	"opciones" jsonb NOT NULL,
	"correcta" smallint NOT NULL,
	"explicacion" text NOT NULL,
	"activa" boolean DEFAULT true NOT NULL,
	CONSTRAINT "preguntas_codigo" UNIQUE("instituto_id","codigo"),
	CONSTRAINT "preguntas_ref" UNIQUE("instituto_id","id")
);
--> statement-breakpoint
ALTER TABLE "preguntas" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "repasos" (
	"instituto_id" uuid NOT NULL,
	"alumno_id" uuid NOT NULL,
	"pregunta_id" uuid NOT NULL,
	"escalon" smallint DEFAULT 0 NOT NULL,
	"toca" timestamp with time zone NOT NULL,
	CONSTRAINT "repasos_alumno_id_pregunta_id_pk" PRIMARY KEY("alumno_id","pregunta_id")
);
--> statement-breakpoint
ALTER TABLE "repasos" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "respuestas" (
	"instituto_id" uuid NOT NULL,
	"intento_id" uuid NOT NULL,
	"pregunta_id" uuid NOT NULL,
	"opcion" smallint,
	"marcada" boolean DEFAULT false NOT NULL,
	"tiempo_ms" integer DEFAULT 0 NOT NULL,
	"secuencia" bigint NOT NULL,
	CONSTRAINT "respuestas_intento_id_pregunta_id_pk" PRIMARY KEY("intento_id","pregunta_id")
);
--> statement-breakpoint
ALTER TABLE "respuestas" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "sesiones" (
	"huella" text PRIMARY KEY NOT NULL,
	"instituto_id" uuid NOT NULL,
	"usuario_id" uuid NOT NULL,
	"vence" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "sesiones" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "simulacro_preguntas" (
	"instituto_id" uuid NOT NULL,
	"simulacro_id" uuid NOT NULL,
	"pregunta_id" uuid NOT NULL,
	"orden" smallint NOT NULL,
	CONSTRAINT "simulacro_preguntas_simulacro_id_pregunta_id_pk" PRIMARY KEY("simulacro_id","pregunta_id")
);
--> statement-breakpoint
ALTER TABLE "simulacro_preguntas" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "simulacros" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"instituto_id" uuid NOT NULL,
	"facultad_id" uuid NOT NULL,
	"titulo" text NOT NULL,
	"modo" "modo" NOT NULL,
	"abre" timestamp with time zone NOT NULL,
	"cierra" timestamp with time zone,
	"minutos" smallint NOT NULL,
	"puntos_correcta" real NOT NULL,
	"puntos_incorrecta" real NOT NULL,
	"mezclar" boolean DEFAULT true NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "simulacros_ref" UNIQUE("instituto_id","id")
);
--> statement-breakpoint
ALTER TABLE "simulacros" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "temas" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"instituto_id" uuid NOT NULL,
	"materia_id" uuid NOT NULL,
	"nombre" text NOT NULL,
	CONSTRAINT "temas_por_materia" UNIQUE("instituto_id","materia_id","nombre"),
	CONSTRAINT "temas_ref" UNIQUE("instituto_id","id")
);
--> statement-breakpoint
ALTER TABLE "temas" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "usuarios" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"instituto_id" uuid NOT NULL,
	"rol" "rol" NOT NULL,
	"usuario" text NOT NULL,
	"nombre" text NOT NULL,
	"apodo" text NOT NULL,
	"clave" text,
	"invitado" boolean DEFAULT false NOT NULL,
	"creado" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "usuarios_por_instituto" UNIQUE("instituto_id","usuario"),
	CONSTRAINT "usuarios_ref" UNIQUE("instituto_id","id")
);
--> statement-breakpoint
ALTER TABLE "usuarios" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "facultades" ADD CONSTRAINT "facultades_instituto_id_institutos_id_fk" FOREIGN KEY ("instituto_id") REFERENCES "public"."institutos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "imagenes" ADD CONSTRAINT "imagenes_instituto_id_institutos_id_fk" FOREIGN KEY ("instituto_id") REFERENCES "public"."institutos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "intentos" ADD CONSTRAINT "intentos_instituto_id_institutos_id_fk" FOREIGN KEY ("instituto_id") REFERENCES "public"."institutos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "intentos" ADD CONSTRAINT "intentos_simulacro" FOREIGN KEY ("instituto_id","simulacro_id") REFERENCES "public"."simulacros"("instituto_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "intentos" ADD CONSTRAINT "intentos_alumno" FOREIGN KEY ("instituto_id","alumno_id") REFERENCES "public"."usuarios"("instituto_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "materias" ADD CONSTRAINT "materias_instituto_id_institutos_id_fk" FOREIGN KEY ("instituto_id") REFERENCES "public"."institutos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "preguntas" ADD CONSTRAINT "preguntas_instituto_id_institutos_id_fk" FOREIGN KEY ("instituto_id") REFERENCES "public"."institutos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "preguntas" ADD CONSTRAINT "preguntas_tema" FOREIGN KEY ("instituto_id","tema_id") REFERENCES "public"."temas"("instituto_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "preguntas" ADD CONSTRAINT "preguntas_imagen" FOREIGN KEY ("instituto_id","imagen_id") REFERENCES "public"."imagenes"("instituto_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "repasos" ADD CONSTRAINT "repasos_instituto_id_institutos_id_fk" FOREIGN KEY ("instituto_id") REFERENCES "public"."institutos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "repasos" ADD CONSTRAINT "repasos_alumno" FOREIGN KEY ("instituto_id","alumno_id") REFERENCES "public"."usuarios"("instituto_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "repasos" ADD CONSTRAINT "repasos_pregunta" FOREIGN KEY ("instituto_id","pregunta_id") REFERENCES "public"."preguntas"("instituto_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "respuestas" ADD CONSTRAINT "respuestas_instituto_id_institutos_id_fk" FOREIGN KEY ("instituto_id") REFERENCES "public"."institutos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "respuestas" ADD CONSTRAINT "respuestas_intento" FOREIGN KEY ("instituto_id","intento_id") REFERENCES "public"."intentos"("instituto_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "respuestas" ADD CONSTRAINT "respuestas_pregunta" FOREIGN KEY ("instituto_id","pregunta_id") REFERENCES "public"."preguntas"("instituto_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sesiones" ADD CONSTRAINT "sesiones_instituto_id_institutos_id_fk" FOREIGN KEY ("instituto_id") REFERENCES "public"."institutos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sesiones" ADD CONSTRAINT "sesiones_usuario" FOREIGN KEY ("instituto_id","usuario_id") REFERENCES "public"."usuarios"("instituto_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "simulacro_preguntas" ADD CONSTRAINT "simulacro_preguntas_instituto_id_institutos_id_fk" FOREIGN KEY ("instituto_id") REFERENCES "public"."institutos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "simulacro_preguntas" ADD CONSTRAINT "sp_simulacro" FOREIGN KEY ("instituto_id","simulacro_id") REFERENCES "public"."simulacros"("instituto_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "simulacro_preguntas" ADD CONSTRAINT "sp_pregunta" FOREIGN KEY ("instituto_id","pregunta_id") REFERENCES "public"."preguntas"("instituto_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "simulacros" ADD CONSTRAINT "simulacros_instituto_id_institutos_id_fk" FOREIGN KEY ("instituto_id") REFERENCES "public"."institutos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "simulacros" ADD CONSTRAINT "simulacros_facultad" FOREIGN KEY ("instituto_id","facultad_id") REFERENCES "public"."facultades"("instituto_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "temas" ADD CONSTRAINT "temas_instituto_id_institutos_id_fk" FOREIGN KEY ("instituto_id") REFERENCES "public"."institutos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "temas" ADD CONSTRAINT "temas_materia" FOREIGN KEY ("instituto_id","materia_id") REFERENCES "public"."materias"("instituto_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "usuarios" ADD CONSTRAINT "usuarios_instituto_id_institutos_id_fk" FOREIGN KEY ("instituto_id") REFERENCES "public"."institutos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "intentos_por_alumno" ON "intentos" USING btree ("alumno_id");--> statement-breakpoint
CREATE INDEX "intentos_abiertos" ON "intentos" USING btree ("limite") WHERE entregado is null;--> statement-breakpoint
CREATE INDEX "preguntas_por_tema" ON "preguntas" USING btree ("tema_id");--> statement-breakpoint
CREATE POLICY "solo_su_instituto" ON "facultades" AS PERMISSIVE FOR ALL TO public USING (instituto_id = (select nullif(current_setting('app.instituto_id', true), '')::uuid)) WITH CHECK (instituto_id = (select nullif(current_setting('app.instituto_id', true), '')::uuid));--> statement-breakpoint
CREATE POLICY "solo_su_instituto" ON "imagenes" AS PERMISSIVE FOR ALL TO public USING (instituto_id = (select nullif(current_setting('app.instituto_id', true), '')::uuid)) WITH CHECK (instituto_id = (select nullif(current_setting('app.instituto_id', true), '')::uuid));--> statement-breakpoint
CREATE POLICY "ver_nombre_y_color" ON "institutos" AS PERMISSIVE FOR SELECT TO public USING (true);--> statement-breakpoint
CREATE POLICY "cambiar_el_propio" ON "institutos" AS PERMISSIVE FOR UPDATE TO public USING (id = (select nullif(current_setting('app.instituto_id', true), '')::uuid));--> statement-breakpoint
CREATE POLICY "solo_su_instituto" ON "intentos" AS PERMISSIVE FOR ALL TO public USING (instituto_id = (select nullif(current_setting('app.instituto_id', true), '')::uuid)) WITH CHECK (instituto_id = (select nullif(current_setting('app.instituto_id', true), '')::uuid));--> statement-breakpoint
CREATE POLICY "solo_su_instituto" ON "materias" AS PERMISSIVE FOR ALL TO public USING (instituto_id = (select nullif(current_setting('app.instituto_id', true), '')::uuid)) WITH CHECK (instituto_id = (select nullif(current_setting('app.instituto_id', true), '')::uuid));--> statement-breakpoint
CREATE POLICY "solo_su_instituto" ON "preguntas" AS PERMISSIVE FOR ALL TO public USING (instituto_id = (select nullif(current_setting('app.instituto_id', true), '')::uuid)) WITH CHECK (instituto_id = (select nullif(current_setting('app.instituto_id', true), '')::uuid));--> statement-breakpoint
CREATE POLICY "solo_su_instituto" ON "repasos" AS PERMISSIVE FOR ALL TO public USING (instituto_id = (select nullif(current_setting('app.instituto_id', true), '')::uuid)) WITH CHECK (instituto_id = (select nullif(current_setting('app.instituto_id', true), '')::uuid));--> statement-breakpoint
CREATE POLICY "solo_su_instituto" ON "respuestas" AS PERMISSIVE FOR ALL TO public USING (instituto_id = (select nullif(current_setting('app.instituto_id', true), '')::uuid)) WITH CHECK (instituto_id = (select nullif(current_setting('app.instituto_id', true), '')::uuid));--> statement-breakpoint
CREATE POLICY "solo_su_instituto" ON "sesiones" AS PERMISSIVE FOR ALL TO public USING (instituto_id = (select nullif(current_setting('app.instituto_id', true), '')::uuid)) WITH CHECK (instituto_id = (select nullif(current_setting('app.instituto_id', true), '')::uuid));--> statement-breakpoint
CREATE POLICY "solo_su_instituto" ON "simulacro_preguntas" AS PERMISSIVE FOR ALL TO public USING (instituto_id = (select nullif(current_setting('app.instituto_id', true), '')::uuid)) WITH CHECK (instituto_id = (select nullif(current_setting('app.instituto_id', true), '')::uuid));--> statement-breakpoint
CREATE POLICY "solo_su_instituto" ON "simulacros" AS PERMISSIVE FOR ALL TO public USING (instituto_id = (select nullif(current_setting('app.instituto_id', true), '')::uuid)) WITH CHECK (instituto_id = (select nullif(current_setting('app.instituto_id', true), '')::uuid));--> statement-breakpoint
CREATE POLICY "solo_su_instituto" ON "temas" AS PERMISSIVE FOR ALL TO public USING (instituto_id = (select nullif(current_setting('app.instituto_id', true), '')::uuid)) WITH CHECK (instituto_id = (select nullif(current_setting('app.instituto_id', true), '')::uuid));--> statement-breakpoint
CREATE POLICY "solo_su_instituto" ON "usuarios" AS PERMISSIVE FOR ALL TO public USING (instituto_id = (select nullif(current_setting('app.instituto_id', true), '')::uuid)) WITH CHECK (instituto_id = (select nullif(current_setting('app.instituto_id', true), '')::uuid));