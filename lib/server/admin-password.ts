import "server-only";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

export const minAdminPasswordLength = 15;
export const maxAdminPasswordInputLength = 256;

const hashFormat = /^scrypt-v1:([A-Za-z0-9_-]{22}):([A-Za-z0-9_-]{43})$/;
const scryptOptions = { N: 32_768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };

export function normalizeAdminPassword(password: string) {
  return password.normalize("NFC");
}

export function meetsAdminPasswordLength(password: string) {
  return [...password].length >= minAdminPasswordLength && Boolean(password.trim());
}

function derivePasswordKey(password: string, salt: Buffer) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(normalizeAdminPassword(password), salt, 32, scryptOptions, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

export async function hashAdminPassword(password: string) {
  const salt = randomBytes(16);
  const key = await derivePasswordKey(password, salt);
  return `scrypt-v1:${salt.toString("base64url")}:${key.toString("base64url")}`;
}

export async function verifyAdminPassword(password: string, hash: string | undefined) {
  const stored = hashFormat.exec(hash ?? "");
  // Keep the cost of failed logins similar for existing and unconfigured accounts.
  const salt = stored ? Buffer.from(stored[1], "base64url") : Buffer.alloc(16);
  const expected = stored ? Buffer.from(stored[2], "base64url") : Buffer.alloc(32);
  const key = await derivePasswordKey(password, salt);
  return timingSafeEqual(key, expected) && stored !== null;
}
