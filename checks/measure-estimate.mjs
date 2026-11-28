// Deterministic measurements of the estimate core (lib/ai-estimate-core.mjs).
// verify_live runs this against the deployed copy with SHIPSITE_URL set; the
// probes only need the site's own code, so the same numbers hold everywhere.
import { readFileSync, existsSync } from "node:fs";
import {
  countWords,
  splitSentences,
  estimateText,
  deepScan,
  WORD_LIMIT,
  BAND_HIGH,
} from "../lib/ai-estimate-core.mjs";

let failed = false;
const m = (name, ok, value, unit, detail = "") => {
  console.log(`MEASURE ${JSON.stringify({ name, ok, value, unit, detail })}`);
  if (!ok) failed = true;
};

// The formulaic sample the tool itself ships (one click on the home page).
const FORMULAIC = `In today's rapidly evolving landscape, it is crucial to delve into the intricate tapestry of factors that shape our understanding. Furthermore, this multifaceted issue underscores the paramount importance of a holistic approach. Moreover, stakeholders must navigate the complexities inherent in this dynamic environment. Additionally, the nuanced interplay of these elements highlights the pivotal role of innovation in driving meaningful change across the board. In conclusion, fostering a comprehensive framework is not merely beneficial but essential for sustainable progress.`;
const aiText = Array(10).fill(FORMULAIC).join(" ");

// The real human text: the platform's fixture (a full public-domain short
// story), or a public-domain excerpt of it when run outside the harness.
let human = null;
try {
  const man = JSON.parse(readFileSync(process.env.SHIPSITE_FIXTURES || "", "utf8"));
  const dir = man.dir || "";
  const f = dir ? `${dir}/gift-of-the-magi.txt` : "";
  if (f && existsSync(f)) human = readFileSync(f, "utf8");
} catch {}
if (!human) {
  human = `One dollar and eighty-seven cents. That was all. And sixty cents of it was in pennies. Pennies saved one and two at a time by bulldozing the grocer and the vegetable man and the butcher until one's cheeks burned with the silent imputation of parsimony that such close dealing implied. Three times Della counted it. One dollar and eighty-seven cents. And the next day would be Christmas. There was clearly nothing to do but flop down on the shabby little couch and howl. So Della did it. Which instigates the moral reflection that life is made up of sobs, sniffles, and smiles, with sniffles predominating. While the master of the house is folding his trousers, take a look at a home. A furnished flat at eight dollars per week; not exactly Bates motoring congestion, but it certainly had that air of insufferable pride. One was Jim's gold watch, that had been his father's and his grandfather's. The other was Della's hair. Had the Queen of Sheba lived in the flat across the airshaft, Della would have let her hair hang out the window some day to dry just to depreciate Her Majesty's jewels and gifts.`;
}

// 1 — input is read whole: the fixture counts as a real document.
const hw = countWords(human);
m("human text words counted", hw >= 150 && hw <= 4000, hw, "words", "fixture gift-of-the-magi or PD excerpt");

// 2 — determinism: same text, same numbers, twice.
const a = JSON.stringify(estimateText(human));
const b = JSON.stringify(estimateText(human));
m("estimate is deterministic", a === b, a === b ? 1 : 0, "bool", "two runs on the same text");

// 3 — the estimate covers the whole document.
const eh = estimateText(human);
const sentenceCount = splitSentences(human).length;
m("whole document scored", eh.sentenceCount >= Math.max(1, sentenceCount - 2), eh.sentenceCount, "sentences", `splitSentences=${sentenceCount}`);

// 4 — real human prose must not read as High (the honest-calibration floor).
m("human text not High", eh.band.key !== "high", eh.pct, "%", `band=${eh.band.name}`);

// 5 — formulaic AI-style prose reads as High with a clear separation.
const ea = estimateText(aiText);
m("formulaic sample reads High", ea.band.key === "high", ea.pct, "%", `band=${ea.band.name}`);
const gap = ea.pct - eh.pct;
m("human vs AI separation", gap >= 15, gap, "pts", `ai=${ea.pct}% human=${eh.pct}%`);

// 6 — the cap: an oversized document is flagged, never silently truncated.
const big = Array(860).fill("The committee reviewed the proposal and asked for measured revisions before the next session. ").join("");
m("word limit constant", WORD_LIMIT === 8000, WORD_LIMIT, "words");
m("oversize document flagged", estimateText(big).overLimit === true, countWords(big), "words", `limit=${WORD_LIMIT}`);

// 7 — the deep scan agrees with the browser estimate and covers every paragraph.
const ds = deepScan(human);
const overall = ds.overall ?? ds.pct ?? ds.share;
const paras = ds.paragraphs ?? ds.sections ?? [];
const weighted = paras.length
  ? Math.round(paras.reduce((s, p) => s + (p.risk ?? p.pct ?? 0) * (p.words ?? 1), 0) / paras.reduce((s, p) => s + (p.words ?? 1), 0))
  : overall;
m("deep scan runs", Number.isFinite(overall) && paras.length >= 1, paras.length, "paragraphs", `overall=${overall}`);
const ds3 = deepScan(
  "The first paragraph makes a plain claim in plain words.\n\nThe second paragraph weighs that claim against what actually happened next.\n\nThe third paragraph closes with what the letter left out entirely."
);
m("deep scan splits paragraphs", ds3.paragraphCount === 3 && (ds3.paragraphs ?? []).length === 3, ds3.paragraphCount, "paragraphs", "3-paragraph text");
m("deep scan overall consistent", Math.abs(overall - weighted) <= 3, overall - weighted, "pts", `overall=${overall} weighted=${weighted}`);

process.exit(failed ? 1 : 0);
