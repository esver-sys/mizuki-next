import { createCipheriv, pbkdf2Sync, randomBytes } from "node:crypto";

const iterations = 100_000,
  saltLength = 16,
  ivLength = 12,
  keyLength = 32;
export const verifyPrefix = "MIZUKI-VERIFY:";

export function encryptContent(html: string, password: string) {
  const salt = randomBytes(saltLength),
    iv = randomBytes(ivLength);
  const key = pbkdf2Sync(password, salt, iterations, keyLength, "sha256");
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(verifyPrefix + html, "utf8"), cipher.final()]);
  return Buffer.concat([salt, iv, cipher.getAuthTag(), encrypted]).toString("base64");
}
