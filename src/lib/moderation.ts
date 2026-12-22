// First filter for anything members publish (App Store 1.2, Play UGC policy): slurs, sexual
// content and threats never get posted. Everything else is handled with report + block.
const BLOCKED = [
  "nigg(?:er|a)s?", "fagg?(?:ot)?s?", "trann(?:y|ies)", "retard(?:ed|s)?", "kikes?", "spics?", "chinks?", "wetbacks?",
  "sudacas?", "maric[oó]n(?:es)?", "putos?", "putas?",
  "porn(?:o|hub)?", "nudes", "onlyfans", "blow ?jobs?", "cum ?shots?", "child ?porn", "rape", "rapist",
  "kill (?:yourself|urself)", "kys", "i(?:'| wi)?ll kill you", "te voy a matar", "vou te matar",
];
const RE = new RegExp(`(?<![\\p{L}\\p{N}])(?:${BLOCKED.join("|")})(?![\\p{L}\\p{N}])`, "iu");

/** True when any of the texts can't be published. */
export const isObjectionable = (...texts: (string | null | undefined)[]) => texts.some((t) => !!t && RE.test(t.normalize("NFKC").replace(/[\u200b-\u200d\ufeff]/g, "")));
export const BLOCKED_MESSAGE = "that can't be posted here. keep it respectful.";
