import "dotenv/config";
import pg from "pg";
import { createLmsRepository } from "../server/lms-repository.js";
import { hashPassword } from "../server/lms-passwords.js";
import {
  emailField,
  newPasswordError,
  profileFields,
} from "../server/lms-validation.js";

const reset = process.argv[2] === "--reset";
const { DATABASE_URL, LMS_ADMIN_NAME, LMS_ADMIN_EMAIL, LMS_ADMIN_PASSWORD } =
  process.env;
const errors = {};
const email = emailField(LMS_ADMIN_EMAIL, errors);
const passwordError = newPasswordError(LMS_ADMIN_PASSWORD);

if (
  !DATABASE_URL ||
  errors.email ||
  passwordError ||
  (!reset && !LMS_ADMIN_NAME?.trim())
) {
  console.error(
    "Set DATABASE_URL, LMS_ADMIN_EMAIL, and LMS_ADMIN_PASSWORD (15 to 128 characters). Set LMS_ADMIN_NAME for initial setup.",
  );
  process.exit(1);
}

const pool = new pg.Pool({
  connectionString: DATABASE_URL,
  connectionTimeoutMillis: 5000,
});
try {
  const repository = createLmsRepository(pool);
  await repository.initialize();
  const passwordHash = await hashPassword(LMS_ADMIN_PASSWORD);
  let admin;
  if (reset) {
    const existing = await repository.credential(email);
    if (existing?.role === "admin")
      admin = await repository.resetPassword(existing.id, passwordHash);
  } else {
    const profile = profileFields({ displayName: LMS_ADMIN_NAME, email });
    admin = await repository.firstAdmin({ ...profile, passwordHash });
  }
  if (!admin) {
    console.error(
      reset
        ? "No active Admin matches LMS_ADMIN_EMAIL."
        : "Initial setup was skipped because an Admin or the email account already exists.",
    );
    process.exitCode = 1;
  } else {
    console.log(
      reset
        ? "Admin password reset. Existing sessions were revoked."
        : "Initial Admin created.",
    );
    console.log(
      "The configured password expires in 24 hours and must be changed at first sign-in.",
    );
  }
} catch {
  console.error(
    "Unable to configure the Admin. Check database availability and account settings.",
  );
  process.exitCode = 1;
} finally {
  await pool.end();
}
