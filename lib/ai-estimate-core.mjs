// The site's own AI-style scoring engine. One file, on purpose: the free
// browser estimate (client) and the paid cloud deep scan (worker) both import
// it, so the two surfaces can never drift apart. Pure functions, no imports,
// no network, no randomness — the same text always scores the same.

// The free tier's per-check ceiling (pricing contract: 3,000 words on the
// device). Paid deep scans raise it — Pro to 10,000, Scholar to 20,000 —
// and those are the Worker's per-plan limits, not this browser constant.
export const WORD_LIMIT = 3000;
export const RELIABLE_FROM_WORDS = 150;
export const BAND_LOW = "Low";
export const BAND_MEDIUM = "Medium";
export const BAND_HIGH = "High";

export function countWords(text) {
  const matches = String(text ?? "").trim().match(/\S+/g);
  return matches ? matches.length : 0;
}

// Sentence splitter without lookbehind, so it runs on every engine
// (including older WebKit): walk the text, cut after . ! ? followed by
// whitespace and a new sentence's first character.
export function splitSentences(text) {
  const source = String(text ?? "").replace(/\s+/g, " ").trim();
  if (!source) return [];
  const ends = [];
  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i];
    if (ch === "." || ch === "!" || ch === "?") {
      let j = i + 1;
      while (j < source.length && ")]\"'".includes(source[j])) j += 1;
      if (j < source.length && /\s/.test(source[j]) && j + 1 <= source.length) {
        ends.push(j);
        i = j;
      } else if (j >= source.length) {
        ends.push(source.length);
        i = j;
      }
    }
  }
  if (ends.length === 0) return source.length ? [source] : [];
  const sentences = [];
  let start = 0;
  for (const end of ends) {
    const piece = source.slice(start, end).trim();
    if (piece) sentences.push(piece);
    start = end;
  }
  const tail = source.slice(start).trim();
  if (tail) sentences.push(tail);
  return sentences;
}

