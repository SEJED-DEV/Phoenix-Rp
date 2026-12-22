import crypto from "crypto";

const PREFIX = "enc:v1:";

function getKey(): Buffer | null {
  const raw = process.env.ENCRYPTION_KEY?.trim();
  if (!raw) {
    if (process.env.NODE_ENV === "production") throw new Error("ENCRYPTION_KEY must be configured in production.");
    return null;
  }
  // accept base64, hex, or plain passphrase (hashed)
  let buf: Buffer;
  if (/^[0-9a-f]{64}$/i.test(raw)) buf = Buffer.from(raw, "hex");
  else {
    try { buf = Buffer.from(raw, "base64"); } catch { buf = Buffer.alloc(0); }
  }
  if (buf.length !== 32) {
    buf = crypto.createHash("sha256").update(raw).digest();
  }
  return buf;
}

export function encryptString(value: string): string {
  const key = getKey();
  if (!key) return value;
  if (!value) return value;
  if (value.startsWith(PREFIX)) return value;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const enc = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return PREFIX + Buffer.concat([iv, tag, enc]).toString("base64url");
}

export function decryptString(value: string): string {
  const key = getKey();
  if (!key) return value;
  if (!value || !value.startsWith(PREFIX)) return value;
  try {
    const data = Buffer.from(value.slice(PREFIX.length), "base64url");
    const iv = data.subarray(0, 12);
    const tag = data.subarray(12, 28);
    const enc = data.subarray(28);
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(enc), decipher.final()]).toString("utf8");
  } catch {
    return value;
  }
}
