import { getStore } from "@netlify/blobs";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

// Geheime sleutel om tokens te ondertekenen. Wordt één keer aangemaakt en
// bewaard in Netlify Blobs; hij staat nergens in de code of in het spel.
// (Wil je hem zelf bepalen? Zet dan een omgevingsvariabele SESSION_SECRET.)
let cachedSecret = null;
async function getSecret() {
  if (cachedSecret) return cachedSecret;
  if (process.env.SESSION_SECRET) return (cachedSecret = process.env.SESSION_SECRET);
  const store = getStore("config");
  let s = await store.get("secret");
  if (!s) {
    await store.set("secret", randomBytes(32).toString("hex"));
    s = await store.get("secret");
  }
  return (cachedSecret = s);
}

const sign = (secret, body) => createHmac("sha256", secret).update(body).digest();

export async function makeToken(payload) {
  const secret = await getSecret();
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return body + "." + sign(secret, body).toString("base64url");
}

export async function readToken(tok) {
  if (typeof tok !== "string" || tok.length > 400) return null;
  const [body, sig, extra] = tok.split(".");
  if (!body || !sig || extra !== undefined) return null;
  const secret = await getSecret();
  const good = sign(secret, body);
  const given = Buffer.from(sig, "base64url");
  if (given.length !== good.length || !timingSafeEqual(given, good)) return null;
  try {
    return JSON.parse(Buffer.from(body, "base64url").toString());
  } catch {
    return null;
  }
}

export const better = (a, b) => b.s - a.s || a.t - b.t; // sorteervolgorde: hoogste score, bij gelijk snelste tijd

export async function allLists(store) {
  return Promise.all([0, 1, 2].map(async (l) => (await store.get("lvl" + l, { type: "json" })) || []));
}
