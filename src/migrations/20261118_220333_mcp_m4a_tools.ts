import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// MCP M4a: oprávnenia nových nástrojov v API kľúčoch.
// Stĺpce majú DEFAULT true (nové kľúče ich majú zapnuté). Existujúce ručné kľúče môžu byť zámerne
// obmedzené → nové nástroje im vypneme, zapne ich vlastník v admine. Kľúče z OAuth ich nechajú
// zapnuté (snímka plných schopností z času vydania), konektory sa netreba pripájať znova.
// `source` je nullable (DEFAULT 'manual'), preto IS DISTINCT FROM 'oauth'.

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload_mcp_api_keys" ADD COLUMN "payload_mcp_tool_describe_fields" boolean DEFAULT true;
  ALTER TABLE "payload_mcp_api_keys" ADD COLUMN "payload_mcp_tool_patch_fields" boolean DEFAULT true;
  ALTER TABLE "payload_mcp_api_keys" ADD COLUMN "payload_mcp_tool_locate" boolean DEFAULT true;
  UPDATE "payload_mcp_api_keys" SET
    "payload_mcp_tool_describe_fields" = false,
    "payload_mcp_tool_patch_fields" = false,
    "payload_mcp_tool_locate" = false
  WHERE "source" IS DISTINCT FROM 'oauth';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload_mcp_api_keys" DROP COLUMN "payload_mcp_tool_describe_fields";
  ALTER TABLE "payload_mcp_api_keys" DROP COLUMN "payload_mcp_tool_patch_fields";
  ALTER TABLE "payload_mcp_api_keys" DROP COLUMN "payload_mcp_tool_locate";`)
}
