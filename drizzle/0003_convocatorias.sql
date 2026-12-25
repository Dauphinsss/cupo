ALTER TABLE "facultades" ADD COLUMN "nota_minima" smallint DEFAULT 51 NOT NULL;--> statement-breakpoint
ALTER TABLE "facultades" ADD COLUMN "cupos" integer;--> statement-breakpoint
ALTER TABLE "facultades" ADD COLUMN "oficial" jsonb;--> statement-breakpoint
ALTER TABLE "simulacros" ADD COLUMN "nota_minima" smallint DEFAULT 51 NOT NULL;