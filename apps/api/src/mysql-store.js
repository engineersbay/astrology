import mysql from "mysql2/promise";
import { connectionConfig } from "./connection-config.js";
import { SCHEMA_STATEMENTS } from "./schema.js";

function mapUser(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    email: row.email,
    name: row.name,
    googleSub: row.google_sub ?? null,
  };
}

function mapClient(row) {
  return {
    id: Number(row.id),
    name: row.name,
    place: row.place,
    notes: row.notes,
    createdAt: row.created_at ?? null,
  };
}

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
    },
    async ensureUser({ email, name }) {
      const normalized = String(email || "").trim().toLowerCase();
      await pool.query(
        "INSERT INTO users (email, name) VALUES (?, ?) ON DUPLICATE KEY UPDATE name = VALUES(name)",
        [normalized, name],
      );
      const [rows] = await pool.query(
        "SELECT id, email, name, google_sub FROM users WHERE email = ? LIMIT 1",
        [normalized],
      );
      return mapUser(rows[0]);
    },
    async findUserByEmail(email) {
      const normalized = String(email || "").trim().toLowerCase();
      const [rows] = await pool.query(
        "SELECT id, email, name, google_sub FROM users WHERE email = ? LIMIT 1",
        [normalized],
      );
      return mapUser(rows[0]);
    },
    async findUserById(id) {
      const [rows] = await pool.query(
        "SELECT id, email, name, google_sub FROM users WHERE id = ? LIMIT 1",
        [Number(id)],
      );
      return mapUser(rows[0]);
    },
    async touchGoogleSub(id, sub) {
      await pool.query("UPDATE users SET google_sub = ? WHERE id = ?", [sub, Number(id)]);
    },
    async listClients(userId) {
      const [rows] = await pool.query(
        "SELECT id, name, place, notes, created_at FROM clients WHERE user_id = ? ORDER BY id DESC",
        [Number(userId)],
      );
      return rows.map(mapClient);
    },
    async createClient(userId, input) {
      const [result] = await pool.query(
        "INSERT INTO clients (user_id, name, place, notes) VALUES (?, ?, ?, ?)",
        [Number(userId), input.name, input.place, input.notes],
      );
      const [rows] = await pool.query(
        "SELECT id, name, place, notes, created_at FROM clients WHERE id = ? LIMIT 1",
        [result.insertId],
      );
      return mapClient(rows[0]);
    },
  };
}
