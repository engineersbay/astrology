export function createMemoryStore() {
  let nextUserId = 0;
  let nextClientId = 0;
  const users = [];
  const clients = [];

  function publicUser(user) {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      googleSub: user.googleSub,
    };
  }

  function publicClient(client) {
    return {
      id: client.id,
      name: client.name,
      place: client.place,
      notes: client.notes,
      createdAt: client.createdAt,
    };
  }

  return {
    available: true,
    kind: "memory",
    async close() {},
    async migrate() {},
    async ensureUser({ email, name }) {
      const normalized = String(email || "").trim().toLowerCase();
      let user = users.find((item) => item.email === normalized);
      if (!user) {
        user = { id: ++nextUserId, email: normalized, name, googleSub: null };
        users.push(user);
      } else {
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
        place: input.place,
        notes: input.notes,
        createdAt: new Date().toISOString(),
      };
      clients.push(client);
      return publicClient(client);
    },
  };
}
