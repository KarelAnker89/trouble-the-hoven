// POST /api/score  - het spel stuurt een score in, samen met het kaartje.
import { getStore } from "@netlify/blobs";
import { allLists, better, json, readToken } from "../lib/shared.mjs";
import { validate } from "../lib/validate.mjs";

const MAX_AGE = 2 * 60 * 60; // een kaartje is maximaal 2 uur geldig

export default async (req) => {
  if (req.method !== "POST") return json({ ok: false, reason: "method" }, 405);
  const raw = await req.text();
  if (raw.length > 2000) return json({ ok: false, reason: "te-groot" }, 413);
  let e;
  try { e = JSON.parse(raw); } catch { return json({ ok: false, reason: "vorm" }, 400); }

  const tok = await readToken(e && e.tok);
  if (!tok) return json({ ok: false, reason: "kaartje" }, 400);
  const elapsed = (Date.now() - tok.t0) / 1000;
  if (elapsed < 0 || elapsed > MAX_AGE) return json({ ok: false, reason: "verlopen" }, 400);

  // Elk kaartje werkt maar één keer, ook als de score daarna wordt afgekeurd.
  const used = getStore("used");
  if (await used.get(tok.i)) return json({ ok: false, reason: "al-gebruikt" }, 400);
  await used.set(tok.i, "1");

  const v = validate(e, tok, elapsed);
  if (!v.ok) return json({ ok: false, reason: v.reason }, 400);

  const store = getStore("scores");
  const key = "lvl" + tok.l;
  const list = (await store.get(key, { type: "json" })) || [];
  list.push(v.entry);
  list.sort(better);
  await store.setJSON(key, list.slice(0, 10));
  return json({ ok: true, scores: await allLists(store) });
};

export const config = { path: "/api/score" };
