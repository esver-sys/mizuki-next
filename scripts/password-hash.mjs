import { randomBytes, scrypt } from "node:crypto";
import { promisify } from "node:util";

const derive = promisify(scrypt);
const password = process.argv[2];
if (!password) {
  console.error("Usage: pnpm password:hash <password>");
  process.exit(1);
}

const salt = randomBytes(16);
const key = await derive(password, salt, 32, {
  N: 16_384,
  r: 8,
  p: 1,
  maxmem: 64 * 1024 * 1024,
});
console.log(
  ["scrypt", "v1", "16384", "8", "1", salt.toString("base64url"), key.toString("base64url")].join(
    "$"
  )
);