// Patterns this engine knows, each with a plain-language reason a visitor can
// act on. Weights are the score points a hit adds.
const TELL_PATTERNS = [
  { re: /\bin today's?(?:\s+\w+){0,3}\s(?:evolving|changing|digital|world|landscape|age)\b/i, name: "Stock opener", weight: 3.0, why: "AI prose leans on a canned “in today's … world” opening; this sentence starts with one." },
  { re: /\bit is important to note\b/i, name: "Stock transition", weight: 3.0, why: "“It is important to note” is one of the most reliable AI filler phrases." },
  { re: /\bplays?\s+a\s+(?:pivotal|crucial|vital|key|significant|central)\s+role\b/i, name: "Stock phrase", weight: 2.5, why: "“Plays a pivotal/crucial role” is a set phrase AI writing reaches for constantly." },
  { re: /\bdelve\s+into\b/i, name: "Stock phrase", weight: 3.0, why: "“Delve into” is a signature AI verb; human academic writing rarely uses it." },
  { re: /\b(?:intricate|rich|vibrant)\s+(?:tapestry|interplay|mosaic|fabric)\b/i, name: "Stock metaphor", weight: 3.0, why: "“Intricate tapestry” and its cousins are classic AI-generated metaphors." },
  { re: /\btapestry\b/i, name: "Stock metaphor", weight: 2.5, why: "“Tapestry” as a metaphor for a topic is heavily over-represented in AI text." },
  { re: /\b(?:furthermore|moreover|additionally)\b/i, name: "Stock transition", weight: 2.0, why: "Formal connectors like “furthermore” open AI paragraphs far more often than human ones." },
  { re: /\bin conclusion\b/i, name: "Stock transition", weight: 2.5, why: "“In conclusion” is a mechanical wrap-up signal." },
  { re: /\bunderscores?\s+(?:the\s+)?(?:need|importance)\b/i, name: "Hedged formality", weight: 2.0, why: "“Underscores the need for…” is stock hedged-formality phrasing." },
  { re: /\bholistic\b/i, name: "Buzzword", weight: 2.0, why: "“Holistic” is a buzzword used to sound comprehensive without saying anything specific." },
  { re: /\bleverag(?:e|es|ing|ed)\b/i, name: "Buzzword", weight: 1.5, why: "“Leverage/leveraging” as a verb is business-speak that AI over-uses." },
  { re: /\bstreamlines?\b/i, name: "Buzzword", weight: 1.5, why: "“Streamlines” is a set efficiency buzzword." },
  { re: /\bcomprehensive\s+framework\b/i, name: "Buzzword", weight: 2.0, why: "“Comprehensive framework” pairs two AI-favoured abstract nouns." },
  { re: /\bmultifaceted\b/i, name: "Buzzword", weight: 1.5, why: "“Multifaceted” signals abstract-noun stacking." },
  { re: /\bunprecedented\b/i, name: "Stock phrase", weight: 2.0, why: "“Unprecedented potential/growth” is inflated stock phrasing." },
  { re: /\bunlock(?:s|ing)?\b/i, name: "Stock metaphor", weight: 1.5, why: "“Unlock potential” is a stock AI metaphor." },
  { re: /\bnavigat(?:e|ing)\s+(?:the\s+)?(?:complexities|challenges|landscape|world)\b/i, name: "Stock metaphor", weight: 2.0, why: "“Navigating the complexities” is a stock AI journey metaphor." },
  { re: /\bfoster(?:s|ing|ed)?\b/i, name: "Buzzword", weight: 1.0, why: "“Fosters” is a soft buzzword common in AI prose." },
  { re: /\bpivotal\b/i, name: "Buzzword", weight: 1.5, why: "“Pivotal” is over-represented in AI writing." },
  { re: /\bcrucial\b/i, name: "Buzzword", weight: 1.0, why: "“Crucial” is a stock intensifier in AI prose." },
  { re: /\btestament\s+to\b/i, name: "Stock phrase", weight: 2.0, why: "“A testament to” is a stock AI compliment phrase." },
  { re: /\bseamless(?:ly)?\b/i, name: "Buzzword", weight: 1.5, why: "“Seamless(ly)” is marketing vocabulary that leaks into AI prose." },
  { re: /\brobust\b/i, name: "Buzzword", weight: 1.0, why: "“Robust” is a stock AI adjective." },
  { re: /\bin the realm of\b/i, name: "Stock phrase", weight: 2.0, why: "“In the realm of” is a stock AI domain-setter." },
  { re: /\bever[- ]evolving\b/i, name: "Stock phrase", weight: 2.0, why: "“Ever-evolving” is a stock AI modifier." },
  { re: /\blandscape\b/i, name: "Stock metaphor", weight: 1.0, why: "Using “landscape” for a non-geographic topic is an AI habit." },
  { re: /\bharness(?:es|ing|ed)?\b/i, name: "Buzzword", weight: 1.0, why: "“Harness” is a stock AI verb." },
  { re: /\bparamount\b/i, name: "Buzzword", weight: 2.0, why: "“Paramount” is an inflated stock adjective." },
  { re: /\b(?:myriad|plethora)\b/i, name: "Buzzword", weight: 1.5, why: "“Myriad/plethora” are AI-favoured quantity words." },
  { re: /\bnot only\b[^.!?]{8,80}\bbut also\b/i, name: "Balanced construction", weight: 1.5, why: "The “not only … but also” scaffold is an AI rhythm habit." },
];

const RE_CONTRACTION = /\b\w+(?:n't|'ll|'ve|'re|'m|'d)\b/i;
const RE_PERSON = /\b(?:I|me|my|mine|we|our|us|you|your)\b/;
const RE_DIALOGUE = /[“"]/;
const RE_NUMBER = /\b\d+(?:[.,]\d+)?\b/;

export function scoreSentence(sentence) {
  const words = countWords(sentence);
  const hits = [];
  let phraseScore = 0;
  for (const pattern of TELL_PATTERNS) {
    const match = sentence.match(pattern.re);
    if (match) {
      phraseScore += pattern.weight;
      hits.push({ name: pattern.name, why: pattern.why, phrase: match[0].length > 60 ? match[0].slice(0, 57) + "…" : match[0] });
    }
  }
  const lengthFactor = Math.min(Math.max((words - 8) / 30, 0), 1) * 6;
  let human = 0;
  if (RE_PERSON.test(sentence)) human += 1;
  if (RE_CONTRACTION.test(sentence)) human += 1;
  if (RE_DIALOGUE.test(sentence)) human += 1;
  if (RE_NUMBER.test(sentence)) human += 1;
  const formal = human === 0 ? 6 : 0;
  const risk = Math.round(Math.min(Math.max(8 + phraseScore * 7 + lengthFactor + formal - human * 5, 2), 97));
  return { risk, words, patterns: hits };
}

export function bandFor(pct) {
  if (pct < 35) return { key: "low", name: BAND_LOW };
  if (pct < 65) return { key: "medium", name: BAND_MEDIUM };
  return { key: "high", name: BAND_HIGH };
}

function mean(list) {
  if (list.length === 0) return 0;
  return list.reduce((sum, value) => sum + value, 0) / list.length;
}

function rhythmBonus(lengths) {
  if (lengths.length < 4) return 0;
  const avg = mean(lengths);
  if (avg === 0) return 0;
  const variance = mean(lengths.map((n) => (n - avg) ** 2));
  const cv = Math.sqrt(variance) / avg;
  return cv < 0.35 ? 5 : 0;
}

// The free estimate: score every sentence of the whole document.
export function estimateText(text) {
  const words = countWords(text);
  const sentences = splitSentences(text);
  const scored = sentences.map((sentence) => ({ text: sentence, ...scoreSentence(sentence) }));
  const pctRaw = mean(scored.map((s) => s.risk)) + rhythmBonus(scored.map((s) => s.words));
  const pct = scored.length ? Math.min(Math.max(Math.round(pctRaw), 2), 97) : 0;
  const band = bandFor(pct);
  const flagged = scored
    .filter((s) => s.risk >= 45)
    .sort((a, b) => b.risk - a.risk);
  return {
    words,
    sentenceCount: scored.length,
    pct,
    band,
    short: words > 0 && words < RELIABLE_FROM_WORDS,
    overLimit: words > WORD_LIMIT,
    rhythmEven: rhythmBonus(scored.map((s) => s.words)) > 0,
    humanSignal: scored.filter((s) => scoreSentence(s.text).patterns.length === 0 && RE_PERSON.test(s.text)).length,
    flagged,
    all: scored,
  };
}

// The Pro deep scan: score paragraph by paragraph, the way the paid report
// presents it. A paragraph is a block separated by a blank line; a draft with
// no blank lines falls back to line groups so every pasted shape gets a read.
// A paragraph is a block separated by a blank line; a draft with no blank
// lines falls back to line groups so every pasted shape gets a read. The deep
// scan scores exactly these blocks, and the free lane pairs each score with
// its block so the report can show the paragraph it describes.
export function splitParagraphBlocks(text) {
  const source = String(text ?? "").trim();
  let blocks = source.split(/\r?\n\s*\r?\n/).map((block) => block.trim()).filter(Boolean);
  if (blocks.length <= 1 && /\r?\n/.test(source)) {
    blocks = source.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  }
  if (blocks.length === 0) blocks = source ? [source] : [];
  return blocks;
}

export function deepScan(text) {
  const source = String(text ?? "").trim();
  const blocks = splitParagraphBlocks(source);
  const paragraphs = blocks.map((block, index) => {
    const sentences = splitSentences(block).map((sentence) => ({ text: sentence, ...scoreSentence(sentence) }));
    const pctRaw = sentences.length ? mean(sentences.map((s) => s.risk)) + rhythmBonus(sentences.map((s) => s.words)) : 0;
    const pct = Math.min(Math.max(Math.round(pctRaw), 2), 97);
    const band = bandFor(pct);
    // One entry per distinct pattern, each carrying its plain-language reason.
    // No sentence text is kept here: the stored report must not hold excerpts
    // of the visitor's writing (the privacy promise: text deleted once the
    // report is saved).
    const seenPatterns = new Map();
    for (const sentence of sentences) {
      for (const hit of sentence.patterns) {
        if (!seenPatterns.has(hit.name)) seenPatterns.set(hit.name, hit.why);
      }
    }
    const patterns = [...seenPatterns.entries()].slice(0, 3).map(([name, why]) => ({ name, why }));
    const flaggedCount = sentences.filter((s) => s.risk >= 45).length;
    return {
      index: index + 1,
      words: countWords(block),
      pct,
      band,
      patterns,
      flaggedCount,
    };
  });
  const totalWords = paragraphs.reduce((sum, p) => sum + p.words, 0) || 1;
  const pctRaw = paragraphs.reduce((sum, p) => sum + p.pct * p.words, 0) / totalWords;
  const pct = Math.min(Math.max(Math.round(pctRaw), 2), 97);
  return {
    words: countWords(source),
    paragraphCount: paragraphs.length,
    pct,
    band: bandFor(pct),
    paragraphs,
    overLimit: countWords(source) > WORD_LIMIT,
  };
}
