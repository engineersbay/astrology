export function createUnavailableStore() {
  async function fail() {
    const err = new Error("database_unavailable");
    err.code = "database_unavailable";
    throw err;
  }
  return {
    available: false,
    kind: "unavailable",
    close: fail,
    migrate: fail,
    ensureUser: fail,
    findUserByEmail: fail,
    findUserById: fail,
    touchGoogleSub: fail,
    listClients: fail,
    createClient: fail,
  };
}
