import { randomBytes } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parse } from "dotenv";

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const postgresBin =
  process.argv[2] ||
  process.env.POSTGRES_BIN ||
  "C:/Program Files/PostgreSQL/19/bin";
const tempDirectory = path.join(projectRoot, "tmp");
const dataDirectory = path.join(tempDirectory, "lms-postgres");
const envPath = path.join(projectRoot, ".env");
const passwordFile = path.join(tempDirectory, "lms-postgres-password");
const logPath = path.join(tempDirectory, "lms-postgres.log");

function postgresTool(name, args, extraEnv = {}, stdio = "pipe") {
  const result = spawnSync(path.join(postgresBin, `${name}.exe`), args, {
    windowsHide: true,
    encoding: "utf8",
    env: { ...process.env, ...extraEnv },
    timeout: 60000,
    stdio,
  });
  if (result.error) {
    throw new Error(
      `Unable to run PostgreSQL ${name}. Check the installed tool path and permissions.`,
    );
  }
  return result;
}

function requireSuccess(result, message) {
  if (result.status !== 0) {
    const detail = (result.stderr || result.stdout || "").trim();
    throw new Error(`${message}${detail ? `\n${detail}` : ""}`);
  }
}

function loadPassword() {
  if (!existsSync(envPath)) {
    const password = randomBytes(32).toString("base64url");
    writeFileSync(
      envPath,
      `DATABASE_URL=postgresql://lms_app:${password}@127.0.0.1:5433/lms_portal\nPORT=3001\n`,
      { encoding: "utf8", mode: 0o600, flag: "wx" },
    );
    return password;
  }

  const { DATABASE_URL } = parse(readFileSync(envPath));
  let url;
  try {
    url = new URL(DATABASE_URL);
  } catch {
    throw new Error(
      "The existing .env requires a valid PostgreSQL DATABASE_URL.",
    );
  }
  if (
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    url.hostname !== "127.0.0.1" ||
    url.port !== "5433" ||
    url.pathname !== "/lms_portal" ||
    url.username !== "lms_app" ||
    !url.password
  ) {
    throw new Error(
      "This helper uses the dedicated lms_app database at 127.0.0.1:5433/lms_portal. Use the existing configured database directly for another URL.",
    );
  }
  try {
    return decodeURIComponent(url.password);
  } catch {
    throw new Error("DATABASE_URL contains an invalid encoded password.");
  }
}

try {
  if (!existsSync(path.join(postgresBin, "initdb.exe"))) {
    throw new Error(
      "PostgreSQL tools were not found. Pass the PostgreSQL bin directory as the first argument or set POSTGRES_BIN.",
    );
  }
  mkdirSync(tempDirectory, { recursive: true });
  const password = loadPassword();
  if (!existsSync(path.join(dataDirectory, "PG_VERSION"))) {
    writeFileSync(passwordFile, password, { encoding: "utf8", mode: 0o600 });
    try {
      requireSuccess(
        postgresTool("initdb", [
          "-D",
          dataDirectory,
          "-U",
          "lms_app",
          `--pwfile=${passwordFile}`,
          "--auth=scram-sha-256",
          "--encoding=UTF8",
          "--locale=C",
        ]),
        "PostgreSQL cluster initialization failed.",
      );
    } finally {
      rmSync(passwordFile, { force: true });
    }
  }

  const serverIsReady =
    postgresTool("pg_isready", ["-h", "127.0.0.1", "-p", "5433"]).status === 0;
  if (
    !serverIsReady &&
    postgresTool("pg_ctl", ["-D", dataDirectory, "status"]).status !== 0
  ) {
    requireSuccess(
      postgresTool(
        "pg_ctl",
        [
          "-D",
          dataDirectory,
          "-l",
          logPath,
          "-o",
          "-h 127.0.0.1 -p 5433",
          "-w",
          "start",
        ],
        {},
        "ignore",
      ),
      "PostgreSQL startup failed. Check tmp/lms-postgres.log.",
    );
  }

  const connectionArgs = [
    "-w",
    "-h",
    "127.0.0.1",
    "-p",
    "5433",
    "-U",
    "lms_app",
  ];
  const databaseCheck = postgresTool(
    "psql",
    [
      ...connectionArgs,
      "-d",
      "postgres",
      "-tAc",
      "SELECT 1 FROM pg_database WHERE datname = 'lms_portal'",
    ],
    { PGPASSWORD: password },
  );
  requireSuccess(
    databaseCheck,
    "Unable to connect to the dedicated local database.",
  );
  if (databaseCheck.stdout.trim() !== "1") {
    requireSuccess(
      postgresTool("createdb", [...connectionArgs, "lms_portal"], {
        PGPASSWORD: password,
      }),
      "Unable to create lms_portal.",
    );
  }

  console.log(
    "Local PostgreSQL is ready at 127.0.0.1:5433/lms_portal. Connection settings are stored in .env.",
  );
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
