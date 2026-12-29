ALTER TABLE "proposals" ADD COLUMN "year" integer;--> statement-breakpoint
UPDATE "proposals" SET "year" = 2027;--> statement-breakpoint
ALTER TABLE "proposals" ALTER COLUMN "year" SET NOT NULL;
