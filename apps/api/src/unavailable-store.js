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
    registerPendingUser: fail,
    findUserByEmail: fail,
    findUserById: fail,
    touchGoogleSub: fail,
    listUsers: fail,
    setUserStatus: fail,
    listClients: fail,
    createClient: fail,
    getCalc: fail,
    setCalc: fail,
    clearCalcCache: fail,
    recordUsage: fail,
    summarizeUsage: fail,
    getAppSettings: fail,
    setAppSettings: fail,
    getAgentChat: fail,
    saveAgentChat: fail,
    clearAgentChat: fail,
  };
}
