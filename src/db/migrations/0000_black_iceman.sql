CREATE TABLE "accounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"account_type" text NOT NULL,
	"broker" text,
	"platform" text,
	"account_number" text,
	"initial_balance" numeric(15, 2) NOT NULL,
	"current_balance" numeric(15, 2),
	"currency" text DEFAULT 'USD' NOT NULL,
	"leverage" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"prop_firm" text,
	"prop_phase" text,
	"max_daily_loss_pct" numeric(5, 2),
	"max_daily_loss_amount" numeric(15, 2),
	"max_total_loss_pct" numeric(5, 2),
	"max_total_loss_amount" numeric(15, 2),
	"profit_target_pct" numeric(5, 2),
	"profit_target_amount" numeric(15, 2),
	"min_trading_days" integer,
	"max_trading_days" integer,
	"challenge_start_date" date,
	"challenge_end_date" date,
	"allow_weekend_holding" boolean DEFAULT true,
	"allow_news_trading" boolean DEFAULT true,
	"max_lot_size" numeric(10, 2),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ai_insights" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"account_id" uuid,
	"type" text NOT NULL,
	"category" text,
	"title" text NOT NULL,
	"content" text NOT NULL,
	"severity" text DEFAULT 'info' NOT NULL,
	"is_read" boolean DEFAULT false,
	"is_dismissed" boolean DEFAULT false,
	"metadata" jsonb,
	"ai_model" text,
	"prompt_version" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "api_keys" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"key_hash" text NOT NULL,
	"key_prefix" text NOT NULL,
	"label" text NOT NULL,
	"is_revoked" boolean DEFAULT false NOT NULL,
	"last_used_at" timestamp with time zone,
	"request_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "api_keys_key_hash_unique" UNIQUE("key_hash")
);
--> statement-breakpoint
CREATE TABLE "chat_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"conversation_id" uuid NOT NULL,
	"role" text NOT NULL,
	"content" text NOT NULL,
	"metadata" jsonb,
	"token_count" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "daily_snapshots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"account_id" uuid NOT NULL,
	"date" date NOT NULL,
	"starting_balance" numeric(15, 2) NOT NULL,
	"ending_balance" numeric(15, 2) NOT NULL,
	"high_water_mark" numeric(15, 2),
	"daily_pnl" numeric(15, 2) NOT NULL,
	"daily_pnl_pct" numeric(8, 4) NOT NULL,
	"trade_count" integer DEFAULT 0,
	"win_count" integer DEFAULT 0,
	"loss_count" integer DEFAULT 0,
	"total_pips" numeric(10, 2),
	"total_lots" numeric(10, 2),
	"max_drawdown" numeric(15, 2),
	"max_drawdown_pct" numeric(8, 4),
	"daily_loss_used_pct" numeric(5, 2),
	"total_loss_used_pct" numeric(5, 2),
	"profit_target_reached_pct" numeric(5, 2),
	"is_compliant" boolean DEFAULT true,
	"compliance_notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "journal_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"date" date NOT NULL,
	"market_bias" text,
	"watchlist" text[],
	"trading_plan" text,
	"reflection" text,
	"lessons_learned" text,
	"mood_before" integer,
	"mood_after" integer,
	"rules_followed" boolean,
	"rules_broken" text[],
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "prop_firm_presets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"firm_name" text NOT NULL,
	"plan_name" text NOT NULL,
	"max_daily_loss_pct" numeric(5, 2) NOT NULL,
	"max_total_loss_pct" numeric(5, 2) NOT NULL,
	"profit_target_pct" numeric(5, 2) NOT NULL,
	"min_trading_days" integer,
	"max_trading_days" integer,
	"allow_weekend_holding" boolean DEFAULT true,
	"allow_news_trading" boolean DEFAULT true,
	"max_lot_size" numeric(10, 2),
	"notes" text,
	"is_active" boolean DEFAULT true,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "prop_firm_presets_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "trades" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"account_id" uuid NOT NULL,
	"symbol" text NOT NULL,
	"direction" text NOT NULL,
	"lot_size" numeric(10, 4) NOT NULL,
	"entry_price" numeric(15, 6) NOT NULL,
	"exit_price" numeric(15, 6),
	"stop_loss" numeric(15, 6),
	"take_profit" numeric(15, 6),
	"pips" numeric(10, 2),
	"profit_loss" numeric(15, 2),
	"profit_loss_pct" numeric(8, 4),
	"commission" numeric(10, 2) DEFAULT '0',
	"swap" numeric(10, 2) DEFAULT '0',
	"r_multiple" numeric(8, 2),
	"opened_at" timestamp with time zone NOT NULL,
	"closed_at" timestamp with time zone,
	"duration_mins" integer,
	"session" text,
	"day_of_week" text,
	"status" text DEFAULT 'open' NOT NULL,
	"setup_tags" text[],
	"emotion_tag" text,
	"confidence" integer,
	"notes_before" text,
	"notes_after" text,
	"screenshots" text[],
	"is_planned" boolean DEFAULT false,
	"rule_followed" boolean,
	"external_id" text,
	"import_source" text,
	"import_batch_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"clerk_id" text NOT NULL,
	"email" text NOT NULL,
	"name" text,
	"avatar_url" text,
	"timezone" text DEFAULT 'UTC' NOT NULL,
	"base_currency" text DEFAULT 'USD' NOT NULL,
	"plan" text DEFAULT 'free' NOT NULL,
	"stripe_customer_id" text,
	"stripe_subscription_id" text,
	"onboarding_completed" boolean DEFAULT false,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_clerk_id_unique" UNIQUE("clerk_id"),
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_insights" ADD CONSTRAINT "ai_insights_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_insights" ADD CONSTRAINT "ai_insights_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "api_keys" ADD CONSTRAINT "api_keys_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "daily_snapshots" ADD CONSTRAINT "daily_snapshots_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "daily_snapshots" ADD CONSTRAINT "daily_snapshots_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "journal_entries" ADD CONSTRAINT "journal_entries_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trades" ADD CONSTRAINT "trades_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trades" ADD CONSTRAINT "trades_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_insights_user_type" ON "ai_insights" USING btree ("user_id","type");--> statement-breakpoint
CREATE INDEX "idx_insights_user_unread" ON "ai_insights" USING btree ("user_id","is_read");--> statement-breakpoint
CREATE INDEX "idx_api_keys_user" ON "api_keys" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "idx_api_keys_hash" ON "api_keys" USING btree ("key_hash");--> statement-breakpoint
CREATE INDEX "idx_chat_user_convo" ON "chat_messages" USING btree ("user_id","conversation_id");--> statement-breakpoint
CREATE UNIQUE INDEX "idx_daily_snapshot_unique" ON "daily_snapshots" USING btree ("account_id","date");--> statement-breakpoint
CREATE INDEX "idx_daily_snapshot_user" ON "daily_snapshots" USING btree ("user_id","date");--> statement-breakpoint
CREATE UNIQUE INDEX "idx_journal_user_date" ON "journal_entries" USING btree ("user_id","date");--> statement-breakpoint
CREATE INDEX "idx_trades_user_symbol" ON "trades" USING btree ("user_id","symbol");--> statement-breakpoint
CREATE INDEX "idx_trades_user_opened" ON "trades" USING btree ("user_id","opened_at");--> statement-breakpoint
CREATE INDEX "idx_trades_account_opened" ON "trades" USING btree ("account_id","opened_at");--> statement-breakpoint
CREATE INDEX "idx_trades_user_session" ON "trades" USING btree ("user_id","session");--> statement-breakpoint
CREATE INDEX "idx_trades_user_status" ON "trades" USING btree ("user_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "idx_trades_account_external" ON "trades" USING btree ("account_id","external_id");