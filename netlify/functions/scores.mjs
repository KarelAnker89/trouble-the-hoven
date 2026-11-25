// GET /api/scores  - de top 10 per level.
import { getStore } from "@netlify/blobs";
import { allLists, json } from "../lib/shared.mjs";

export default async () => json({ ok: true, scores: await allLists(getStore("scores")) });

export const config = { path: "/api/scores" };
