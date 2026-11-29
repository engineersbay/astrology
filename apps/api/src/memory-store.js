import { USER_ROLE, USER_STATUS } from "./user-access.js";

export function createMemoryStore() {
  let nextUserId = 0;
  let nextClientId = 0;
  const users = [];
  const clients = [];
  const calcCache = new Map();
  const usageEvents = [];
  const appSettings = new Map();
  const agentChats = new Map();

  function agentKey(userId, clientId) {
    return `${Number(userId)}:${Number(clientId) || 0}`;
  }

  function publicUser(user) {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      googleSub: user.googleSub,
      status: user.status,
      role: user.role,
    };
  }

  function publicClient(client) {
    return {
      id: client.id,
      name: client.name,
      place: client.place,
      notes: client.notes,
      dob: client.dob || "",
      tob: client.tob || "",
      lat: client.lat,
      lng: client.lng,
      tz: client.tz || "+05:30",
      gender: client.gender || "",
      fatherName: client.fatherName || "",
      motherName: client.motherName || "",
      chartStyle: client.chartStyle || "north",
      ayanamsa: client.ayanamsa || "lahiri",
      groupName: client.groupName || "",
      createdAt: client.createdAt,
    };
  }

  return {
    available: true,
    kind: "memory",
    async close() {},
    async migrate() {},
    async ensureUser({ email, name, status = USER_STATUS.approved, role = USER_ROLE.user }) {
      const normalized = String(email || "").trim().toLowerCase();
      let user = users.find((item) => item.email === normalized);
      if (!user) {
        user = {
          id: ++nextUserId,
          email: normalized,
          name,
          googleSub: null,
          status,
          role,
        };
        users.push(user);
      } else {
        user.name = name;
        if (status) user.status = status;
        if (role) user.role = role;
      }
      return publicUser(user);
    },
    async registerPendingUser({ email, name }) {
      const normalized = String(email || "").trim().toLowerCase();
      let user = users.find((item) => item.email === normalized);
      if (!user) {
        user = {
          id: ++nextUserId,
          email: normalized,
          name,
          googleSub: null,
          status: USER_STATUS.pending,
          role: USER_ROLE.user,
        };
        users.push(user);
      } else if (user.status !== USER_STATUS.approved) {
        user.name = name;
      }
      return publicUser(user);
    },
    async findUserByEmail(email) {
      const normalized = String(email || "").trim().toLowerCase();
      const user = users.find((item) => item.email === normalized);
      return user ? publicUser(user) : null;
    },
    async findUserById(id) {
      const user = users.find((item) => item.id === Number(id));
      return user ? publicUser(user) : null;
    },
    async touchGoogleSub(id, sub) {
      const user = users.find((item) => item.id === Number(id));
      if (user) user.googleSub = sub;
    },
    async listUsers() {
      return users
        .slice()
        .sort((a, b) => b.id - a.id)
        .map(publicUser);
    },
    async setUserStatus(id, status) {
      const user = users.find((item) => item.id === Number(id));
      if (!user) return null;
      user.status = status;
      return publicUser(user);
    },
    async listClients(userId) {
      return clients
        .filter((item) => item.userId === Number(userId))
        .sort((a, b) => b.id - a.id)
        .map(publicClient);
    },
    async createClient(userId, input) {
      const client = {
        id: ++nextClientId,
        userId: Number(userId),
        name: input.name,
        place: input.place || "",
        notes: input.notes || "",
        dob: input.dob || "",
        tob: input.tob || "",
        lat: input.lat ?? null,
        lng: input.lng ?? null,
        tz: input.tz || "+05:30",
        gender: input.gender || "",
        fatherName: input.fatherName || "",
        motherName: input.motherName || "",
        chartStyle: input.chartStyle || "north",
        ayanamsa: input.ayanamsa || "lahiri",
        groupName: input.groupName || "",
        createdAt: new Date().toISOString(),
      };
      clients.push(client);
      return publicClient(client);
    },
    async getCalc(cacheKey) {
      const hit = calcCache.get(cacheKey);
      return hit ? structuredClone(hit.payload) : null;
    },
    async setCalc(cacheKey, provider, payload) {
      calcCache.set(cacheKey, { provider, payload: structuredClone(payload) });
    },
    async clearCalcCache() {
      const cleared = calcCache.size;
      calcCache.clear();
      return cleared;
    },
    async recordUsage({ userId, eventType, units = 1, meta = null }) {
      usageEvents.push({
        userId: Number(userId),
        eventType: String(eventType),
        units: Number(units) || 1,
        meta: meta ? structuredClone(meta) : null,
        createdAt: new Date().toISOString(),
      });
    },
    async summarizeUsage({ from = null, to = null } = {}) {
      const fromMs = from ? Date.parse(from) : null;
      const toMs = to ? Date.parse(to) : null;
      const filtered = usageEvents.filter((e) => {
        const t = Date.parse(e.createdAt);
        if (fromMs != null && t < fromMs) return false;
        if (toMs != null && t >= toMs) return false;
        return true;
      });
      const map = new Map();
      for (const e of filtered) {
        const user = users.find((u) => u.id === e.userId);
        const key = `${e.userId}:${e.eventType}`;
        const prev = map.get(key) || {
          userId: e.userId,
          email: user?.email || "",
          name: user?.name || "",
          eventType: e.eventType,
          units: 0,
        };
        prev.units += e.units;
        map.set(key, prev);
      }
      return [...map.values()].sort((a, b) =>
        a.email === b.email
          ? a.eventType.localeCompare(b.eventType)
          : a.email.localeCompare(b.email),
      );
    },
    async getAppSettings() {
      return Object.fromEntries(appSettings.entries());
    },
    async setAppSettings(updates, updatedBy = null) {
      for (const [key, value] of Object.entries(updates || {})) {
        if (value == null || String(value).trim() === "") appSettings.delete(key);
        else appSettings.set(key, String(value));
      }
      return this.getAppSettings();
    },
    async getAgentChat(userId, clientId = 0) {
      const hit = agentChats.get(agentKey(userId, clientId));
      return hit ? structuredClone(hit) : { messages: [], updatedAt: null };
    },
    async saveAgentChat(userId, clientId = 0, messages = []) {
      const payload = {
        messages: Array.isArray(messages) ? structuredClone(messages).slice(-80) : [],
        updatedAt: new Date().toISOString(),
      };
      agentChats.set(agentKey(userId, clientId), payload);
      return payload;
    },
    async clearAgentChat(userId, clientId = 0) {
      agentChats.delete(agentKey(userId, clientId));
      return { messages: [], updatedAt: null };
    },
  };
}
