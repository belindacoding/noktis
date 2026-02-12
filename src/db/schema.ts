import {
  pgTable,
  uuid,
  text,
  decimal,
  integer,
  boolean,
  timestamp,
  date,
  jsonb,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// ============================================================
// USERS
// ============================================================

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  clerkId: text("clerk_id").unique().notNull(),
  email: text("email").unique().notNull(),
  name: text("name"),
  avatarUrl: text("avatar_url"),
  timezone: text("timezone").default("UTC").notNull(),
  baseCurrency: text("base_currency").default("USD").notNull(),
  plan: text("plan").default("free").notNull(), // free, starter, pro, elite
  stripeCustomerId: text("stripe_customer_id"),
  stripeSubscriptionId: text("stripe_subscription_id"),
  onboardingCompleted: boolean("onboarding_completed").default(false),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

// ============================================================
// ACCOUNTS (Trading Accounts)
// ============================================================

export const accounts = pgTable("accounts", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  name: text("name").notNull(), // "FTMO Challenge #1", "Personal Live"
  accountType: text("account_type").notNull(), // 'prop_challenge', 'prop_funded', 'personal', 'demo'
  broker: text("broker"), // 'ftmo', 'ic_markets', 'pepperstone', etc.
  platform: text("platform"), // 'mt4', 'mt5', 'ctrader'
  accountNumber: text("account_number"), // External account ID
  initialBalance: decimal("initial_balance", {
    precision: 15,
    scale: 2,
  }).notNull(),
  currentBalance: decimal("current_balance", { precision: 15, scale: 2 }),
  currency: text("currency").default("USD").notNull(),
  leverage: text("leverage"), // '1:100', '1:30', etc.
  isActive: boolean("is_active").default(true).notNull(),

  // Prop firm specific fields
  propFirm: text("prop_firm"), // 'ftmo', 'mff', 'tft', 'e8', 'funded_next', etc.
  propPhase: text("prop_phase"), // 'challenge', 'verification', 'funded'
  maxDailyLossPct: decimal("max_daily_loss_pct", { precision: 5, scale: 2 }),
  maxDailyLossAmount: decimal("max_daily_loss_amount", {
    precision: 15,
    scale: 2,
  }),
  maxTotalLossPct: decimal("max_total_loss_pct", { precision: 5, scale: 2 }),
  maxTotalLossAmount: decimal("max_total_loss_amount", {
    precision: 15,
    scale: 2,
  }),
  profitTargetPct: decimal("profit_target_pct", { precision: 5, scale: 2 }),
  profitTargetAmount: decimal("profit_target_amount", {
    precision: 15,
    scale: 2,
  }),
  minTradingDays: integer("min_trading_days"),
  maxTradingDays: integer("max_trading_days"),
  challengeStartDate: date("challenge_start_date"),
  challengeEndDate: date("challenge_end_date"),
  allowWeekendHolding: boolean("allow_weekend_holding").default(true),
  allowNewsTrading: boolean("allow_news_trading").default(true),
  maxLotSize: decimal("max_lot_size", { precision: 10, scale: 2 }),

  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

// ============================================================
// TRADES
// ============================================================

export const trades = pgTable(
  "trades",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    accountId: uuid("account_id")
      .references(() => accounts.id, { onDelete: "cascade" })
      .notNull(),

    // Core trade data
    symbol: text("symbol").notNull(), // 'EURUSD', 'GBPJPY', etc.
    direction: text("direction").notNull(), // 'long', 'short'
    lotSize: decimal("lot_size", { precision: 10, scale: 4 }).notNull(),
    entryPrice: decimal("entry_price", { precision: 15, scale: 6 }).notNull(),
    exitPrice: decimal("exit_price", { precision: 15, scale: 6 }),
    stopLoss: decimal("stop_loss", { precision: 15, scale: 6 }),
    takeProfit: decimal("take_profit", { precision: 15, scale: 6 }),

    // Results (calculated on close)
    pips: decimal("pips", { precision: 10, scale: 2 }),
    profitLoss: decimal("profit_loss", { precision: 15, scale: 2 }),
    profitLossPct: decimal("profit_loss_pct", { precision: 8, scale: 4 }),
    commission: decimal("commission", { precision: 10, scale: 2 }).default("0"),
    swap: decimal("swap", { precision: 10, scale: 2 }).default("0"),
    rMultiple: decimal("r_multiple", { precision: 8, scale: 2 }),

    // Timing
    openedAt: timestamp("opened_at", { withTimezone: true }).notNull(),
    closedAt: timestamp("closed_at", { withTimezone: true }),
    durationMins: integer("duration_mins"),
    session: text("session"), // 'asian', 'london', 'london_open', 'overlap', 'new_york', 'off_hours'
    dayOfWeek: text("day_of_week"),

    // Status
    status: text("status").default("open").notNull(), // 'open', 'closed', 'cancelled'

    // Journal / Psychology
    setupTags: text("setup_tags").array(),
    emotionTag: text("emotion_tag"),
    confidence: integer("confidence"), // 1-5
    notesBefore: text("notes_before"),
    notesAfter: text("notes_after"),
    screenshots: text("screenshots").array(),
    isPlanned: boolean("is_planned").default(false),
    ruleFollowed: boolean("rule_followed"),

    // Import metadata
    externalId: text("external_id"),
    importSource: text("import_source"),
    importBatchId: text("import_batch_id"),

    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("idx_trades_user_symbol").on(table.userId, table.symbol),
    index("idx_trades_user_opened").on(table.userId, table.openedAt),
    index("idx_trades_account_opened").on(table.accountId, table.openedAt),
    index("idx_trades_user_session").on(table.userId, table.session),
    index("idx_trades_user_status").on(table.userId, table.status),
    uniqueIndex("idx_trades_account_external").on(
      table.accountId,
      table.externalId
    ),
  ]
);

// ============================================================
// DAILY SNAPSHOTS (for prop firm compliance & equity curve)
// ============================================================

export const dailySnapshots = pgTable(
  "daily_snapshots",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    accountId: uuid("account_id")
      .references(() => accounts.id, { onDelete: "cascade" })
      .notNull(),
    date: date("date").notNull(),

    // Balance
    startingBalance: decimal("starting_balance", {
      precision: 15,
      scale: 2,
    }).notNull(),
    endingBalance: decimal("ending_balance", {
      precision: 15,
      scale: 2,
    }).notNull(),
    highWaterMark: decimal("high_water_mark", { precision: 15, scale: 2 }),

    // Daily stats
    dailyPnl: decimal("daily_pnl", { precision: 15, scale: 2 }).notNull(),
    dailyPnlPct: decimal("daily_pnl_pct", {
      precision: 8,
      scale: 4,
    }).notNull(),
    tradeCount: integer("trade_count").default(0),
    winCount: integer("win_count").default(0),
    lossCount: integer("loss_count").default(0),
    totalPips: decimal("total_pips", { precision: 10, scale: 2 }),
    totalLots: decimal("total_lots", { precision: 10, scale: 2 }),

    // Drawdown tracking
    maxDrawdown: decimal("max_drawdown", { precision: 15, scale: 2 }),
    maxDrawdownPct: decimal("max_drawdown_pct", { precision: 8, scale: 4 }),

    // Prop firm compliance (computed)
    dailyLossUsedPct: decimal("daily_loss_used_pct", {
      precision: 5,
      scale: 2,
    }),
    totalLossUsedPct: decimal("total_loss_used_pct", {
      precision: 5,
      scale: 2,
    }),
    profitTargetReachedPct: decimal("profit_target_reached_pct", {
      precision: 5,
      scale: 2,
    }),
    isCompliant: boolean("is_compliant").default(true),
    complianceNotes: text("compliance_notes"),

    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("idx_daily_snapshot_unique").on(table.accountId, table.date),
    index("idx_daily_snapshot_user").on(table.userId, table.date),
  ]
);

