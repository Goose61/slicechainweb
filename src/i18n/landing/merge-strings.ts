import type { LandingStrings, LandingStringsOverride } from "./types";

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Deep-merge locale overrides; arrays and leaves from `override` replace the base. */
export function mergeLandingStrings(
  base: LandingStrings,
  override?: LandingStringsOverride,
): LandingStrings {
  if (!override) return base;

  const out: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(override)) {
    if (value === undefined) continue;
    const prev = out[key];
    if (Array.isArray(value)) {
      out[key] = value;
    } else if (isPlainObject(value) && isPlainObject(prev)) {
      out[key] = { ...prev, ...value };
    } else {
      out[key] = value;
    }
  }
  return out as LandingStrings;
}