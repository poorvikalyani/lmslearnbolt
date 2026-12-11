import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const derive = promisify(scrypt);
const options = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const dummyHash = `${"0".repeat(32)}:${"0".repeat(64)}`;

export function temporaryPassword() {
  return randomBytes(24).toString("base64url");
}

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = await derive(password, salt, 32, options);
  return `${salt.toString("hex")}:${hash.toString("hex")}`;
}

export async function verifyPassword(password, storedHash = dummyHash) {
  const [salt, expected] = storedHash
    .split(":")
    .map((hex) => Buffer.from(hex, "hex"));
  const actual = await derive(password, salt, expected.length, options);
  return timingSafeEqual(actual, expected);
}