// ============================================================
// AI INSIGHTS
// ============================================================

export const aiInsights = pgTable(
  "ai_insights",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    accountId: uuid("account_id").references(() => accounts.id, {
      onDelete: "cascade",
    }),

    type: text("type").notNull(), // 'weekly_summary', 'pattern', 'alert', 'suggestion', 'behavioral'
    category: text("category"), // 'session', 'pair', 'psychology', 'risk', 'compliance'
    title: text("title").notNull(),
    content: text("content").notNull(),
    severity: text("severity").default("info").notNull(), // 'info', 'warning', 'critical', 'positive'

    isRead: boolean("is_read").default(false),
    isDismissed: boolean("is_dismissed").default(false),

    metadata: jsonb("metadata"), // Flexible: { relatedPairs, dateRange, tradeIds, metrics }
    aiModel: text("ai_model"),
    promptVersion: text("prompt_version"),

    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("idx_insights_user_type").on(table.userId, table.type),
    index("idx_insights_user_unread").on(table.userId, table.isRead),
  ]
);

// ============================================================
// AI CHAT MESSAGES
// ============================================================

export const chatMessages = pgTable(
  "chat_messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    conversationId: uuid("conversation_id").notNull(),
    role: text("role").notNull(), // 'user', 'assistant'
    content: text("content").notNull(),
    metadata: jsonb("metadata"),
    tokenCount: integer("token_count"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("idx_chat_user_convo").on(table.userId, table.conversationId),
  ]
);

