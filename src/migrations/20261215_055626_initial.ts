import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_rooms_status" AS ENUM('open', 'drawn');
  CREATE TYPE "public"."enum_rooms_theme" AS ENUM('sleigh', 'cabin', 'snow');
  CREATE TYPE "public"."enum__rooms_v_version_status" AS ENUM('open', 'drawn');
  CREATE TYPE "public"."enum__rooms_v_version_theme" AS ENUM('sleigh', 'cabin', 'snow');
  CREATE TYPE "public"."enum_santa_notes_kind" AS ENUM('question', 'reaction');
  CREATE TYPE "public"."enum_santa_notes_reaction" AS ENUM('Love it', 'Great idea', 'Noted', 'clear');
  CREATE TYPE "public"."enum__santa_notes_v_version_kind" AS ENUM('question', 'reaction');
  CREATE TYPE "public"."enum__santa_notes_v_version_reaction" AS ENUM('Love it', 'Great idea', 'Noted', 'clear');
  CREATE TYPE "public"."enum_payload_llm_instructions_entity_type" AS ENUM('collection', 'global');
  CREATE TABLE "admins_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL,
  	"refresh_count" numeric,
  	"refreshed_at" timestamp(3) with time zone,
  	"label" varchar,
  	"type" varchar,
  	"metadata" jsonb
  );
  
  CREATE TABLE "admins" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "admins_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid,
  	"users_id" uuid
  );
  
  CREATE TABLE "users_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL,
  	"refresh_count" numeric,
  	"refreshed_at" timestamp(3) with time zone,
  	"label" varchar,
  	"type" varchar,
  	"metadata" jsonb
  );
  
  CREATE TABLE "users" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"name" varchar NOT NULL,
  	"is_active" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "users_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid,
  	"users_id" uuid
  );
  
  CREATE TABLE "rooms_exclusions" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"first_id" uuid NOT NULL,
  	"second_id" uuid NOT NULL
  );
  
  CREATE TABLE "rooms" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"name" varchar NOT NULL,
  	"code" varchar NOT NULL,
  	"owner_id" uuid NOT NULL,
  	"status" "enum_rooms_status" DEFAULT 'open' NOT NULL,
  	"exchange_date" timestamp(3) with time zone,
  	"theme" "enum_rooms_theme" DEFAULT 'sleigh',
  	"invites_closed" boolean,
  	"reminder" varchar,
  	"budget" numeric,
  	"message" varchar,
  	"drawn_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "rooms_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" uuid,
  	"admins_id" uuid
  );
  
  CREATE TABLE "_rooms_v_version_exclusions" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"first_id" uuid NOT NULL,
  	"second_id" uuid NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_rooms_v" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"parent_id" uuid,
  	"version_name" varchar NOT NULL,
  	"version_code" varchar NOT NULL,
  	"version_owner_id" uuid NOT NULL,
  	"version_status" "enum__rooms_v_version_status" DEFAULT 'open' NOT NULL,
  	"version_exchange_date" timestamp(3) with time zone,
  	"version_theme" "enum__rooms_v_version_theme" DEFAULT 'sleigh',
  	"version_invites_closed" boolean,
  	"version_reminder" varchar,
  	"version_budget" numeric,
  	"version_message" varchar,
  	"version_drawn_at" timestamp(3) with time zone,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_rooms_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" uuid,
  	"admins_id" uuid
  );
  
  CREATE TABLE "participants_gift_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"title" varchar NOT NULL,
  	"link" varchar NOT NULL,
  	"image" varchar,
  	"price" numeric
  );
  
  CREATE TABLE "participants" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"room_id" uuid NOT NULL,
  	"user_id" uuid NOT NULL,
  	"display_name" varchar NOT NULL,
  	"wishes" varchar,
  	"favorites" varchar,
  	"avoid" varchar,
  	"delivery_notes" varchar,
  	"assigned_to_id" uuid,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "participants_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid,
  	"users_id" uuid
  );
  
  CREATE TABLE "_participants_v_version_gift_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"key" varchar NOT NULL,
  	"title" varchar NOT NULL,
  	"link" varchar NOT NULL,
  	"image" varchar,
  	"price" numeric,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_participants_v" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"parent_id" uuid,
  	"version_room_id" uuid NOT NULL,
  	"version_user_id" uuid NOT NULL,
  	"version_display_name" varchar NOT NULL,
  	"version_wishes" varchar,
  	"version_favorites" varchar,
  	"version_avoid" varchar,
  	"version_delivery_notes" varchar,
  	"version_assigned_to_id" uuid,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_participants_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid,
  	"users_id" uuid
  );
  
  CREATE TABLE "santa_notes" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"recipient_id" uuid NOT NULL,
  	"kind" "enum_santa_notes_kind" NOT NULL,
  	"item" varchar,
  	"reaction" "enum_santa_notes_reaction",
  	"question" varchar,
  	"answer" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "santa_notes_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid,
  	"users_id" uuid
  );
  
  CREATE TABLE "_santa_notes_v" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"parent_id" uuid,
  	"version_recipient_id" uuid NOT NULL,
  	"version_kind" "enum__santa_notes_v_version_kind" NOT NULL,
  	"version_item" varchar,
  	"version_reaction" "enum__santa_notes_v_version_reaction",
  	"version_question" varchar,
  	"version_answer" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_santa_notes_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid,
  	"users_id" uuid
  );
  
  CREATE TABLE "payload_kv" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"key" varchar NOT NULL,
  	"data" jsonb NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid,
  	"users_id" uuid,
  	"rooms_id" uuid,
  	"participants_id" uuid,
  	"santa_notes_id" uuid
  );
  
  CREATE TABLE "payload_preferences" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid,
  	"users_id" uuid
  );
  
  CREATE TABLE "payload_migrations" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_llm_instructions" (
  	"id" varchar PRIMARY KEY NOT NULL,
  	"entity_slug" varchar NOT NULL,
  	"entity_type" "enum_payload_llm_instructions_entity_type" NOT NULL,
  	"additional_instructions" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_llm_instructions_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" varchar NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid,
  	"users_id" uuid
  );
  
  ALTER TABLE "admins_sessions" ADD CONSTRAINT "admins_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "admins_rels" ADD CONSTRAINT "admins_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "admins_rels" ADD CONSTRAINT "admins_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "admins_rels" ADD CONSTRAINT "admins_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "users_sessions" ADD CONSTRAINT "users_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "users_rels" ADD CONSTRAINT "users_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "users_rels" ADD CONSTRAINT "users_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "users_rels" ADD CONSTRAINT "users_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rooms_exclusions" ADD CONSTRAINT "rooms_exclusions_first_id_participants_id_fk" FOREIGN KEY ("first_id") REFERENCES "public"."participants"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rooms_exclusions" ADD CONSTRAINT "rooms_exclusions_second_id_participants_id_fk" FOREIGN KEY ("second_id") REFERENCES "public"."participants"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rooms_exclusions" ADD CONSTRAINT "rooms_exclusions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."rooms"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rooms" ADD CONSTRAINT "rooms_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rooms_rels" ADD CONSTRAINT "rooms_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."rooms"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rooms_rels" ADD CONSTRAINT "rooms_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rooms_rels" ADD CONSTRAINT "rooms_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rooms_v_version_exclusions" ADD CONSTRAINT "_rooms_v_version_exclusions_first_id_participants_id_fk" FOREIGN KEY ("first_id") REFERENCES "public"."participants"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_rooms_v_version_exclusions" ADD CONSTRAINT "_rooms_v_version_exclusions_second_id_participants_id_fk" FOREIGN KEY ("second_id") REFERENCES "public"."participants"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_rooms_v_version_exclusions" ADD CONSTRAINT "_rooms_v_version_exclusions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_rooms_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rooms_v" ADD CONSTRAINT "_rooms_v_parent_id_rooms_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."rooms"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_rooms_v" ADD CONSTRAINT "_rooms_v_version_owner_id_users_id_fk" FOREIGN KEY ("version_owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_rooms_v_rels" ADD CONSTRAINT "_rooms_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_rooms_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rooms_v_rels" ADD CONSTRAINT "_rooms_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rooms_v_rels" ADD CONSTRAINT "_rooms_v_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "participants_gift_links" ADD CONSTRAINT "participants_gift_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."participants"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "participants" ADD CONSTRAINT "participants_room_id_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."rooms"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "participants" ADD CONSTRAINT "participants_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "participants" ADD CONSTRAINT "participants_assigned_to_id_participants_id_fk" FOREIGN KEY ("assigned_to_id") REFERENCES "public"."participants"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "participants_rels" ADD CONSTRAINT "participants_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."participants"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "participants_rels" ADD CONSTRAINT "participants_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "participants_rels" ADD CONSTRAINT "participants_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_participants_v_version_gift_links" ADD CONSTRAINT "_participants_v_version_gift_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_participants_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_participants_v" ADD CONSTRAINT "_participants_v_parent_id_participants_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."participants"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_participants_v" ADD CONSTRAINT "_participants_v_version_room_id_rooms_id_fk" FOREIGN KEY ("version_room_id") REFERENCES "public"."rooms"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_participants_v" ADD CONSTRAINT "_participants_v_version_user_id_users_id_fk" FOREIGN KEY ("version_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_participants_v" ADD CONSTRAINT "_participants_v_version_assigned_to_id_participants_id_fk" FOREIGN KEY ("version_assigned_to_id") REFERENCES "public"."participants"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_participants_v_rels" ADD CONSTRAINT "_participants_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_participants_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_participants_v_rels" ADD CONSTRAINT "_participants_v_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_participants_v_rels" ADD CONSTRAINT "_participants_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "santa_notes" ADD CONSTRAINT "santa_notes_recipient_id_participants_id_fk" FOREIGN KEY ("recipient_id") REFERENCES "public"."participants"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "santa_notes_rels" ADD CONSTRAINT "santa_notes_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."santa_notes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "santa_notes_rels" ADD CONSTRAINT "santa_notes_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "santa_notes_rels" ADD CONSTRAINT "santa_notes_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_santa_notes_v" ADD CONSTRAINT "_santa_notes_v_parent_id_santa_notes_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."santa_notes"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_santa_notes_v" ADD CONSTRAINT "_santa_notes_v_version_recipient_id_participants_id_fk" FOREIGN KEY ("version_recipient_id") REFERENCES "public"."participants"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_santa_notes_v_rels" ADD CONSTRAINT "_santa_notes_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_santa_notes_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_santa_notes_v_rels" ADD CONSTRAINT "_santa_notes_v_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_santa_notes_v_rels" ADD CONSTRAINT "_santa_notes_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_rooms_fk" FOREIGN KEY ("rooms_id") REFERENCES "public"."rooms"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_participants_fk" FOREIGN KEY ("participants_id") REFERENCES "public"."participants"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_santa_notes_fk" FOREIGN KEY ("santa_notes_id") REFERENCES "public"."santa_notes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_llm_instructions_rels" ADD CONSTRAINT "payload_llm_instructions_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_llm_instructions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_llm_instructions_rels" ADD CONSTRAINT "payload_llm_instructions_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_llm_instructions_rels" ADD CONSTRAINT "payload_llm_instructions_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "admins_sessions_order_idx" ON "admins_sessions" USING btree ("_order");
  CREATE INDEX "admins_sessions_parent_id_idx" ON "admins_sessions" USING btree ("_parent_id");
  CREATE INDEX "admins_updated_at_idx" ON "admins" USING btree ("updated_at");
  CREATE INDEX "admins_created_at_idx" ON "admins" USING btree ("created_at");
  CREATE UNIQUE INDEX "admins_email_idx" ON "admins" USING btree ("email");
  CREATE INDEX "admins_rels_order_idx" ON "admins_rels" USING btree ("order");
  CREATE INDEX "admins_rels_parent_idx" ON "admins_rels" USING btree ("parent_id");
  CREATE INDEX "admins_rels_path_idx" ON "admins_rels" USING btree ("path");
  CREATE INDEX "admins_rels_admins_id_idx" ON "admins_rels" USING btree ("admins_id");
  CREATE INDEX "admins_rels_users_id_idx" ON "admins_rels" USING btree ("users_id");
  CREATE INDEX "users_sessions_order_idx" ON "users_sessions" USING btree ("_order");
  CREATE INDEX "users_sessions_parent_id_idx" ON "users_sessions" USING btree ("_parent_id");
  CREATE INDEX "users_updated_at_idx" ON "users" USING btree ("updated_at");
  CREATE INDEX "users_created_at_idx" ON "users" USING btree ("created_at");
  CREATE UNIQUE INDEX "users_email_idx" ON "users" USING btree ("email");
  CREATE INDEX "users_rels_order_idx" ON "users_rels" USING btree ("order");
  CREATE INDEX "users_rels_parent_idx" ON "users_rels" USING btree ("parent_id");
  CREATE INDEX "users_rels_path_idx" ON "users_rels" USING btree ("path");
  CREATE INDEX "users_rels_admins_id_idx" ON "users_rels" USING btree ("admins_id");
  CREATE INDEX "users_rels_users_id_idx" ON "users_rels" USING btree ("users_id");
  CREATE INDEX "rooms_exclusions_order_idx" ON "rooms_exclusions" USING btree ("_order");
  CREATE INDEX "rooms_exclusions_parent_id_idx" ON "rooms_exclusions" USING btree ("_parent_id");
  CREATE INDEX "rooms_exclusions_first_idx" ON "rooms_exclusions" USING btree ("first_id");
  CREATE INDEX "rooms_exclusions_second_idx" ON "rooms_exclusions" USING btree ("second_id");
  CREATE UNIQUE INDEX "rooms_code_idx" ON "rooms" USING btree ("code");
  CREATE INDEX "rooms_owner_idx" ON "rooms" USING btree ("owner_id");
  CREATE INDEX "rooms_updated_at_idx" ON "rooms" USING btree ("updated_at");
  CREATE INDEX "rooms_created_at_idx" ON "rooms" USING btree ("created_at");
  CREATE INDEX "owner_idx" ON "rooms" USING btree ("owner_id");
  CREATE INDEX "rooms_rels_order_idx" ON "rooms_rels" USING btree ("order");
  CREATE INDEX "rooms_rels_parent_idx" ON "rooms_rels" USING btree ("parent_id");
  CREATE INDEX "rooms_rels_path_idx" ON "rooms_rels" USING btree ("path");
  CREATE INDEX "rooms_rels_users_id_idx" ON "rooms_rels" USING btree ("users_id");
  CREATE INDEX "rooms_rels_admins_id_idx" ON "rooms_rels" USING btree ("admins_id");
  CREATE INDEX "_rooms_v_version_exclusions_order_idx" ON "_rooms_v_version_exclusions" USING btree ("_order");
  CREATE INDEX "_rooms_v_version_exclusions_parent_id_idx" ON "_rooms_v_version_exclusions" USING btree ("_parent_id");
  CREATE INDEX "_rooms_v_version_exclusions_first_idx" ON "_rooms_v_version_exclusions" USING btree ("first_id");
  CREATE INDEX "_rooms_v_version_exclusions_second_idx" ON "_rooms_v_version_exclusions" USING btree ("second_id");
  CREATE INDEX "_rooms_v_parent_idx" ON "_rooms_v" USING btree ("parent_id");
  CREATE INDEX "_rooms_v_version_version_code_idx" ON "_rooms_v" USING btree ("version_code");
  CREATE INDEX "_rooms_v_version_version_owner_idx" ON "_rooms_v" USING btree ("version_owner_id");
  CREATE INDEX "_rooms_v_version_version_updated_at_idx" ON "_rooms_v" USING btree ("version_updated_at");
  CREATE INDEX "_rooms_v_version_version_created_at_idx" ON "_rooms_v" USING btree ("version_created_at");
  CREATE INDEX "_rooms_v_created_at_idx" ON "_rooms_v" USING btree ("created_at");
  CREATE INDEX "_rooms_v_updated_at_idx" ON "_rooms_v" USING btree ("updated_at");
  CREATE INDEX "version_owner_idx" ON "_rooms_v" USING btree ("version_owner_id");
  CREATE INDEX "_rooms_v_rels_order_idx" ON "_rooms_v_rels" USING btree ("order");
  CREATE INDEX "_rooms_v_rels_parent_idx" ON "_rooms_v_rels" USING btree ("parent_id");
  CREATE INDEX "_rooms_v_rels_path_idx" ON "_rooms_v_rels" USING btree ("path");
  CREATE INDEX "_rooms_v_rels_users_id_idx" ON "_rooms_v_rels" USING btree ("users_id");
  CREATE INDEX "_rooms_v_rels_admins_id_idx" ON "_rooms_v_rels" USING btree ("admins_id");
  CREATE INDEX "participants_gift_links_order_idx" ON "participants_gift_links" USING btree ("_order");
  CREATE INDEX "participants_gift_links_parent_id_idx" ON "participants_gift_links" USING btree ("_parent_id");
  CREATE INDEX "participants_room_idx" ON "participants" USING btree ("room_id");
  CREATE INDEX "participants_user_idx" ON "participants" USING btree ("user_id");
  CREATE INDEX "participants_assigned_to_idx" ON "participants" USING btree ("assigned_to_id");
  CREATE INDEX "participants_updated_at_idx" ON "participants" USING btree ("updated_at");
  CREATE INDEX "participants_created_at_idx" ON "participants" USING btree ("created_at");
  CREATE UNIQUE INDEX "room_user_idx" ON "participants" USING btree ("room_id","user_id");
  CREATE INDEX "participants_rels_order_idx" ON "participants_rels" USING btree ("order");
  CREATE INDEX "participants_rels_parent_idx" ON "participants_rels" USING btree ("parent_id");
  CREATE INDEX "participants_rels_path_idx" ON "participants_rels" USING btree ("path");
  CREATE INDEX "participants_rels_admins_id_idx" ON "participants_rels" USING btree ("admins_id");
  CREATE INDEX "participants_rels_users_id_idx" ON "participants_rels" USING btree ("users_id");
  CREATE INDEX "_participants_v_version_gift_links_order_idx" ON "_participants_v_version_gift_links" USING btree ("_order");
  CREATE INDEX "_participants_v_version_gift_links_parent_id_idx" ON "_participants_v_version_gift_links" USING btree ("_parent_id");
  CREATE INDEX "_participants_v_parent_idx" ON "_participants_v" USING btree ("parent_id");
  CREATE INDEX "_participants_v_version_version_room_idx" ON "_participants_v" USING btree ("version_room_id");
  CREATE INDEX "_participants_v_version_version_user_idx" ON "_participants_v" USING btree ("version_user_id");
  CREATE INDEX "_participants_v_version_version_assigned_to_idx" ON "_participants_v" USING btree ("version_assigned_to_id");
  CREATE INDEX "_participants_v_version_version_updated_at_idx" ON "_participants_v" USING btree ("version_updated_at");
  CREATE INDEX "_participants_v_version_version_created_at_idx" ON "_participants_v" USING btree ("version_created_at");
  CREATE INDEX "_participants_v_created_at_idx" ON "_participants_v" USING btree ("created_at");
  CREATE INDEX "_participants_v_updated_at_idx" ON "_participants_v" USING btree ("updated_at");
  CREATE INDEX "version_room_version_user_idx" ON "_participants_v" USING btree ("version_room_id","version_user_id");
  CREATE INDEX "_participants_v_rels_order_idx" ON "_participants_v_rels" USING btree ("order");
  CREATE INDEX "_participants_v_rels_parent_idx" ON "_participants_v_rels" USING btree ("parent_id");
  CREATE INDEX "_participants_v_rels_path_idx" ON "_participants_v_rels" USING btree ("path");
  CREATE INDEX "_participants_v_rels_admins_id_idx" ON "_participants_v_rels" USING btree ("admins_id");
  CREATE INDEX "_participants_v_rels_users_id_idx" ON "_participants_v_rels" USING btree ("users_id");
  CREATE INDEX "santa_notes_recipient_idx" ON "santa_notes" USING btree ("recipient_id");
  CREATE INDEX "santa_notes_updated_at_idx" ON "santa_notes" USING btree ("updated_at");
  CREATE INDEX "santa_notes_created_at_idx" ON "santa_notes" USING btree ("created_at");
  CREATE INDEX "santa_notes_rels_order_idx" ON "santa_notes_rels" USING btree ("order");
  CREATE INDEX "santa_notes_rels_parent_idx" ON "santa_notes_rels" USING btree ("parent_id");
  CREATE INDEX "santa_notes_rels_path_idx" ON "santa_notes_rels" USING btree ("path");
  CREATE INDEX "santa_notes_rels_admins_id_idx" ON "santa_notes_rels" USING btree ("admins_id");
  CREATE INDEX "santa_notes_rels_users_id_idx" ON "santa_notes_rels" USING btree ("users_id");
  CREATE INDEX "_santa_notes_v_parent_idx" ON "_santa_notes_v" USING btree ("parent_id");
  CREATE INDEX "_santa_notes_v_version_version_recipient_idx" ON "_santa_notes_v" USING btree ("version_recipient_id");
  CREATE INDEX "_santa_notes_v_version_version_updated_at_idx" ON "_santa_notes_v" USING btree ("version_updated_at");
  CREATE INDEX "_santa_notes_v_version_version_created_at_idx" ON "_santa_notes_v" USING btree ("version_created_at");
  CREATE INDEX "_santa_notes_v_created_at_idx" ON "_santa_notes_v" USING btree ("created_at");
  CREATE INDEX "_santa_notes_v_updated_at_idx" ON "_santa_notes_v" USING btree ("updated_at");
  CREATE INDEX "_santa_notes_v_rels_order_idx" ON "_santa_notes_v_rels" USING btree ("order");
  CREATE INDEX "_santa_notes_v_rels_parent_idx" ON "_santa_notes_v_rels" USING btree ("parent_id");
  CREATE INDEX "_santa_notes_v_rels_path_idx" ON "_santa_notes_v_rels" USING btree ("path");
  CREATE INDEX "_santa_notes_v_rels_admins_id_idx" ON "_santa_notes_v_rels" USING btree ("admins_id");
  CREATE INDEX "_santa_notes_v_rels_users_id_idx" ON "_santa_notes_v_rels" USING btree ("users_id");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "payload_kv" USING btree ("key");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_admins_id_idx" ON "payload_locked_documents_rels" USING btree ("admins_id");
  CREATE INDEX "payload_locked_documents_rels_users_id_idx" ON "payload_locked_documents_rels" USING btree ("users_id");
  CREATE INDEX "payload_locked_documents_rels_rooms_id_idx" ON "payload_locked_documents_rels" USING btree ("rooms_id");
  CREATE INDEX "payload_locked_documents_rels_participants_id_idx" ON "payload_locked_documents_rels" USING btree ("participants_id");
  CREATE INDEX "payload_locked_documents_rels_santa_notes_id_idx" ON "payload_locked_documents_rels" USING btree ("santa_notes_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_admins_id_idx" ON "payload_preferences_rels" USING btree ("admins_id");
  CREATE INDEX "payload_preferences_rels_users_id_idx" ON "payload_preferences_rels" USING btree ("users_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload_migrations" USING btree ("created_at");
  CREATE INDEX "payload_llm_instructions_entity_slug_idx" ON "payload_llm_instructions" USING btree ("entity_slug");
  CREATE INDEX "payload_llm_instructions_updated_at_idx" ON "payload_llm_instructions" USING btree ("updated_at");
  CREATE INDEX "payload_llm_instructions_created_at_idx" ON "payload_llm_instructions" USING btree ("created_at");
  CREATE INDEX "payload_llm_instructions_rels_order_idx" ON "payload_llm_instructions_rels" USING btree ("order");
  CREATE INDEX "payload_llm_instructions_rels_parent_idx" ON "payload_llm_instructions_rels" USING btree ("parent_id");
  CREATE INDEX "payload_llm_instructions_rels_path_idx" ON "payload_llm_instructions_rels" USING btree ("path");
  CREATE INDEX "payload_llm_instructions_rels_admins_id_idx" ON "payload_llm_instructions_rels" USING btree ("admins_id");
  CREATE INDEX "payload_llm_instructions_rels_users_id_idx" ON "payload_llm_instructions_rels" USING btree ("users_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "admins_sessions" CASCADE;
  DROP TABLE "admins" CASCADE;
  DROP TABLE "admins_rels" CASCADE;
  DROP TABLE "users_sessions" CASCADE;
  DROP TABLE "users" CASCADE;
  DROP TABLE "users_rels" CASCADE;
  DROP TABLE "rooms_exclusions" CASCADE;
  DROP TABLE "rooms" CASCADE;
  DROP TABLE "rooms_rels" CASCADE;
  DROP TABLE "_rooms_v_version_exclusions" CASCADE;
  DROP TABLE "_rooms_v" CASCADE;
  DROP TABLE "_rooms_v_rels" CASCADE;
  DROP TABLE "participants_gift_links" CASCADE;
  DROP TABLE "participants" CASCADE;
  DROP TABLE "participants_rels" CASCADE;
  DROP TABLE "_participants_v_version_gift_links" CASCADE;
  DROP TABLE "_participants_v" CASCADE;
  DROP TABLE "_participants_v_rels" CASCADE;
  DROP TABLE "santa_notes" CASCADE;
  DROP TABLE "santa_notes_rels" CASCADE;
  DROP TABLE "_santa_notes_v" CASCADE;
  DROP TABLE "_santa_notes_v_rels" CASCADE;
  DROP TABLE "payload_kv" CASCADE;
  DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload_preferences" CASCADE;
  DROP TABLE "payload_preferences_rels" CASCADE;
  DROP TABLE "payload_migrations" CASCADE;
  DROP TABLE "payload_llm_instructions" CASCADE;
  DROP TABLE "payload_llm_instructions_rels" CASCADE;
  DROP TYPE "public"."enum_rooms_status";
  DROP TYPE "public"."enum_rooms_theme";
  DROP TYPE "public"."enum__rooms_v_version_status";
  DROP TYPE "public"."enum__rooms_v_version_theme";
  DROP TYPE "public"."enum_santa_notes_kind";
  DROP TYPE "public"."enum_santa_notes_reaction";
  DROP TYPE "public"."enum__santa_notes_v_version_kind";
  DROP TYPE "public"."enum__santa_notes_v_version_reaction";
  DROP TYPE "public"."enum_payload_llm_instructions_entity_type";`)
}
