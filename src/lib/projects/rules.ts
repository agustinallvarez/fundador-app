// Pure rules for the projects module.
export const MAX_PAUSE_WEEKS = 2;
export const APPLICANT_DAYS = 3; // leader answers within 3 days or the spot stays open
export const SLOT_MINUTES = 5;
export const SLOTS_CHANGEABLE_UNTIL_WEEK = 14;
export const SEASON_OPENS_AT = 100; // members in before season i opens
export const WAVE_SIZE = 30; // then waves of 20–30 a week

const round1 = (n: number) => Math.round(n * 10) / 10;

/**
 * Equal parts, always (Agustin 2026-12-20): every active owner holds the same share.
 * No vesting, no uneven splits. Someone who leaves stops being an owner; the rest split it equally.
 */
export function splitEquity(owners: number) {
  return owners > 0 ? round1(100 / owners) : 0;
}

/** What everyone holds after one person leaves or is removed. */
export function removePreview(ownersBefore: number) {
  const ownersAfter = Math.max(0, ownersBefore - 1);
  return { ownersAfter, eachAfter: splitEquity(ownersAfter) };
}

/** Rough fit for an open spot: skill match, hours, city. */
export function fitScore(opts: { skillMatch: boolean; hoursOk: boolean; sameCity: boolean; projectsDone: number }) {
  let s = opts.skillMatch ? 62 : 20;
  if (opts.hoursOk) s += 14;
  if (opts.sameCity) s += 10;
  s += Math.min(8, opts.projectsDone * 3);
  return Math.min(98, s);
}
