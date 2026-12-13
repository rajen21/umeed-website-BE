import type { PoolConfig } from 'pg';

function isLocalDatabase(connectionString: string): boolean {
  return /localhost|127\.0\.0\.1/.test(connectionString);
}

function normalizeConnectionString(connectionString: string): string {
  if (isLocalDatabase(connectionString)) return connectionString;

  try {
    const url = new URL(connectionString);
    if (!url.searchParams.has('uselibpqcompat')) {
      url.searchParams.set('uselibpqcompat', 'true');
    }
    return url.toString();
  } catch {
    return connectionString;
  }
}

export function getPgPoolConfig(connectionString: string): PoolConfig {
  const isLocal = isLocalDatabase(connectionString);
  return {
    connectionString: normalizeConnectionString(connectionString),
    ...(isLocal ? {} : { ssl: { rejectUnauthorized: false } }),
    max: 10,
    // Recycle idle connections before cloud NAT/DB proxies silently drop them.
    idleTimeoutMillis: 10000,
    connectionTimeoutMillis: 15000,
    query_timeout: 15000,
    statement_timeout: 15000,
    keepAlive: true,
    keepAliveInitialDelayMillis: 5000,
  };
}
