import { USER_ROLE, USER_STATUS } from "./user-access.js";

export function createMemoryStore() {
  let nextUserId = 0;
  let nextClientId = 0;
  const users = [];
  const clients = [];
  const calcCache = new Map();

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
  };
}
