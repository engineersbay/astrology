import mysql from "mysql2/promise";
import { connectionConfig } from "./connection-config.js";
import { SCHEMA_STATEMENTS, ensureClientColumns, ensureUserColumns } from "./schema.js";
import { USER_ROLE, USER_STATUS } from "./user-access.js";

function mapUser(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    email: row.email,
    name: row.name,
    googleSub: row.google_sub ?? null,
    status: row.status || USER_STATUS.pending,
    role: row.role || USER_ROLE.user,
  };
}

function mapClient(row) {
  return {
    id: Number(row.id),
    name: row.name,
    place: row.place || "",
    notes: row.notes || "",
    dob: row.dob || "",
    tob: row.tob || "",
    lat: row.lat == null ? null : Number(row.lat),
    lng: row.lng == null ? null : Number(row.lng),
    tz: row.tz || "+05:30",
    gender: row.gender || "",
    fatherName: row.father_name || "",
    motherName: row.mother_name || "",
    chartStyle: row.chart_style || "north",
    ayanamsa: row.ayanamsa || "lahiri",
    groupName: row.group_name || "",
    createdAt: row.created_at ?? null,
  };
}

const USER_SELECT = "SELECT id, email, name, google_sub, status, role FROM users";
const CLIENT_SELECT =
  "SELECT id, name, place, notes, dob, tob, lat, lng, tz, gender, father_name, mother_name, chart_style, ayanamsa, group_name, created_at FROM clients";

export function openMysqlPool(databaseUrl, createPool = mysql.createPool) {
  return createPool(connectionConfig(databaseUrl));
}

