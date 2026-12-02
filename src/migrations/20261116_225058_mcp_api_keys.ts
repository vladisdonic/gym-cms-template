import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_payload_mcp_api_keys_source" AS ENUM('manual', 'oauth');
  CREATE TABLE "payload_mcp_api_keys" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"user_id" integer NOT NULL,
  	"label" varchar,
  	"description" varchar,
  	"trainings_find" boolean DEFAULT true,
  	"trainings_create" boolean DEFAULT true,
  	"trainings_update" boolean DEFAULT true,
  	"schedule_slots_find" boolean DEFAULT true,
  	"schedule_slots_create" boolean DEFAULT true,
  	"schedule_slots_update" boolean DEFAULT true,
  	"trainers_find" boolean DEFAULT true,
  	"trainers_create" boolean DEFAULT true,
  	"trainers_update" boolean DEFAULT true,
  	"fighters_find" boolean DEFAULT true,
  	"fighters_create" boolean DEFAULT true,
  	"fighters_update" boolean DEFAULT true,
  	"timeline_entries_find" boolean DEFAULT true,
  	"timeline_entries_create" boolean DEFAULT true,
  	"timeline_entries_update" boolean DEFAULT true,
  	"posts_find" boolean DEFAULT true,
  	"posts_create" boolean DEFAULT true,
  	"posts_update" boolean DEFAULT true,
  	"pages_find" boolean DEFAULT true,
  	"pages_create" boolean DEFAULT true,
  	"pages_update" boolean DEFAULT true,
  	"media_find" boolean DEFAULT true,
  	"site_find" boolean DEFAULT true,
  	"site_update" boolean DEFAULT true,
  	"home_find" boolean DEFAULT true,
  	"home_update" boolean DEFAULT true,
  	"club_rules_find" boolean DEFAULT true,
  	"club_rules_update" boolean DEFAULT true,
  	"tournament_find" boolean DEFAULT true,
  	"tournament_update" boolean DEFAULT true,
  	"quiz_find" boolean DEFAULT true,
  	"quiz_update" boolean DEFAULT true,
  	"city_support_find" boolean DEFAULT true,
  	"city_support_update" boolean DEFAULT true,
  	"directions_find" boolean DEFAULT true,
  	"directions_update" boolean DEFAULT true,
  	"trainings_page_find" boolean DEFAULT true,
  	"trainings_page_update" boolean DEFAULT true,
  	"pricing_find" boolean DEFAULT true,
  	"pricing_update" boolean DEFAULT true,
  	"first_training_find" boolean DEFAULT true,
  	"first_training_update" boolean DEFAULT true,
  	"blog_page_find" boolean DEFAULT true,
  	"blog_page_update" boolean DEFAULT true,
  	"payload_mcp_tool_read_rich_text" boolean DEFAULT true,
  	"payload_mcp_tool_write_rich_text" boolean DEFAULT true,
  	"payload_mcp_tool_upload_media_from_url" boolean DEFAULT true,
  	"source" "enum_payload_mcp_api_keys_source" DEFAULT 'manual',
  	"oauth_jti" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"enable_a_p_i_key" boolean,
  	"api_key" varchar,
  	"api_key_index" varchar
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "payload_mcp_api_keys_id" integer;
  ALTER TABLE "payload_preferences_rels" ADD COLUMN "payload_mcp_api_keys_id" integer;
  ALTER TABLE "payload_mcp_api_keys" ADD CONSTRAINT "payload_mcp_api_keys_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "payload_mcp_api_keys_user_idx" ON "payload_mcp_api_keys" USING btree ("user_id");
  CREATE UNIQUE INDEX "payload_mcp_api_keys_oauth_jti_idx" ON "payload_mcp_api_keys" USING btree ("oauth_jti");
  CREATE INDEX "payload_mcp_api_keys_updated_at_idx" ON "payload_mcp_api_keys" USING btree ("updated_at");
  CREATE INDEX "payload_mcp_api_keys_created_at_idx" ON "payload_mcp_api_keys" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_payload_mcp_api_keys_fk" FOREIGN KEY ("payload_mcp_api_keys_id") REFERENCES "public"."payload_mcp_api_keys"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_payload_mcp_api_keys_fk" FOREIGN KEY ("payload_mcp_api_keys_id") REFERENCES "public"."payload_mcp_api_keys"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_payload_mcp_api_keys_id_idx" ON "payload_locked_documents_rels" USING btree ("payload_mcp_api_keys_id");
  CREATE INDEX "payload_preferences_rels_payload_mcp_api_keys_id_idx" ON "payload_preferences_rels" USING btree ("payload_mcp_api_keys_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload_mcp_api_keys" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "payload_mcp_api_keys" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_payload_mcp_api_keys_fk";
  
  ALTER TABLE "payload_preferences_rels" DROP CONSTRAINT "payload_preferences_rels_payload_mcp_api_keys_fk";
  
  DROP INDEX "payload_locked_documents_rels_payload_mcp_api_keys_id_idx";
  DROP INDEX "payload_preferences_rels_payload_mcp_api_keys_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "payload_mcp_api_keys_id";
  ALTER TABLE "payload_preferences_rels" DROP COLUMN "payload_mcp_api_keys_id";
  DROP TYPE "public"."enum_payload_mcp_api_keys_source";`)
}
