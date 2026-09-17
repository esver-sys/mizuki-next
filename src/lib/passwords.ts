import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
const algorithm = "scrypt";
const version = "v1";
const cost = 16_384;
const blockSize = 8;
const parallelization = 1;
const keyLength = 32;
const saltLength = 16;

function scrypt(password: string, salt: Buffer, length: number, options: Record<string, number>) {
  return new Promise<Buffer>((resolve, reject) => {
    scryptCallback(password, salt, length, options, (error, derived) => {
      if (error) reject(error);
      else resolve(derived);
    });
  });
}

export async function createPasswordHash(password: string) {
  if (!password) throw new Error("Password must not be empty");
  const salt = randomBytes(saltLength);
  const key = await scrypt(password, salt, keyLength, {
    N: cost,
    r: blockSize,
    p: parallelization,
    maxmem: 64 * 1024 * 1024,
  });
  return [
    algorithm,
    version,
    String(cost),
    String(blockSize),
    String(parallelization),
    salt.toString("base64url"),
    key.toString("base64url"),
  ].join("$");
}

export async function verifyPassword(password: string, encoded: string) {
  const [storedAlgorithm, storedVersion, rawCost, rawBlockSize, rawParallelization, salt, key] =
    encoded.split("$");
  const parsedCost = Number(rawCost);
  const parsedBlockSize = Number(rawBlockSize);
  const parsedParallelization = Number(rawParallelization);
  if (
    storedAlgorithm !== algorithm ||
    storedVersion !== version ||
    !Number.isSafeInteger(parsedCost) ||
    !Number.isSafeInteger(parsedBlockSize) ||
    !Number.isSafeInteger(parsedParallelization) ||
    !salt ||
    !key
  )
    return false;
  // 存储字符串可能来自仓库/配置文件；成本参数一旦被篡改（如 N=2**30）会触发资源耗尽，
  // 因此校验时把参数钳制在本站生成器使用的量级内
  if (
    parsedCost < 1 ||
    parsedCost > cost ||
    parsedBlockSize < 1 ||
    parsedBlockSize > 1024 ||
    parsedParallelization < 1 ||
    parsedParallelization > 16
  )
    return false;
  try {
    const expected = Buffer.from(key, "base64url");
    const derived = await scrypt(password, Buffer.from(salt, "base64url"), expected.length, {
      N: parsedCost,
      r: parsedBlockSize,
      p: parsedParallelization,
      maxmem: 64 * 1024 * 1024,
    });
    return expected.length === derived.length && timingSafeEqual(expected, derived);
  } catch {
    return false;
  }
}