export function createMysqlStore(pool) {
  return {
    available: true,
    kind: "mysql",
    async close() {
      await pool.end();
    },
    async migrate() {
      for (const statement of SCHEMA_STATEMENTS) {
        await pool.query(statement);
      }
      await ensureUserColumns((sql, params) => pool.query(sql, params));
      await ensureClientColumns((sql, params) => pool.query(sql, params));
    },
    async ensureUser({ email, name, status = USER_STATUS.approved, role = USER_ROLE.user }) {
      const normalized = String(email || "").trim().toLowerCase();
      await pool.query(
        `INSERT INTO users (email, name, status, role) VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE name = VALUES(name), status = VALUES(status), role = VALUES(role)`,
        [normalized, name, status, role],
      );
      const [rows] = await pool.query(`${USER_SELECT} WHERE email = ? LIMIT 1`, [normalized]);
      return mapUser(rows[0]);
    },
    async registerPendingUser({ email, name }) {
      const normalized = String(email || "").trim().toLowerCase();
      await pool.query(
        `INSERT INTO users (email, name, status, role) VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE name = IF(status = 'approved', name, VALUES(name))`,
        [normalized, name, USER_STATUS.pending, USER_ROLE.user],
      );
      const [rows] = await pool.query(`${USER_SELECT} WHERE email = ? LIMIT 1`, [normalized]);
      return mapUser(rows[0]);
    },
    async findUserByEmail(email) {
      const normalized = String(email || "").trim().toLowerCase();
      const [rows] = await pool.query(`${USER_SELECT} WHERE email = ? LIMIT 1`, [normalized]);
      return mapUser(rows[0]);
    },
    async findUserById(id) {
      const [rows] = await pool.query(`${USER_SELECT} WHERE id = ? LIMIT 1`, [Number(id)]);
      return mapUser(rows[0]);
    },
    async touchGoogleSub(id, sub) {
      await pool.query("UPDATE users SET google_sub = ? WHERE id = ?", [sub, Number(id)]);
    },
    async listUsers() {
      const [rows] = await pool.query(`${USER_SELECT} ORDER BY id DESC`);
      return rows.map(mapUser);
    },
    async setUserStatus(id, status) {
      await pool.query("UPDATE users SET status = ? WHERE id = ?", [status, Number(id)]);
      return this.findUserById(id);
    },
    async listClients(userId) {
      const [rows] = await pool.query(`${CLIENT_SELECT} WHERE user_id = ? ORDER BY id DESC`, [
        Number(userId),
      ]);
      return rows.map(mapClient);
    },
    async createClient(userId, input) {
      const [result] = await pool.query(
        `INSERT INTO clients (user_id, name, place, notes, dob, tob, lat, lng, tz, gender, father_name, mother_name, chart_style, ayanamsa, group_name)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          Number(userId),
          input.name,
          input.place || "",
          input.notes || "",
          input.dob || "",
          input.tob || "",
          input.lat,
          input.lng,
          input.tz || "+05:30",
          input.gender || "",
          input.fatherName || "",
          input.motherName || "",
          input.chartStyle || "north",
          input.ayanamsa || "lahiri",
          input.groupName || "",
        ],
      );
      const [rows] = await pool.query(`${CLIENT_SELECT} WHERE id = ? LIMIT 1`, [result.insertId]);
      return mapClient(rows[0]);
    },
    async getCalc(cacheKey) {
      const [rows] = await pool.query(
        "SELECT payload_json FROM calc_cache WHERE cache_key = ? LIMIT 1",
        [cacheKey],
      );
      if (!rows[0]) return null;
      try {
        return JSON.parse(rows[0].payload_json);
      } catch {
        return null;
      }
    },
    async setCalc(cacheKey, provider, payload) {
      await pool.query(
        `INSERT INTO calc_cache (cache_key, provider, payload_json) VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE provider = VALUES(provider), payload_json = VALUES(payload_json), created_at = CURRENT_TIMESTAMP`,
        [cacheKey, provider, JSON.stringify(payload)],
      );
    },
    async clearCalcCache() {
      const [result] = await pool.query("DELETE FROM calc_cache");
      return Number(result?.affectedRows || 0);
    },
    async recordUsage({ userId, eventType, units = 1, meta = null }) {
      await pool.query(
        `INSERT INTO usage_events (user_id, event_type, units, meta_json) VALUES (?, ?, ?, ?)`,
        [
          Number(userId),
          String(eventType),
          Number(units) || 1,
          meta ? JSON.stringify(meta) : null,
        ],
      );
    },
    async summarizeUsage({ from = null, to = null } = {}) {
      const clauses = [];
      const params = [];
      if (from) {
        clauses.push("e.created_at >= ?");
        params.push(from);
      }
      if (to) {
        clauses.push("e.created_at < ?");
        params.push(to);
      }
      const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
      const [rows] = await pool.query(
        `SELECT u.id AS user_id, u.email, u.name,
                e.event_type, SUM(e.units) AS units
         FROM usage_events e
         INNER JOIN users u ON u.id = e.user_id
         ${where}
         GROUP BY u.id, u.email, u.name, e.event_type
         ORDER BY u.email, e.event_type`,
        params,
      );
      return rows.map((row) => ({
        userId: Number(row.user_id),
        email: row.email,
        name: row.name,
        eventType: row.event_type,
        units: Number(row.units || 0),
      }));
    },
    async getAppSettings() {
      const [rows] = await pool.query("SELECT setting_key, setting_value FROM app_settings");
      const map = {};
      for (const row of rows) map[row.setting_key] = row.setting_value;
      return map;
    },
    async setAppSettings(updates, updatedBy = null) {
      for (const [key, value] of Object.entries(updates || {})) {
        if (value == null || String(value).trim() === "") {
          await pool.query("DELETE FROM app_settings WHERE setting_key = ?", [key]);
        } else {
          await pool.query(
            `INSERT INTO app_settings (setting_key, setting_value, updated_by)
             VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), updated_by = VALUES(updated_by)`,
            [key, String(value), updatedBy],
          );
        }
      }
      return this.getAppSettings();
    },
    async getAgentChat(userId, clientId = 0) {
      const [rows] = await pool.query(
        "SELECT messages_json, updated_at FROM agent_chats WHERE user_id = ? AND client_id = ? LIMIT 1",
        [Number(userId), Number(clientId) || 0],
      );
      if (!rows[0]) return { messages: [], updatedAt: null };
      let messages = [];
      try {
        messages = JSON.parse(rows[0].messages_json);
      } catch {
        messages = [];
      }
      return {
        messages: Array.isArray(messages) ? messages : [],
        updatedAt: rows[0].updated_at ? new Date(rows[0].updated_at).toISOString() : null,
      };
    },
    async saveAgentChat(userId, clientId = 0, messages = []) {
      const list = Array.isArray(messages) ? messages.slice(-80) : [];
      await pool.query(
        `INSERT INTO agent_chats (user_id, client_id, messages_json)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE messages_json = VALUES(messages_json), updated_at = CURRENT_TIMESTAMP`,
        [Number(userId), Number(clientId) || 0, JSON.stringify(list)],
      );
      return this.getAgentChat(userId, clientId);
    },
    async clearAgentChat(userId, clientId = 0) {
      await pool.query("DELETE FROM agent_chats WHERE user_id = ? AND client_id = ?", [
        Number(userId),
        Number(clientId) || 0,
      ]);
      return { messages: [], updatedAt: null };
    },
  };
}