// ============================================================
// JOURNAL ENTRIES
// ============================================================

export const journalEntries = pgTable(
  "journal_entries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    date: date("date").notNull(),

    // Pre-market
    marketBias: text("market_bias"), // 'bullish', 'bearish', 'neutral'
    watchlist: text("watchlist").array(),
    tradingPlan: text("trading_plan"),

    // Post-market
    reflection: text("reflection"),
    lessonsLearned: text("lessons_learned"),
    moodBefore: integer("mood_before"), // 1-5
    moodAfter: integer("mood_after"), // 1-5
    rulesFollowed: boolean("rules_followed"),
    rulesBroken: text("rules_broken").array(),

    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("idx_journal_user_date").on(table.userId, table.date),
  ]
);

// ============================================================
// API KEYS (for EA webhook auth)
// ============================================================

export const apiKeys = pgTable(
  "api_keys",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    keyHash: text("key_hash").unique().notNull(),
    keyPrefix: text("key_prefix").notNull(), // First 8 chars for identification
    label: text("label").notNull(),
    isRevoked: boolean("is_revoked").default(false).notNull(),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
    requestCount: integer("request_count").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
  },
  (table) => [
    index("idx_api_keys_user").on(table.userId),
    uniqueIndex("idx_api_keys_hash").on(table.keyHash),
  ]
);

// ============================================================
// PROP FIRM PRESETS
// ============================================================

export const propFirmPresets = pgTable("prop_firm_presets", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").unique().notNull(),
  firmName: text("firm_name").notNull(),
  planName: text("plan_name").notNull(),
  maxDailyLossPct: decimal("max_daily_loss_pct", {
    precision: 5,
    scale: 2,
  }).notNull(),
  maxTotalLossPct: decimal("max_total_loss_pct", {
    precision: 5,
    scale: 2,
  }).notNull(),
  profitTargetPct: decimal("profit_target_pct", {
    precision: 5,
    scale: 2,
  }).notNull(),
  minTradingDays: integer("min_trading_days"),
  maxTradingDays: integer("max_trading_days"),
  allowWeekendHolding: boolean("allow_weekend_holding").default(true),
  allowNewsTrading: boolean("allow_news_trading").default(true),
  maxLotSize: decimal("max_lot_size", { precision: 10, scale: 2 }),
  notes: text("notes"),
  isActive: boolean("is_active").default(true),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

// ============================================================
// RELATIONS
// ============================================================

export const usersRelations = relations(users, ({ many }) => ({
  accounts: many(accounts),
  trades: many(trades),
  insights: many(aiInsights),
  chatMessages: many(chatMessages),
  journalEntries: many(journalEntries),
  dailySnapshots: many(dailySnapshots),
  apiKeys: many(apiKeys),
}));

export const accountsRelations = relations(accounts, ({ one, many }) => ({
  user: one(users, { fields: [accounts.userId], references: [users.id] }),
  trades: many(trades),
  dailySnapshots: many(dailySnapshots),
  insights: many(aiInsights),
}));

export const tradesRelations = relations(trades, ({ one }) => ({
  user: one(users, { fields: [trades.userId], references: [users.id] }),
  account: one(accounts, {
    fields: [trades.accountId],
    references: [accounts.id],
  }),
}));

export const dailySnapshotsRelations = relations(
  dailySnapshots,
  ({ one }) => ({
    user: one(users, {
      fields: [dailySnapshots.userId],
      references: [users.id],
    }),
    account: one(accounts, {
      fields: [dailySnapshots.accountId],
      references: [accounts.id],
    }),
  })
);

export const aiInsightsRelations = relations(aiInsights, ({ one }) => ({
  user: one(users, { fields: [aiInsights.userId], references: [users.id] }),
  account: one(accounts, {
    fields: [aiInsights.accountId],
    references: [accounts.id],
  }),
}));

export const chatMessagesRelations = relations(chatMessages, ({ one }) => ({
  user: one(users, { fields: [chatMessages.userId], references: [users.id] }),
}));

export const journalEntriesRelations = relations(
  journalEntries,
  ({ one }) => ({
    user: one(users, {
      fields: [journalEntries.userId],
      references: [users.id],
    }),
  })
);

export const apiKeysRelations = relations(apiKeys, ({ one }) => ({
  user: one(users, { fields: [apiKeys.userId], references: [users.id] }),
}));
