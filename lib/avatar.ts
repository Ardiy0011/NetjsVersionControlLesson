/*
  Gendered, deterministic avatars — DiceBear "notionists" (v9 HTTP API).

  How it works: the whole gendered hair pool is passed as a comma-separated
  `hair=` list and DiceBear picks one deterministically from the seed. Same name
  always yields the same avatar, with real variety inside the pool.

  The seed is the user's NAME, never the gender — so identity survives a gender
  change: face, body and clothes stay put and only the hair (plus beard
  eligibility) shift.

  The pools below were built by rendering all 64 `hair` values and classifying
  them visually — not guessed. `variant14` (folded cap) reads as neither and is
  deliberately in neither pool.
*/

/** Male-reading hair: short crops, quiffs, spikes, fades, the cap. */
const MALE_HAIR = [
  "variant01", "variant05", "variant06", "variant07", "variant09", "variant11",
  "variant12", "variant13", "variant15", "variant16", "variant17", "variant18",
  "variant19", "variant21", "variant22", "variant24", "variant25", "variant26",
  "variant27", "variant31", "variant32", "variant33", "variant34", "variant35",
  "variant38", "variant40", "variant42", "variant44", "variant49", "variant50",
  "variant51", "variant52", "variant53", "variant54", "variant55", "variant56",
  "variant60", "hat",
] as const;

/** Female-reading hair: bobs, long styles, ponytails, buns, headscarves. */
const FEMALE_HAIR = [
  "variant02", "variant03", "variant04", "variant08", "variant10", "variant20",
  "variant23", "variant28", "variant29", "variant30", "variant36", "variant37",
  "variant39", "variant41", "variant43", "variant45", "variant46", "variant47",
  "variant48", "variant57", "variant58", "variant59", "variant61", "variant62",
  "variant63",
] as const;

const BACKGROUNDS = "b6e3f4,c0aede,d1d4f9,ffd5dc,ffdfbf,c7f0d8";

export type AvatarGender = "Male" | "Female" | "Other" | string | null | undefined;

function normalizeGender(gender: AvatarGender): "male" | "female" | null {
  const g = gender?.trim().toLowerCase();
  if (g === "male" || g === "m") return "male";
  if (g === "female" || g === "f") return "female";
  // "Other", unset, or anything unrecognised -> no pool, full range.
  return null;
}

/**
 * Build the DiceBear URL for a user.
 * Unknown/"Other" gender gets the full 64-value range — still seed-deterministic.
 * Gender is never inferred from the name.
 */
export function avatarUrl(name: string, gender?: AvatarGender, size = 96): string {
  const params = new URLSearchParams({
    seed: name || "?",
    radius: "50",
    size: String(size),
    backgroundColor: BACKGROUNDS,
    // Tidy headshots: no props, no hands, no body icons.
    gestureProbability: "0",
    bodyIconProbability: "0",
  });

  const resolved = normalizeGender(gender);
  if (resolved === "male") {
    params.set("hair", MALE_HAIR.join(","));
    params.set("beardProbability", "25");
  } else if (resolved === "female") {
    params.set("hair", FEMALE_HAIR.join(","));
    params.set("beardProbability", "0");
  }

  return `https://api.dicebear.com/9.x/notionists/svg?${params.toString()}`;
}

/** Deterministic gradient for the offline/error fallback. */
export function avatarGradient(seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i += 1) h = (h * 31 + seed.charCodeAt(i)) % 360;
  const h2 = (h + 38) % 360;
  return `radial-gradient(circle at 30% 25%, hsl(${h} 72% 56%), hsl(${h2} 64% 42%))`;
}

export function initials(name?: string | null): string {
  if (!name) return "—";
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}
