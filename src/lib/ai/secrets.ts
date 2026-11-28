// ============================================================
// Secret handling (v2.2) — API keys entered in AI Settings are
// obfuscated at rest (prefix + XOR keystream + base64) and never
// returned to any client: the API only ever ships a masked form
// (••••1234). Obfuscation ≠ encryption — the DB file is local to
// the deployment — but keys never appear in plaintext at rest,
// in logs, or in API responses.
// ============================================================

const PREFIX = "oqy1:";

/** Stable keystream seed derived from the deployment (not secret data). */
function keystream(len: number): number[] {
  const seedStr =
    process.env.OQYLAB_SECRET ||
    process.env.DATABASE_URL ||
    "oqylab-default-seed";
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const out: number[] = [];
  let x = h || 1;
  for (let i = 0; i < len; i++) {
    // xorshift32
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    out.push(x & 0xff);
  }
  return out;
}

export function obfuscateSecret(plain: string): string {
  if (!plain) return "";
  const bytes = Array.from(new TextEncoder().encode(plain));
  const ks = keystream(bytes.length);
  const xored = bytes.map((b, i) => b ^ ks[i]);
  let bin = "";
  for (const b of xored) bin += String.fromCharCode(b);
  if (typeof btoa === "function") return PREFIX + btoa(bin);
  return PREFIX + Buffer.from(bin, "binary").toString("base64");
}

export function deobfuscateSecret(enc: string | null | undefined): string | null {
  if (!enc) return null;
  if (!enc.startsWith(PREFIX)) return enc; // legacy plaintext passthrough
  try {
    const b64 = enc.slice(PREFIX.length);
    const bin =
      typeof atob === "function"
        ? atob(b64)
        : Buffer.from(b64, "base64").toString("binary");
    const bytes = Array.from(bin, (ch) => ch.charCodeAt(0));
    const ks = keystream(bytes.length);
    const plain = bytes.map((b, i) => b ^ ks[i]);
    return new TextDecoder().decode(new Uint8Array(plain));
  } catch {
    return null;
  }
}

/** Never leak a raw key to the client — only a masked tail. */
export function maskSecret(enc: string | null | undefined): string | null {
  const plain = deobfuscateSecret(enc);
  if (!plain) return null;
  if (plain.length <= 4) return "••••";
  return "••••" + plain.slice(-4);
}
