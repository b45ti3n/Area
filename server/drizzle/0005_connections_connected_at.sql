ALTER TABLE "connections" ADD COLUMN "connected_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
-- Until now a reconnection didn't record its date: created_at is the best known one.
UPDATE "connections" SET "connected_at" = "created_at";
