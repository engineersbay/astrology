export const USER_TABLE_SQL = `CREATE TABLE IF NOT EXISTS users (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL,
  name VARCHAR(255) NOT NULL,
  google_sub VARCHAR(255) NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  role VARCHAR(32) NOT NULL DEFAULT 'user',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY users_email (email)
)`;

export const CLIENT_TABLE_SQL = `CREATE TABLE IF NOT EXISTS clients (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  name VARCHAR(255) NOT NULL,
  place VARCHAR(255) NOT NULL DEFAULT '',
  notes VARCHAR(2000) NOT NULL DEFAULT '',
  dob VARCHAR(32) NOT NULL DEFAULT '',
  tob VARCHAR(32) NOT NULL DEFAULT '',
  lat DOUBLE NULL,
  lng DOUBLE NULL,
  tz VARCHAR(16) NOT NULL DEFAULT '+05:30',
  gender VARCHAR(32) NOT NULL DEFAULT '',
  father_name VARCHAR(255) NOT NULL DEFAULT '',
  mother_name VARCHAR(255) NOT NULL DEFAULT '',
  chart_style VARCHAR(32) NOT NULL DEFAULT 'north',
  ayanamsa VARCHAR(32) NOT NULL DEFAULT 'lahiri',
  group_name VARCHAR(128) NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY clients_user (user_id)
)`;

export const CALC_CACHE_TABLE_SQL = `CREATE TABLE IF NOT EXISTS calc_cache (
  cache_key VARCHAR(512) NOT NULL PRIMARY KEY,
  provider VARCHAR(64) NOT NULL,
  payload_json LONGTEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
)`;

/** Per-user billable actions — metering now, invoices later. */
export const USAGE_EVENTS_TABLE_SQL = `CREATE TABLE IF NOT EXISTS usage_events (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  event_type VARCHAR(64) NOT NULL,
  units INT NOT NULL DEFAULT 1,
  meta_json TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY usage_events_user_created (user_id, created_at),
  KEY usage_events_type_created (event_type, created_at)
)`;

/** Runtime overrides that take precedence over Render/env defaults. */
export const APP_SETTINGS_TABLE_SQL = `CREATE TABLE IF NOT EXISTS app_settings (
  setting_key VARCHAR(64) NOT NULL PRIMARY KEY,
  setting_value TEXT NOT NULL,
  updated_by BIGINT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
)`;

/** Per-user Astro Agent chat history scoped by client (0 = no client). */
export const AGENT_CHATS_TABLE_SQL = `CREATE TABLE IF NOT EXISTS agent_chats (
  user_id BIGINT NOT NULL,
  client_id BIGINT NOT NULL DEFAULT 0,
  messages_json LONGTEXT NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, client_id)
)`;

export const SCHEMA_STATEMENTS = [
  USER_TABLE_SQL,
  CLIENT_TABLE_SQL,
  CALC_CACHE_TABLE_SQL,
  USAGE_EVENTS_TABLE_SQL,
  APP_SETTINGS_TABLE_SQL,
  AGENT_CHATS_TABLE_SQL,
];

export const USER_COLUMN_MIGRATIONS = [
  { column: "status", definition: "VARCHAR(32) NOT NULL DEFAULT 'pending'" },
  { column: "role", definition: "VARCHAR(32) NOT NULL DEFAULT 'user'" },
];

export const CLIENT_COLUMN_MIGRATIONS = [
  { column: "dob", definition: "VARCHAR(32) NOT NULL DEFAULT ''" },
  { column: "tob", definition: "VARCHAR(32) NOT NULL DEFAULT ''" },
  { column: "lat", definition: "DOUBLE NULL" },
  { column: "lng", definition: "DOUBLE NULL" },
  { column: "tz", definition: "VARCHAR(16) NOT NULL DEFAULT '+05:30'" },
  { column: "gender", definition: "VARCHAR(32) NOT NULL DEFAULT ''" },
  { column: "father_name", definition: "VARCHAR(255) NOT NULL DEFAULT ''" },
  { column: "mother_name", definition: "VARCHAR(255) NOT NULL DEFAULT ''" },
  { column: "chart_style", definition: "VARCHAR(32) NOT NULL DEFAULT 'north'" },
  { column: "ayanamsa", definition: "VARCHAR(32) NOT NULL DEFAULT 'lahiri'" },
  { column: "group_name", definition: "VARCHAR(128) NOT NULL DEFAULT ''" },
];

async function ensureColumns(query, table, migrations) {
  for (const item of migrations) {
    const [rows] = await query(
      `SELECT COUNT(*) AS c FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
      [table, item.column],
    );
    if (Number(rows[0]?.c || 0) === 0) {
      await query(`ALTER TABLE ${table} ADD COLUMN ${item.column} ${item.definition}`);
    }
  }
}

export async function ensureUserColumns(query) {
  await ensureColumns(query, "users", USER_COLUMN_MIGRATIONS);
}

export async function ensureClientColumns(query) {
  await ensureColumns(query, "clients", CLIENT_COLUMN_MIGRATIONS);
}
