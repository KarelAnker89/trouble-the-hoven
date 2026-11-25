// POST /api/start  - het spel vraagt een "kaartje" aan zodra een level begint.
import { randomBytes } from "node:crypto";
import { json, makeToken } from "../lib/shared.mjs";

export default async (req) => {
  if (req.method !== "POST") return json({ ok: false, reason: "method" }, 405);
  let b = {};
  try { b = await req.json(); } catch {}
  const l = Number(b.l);
  if (![0, 1, 2].includes(l)) return json({ ok: false, reason: "level" }, 400);
  const tok = await makeToken({ i: randomBytes(8).toString("hex"), l, h: b.h ? 1 : 0, t0: Date.now() });
  return json({ ok: true, tok });
};

export const config = { path: "/api/start" };
