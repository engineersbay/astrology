export function connectionConfig(databaseUrl) {
  let url;
  try {
    url = new URL(databaseUrl);
  } catch {
    throw new Error("DATABASE_URL is not a valid URL");
  }
  if (url.protocol !== "mysql:") {
    throw new Error("DATABASE_URL must start with mysql://");
  }
  const database = decodeURIComponent(url.pathname.replace(/^\//, ""));
  if (!database) throw new Error("DATABASE_URL is missing a database name");
  const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  return {
    host: url.hostname,
    port: url.port ? Number(url.port) : 3306,
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database,
    ssl: local ? undefined : { minVersion: "TLSv1.2", rejectUnauthorized: true },
    connectionLimit: 4,
    waitForConnections: true,
  };
}
