// ============================================================
// QR transport tests (W8) — OL1 roundtrip, OL2 multipart split
// ≤800 bytes, CRC verification, missing-part errors.
// ============================================================

import { describe, expect, test } from "bun:test";
import {
  assembleOl2,
  crc32,
  dayCode,
  decodeOl1,
  encodeOl1,
  encodeOl2Parts,
  parseOl2Part,
  type Ol2Payload,
} from "../src/lib/oqylab/qr";

describe("W8 — OL1 compact progress QR", () => {
  test("roundtrip", () => {
    const p = {
      tag: "7K2Q",
      g: 8,
      th: [2.5, 3.1, 4.0] as [number, number, number],
      u: 5,
      p: 23,
      d: 42,
      st: 3,
    };
    const encoded = encodeOl1(p);
    expect(encoded.startsWith("OL1.")).toBe(true);
    const decoded = decodeOl1(encoded);
    expect(decoded).not.toBeNull();
    expect(decoded!.tag).toBe("7K2Q");
    expect(decoded!.g).toBe(8);
    expect(decoded!.th[1]).toBeCloseTo(3.1, 6);
    expect(decoded!.p).toBe(23);
    expect(decoded!.st).toBe(3);
  });

  test("garbage returns null, never throws", () => {
    expect(decodeOl1("OL1.!!!")).toBeNull();
    expect(decodeOl1("nonsense")).toBeNull();
  });

  test("dayCode counts days since 2026-01-01", () => {
    expect(dayCode(Date.UTC(2026, 0, 1))).toBe(0);
    expect(dayCode(Date.UTC(2026, 0, 2))).toBe(1);
  });
});

describe("W8 — OL2 multipart deflated attempts", () => {
  const makePayload = (n: number): Ol2Payload => ({
    v: 2,
    tag: "7K2Q",
    ini: "АБ",
    grade: 8,
    lang: "kk",
    attempts: Array.from({ length: n }, (_, i) => ({
      id: `id-${i}`,
      textId: `pack-${i % 3}`,
      questionId: `q${i}`,
      skill: "locate" as const,
      level: (i % 4) + 1,
      score: i % 2,
      hints: i % 3,
      ts: 1700000000 + i,
      outcome: i % 2 === 0 ? ("full" as const) : ("wrong" as const),
      evidenceOk: i % 2 === 0 ? 2 : 0,
      firstTry: true,
      withHelp: i % 3 > 0,
    })),
  });

  test("small payload fits a single part, roundtrip works", () => {
    const payload = makePayload(2);
    const parts = encodeOl2Parts(payload);
    expect(parts.length).toBe(1);
    const res = assembleOl2(parts.map(parseOl2Part).filter((x) => x !== null) as never[]);
    expect(res.ok).toBe(true);
    expect(res.payload!.attempts.length).toBe(2);
    expect(res.payload!.ini).toBe("АБ");
  });

  test("large payload splits; every part ≤ 800 bytes", () => {
    const payload = makePayload(60);
    const parts = encodeOl2Parts(payload);
    expect(parts.length).toBeGreaterThan(1);
    for (const part of parts) {
      expect(part.length).toBeLessThanOrEqual(800);
      expect(part.startsWith("OL2|")).toBe(true);
    }
  });

  test("multipart assembly needs ALL parts (missing → error)", () => {
    const payload = makePayload(60);
    const parts = encodeOl2Parts(payload).map((s) => parseOl2Part(s)!);
    const partial = parts.slice(0, parts.length - 1);
    const res = assembleOl2(partial);
    expect(res.ok).toBe(false);
    expect(res.error).toBe("MISSING_PARTS");
  });

  test("corrupted part is detected (CRC_MISMATCH or BAD_DATA)", () => {
    const payload = makePayload(5);
    const parts = encodeOl2Parts(payload).map((s) => parseOl2Part(s)!);
    // tamper with the data section of part 1 — inflation or CRC must fail
    parts[0] = {
      ...parts[0],
      data: parts[0].data.slice(0, -2) + (parts[0].data.endsWith("A") ? "B" : "A"),
    };
    const res = assembleOl2(parts);
    expect(res.ok).toBe(false);
    expect(["CRC_MISMATCH", "BAD_DATA"]).toContain(res.error ?? "MISSING");
  });

  test("each part is independently parseable (header is plain text)", () => {
    const payload = makePayload(60);
    for (const raw of encodeOl2Parts(payload)) {
      const info = parseOl2Part(raw);
      expect(info).not.toBeNull();
      expect(info!.total).toBeGreaterThan(1);
      expect(info!.crc).toMatch(/^[0-9a-f]{8}$/);
    }
  });

  test("crc32 is stable and content-sensitive", () => {
    const a = new TextEncoder().encode("OqyLab");
    expect(crc32(a)).toBe(crc32(a));
    expect(crc32(a)).not.toBe(crc32(new TextEncoder().encode("OqyLac")));
  });
});
