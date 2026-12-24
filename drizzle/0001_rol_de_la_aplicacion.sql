-- La aplicación usa un rol que no es dueño de las tablas ni puede saltarse las políticas por fila.
DO $$ BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'cupo_app') THEN
    CREATE ROLE cupo_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
  END IF;
END $$;
--> statement-breakpoint
GRANT USAGE ON SCHEMA public TO cupo_app;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO cupo_app;
--> statement-breakpoint
REVOKE INSERT, DELETE ON institutos FROM cupo_app;
