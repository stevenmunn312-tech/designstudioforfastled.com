// The moderator Studio Score, taken from Design Studio for FastLED.
//
// Built by sync.mjs into src/lib/app-engine/rating.js, which only the review
// page loads. `assessPattern` is the app's whole pattern judgement — the
// displays a pattern is judged on, its rendered scenarios and the score —
// without the app's cache, store or trust prompt. src/lib/app-engine/rating.d.ts
// types exactly these names.
export { assessPattern } from "@app/state/patterns/patternRating";
export { patternNeedsTrust } from "@app/state/patterns/patternTrust";
