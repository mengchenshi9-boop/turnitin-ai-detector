// The deep scan's LLM lane (backend contract: Google Gemini via the site's
// LLM vars). The deterministic engine in lib/ai-estimate-core.mjs always
// produces the report; when the owner's LLM_API_KEY is on the Worker, the
// lane adds the model's 0-100 AI-likeness score per paragraph as a second
// opinion. It is wired to turn on by itself once the key lands, and any
// failure — no key, a timeout, an unreadable answer — returns null so the
// deep scan answers exactly as before. Scores only: no text is stored here.

import { splitParagraphBlocks } from "../lib/ai-estimate-core.mjs";

const TIMEOUT_MS = 20000;

// null when the lane is off (no key) or the model's answer is unusable;
// otherwise { model, scored, paragraphs: [{ index, score }] }.
export async function enrichWithLlm(env, text) {
  const key = env?.LLM_API_KEY;
  if (!key) return null;
  const base = env?.LLM_BASE_URL ?? "https://generativelanguage.googleapis.com/v1beta";
  const model = env?.LLM_MODEL ?? "gemini-2.5-flash";
  const blocks = splitParagraphBlocks(text);
  if (!blocks.length) return null;
  const numbered = blocks.map((block, i) => `[${i}] ${String(block).slice(0, 2000)}`).join("\n\n");
  const prompt =
    "You are assisting an AI-writing detector. For each numbered paragraph below, judge how likely it was " +
    "written by a large language model, from 0 (clearly human) to 100 (clearly machine-written). " +
    'Reply with JSON only, no prose: {"scores":[{"index":0,"score":50}]} covering every index.\n\n' +
    numbered;
  try {
    const res = await fetch(`${base}/models/${model}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0, responseMimeType: "application/json" },
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const raw =
      data?.candidates?.[0]?.content?.parts?.map((part) => part?.text ?? "").join("") ?? "";
    const parsed = JSON.parse(raw);
    const rows = Array.isArray(parsed?.scores) ? parsed.scores : [];
    const scores = new Map();
    for (const row of rows) {
      if (Number.isFinite(row?.index) && Number.isFinite(row?.score)) {
        scores.set(row.index, Math.max(0, Math.min(100, Math.round(row.score))));
      }
    }
    if (!scores.size) return null;
    return {
      model,
      scored: scores.size,
      paragraphs: blocks.map((block, i) => ({ index: i, score: scores.get(i) ?? null })),
    };
  } catch {
    return null;
  }
}
