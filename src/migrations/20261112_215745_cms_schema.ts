import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_trainings_first_training_audience" AS ENUM('adult', 'zena', 'kid9', 'kid12');
  CREATE TYPE "public"."enum_trainings_category" AS ENUM('mix', 'zac', 'deti', 'zeny', 'fight');
  CREATE TYPE "public"."enum_schedule_slots_weekday" AS ENUM('1', '2', '3', '4', '5', '6', '7');
  CREATE TYPE "public"."enum_posts_category" AS ENUM('zapasy', 'turnaj', 'trening', 'klub');
  CREATE TYPE "public"."enum_posts_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__posts_v_version_category" AS ENUM('zapasy', 'turnaj', 'trening', 'klub');
  CREATE TYPE "public"."enum__posts_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_home_chapters_links_site_link" AS ENUM('kempy', 'dane', 'facebook', 'instagram');
  CREATE TYPE "public"."enum_home_chapters_layout" AS ENUM('bg', 'split');
  CREATE TYPE "public"."enum_first_training_who_key" AS ENUM('adult', 'zena', 'kid9', 'kid12');
  CREATE TABLE "trainings_tags" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"hot" boolean
  );
  
  CREATE TABLE "trainings_first_training_audience" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_trainings_first_training_audience",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "trainings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"generate_slug" boolean DEFAULT true,
  	"slug" varchar NOT NULL,
  	"category" "enum_trainings_category" NOT NULL,
  	"description" varchar,
  	"duration_minutes" numeric DEFAULT 60 NOT NULL,
  	"order" numeric DEFAULT 0,
  	"when_override" varchar,
  	"show_in_groups" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "schedule_slots" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"weekday" "enum_schedule_slots_weekday" NOT NULL,
  	"time" varchar NOT NULL,
  	"training_id" integer NOT NULL,
  	"trainer_id" integer,
  	"valid_from" timestamp(3) with time zone NOT NULL,
  	"valid_to" timestamp(3) with time zone,
  	"exclude_from_first_training" boolean,
  	"note" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "trainers" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"role" varchar NOT NULL,
  	"photo_image_id" integer,
  	"photo_alt" varchar,
  	"photo_caption" varchar,
  	"photo_position" varchar,
  	"fighter_id" integer,
  	"order" numeric DEFAULT 0,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "fighters_achievements" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "fighters" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"full_name" varchar,
  	"first_name" varchar NOT NULL,
  	"last_name" varchar NOT NULL,
  	"photo_image_id" integer NOT NULL,
  	"photo_alt" varchar,
  	"photo_caption" varchar,
  	"photo_position" varchar,
  	"number" numeric,
  	"tag" varchar,
  	"active" boolean DEFAULT true,
  	"order" numeric DEFAULT 0,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "timeline_entries" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"title" varchar NOT NULL,
  	"text" varchar NOT NULL,
  	"photo_image_id" integer,
  	"photo_alt" varchar,
  	"photo_caption" varchar,
  	"photo_position" varchar,
  	"order" numeric DEFAULT 0,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "posts_tags" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar
  );
  
  CREATE TABLE "posts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"generate_slug" boolean DEFAULT true,
  	"slug" varchar,
  	"category" "enum_posts_category",
  	"published_at" timestamp(3) with time zone,
  	"featured" boolean,
  	"excerpt" varchar,
  	"lead" varchar,
  	"cover_image_id" integer,
  	"cover_alt" varchar,
  	"cover_caption" varchar,
  	"cover_position" varchar,
  	"content" jsonb,
  	"date_label" varchar,
  	"event" varchar,
  	"location" varchar,
  	"author" varchar,
  	"reading_time_override" numeric,
  	"seo_title" varchar,
  	"seo_description" varchar,
  	"seo_og_image_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_posts_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_posts_v_version_tags" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_posts_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_generate_slug" boolean DEFAULT true,
  	"version_slug" varchar,
  	"version_category" "enum__posts_v_version_category",
  	"version_published_at" timestamp(3) with time zone,
  	"version_featured" boolean,
  	"version_excerpt" varchar,
  	"version_lead" varchar,
  	"version_cover_image_id" integer,
  	"version_cover_alt" varchar,
  	"version_cover_caption" varchar,
  	"version_cover_position" varchar,
  	"version_content" jsonb,
  	"version_date_label" varchar,
  	"version_event" varchar,
  	"version_location" varchar,
  	"version_author" varchar,
  	"version_reading_time_override" numeric,
  	"version_seo_title" varchar,
  	"version_seo_description" varchar,
  	"version_seo_og_image_id" integer,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__posts_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "site" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"legal_name" varchar NOT NULL,
  	"ico" varchar NOT NULL,
  	"dic" varchar NOT NULL,
  	"address_building" varchar,
  	"address_street" varchar NOT NULL,
  	"address_zip" varchar NOT NULL,
  	"address_city" varchar NOT NULL,
  	"phone_display" varchar NOT NULL,
  	"phone_tel" varchar NOT NULL,
  	"email" varchar NOT NULL,
  	"maps_url" varchar,
  	"geo_lat" numeric,
  	"geo_lng" numeric,
  	"social_instagram" varchar,
  	"social_facebook" varchar,
  	"social_youtube" varchar,
  	"instagram_handle" varchar,
  	"links_kempy" varchar,
  	"links_dane" varchar,
  	"nav_cta_label" varchar NOT NULL,
  	"footer_copyright" varchar NOT NULL,
  	"footer_support_link_label" varchar NOT NULL,
  	"seo_default_title" varchar NOT NULL,
  	"seo_title_template" varchar NOT NULL,
  	"seo_description" varchar,
  	"seo_og_image_id" integer,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "home_story_facts" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"value" varchar NOT NULL,
  	"label" varchar NOT NULL
  );
  
  CREATE TABLE "home_chapters_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"href" varchar,
  	"site_link" "enum_home_chapters_links_site_link"
  );
  
  CREATE TABLE "home_chapters" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"kicker" varchar NOT NULL,
  	"side_label" varchar,
  	"number" varchar NOT NULL,
  	"thai_numeral" varchar,
  	"anchor" varchar,
  	"title" varchar NOT NULL,
  	"text" varchar NOT NULL,
  	"layout" "enum_home_chapters_layout" DEFAULT 'bg' NOT NULL,
  	"image_image_id" integer NOT NULL,
  	"image_alt" varchar,
  	"image_caption" varchar,
  	"image_position" varchar,
  	"show_weekly_count" boolean,
  	"show_trainers" boolean
  );
  
  CREATE TABLE "home_sheet_frames" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"photo_image_id" integer NOT NULL,
  	"photo_alt" varchar,
  	"photo_caption" varchar,
  	"photo_position" varchar,
  	"event" varchar NOT NULL,
  	"date" varchar NOT NULL,
  	"circled" boolean,
  	"tick_label" varchar
  );
  
  CREATE TABLE "home" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"hero_eyebrow" varchar NOT NULL,
  	"hero_title" varchar NOT NULL,
  	"hero_lede" varchar NOT NULL,
  	"hero_cta_label" varchar NOT NULL,
  	"hero_thai" varchar,
  	"hero_bg_word" varchar,
  	"hero_tag_label" varchar,
  	"hero_caption" varchar,
  	"hero_video_id" integer NOT NULL,
  	"hero_poster_id" integer NOT NULL,
  	"hero_side_left_image_id" integer NOT NULL,
  	"hero_side_left_alt" varchar,
  	"hero_side_left_caption" varchar,
  	"hero_side_left_position" varchar,
  	"hero_side_right_image_id" integer NOT NULL,
  	"hero_side_right_alt" varchar,
  	"hero_side_right_caption" varchar,
  	"hero_side_right_position" varchar,
  	"story_eyebrow" varchar NOT NULL,
  	"story_lead" jsonb NOT NULL,
  	"story_follow" jsonb NOT NULL,
  	"sheet_eyebrow" varchar NOT NULL,
  	"sheet_title" varchar NOT NULL,
  	"sheet_text" varchar,
  	"sheet_link_label" varchar NOT NULL,
  	"sheet_link_href" varchar,
  	"lineup_eyebrow" varchar NOT NULL,
  	"lineup_title" varchar NOT NULL,
  	"lineup_text" varchar,
  	"timeline_eyebrow" varchar NOT NULL,
  	"timeline_title" varchar NOT NULL,
  	"find_eyebrow" varchar NOT NULL,
  	"find_title" varchar NOT NULL,
  	"find_subtitle" varchar,
  	"find_cta_label" varchar NOT NULL,
  	"find_navigate_label" varchar NOT NULL,
  	"seo_title" varchar,
  	"seo_description" varchar,
  	"seo_og_image_id" integer,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "club_rules_rules" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "club_rules" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"eyebrow" varchar NOT NULL,
  	"title" varchar NOT NULL,
  	"image_image_id" integer NOT NULL,
  	"image_alt" varchar,
  	"image_caption" varchar,
  	"image_position" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "tournament_stats" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"value" varchar NOT NULL,
  	"label" varchar NOT NULL,
  	"accent" boolean
  );
  
  CREATE TABLE "tournament" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"kicker_left" varchar,
  	"kicker_right" varchar,
  	"title_line1" varchar NOT NULL,
  	"title_accent" varchar NOT NULL,
  	"title_line3" varchar NOT NULL,
  	"subtitle" varchar,
  	"image_image_id" integer NOT NULL,
  	"image_alt" varchar,
  	"image_caption" varchar,
  	"image_position" varchar,
  	"stub_text" varchar,
  	"form_label" varchar NOT NULL,
  	"form_url" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "quiz_questions_options" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"label" varchar NOT NULL
  );
  
  CREATE TABLE "quiz_questions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"label" varchar NOT NULL
  );
  
  CREATE TABLE "quiz" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"eyebrow" varchar NOT NULL,
  	"title" varchar NOT NULL,
  	"hint" varchar NOT NULL,
  	"result_kicker" varchar NOT NULL,
  	"results_deti_name" varchar NOT NULL,
  	"results_deti_desc" varchar NOT NULL,
  	"results_deti_when" varchar,
  	"results_juniori_name" varchar NOT NULL,
  	"results_juniori_desc" varchar NOT NULL,
  	"results_juniori_when" varchar,
  	"results_pokrocili_name" varchar NOT NULL,
  	"results_pokrocili_desc" varchar NOT NULL,
  	"results_pokrocili_when" varchar,
  	"results_zaciatocnici_name" varchar NOT NULL,
  	"results_zaciatocnici_desc" varchar NOT NULL,
  	"results_zaciatocnici_when" varchar,
  	"cta_label" varchar NOT NULL,
  	"reset_label" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "quiz_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"trainings_id" integer
  );
  
  CREATE TABLE "city_support" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"title" varchar NOT NULL,
  	"amount" numeric NOT NULL,
  	"year" numeric NOT NULL,
  	"lead" varchar NOT NULL,
  	"text" varchar NOT NULL,
  	"logo_id" integer NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "directions_modes_mhd_steps" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "directions_modes_peso_steps" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "directions_modes_auto_steps" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "directions" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"kicker" varchar,
  	"title" varchar NOT NULL,
  	"caption" varchar,
  	"maps_button_label" varchar NOT NULL,
  	"modes_mhd_label" varchar NOT NULL,
  	"modes_peso_label" varchar NOT NULL,
  	"modes_auto_label" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "trainings_page_closures" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"date" timestamp(3) with time zone NOT NULL,
  	"note" varchar
  );
  
  CREATE TABLE "trainings_page_rounds_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"photo_image_id" integer NOT NULL,
  	"photo_alt" varchar,
  	"photo_caption" varchar,
  	"photo_position" varchar,
  	"title" varchar NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "trainings_page_first_visit_bring" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "trainings_page_first_visit_find" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"letter" varchar NOT NULL,
  	"text" varchar NOT NULL,
  	"link_label" varchar,
  	"link_href" varchar
  );
  
  CREATE TABLE "trainings_page_faq_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"q" varchar NOT NULL,
  	"a" varchar NOT NULL,
  	"open" boolean
  );
  
  CREATE TABLE "trainings_page" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"hero_crumb" varchar NOT NULL,
  	"hero_thai" varchar,
  	"hero_title" varchar NOT NULL,
  	"hero_lede" varchar NOT NULL,
  	"hero_primary_label" varchar NOT NULL,
  	"hero_secondary_label" varchar NOT NULL,
  	"hero_image_image_id" integer NOT NULL,
  	"hero_image_alt" varchar,
  	"hero_image_caption" varchar,
  	"hero_image_position" varchar,
  	"groups_eyebrow" varchar NOT NULL,
  	"groups_title" varchar NOT NULL,
  	"groups_text" varchar,
  	"schedule_eyebrow" varchar NOT NULL,
  	"schedule_title" varchar NOT NULL,
  	"schedule_valid_label" varchar,
  	"schedule_note" varchar,
  	"rounds_eyebrow" varchar NOT NULL,
  	"rounds_title" varchar NOT NULL,
  	"rounds_text" varchar,
  	"first_visit_eyebrow" varchar NOT NULL,
  	"first_visit_title" varchar NOT NULL,
  	"first_visit_bring_title" varchar NOT NULL,
  	"first_visit_find_title" varchar NOT NULL,
  	"faq_eyebrow" varchar NOT NULL,
  	"faq_title" varchar NOT NULL,
  	"cta_kicker" varchar,
  	"cta_title" varchar NOT NULL,
  	"cta_primary_label" varchar NOT NULL,
  	"seo_title" varchar,
  	"seo_description" varchar,
  	"seo_og_image_id" integer,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "pricing_tickets" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"no" varchar,
  	"title" varchar NOT NULL,
  	"price" varchar NOT NULL,
  	"desc" varchar,
  	"stub_left" varchar,
  	"stub_right" varchar,
  	"highlight" boolean
  );
  
  CREATE TABLE "pricing" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"eyebrow" varchar NOT NULL,
  	"title" varchar NOT NULL,
  	"text" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "first_training_who" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"key" "enum_first_training_who_key" NOT NULL,
  	"label" varchar NOT NULL,
  	"sub" varchar
  );
  
  CREATE TABLE "first_training_bring" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "first_training" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"crumb" varchar NOT NULL,
  	"thai" varchar,
  	"title" varchar NOT NULL,
  	"lede" varchar NOT NULL,
  	"image_image_id" integer NOT NULL,
  	"image_alt" varchar,
  	"image_caption" varchar,
  	"image_position" varchar,
  	"ask_label" varchar,
  	"step_who" varchar NOT NULL,
  	"step_when" varchar NOT NULL,
  	"step_done" varchar NOT NULL,
  	"hint" varchar NOT NULL,
  	"empty_text" varchar NOT NULL,
  	"done_title" varchar NOT NULL,
  	"ticket_label" varchar NOT NULL,
  	"ticket_date_label" varchar NOT NULL,
  	"ticket_time_label" varchar NOT NULL,
  	"ticket_place_label" varchar NOT NULL,
  	"ticket_place" varchar NOT NULL,
  	"ticket_stub_left" varchar,
  	"ticket_stub_right" varchar,
  	"buttons_calendar" varchar NOT NULL,
  	"buttons_directions" varchar NOT NULL,
  	"ics_summary" varchar NOT NULL,
  	"ics_location" varchar NOT NULL,
  	"ics_description" varchar,
  	"seo_title" varchar,
  	"seo_description" varchar,
  	"seo_og_image_id" integer,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "blog_page" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"hero_crumb" varchar NOT NULL,
  	"hero_thai" varchar,
  	"hero_title" varchar NOT NULL,
  	"hero_lede" varchar NOT NULL,
  	"featured_post_id" integer,
  	"featured_link_label" varchar NOT NULL,
  	"all_title" varchar NOT NULL,
  	"empty_text" varchar NOT NULL,
  	"ig_kicker" varchar,
  	"ig_button_label" varchar NOT NULL,
  	"article_cta_kicker" varchar,
  	"article_cta_title" varchar NOT NULL,
  	"article_cta_primary_label" varchar NOT NULL,
  	"article_cta_secondary_label" varchar NOT NULL,
  	"related_headings_zapasy" varchar NOT NULL,
  	"related_headings_turnaj" varchar NOT NULL,
  	"related_headings_trening" varchar NOT NULL,
  	"related_headings_klub" varchar NOT NULL,
  	"seo_title" varchar,
  	"seo_description" varchar,
  	"seo_og_image_id" integer,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "media" ADD COLUMN "caption" varchar;
  ALTER TABLE "media" ADD COLUMN "archive_tone" boolean DEFAULT true;
  ALTER TABLE "media" ADD COLUMN "sizes_w480webp_url" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_w480webp_width" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_w480webp_height" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_w480webp_mime_type" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_w480webp_filesize" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_w480webp_filename" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_w480avif_url" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_w480avif_width" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_w480avif_height" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_w480avif_mime_type" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_w480avif_filesize" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_w480avif_filename" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_w800webp_url" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_w800webp_width" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_w800webp_height" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_w800webp_mime_type" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_w800webp_filesize" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_w800webp_filename" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_w800avif_url" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_w800avif_width" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_w800avif_height" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_w800avif_mime_type" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_w800avif_filesize" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_w800avif_filename" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_w1200webp_url" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_w1200webp_width" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_w1200webp_height" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_w1200webp_mime_type" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_w1200webp_filesize" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_w1200webp_filename" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_w1200avif_url" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_w1200avif_width" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_w1200avif_height" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_w1200avif_mime_type" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_w1200avif_filesize" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_w1200avif_filename" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_w1600webp_url" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_w1600webp_width" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_w1600webp_height" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_w1600webp_mime_type" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_w1600webp_filesize" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_w1600webp_filename" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_w1600avif_url" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_w1600avif_width" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_w1600avif_height" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_w1600avif_mime_type" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_w1600avif_filesize" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_w1600avif_filename" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_w1920webp_url" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_w1920webp_width" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_w1920webp_height" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_w1920webp_mime_type" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_w1920webp_filesize" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_w1920webp_filename" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_w1920avif_url" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_w1920avif_width" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_w1920avif_height" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_w1920avif_mime_type" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_w1920avif_filesize" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_w1920avif_filename" varchar;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "trainings_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "schedule_slots_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "trainers_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "fighters_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "timeline_entries_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "posts_id" integer;
  ALTER TABLE "trainings_tags" ADD CONSTRAINT "trainings_tags_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."trainings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "trainings_first_training_audience" ADD CONSTRAINT "trainings_first_training_audience_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."trainings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "schedule_slots" ADD CONSTRAINT "schedule_slots_training_id_trainings_id_fk" FOREIGN KEY ("training_id") REFERENCES "public"."trainings"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "schedule_slots" ADD CONSTRAINT "schedule_slots_trainer_id_trainers_id_fk" FOREIGN KEY ("trainer_id") REFERENCES "public"."trainers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "trainers" ADD CONSTRAINT "trainers_photo_image_id_media_id_fk" FOREIGN KEY ("photo_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "trainers" ADD CONSTRAINT "trainers_fighter_id_fighters_id_fk" FOREIGN KEY ("fighter_id") REFERENCES "public"."fighters"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "fighters_achievements" ADD CONSTRAINT "fighters_achievements_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."fighters"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "fighters" ADD CONSTRAINT "fighters_photo_image_id_media_id_fk" FOREIGN KEY ("photo_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "timeline_entries" ADD CONSTRAINT "timeline_entries_photo_image_id_media_id_fk" FOREIGN KEY ("photo_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "posts_tags" ADD CONSTRAINT "posts_tags_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "posts" ADD CONSTRAINT "posts_cover_image_id_media_id_fk" FOREIGN KEY ("cover_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "posts" ADD CONSTRAINT "posts_seo_og_image_id_media_id_fk" FOREIGN KEY ("seo_og_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_posts_v_version_tags" ADD CONSTRAINT "_posts_v_version_tags_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_posts_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_posts_v" ADD CONSTRAINT "_posts_v_parent_id_posts_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."posts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_posts_v" ADD CONSTRAINT "_posts_v_version_cover_image_id_media_id_fk" FOREIGN KEY ("version_cover_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_posts_v" ADD CONSTRAINT "_posts_v_version_seo_og_image_id_media_id_fk" FOREIGN KEY ("version_seo_og_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "site" ADD CONSTRAINT "site_seo_og_image_id_media_id_fk" FOREIGN KEY ("seo_og_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "home_story_facts" ADD CONSTRAINT "home_story_facts_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."home"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "home_chapters_links" ADD CONSTRAINT "home_chapters_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."home_chapters"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "home_chapters" ADD CONSTRAINT "home_chapters_image_image_id_media_id_fk" FOREIGN KEY ("image_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "home_chapters" ADD CONSTRAINT "home_chapters_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."home"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "home_sheet_frames" ADD CONSTRAINT "home_sheet_frames_photo_image_id_media_id_fk" FOREIGN KEY ("photo_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "home_sheet_frames" ADD CONSTRAINT "home_sheet_frames_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."home"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "home" ADD CONSTRAINT "home_hero_video_id_media_id_fk" FOREIGN KEY ("hero_video_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "home" ADD CONSTRAINT "home_hero_poster_id_media_id_fk" FOREIGN KEY ("hero_poster_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "home" ADD CONSTRAINT "home_hero_side_left_image_id_media_id_fk" FOREIGN KEY ("hero_side_left_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "home" ADD CONSTRAINT "home_hero_side_right_image_id_media_id_fk" FOREIGN KEY ("hero_side_right_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "home" ADD CONSTRAINT "home_seo_og_image_id_media_id_fk" FOREIGN KEY ("seo_og_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "club_rules_rules" ADD CONSTRAINT "club_rules_rules_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."club_rules"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "club_rules" ADD CONSTRAINT "club_rules_image_image_id_media_id_fk" FOREIGN KEY ("image_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "tournament_stats" ADD CONSTRAINT "tournament_stats_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."tournament"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "tournament" ADD CONSTRAINT "tournament_image_image_id_media_id_fk" FOREIGN KEY ("image_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "quiz_questions_options" ADD CONSTRAINT "quiz_questions_options_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."quiz_questions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "quiz_questions" ADD CONSTRAINT "quiz_questions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."quiz"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "quiz_rels" ADD CONSTRAINT "quiz_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."quiz"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "quiz_rels" ADD CONSTRAINT "quiz_rels_trainings_fk" FOREIGN KEY ("trainings_id") REFERENCES "public"."trainings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "city_support" ADD CONSTRAINT "city_support_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "directions_modes_mhd_steps" ADD CONSTRAINT "directions_modes_mhd_steps_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."directions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "directions_modes_peso_steps" ADD CONSTRAINT "directions_modes_peso_steps_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."directions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "directions_modes_auto_steps" ADD CONSTRAINT "directions_modes_auto_steps_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."directions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "trainings_page_closures" ADD CONSTRAINT "trainings_page_closures_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."trainings_page"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "trainings_page_rounds_items" ADD CONSTRAINT "trainings_page_rounds_items_photo_image_id_media_id_fk" FOREIGN KEY ("photo_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "trainings_page_rounds_items" ADD CONSTRAINT "trainings_page_rounds_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."trainings_page"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "trainings_page_first_visit_bring" ADD CONSTRAINT "trainings_page_first_visit_bring_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."trainings_page"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "trainings_page_first_visit_find" ADD CONSTRAINT "trainings_page_first_visit_find_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."trainings_page"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "trainings_page_faq_items" ADD CONSTRAINT "trainings_page_faq_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."trainings_page"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "trainings_page" ADD CONSTRAINT "trainings_page_hero_image_image_id_media_id_fk" FOREIGN KEY ("hero_image_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "trainings_page" ADD CONSTRAINT "trainings_page_seo_og_image_id_media_id_fk" FOREIGN KEY ("seo_og_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pricing_tickets" ADD CONSTRAINT "pricing_tickets_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pricing"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "first_training_who" ADD CONSTRAINT "first_training_who_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."first_training"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "first_training_bring" ADD CONSTRAINT "first_training_bring_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."first_training"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "first_training" ADD CONSTRAINT "first_training_image_image_id_media_id_fk" FOREIGN KEY ("image_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "first_training" ADD CONSTRAINT "first_training_seo_og_image_id_media_id_fk" FOREIGN KEY ("seo_og_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "blog_page" ADD CONSTRAINT "blog_page_featured_post_id_posts_id_fk" FOREIGN KEY ("featured_post_id") REFERENCES "public"."posts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "blog_page" ADD CONSTRAINT "blog_page_seo_og_image_id_media_id_fk" FOREIGN KEY ("seo_og_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "trainings_tags_order_idx" ON "trainings_tags" USING btree ("_order");
  CREATE INDEX "trainings_tags_parent_id_idx" ON "trainings_tags" USING btree ("_parent_id");
  CREATE INDEX "trainings_first_training_audience_order_idx" ON "trainings_first_training_audience" USING btree ("order");
  CREATE INDEX "trainings_first_training_audience_parent_idx" ON "trainings_first_training_audience" USING btree ("parent_id");
  CREATE UNIQUE INDEX "trainings_slug_idx" ON "trainings" USING btree ("slug");
  CREATE INDEX "trainings_updated_at_idx" ON "trainings" USING btree ("updated_at");
  CREATE INDEX "trainings_created_at_idx" ON "trainings" USING btree ("created_at");
  CREATE INDEX "schedule_slots_training_idx" ON "schedule_slots" USING btree ("training_id");
  CREATE INDEX "schedule_slots_trainer_idx" ON "schedule_slots" USING btree ("trainer_id");
  CREATE INDEX "schedule_slots_updated_at_idx" ON "schedule_slots" USING btree ("updated_at");
  CREATE INDEX "schedule_slots_created_at_idx" ON "schedule_slots" USING btree ("created_at");
  CREATE INDEX "trainers_photo_photo_image_idx" ON "trainers" USING btree ("photo_image_id");
  CREATE INDEX "trainers_fighter_idx" ON "trainers" USING btree ("fighter_id");
  CREATE INDEX "trainers_updated_at_idx" ON "trainers" USING btree ("updated_at");
  CREATE INDEX "trainers_created_at_idx" ON "trainers" USING btree ("created_at");
  CREATE INDEX "fighters_achievements_order_idx" ON "fighters_achievements" USING btree ("_order");
  CREATE INDEX "fighters_achievements_parent_id_idx" ON "fighters_achievements" USING btree ("_parent_id");
  CREATE INDEX "fighters_photo_photo_image_idx" ON "fighters" USING btree ("photo_image_id");
  CREATE INDEX "fighters_updated_at_idx" ON "fighters" USING btree ("updated_at");
  CREATE INDEX "fighters_created_at_idx" ON "fighters" USING btree ("created_at");
  CREATE INDEX "timeline_entries_photo_photo_image_idx" ON "timeline_entries" USING btree ("photo_image_id");
  CREATE INDEX "timeline_entries_updated_at_idx" ON "timeline_entries" USING btree ("updated_at");
  CREATE INDEX "timeline_entries_created_at_idx" ON "timeline_entries" USING btree ("created_at");
  CREATE INDEX "posts_tags_order_idx" ON "posts_tags" USING btree ("_order");
  CREATE INDEX "posts_tags_parent_id_idx" ON "posts_tags" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "posts_slug_idx" ON "posts" USING btree ("slug");
  CREATE INDEX "posts_cover_cover_image_idx" ON "posts" USING btree ("cover_image_id");
  CREATE INDEX "posts_seo_seo_og_image_idx" ON "posts" USING btree ("seo_og_image_id");
  CREATE INDEX "posts_updated_at_idx" ON "posts" USING btree ("updated_at");
  CREATE INDEX "posts_created_at_idx" ON "posts" USING btree ("created_at");
  CREATE INDEX "posts__status_idx" ON "posts" USING btree ("_status");
  CREATE INDEX "_posts_v_version_tags_order_idx" ON "_posts_v_version_tags" USING btree ("_order");
  CREATE INDEX "_posts_v_version_tags_parent_id_idx" ON "_posts_v_version_tags" USING btree ("_parent_id");
  CREATE INDEX "_posts_v_parent_idx" ON "_posts_v" USING btree ("parent_id");
  CREATE INDEX "_posts_v_version_version_slug_idx" ON "_posts_v" USING btree ("version_slug");
  CREATE INDEX "_posts_v_version_cover_version_cover_image_idx" ON "_posts_v" USING btree ("version_cover_image_id");
  CREATE INDEX "_posts_v_version_seo_version_seo_og_image_idx" ON "_posts_v" USING btree ("version_seo_og_image_id");
  CREATE INDEX "_posts_v_version_version_updated_at_idx" ON "_posts_v" USING btree ("version_updated_at");
  CREATE INDEX "_posts_v_version_version_created_at_idx" ON "_posts_v" USING btree ("version_created_at");
  CREATE INDEX "_posts_v_version_version__status_idx" ON "_posts_v" USING btree ("version__status");
  CREATE INDEX "_posts_v_created_at_idx" ON "_posts_v" USING btree ("created_at");
  CREATE INDEX "_posts_v_updated_at_idx" ON "_posts_v" USING btree ("updated_at");
  CREATE INDEX "_posts_v_latest_idx" ON "_posts_v" USING btree ("latest");
  CREATE INDEX "site_seo_seo_og_image_idx" ON "site" USING btree ("seo_og_image_id");
  CREATE INDEX "home_story_facts_order_idx" ON "home_story_facts" USING btree ("_order");
  CREATE INDEX "home_story_facts_parent_id_idx" ON "home_story_facts" USING btree ("_parent_id");
  CREATE INDEX "home_chapters_links_order_idx" ON "home_chapters_links" USING btree ("_order");
  CREATE INDEX "home_chapters_links_parent_id_idx" ON "home_chapters_links" USING btree ("_parent_id");
  CREATE INDEX "home_chapters_order_idx" ON "home_chapters" USING btree ("_order");
  CREATE INDEX "home_chapters_parent_id_idx" ON "home_chapters" USING btree ("_parent_id");
  CREATE INDEX "home_chapters_image_image_image_idx" ON "home_chapters" USING btree ("image_image_id");
  CREATE INDEX "home_sheet_frames_order_idx" ON "home_sheet_frames" USING btree ("_order");
  CREATE INDEX "home_sheet_frames_parent_id_idx" ON "home_sheet_frames" USING btree ("_parent_id");
  CREATE INDEX "home_sheet_frames_photo_photo_image_idx" ON "home_sheet_frames" USING btree ("photo_image_id");
  CREATE INDEX "home_hero_hero_video_idx" ON "home" USING btree ("hero_video_id");
  CREATE INDEX "home_hero_hero_poster_idx" ON "home" USING btree ("hero_poster_id");
  CREATE INDEX "home_hero_side_left_hero_side_left_image_idx" ON "home" USING btree ("hero_side_left_image_id");
  CREATE INDEX "home_hero_side_right_hero_side_right_image_idx" ON "home" USING btree ("hero_side_right_image_id");
  CREATE INDEX "home_seo_seo_og_image_idx" ON "home" USING btree ("seo_og_image_id");
  CREATE INDEX "club_rules_rules_order_idx" ON "club_rules_rules" USING btree ("_order");
  CREATE INDEX "club_rules_rules_parent_id_idx" ON "club_rules_rules" USING btree ("_parent_id");
  CREATE INDEX "club_rules_image_image_image_idx" ON "club_rules" USING btree ("image_image_id");
  CREATE INDEX "tournament_stats_order_idx" ON "tournament_stats" USING btree ("_order");
  CREATE INDEX "tournament_stats_parent_id_idx" ON "tournament_stats" USING btree ("_parent_id");
  CREATE INDEX "tournament_image_image_image_idx" ON "tournament" USING btree ("image_image_id");
  CREATE INDEX "quiz_questions_options_order_idx" ON "quiz_questions_options" USING btree ("_order");
  CREATE INDEX "quiz_questions_options_parent_id_idx" ON "quiz_questions_options" USING btree ("_parent_id");
  CREATE INDEX "quiz_questions_order_idx" ON "quiz_questions" USING btree ("_order");
  CREATE INDEX "quiz_questions_parent_id_idx" ON "quiz_questions" USING btree ("_parent_id");
  CREATE INDEX "quiz_rels_order_idx" ON "quiz_rels" USING btree ("order");
  CREATE INDEX "quiz_rels_parent_idx" ON "quiz_rels" USING btree ("parent_id");
  CREATE INDEX "quiz_rels_path_idx" ON "quiz_rels" USING btree ("path");
  CREATE INDEX "quiz_rels_trainings_id_idx" ON "quiz_rels" USING btree ("trainings_id");
  CREATE INDEX "city_support_logo_idx" ON "city_support" USING btree ("logo_id");
  CREATE INDEX "directions_modes_mhd_steps_order_idx" ON "directions_modes_mhd_steps" USING btree ("_order");
  CREATE INDEX "directions_modes_mhd_steps_parent_id_idx" ON "directions_modes_mhd_steps" USING btree ("_parent_id");
  CREATE INDEX "directions_modes_peso_steps_order_idx" ON "directions_modes_peso_steps" USING btree ("_order");
  CREATE INDEX "directions_modes_peso_steps_parent_id_idx" ON "directions_modes_peso_steps" USING btree ("_parent_id");
  CREATE INDEX "directions_modes_auto_steps_order_idx" ON "directions_modes_auto_steps" USING btree ("_order");
  CREATE INDEX "directions_modes_auto_steps_parent_id_idx" ON "directions_modes_auto_steps" USING btree ("_parent_id");
  CREATE INDEX "trainings_page_closures_order_idx" ON "trainings_page_closures" USING btree ("_order");
  CREATE INDEX "trainings_page_closures_parent_id_idx" ON "trainings_page_closures" USING btree ("_parent_id");
  CREATE INDEX "trainings_page_rounds_items_order_idx" ON "trainings_page_rounds_items" USING btree ("_order");
  CREATE INDEX "trainings_page_rounds_items_parent_id_idx" ON "trainings_page_rounds_items" USING btree ("_parent_id");
  CREATE INDEX "trainings_page_rounds_items_photo_photo_image_idx" ON "trainings_page_rounds_items" USING btree ("photo_image_id");
  CREATE INDEX "trainings_page_first_visit_bring_order_idx" ON "trainings_page_first_visit_bring" USING btree ("_order");
  CREATE INDEX "trainings_page_first_visit_bring_parent_id_idx" ON "trainings_page_first_visit_bring" USING btree ("_parent_id");
  CREATE INDEX "trainings_page_first_visit_find_order_idx" ON "trainings_page_first_visit_find" USING btree ("_order");
  CREATE INDEX "trainings_page_first_visit_find_parent_id_idx" ON "trainings_page_first_visit_find" USING btree ("_parent_id");
  CREATE INDEX "trainings_page_faq_items_order_idx" ON "trainings_page_faq_items" USING btree ("_order");
  CREATE INDEX "trainings_page_faq_items_parent_id_idx" ON "trainings_page_faq_items" USING btree ("_parent_id");
  CREATE INDEX "trainings_page_hero_image_hero_image_image_idx" ON "trainings_page" USING btree ("hero_image_image_id");
  CREATE INDEX "trainings_page_seo_seo_og_image_idx" ON "trainings_page" USING btree ("seo_og_image_id");
  CREATE INDEX "pricing_tickets_order_idx" ON "pricing_tickets" USING btree ("_order");
  CREATE INDEX "pricing_tickets_parent_id_idx" ON "pricing_tickets" USING btree ("_parent_id");
  CREATE INDEX "first_training_who_order_idx" ON "first_training_who" USING btree ("_order");
  CREATE INDEX "first_training_who_parent_id_idx" ON "first_training_who" USING btree ("_parent_id");
  CREATE INDEX "first_training_bring_order_idx" ON "first_training_bring" USING btree ("_order");
  CREATE INDEX "first_training_bring_parent_id_idx" ON "first_training_bring" USING btree ("_parent_id");
  CREATE INDEX "first_training_image_image_image_idx" ON "first_training" USING btree ("image_image_id");
  CREATE INDEX "first_training_seo_seo_og_image_idx" ON "first_training" USING btree ("seo_og_image_id");
  CREATE INDEX "blog_page_featured_post_idx" ON "blog_page" USING btree ("featured_post_id");
  CREATE INDEX "blog_page_seo_seo_og_image_idx" ON "blog_page" USING btree ("seo_og_image_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_trainings_fk" FOREIGN KEY ("trainings_id") REFERENCES "public"."trainings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_schedule_slots_fk" FOREIGN KEY ("schedule_slots_id") REFERENCES "public"."schedule_slots"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_trainers_fk" FOREIGN KEY ("trainers_id") REFERENCES "public"."trainers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_fighters_fk" FOREIGN KEY ("fighters_id") REFERENCES "public"."fighters"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_timeline_entries_fk" FOREIGN KEY ("timeline_entries_id") REFERENCES "public"."timeline_entries"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_posts_fk" FOREIGN KEY ("posts_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "media_sizes_w480webp_sizes_w480webp_filename_idx" ON "media" USING btree ("sizes_w480webp_filename");
  CREATE INDEX "media_sizes_w480avif_sizes_w480avif_filename_idx" ON "media" USING btree ("sizes_w480avif_filename");
  CREATE INDEX "media_sizes_w800webp_sizes_w800webp_filename_idx" ON "media" USING btree ("sizes_w800webp_filename");
  CREATE INDEX "media_sizes_w800avif_sizes_w800avif_filename_idx" ON "media" USING btree ("sizes_w800avif_filename");
  CREATE INDEX "media_sizes_w1200webp_sizes_w1200webp_filename_idx" ON "media" USING btree ("sizes_w1200webp_filename");
  CREATE INDEX "media_sizes_w1200avif_sizes_w1200avif_filename_idx" ON "media" USING btree ("sizes_w1200avif_filename");
  CREATE INDEX "media_sizes_w1600webp_sizes_w1600webp_filename_idx" ON "media" USING btree ("sizes_w1600webp_filename");
  CREATE INDEX "media_sizes_w1600avif_sizes_w1600avif_filename_idx" ON "media" USING btree ("sizes_w1600avif_filename");
  CREATE INDEX "media_sizes_w1920webp_sizes_w1920webp_filename_idx" ON "media" USING btree ("sizes_w1920webp_filename");
  CREATE INDEX "media_sizes_w1920avif_sizes_w1920avif_filename_idx" ON "media" USING btree ("sizes_w1920avif_filename");
  CREATE INDEX "payload_locked_documents_rels_trainings_id_idx" ON "payload_locked_documents_rels" USING btree ("trainings_id");
  CREATE INDEX "payload_locked_documents_rels_schedule_slots_id_idx" ON "payload_locked_documents_rels" USING btree ("schedule_slots_id");
  CREATE INDEX "payload_locked_documents_rels_trainers_id_idx" ON "payload_locked_documents_rels" USING btree ("trainers_id");
  CREATE INDEX "payload_locked_documents_rels_fighters_id_idx" ON "payload_locked_documents_rels" USING btree ("fighters_id");
  CREATE INDEX "payload_locked_documents_rels_timeline_entries_id_idx" ON "payload_locked_documents_rels" USING btree ("timeline_entries_id");
  CREATE INDEX "payload_locked_documents_rels_posts_id_idx" ON "payload_locked_documents_rels" USING btree ("posts_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "trainings_tags" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "trainings_first_training_audience" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "trainings" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "schedule_slots" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "trainers" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "fighters_achievements" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "fighters" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "timeline_entries" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "posts_tags" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "posts" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_posts_v_version_tags" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_posts_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "site" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "home_story_facts" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "home_chapters_links" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "home_chapters" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "home_sheet_frames" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "home" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "club_rules_rules" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "club_rules" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "tournament_stats" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "tournament" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "quiz_questions_options" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "quiz_questions" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "quiz" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "quiz_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "city_support" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "directions_modes_mhd_steps" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "directions_modes_peso_steps" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "directions_modes_auto_steps" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "directions" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "trainings_page_closures" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "trainings_page_rounds_items" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "trainings_page_first_visit_bring" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "trainings_page_first_visit_find" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "trainings_page_faq_items" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "trainings_page" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "pricing_tickets" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "pricing" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "first_training_who" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "first_training_bring" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "first_training" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "blog_page" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "trainings_tags" CASCADE;
  DROP TABLE "trainings_first_training_audience" CASCADE;
  DROP TABLE "trainings" CASCADE;
  DROP TABLE "schedule_slots" CASCADE;
  DROP TABLE "trainers" CASCADE;
  DROP TABLE "fighters_achievements" CASCADE;
  DROP TABLE "fighters" CASCADE;
  DROP TABLE "timeline_entries" CASCADE;
  DROP TABLE "posts_tags" CASCADE;
  DROP TABLE "posts" CASCADE;
  DROP TABLE "_posts_v_version_tags" CASCADE;
  DROP TABLE "_posts_v" CASCADE;
  DROP TABLE "site" CASCADE;
  DROP TABLE "home_story_facts" CASCADE;
  DROP TABLE "home_chapters_links" CASCADE;
  DROP TABLE "home_chapters" CASCADE;
  DROP TABLE "home_sheet_frames" CASCADE;
  DROP TABLE "home" CASCADE;
  DROP TABLE "club_rules_rules" CASCADE;
  DROP TABLE "club_rules" CASCADE;
  DROP TABLE "tournament_stats" CASCADE;
  DROP TABLE "tournament" CASCADE;
  DROP TABLE "quiz_questions_options" CASCADE;
  DROP TABLE "quiz_questions" CASCADE;
  DROP TABLE "quiz" CASCADE;
  DROP TABLE "quiz_rels" CASCADE;
  DROP TABLE "city_support" CASCADE;
  DROP TABLE "directions_modes_mhd_steps" CASCADE;
  DROP TABLE "directions_modes_peso_steps" CASCADE;
  DROP TABLE "directions_modes_auto_steps" CASCADE;
  DROP TABLE "directions" CASCADE;
  DROP TABLE "trainings_page_closures" CASCADE;
  DROP TABLE "trainings_page_rounds_items" CASCADE;
  DROP TABLE "trainings_page_first_visit_bring" CASCADE;
  DROP TABLE "trainings_page_first_visit_find" CASCADE;
  DROP TABLE "trainings_page_faq_items" CASCADE;
  DROP TABLE "trainings_page" CASCADE;
  DROP TABLE "pricing_tickets" CASCADE;
  DROP TABLE "pricing" CASCADE;
  DROP TABLE "first_training_who" CASCADE;
  DROP TABLE "first_training_bring" CASCADE;
  DROP TABLE "first_training" CASCADE;
  DROP TABLE "blog_page" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_trainings_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_schedule_slots_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_trainers_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_fighters_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_timeline_entries_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_posts_fk";
  
  DROP INDEX "media_sizes_w480webp_sizes_w480webp_filename_idx";
  DROP INDEX "media_sizes_w480avif_sizes_w480avif_filename_idx";
  DROP INDEX "media_sizes_w800webp_sizes_w800webp_filename_idx";
  DROP INDEX "media_sizes_w800avif_sizes_w800avif_filename_idx";
  DROP INDEX "media_sizes_w1200webp_sizes_w1200webp_filename_idx";
  DROP INDEX "media_sizes_w1200avif_sizes_w1200avif_filename_idx";
  DROP INDEX "media_sizes_w1600webp_sizes_w1600webp_filename_idx";
  DROP INDEX "media_sizes_w1600avif_sizes_w1600avif_filename_idx";
  DROP INDEX "media_sizes_w1920webp_sizes_w1920webp_filename_idx";
  DROP INDEX "media_sizes_w1920avif_sizes_w1920avif_filename_idx";
  DROP INDEX "payload_locked_documents_rels_trainings_id_idx";
  DROP INDEX "payload_locked_documents_rels_schedule_slots_id_idx";
  DROP INDEX "payload_locked_documents_rels_trainers_id_idx";
  DROP INDEX "payload_locked_documents_rels_fighters_id_idx";
  DROP INDEX "payload_locked_documents_rels_timeline_entries_id_idx";
  DROP INDEX "payload_locked_documents_rels_posts_id_idx";
  ALTER TABLE "media" DROP COLUMN "caption";
  ALTER TABLE "media" DROP COLUMN "archive_tone";
  ALTER TABLE "media" DROP COLUMN "sizes_w480webp_url";
  ALTER TABLE "media" DROP COLUMN "sizes_w480webp_width";
  ALTER TABLE "media" DROP COLUMN "sizes_w480webp_height";
  ALTER TABLE "media" DROP COLUMN "sizes_w480webp_mime_type";
  ALTER TABLE "media" DROP COLUMN "sizes_w480webp_filesize";
  ALTER TABLE "media" DROP COLUMN "sizes_w480webp_filename";
  ALTER TABLE "media" DROP COLUMN "sizes_w480avif_url";
  ALTER TABLE "media" DROP COLUMN "sizes_w480avif_width";
  ALTER TABLE "media" DROP COLUMN "sizes_w480avif_height";
  ALTER TABLE "media" DROP COLUMN "sizes_w480avif_mime_type";
  ALTER TABLE "media" DROP COLUMN "sizes_w480avif_filesize";
  ALTER TABLE "media" DROP COLUMN "sizes_w480avif_filename";
  ALTER TABLE "media" DROP COLUMN "sizes_w800webp_url";
  ALTER TABLE "media" DROP COLUMN "sizes_w800webp_width";
  ALTER TABLE "media" DROP COLUMN "sizes_w800webp_height";
  ALTER TABLE "media" DROP COLUMN "sizes_w800webp_mime_type";
  ALTER TABLE "media" DROP COLUMN "sizes_w800webp_filesize";
  ALTER TABLE "media" DROP COLUMN "sizes_w800webp_filename";
  ALTER TABLE "media" DROP COLUMN "sizes_w800avif_url";
  ALTER TABLE "media" DROP COLUMN "sizes_w800avif_width";
  ALTER TABLE "media" DROP COLUMN "sizes_w800avif_height";
  ALTER TABLE "media" DROP COLUMN "sizes_w800avif_mime_type";
  ALTER TABLE "media" DROP COLUMN "sizes_w800avif_filesize";
  ALTER TABLE "media" DROP COLUMN "sizes_w800avif_filename";
  ALTER TABLE "media" DROP COLUMN "sizes_w1200webp_url";
  ALTER TABLE "media" DROP COLUMN "sizes_w1200webp_width";
  ALTER TABLE "media" DROP COLUMN "sizes_w1200webp_height";
  ALTER TABLE "media" DROP COLUMN "sizes_w1200webp_mime_type";
  ALTER TABLE "media" DROP COLUMN "sizes_w1200webp_filesize";
  ALTER TABLE "media" DROP COLUMN "sizes_w1200webp_filename";
  ALTER TABLE "media" DROP COLUMN "sizes_w1200avif_url";
  ALTER TABLE "media" DROP COLUMN "sizes_w1200avif_width";
  ALTER TABLE "media" DROP COLUMN "sizes_w1200avif_height";
  ALTER TABLE "media" DROP COLUMN "sizes_w1200avif_mime_type";
  ALTER TABLE "media" DROP COLUMN "sizes_w1200avif_filesize";
  ALTER TABLE "media" DROP COLUMN "sizes_w1200avif_filename";
  ALTER TABLE "media" DROP COLUMN "sizes_w1600webp_url";
  ALTER TABLE "media" DROP COLUMN "sizes_w1600webp_width";
  ALTER TABLE "media" DROP COLUMN "sizes_w1600webp_height";
  ALTER TABLE "media" DROP COLUMN "sizes_w1600webp_mime_type";
  ALTER TABLE "media" DROP COLUMN "sizes_w1600webp_filesize";
  ALTER TABLE "media" DROP COLUMN "sizes_w1600webp_filename";
  ALTER TABLE "media" DROP COLUMN "sizes_w1600avif_url";
  ALTER TABLE "media" DROP COLUMN "sizes_w1600avif_width";
  ALTER TABLE "media" DROP COLUMN "sizes_w1600avif_height";
  ALTER TABLE "media" DROP COLUMN "sizes_w1600avif_mime_type";
  ALTER TABLE "media" DROP COLUMN "sizes_w1600avif_filesize";
  ALTER TABLE "media" DROP COLUMN "sizes_w1600avif_filename";
  ALTER TABLE "media" DROP COLUMN "sizes_w1920webp_url";
  ALTER TABLE "media" DROP COLUMN "sizes_w1920webp_width";
  ALTER TABLE "media" DROP COLUMN "sizes_w1920webp_height";
  ALTER TABLE "media" DROP COLUMN "sizes_w1920webp_mime_type";
  ALTER TABLE "media" DROP COLUMN "sizes_w1920webp_filesize";
  ALTER TABLE "media" DROP COLUMN "sizes_w1920webp_filename";
  ALTER TABLE "media" DROP COLUMN "sizes_w1920avif_url";
  ALTER TABLE "media" DROP COLUMN "sizes_w1920avif_width";
  ALTER TABLE "media" DROP COLUMN "sizes_w1920avif_height";
  ALTER TABLE "media" DROP COLUMN "sizes_w1920avif_mime_type";
  ALTER TABLE "media" DROP COLUMN "sizes_w1920avif_filesize";
  ALTER TABLE "media" DROP COLUMN "sizes_w1920avif_filename";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "trainings_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "schedule_slots_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "trainers_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "fighters_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "timeline_entries_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "posts_id";
  DROP TYPE "public"."enum_trainings_first_training_audience";
  DROP TYPE "public"."enum_trainings_category";
  DROP TYPE "public"."enum_schedule_slots_weekday";
  DROP TYPE "public"."enum_posts_category";
  DROP TYPE "public"."enum_posts_status";
  DROP TYPE "public"."enum__posts_v_version_category";
  DROP TYPE "public"."enum__posts_v_version_status";
  DROP TYPE "public"."enum_home_chapters_links_site_link";
  DROP TYPE "public"."enum_home_chapters_layout";
  DROP TYPE "public"."enum_first_training_who_key";`)
}
