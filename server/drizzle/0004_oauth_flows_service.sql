-- Pending connect flows have no service_id, and the check below would refuse them. They
-- expire after 10 minutes: whoever was connecting starts again.
DELETE FROM "oauth_flows" WHERE "purpose" = 'connect';--> statement-breakpoint
ALTER TABLE "oauth_flows" ADD COLUMN "service_id" text;--> statement-breakpoint
ALTER TABLE "oauth_flows" ADD CONSTRAINT "oauth_flows_service_check" CHECK (("oauth_flows"."purpose" = 'connect') = ("oauth_flows"."service_id" IS NOT NULL));
