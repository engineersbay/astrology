export function parseCorsOrigins(value, { devDefaults = false } = {}) {
  const list = String(value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  if (list.length > 0) return list;
  if (devDefaults) return ["http://localhost:5175", "http://127.0.0.1:5175"];
  return [];
}

export function createCorsMiddleware(origins) {
  const allowed = new Set(origins);
  return function cors(req, res, next) {
    const origin = req.get("origin");
    if (origin && allowed.has(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
      res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    }
    if (req.method === "OPTIONS") {
      res.status(204).end();
      return;
    }
    next();
  };
}
