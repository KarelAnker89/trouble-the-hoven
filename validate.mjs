// Controleert of een ingestuurde score "kan kloppen".
// Geen afhankelijkheden, zodat het ook los te testen is.

// Moet overeenkomen met LV in index.html: bossAt = score waarop de eindbaas begint,
// hp = aantal treffers om de eindbaas te verslaan.
export const LEVELS = [
  { bossAt: 100, hp: 70 },
  { bossAt: 100, hp: 90 },
  { bossAt: 50, hp: 80 },
];

const SPAWN_FIRST = 0.6;   // eerste boek verschijnt na 0,6 s
const SPAWN_MIN = 0.75;    // kortste tijd tussen twee boeken
const TRAVEL_MIN = 1.0;    // minimale reistijd van een boek tot de speler (ruim genomen)
const SHOT_EVERY = 0.16;   // de speler schiet elke 0,16 s op de eindbaas

const isInt = (x, max) => Number.isInteger(x) && x >= 0 && x <= max;

export function validate(e, tok, elapsed) {
  const fail = (reason) => ({ ok: false, reason });
  if (!e || typeof e !== "object") return fail("vorm");
  const st = e.st;
  if (!st || typeof st !== "object") return fail("vorm");

  if (typeof e.n !== "string" || !/^[A-Z]{3}$/.test(e.n)) return fail("naam");
  const lvl = e.l;
  if (lvl !== tok.l || !LEVELS[lvl]) return fail("level");
  if ((e.h ? 1 : 0) !== tok.h) return fail("modus");
  if (!isInt(e.c, 4)) return fail("karakter");

  const { p, sc, sb, bh, w } = st;
  if (!isInt(e.s, 2000) || e.s < 1) return fail("score");
  if (!isInt(p, 2000) || !isInt(sc, 2000) || !isInt(sb, 20000) || !isInt(bh, 2000)) return fail("statistiek");
  if (w !== 0 && w !== 1) return fail("statistiek");
  if (typeof e.t !== "number" || !Number.isFinite(e.t) || e.t < 0 || e.t > 7200) return fail("tijd");

  // De gemelde speeltijd kan niet langer zijn dan de echte tijd sinds het starten.
  if (e.t > elapsed + 3) return fail("tijd-te-lang");

  // Stampen geven 5 punten (in level 3 soms 10).
  const maxStomp = lvl === 2 ? 10 : 5;
  if (sb < 5 * sc || sb > maxStomp * sc) return fail("stampen");

  const lv = LEVELS[lvl];
  if (bh > lv.hp + 5) return fail("baas-treffers");
  if (w && bh < lv.hp) return fail("baas-niet-verslagen");
  if (bh > 0 && p + sb < lv.bossAt) return fail("baas-te-vroeg");
  if (bh > e.t / SHOT_EVERY + 3) return fail("baas-te-snel");

  // Hoeveel boeken kunnen er in de beschikbare tijd langs gekomen zijn?
  const tBoss = bh > 0 ? Math.max(0, SHOT_EVERY * (bh - 3)) : 0;
  const spawnTime = e.t - tBoss - TRAVEL_MIN;
  const events = spawnTime >= SPAWN_FIRST ? Math.floor((spawnTime - SPAWN_FIRST) / SPAWN_MIN) + 1 : 0;
  const perEvent = lvl === 2 ? 1 : 3;
  if (p + sc > events * perEvent + 2) return fail("te-veel-boeken");

  // Hoogst haalbare score met deze statistiek (moeilijk = x1,5, afgerond).
  const raw = p + sb + bh + (w ? 25 : 0);
  const max = e.h ? Math.round(raw * 1.5) : raw;
  if (e.s > max) return fail("score-te-hoog");

  return { ok: true, entry: { n: e.n, s: e.s, t: Math.round(e.t * 100) / 100, c: e.c, h: e.h ? 1 : 0 } };
}
