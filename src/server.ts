import chalk from "chalk";
import "dotenv/config";
import app from "./app.js";
import { initializeDatabase, closeDb } from "./db/index.js";

const PORT = Number(process.env.PORT) || 3001;

async function main() {
  try {
    // 1. Initialize database
    console.log(chalk.green("[Server] Initializing database..."));
    await initializeDatabase();
    console.log(chalk.green("[Server] Database ready"));
    // 2. Start Express server
    const server = app.listen(PORT, () => {
      console.log(chalk.green(`[Server] Running at http://localhost:${PORT}`));
      console.log(
        chalk.green(`[Server] API docs: http://localhost:${PORT}/api-docs`),
      );
      console.log(
        chalk.green(
          `[Server] Environment: ${process.env.NODE_ENV || "development"}`,
        ),
      );
    });
    // 3. Handle server errors
    server.on("error", (error: NodeJS.ErrnoException) => {
      if (error.code === "EADDRINUSE") {
        console.error(chalk.red(`[Server] Port ${PORT} is already in use.`));
        process.exit(1);
      }
      console.error(chalk.red("[Server] Server error:"), error);
    });

    // 4. Graceful shutdown
    let isShuttingDown = false;
    const gracefulShutdown = async (signal: string) => {
      if (isShuttingDown) return;
      isShuttingDown = true;
      console.log(
        chalk.yellow(`\n[Server] ${signal} received. Shutting down...`),
      );
      try {
        // Stop accepting new connections
        await new Promise<void>((resolve, reject) => {
          server.close((error) => {
            if (error) reject(error);
            else resolve();
          });
        });
        console.log(chalk.green("[Server] HTTP server closed"));
        // Close database connections
        await closeDb();
        console.log(chalk.green("[Server] Database connections closed"));
        process.exit(0);
      } catch (error) {
        console.error(chalk.red("[Server] Error during shutdown:"), error);
        process.exit(1);
      }
    };
    process.on("SIGINT", () => gracefulShutdown("SIGINT"));
    process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
  } catch (error) {
    console.error(chalk.red("[Server] Failed to start:"), error);
    try {
      await closeDb();
    } catch (dbError) {
      console.error("[Server] Database cleanup failed:", dbError);
    }
    process.exit(1);
  }
}

main();
