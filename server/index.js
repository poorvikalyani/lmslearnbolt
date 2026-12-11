import "dotenv/config";
import pg from "pg";
import { createApp } from "./app.js";
import { createRegistrationRepository } from "./registration-repository.js";
import { createLmsRepository } from "./lms-repository.js";
import { createLmsRoutes } from "./lms-routes.js";
import { createChatbotRouter } from "./chatbot.js";

if (!process.env.DATABASE_URL) {
  console.error("Set DATABASE_URL before starting the registration server.");
  process.exit(1);
}

const port = Number(process.env.PORT || 3001);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error("PORT must be an integer from 1 to 65535.");
  process.exit(1);
}

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  connectionTimeoutMillis: 5000,
  statement_timeout: 10000,
  query_timeout: 12000,
  max: 10,
});
const currencies = [
  ...new Set(
    (process.env.LMS_COURSE_CURRENCIES ?? "USD")
      .split(",")
      .map((code) => code.trim()),
  ),
];
if (currencies.some((code) => !/^[A-Z]{3}$/.test(code))) {
  console.error(
    "Set LMS_COURSE_CURRENCIES to comma-separated three-letter currency codes.",
  );
  process.exit(1);
}
pool.on("error", () => {
  console.error("The registration database connection was interrupted.");
});

try {
  const repository = createRegistrationRepository(pool);
  const lmsRepository = createLmsRepository(pool);
  await repository.initialize();
  await lmsRepository.initialize();
  const router = createLmsRoutes(lmsRepository, {
    currencies,
    secureCookie:
      process.env.NODE_ENV === "production" ||
      process.env.LMS_SECURE_COOKIE === "true",
  });
  const app = createApp(repository, router, createChatbotRouter());
  if (process.env.LMS_TRUST_LOCAL_PROXY === "true")
    app.set("trust proxy", "loopback");
  const server = app.listen(port, "127.0.0.1", () => {
    console.log(`LMS API listening at http://127.0.0.1:${port}`);
  });
  server.on("error", async (error) => {
    console.error(
      error.code === "EADDRINUSE"
        ? "The registration API port is already in use."
        : "Unable to start the registration API.",
    );
    await pool.end();
    process.exitCode = 1;
  });

  async function shutdown() {
    server.close(async () => {
      await pool.end();
    });
  }
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
} catch {
  console.error(
    "Unable to initialize the LMS database. Check DATABASE_URL, database availability, and table permissions.",
  );
  await pool.end();
  process.exitCode = 1;
}
