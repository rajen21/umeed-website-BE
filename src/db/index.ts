import { PrismaClient } from "@prisma/client";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import chalk from "chalk";
import ENV_CONFIG from "../EnvConfig.js";
import { getPgPoolConfig } from "../shared/pg-pool.config.js";

declare global {
  // Reuse instances during development hot reloads.
  var prisma: PrismaClient | undefined;
  var pgPool: Pool | undefined;
}

const pool =
  globalThis.pgPool ?? new Pool(getPgPoolConfig(ENV_CONFIG.CONN_URL));

// Prevent idle client errors (e.g. cloud NAT / DB restarts) from crashing Node.
if (pool.listenerCount("error") === 0) {
  pool.on("error", (error) => {
    console.error(chalk.red("[DB] Idle PostgreSQL pool error:"), error);
  });
}

const adapter = new PrismaPg(pool);

const prisma =
  globalThis.prisma ??
  new PrismaClient({
    adapter,
    log: ["error", "warn"],
  });

if (process.env.NODE_ENV !== "production") {
  globalThis.pgPool = pool;
  globalThis.prisma = prisma;
}

export default prisma;

export async function initializeDatabase() {
  try {
    console.log(chalk.blueBright("[DB] Connecting to PostgreSQL..."));

    await pool.query("SELECT 1");

    console.log(chalk.greenBright("[DB] Database connection successful 🚀"));

    return prisma;
  } catch (error) {
    console.error(chalk.red("[DB] Database connection failed"), error);

    throw error;
  }
}

export function getDb() {
  return prisma;
}

export async function closeDb() {
  console.log(chalk.yellowBright("[DB] Disconnecting from PostgreSQL..."));

  await prisma.$disconnect();
  await pool.end();
}
