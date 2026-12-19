import type { Hours, Skill } from "../types";

// Extra persona detail for "someone joined" + public seals (Figma 08.02 / 07.04).
export const personas: Record<string, { city: string; skills: Skill[]; hours: Hours; seals: string[] }> = {
  "u-marta": { city: "lisbon", skills: ["design", "growth"], hours: "6-10", seals: ["founding_100", "first_team", "logo", "checkins"] },
  "u-tomas": { city: "lisbon", skills: ["product"], hours: "10+", seals: ["idea", "first_team", "full_team"] },
  "u-leo": { city: "lisbon", skills: ["development"], hours: "6-10", seals: ["dev", "full_team", "first_team"] },
  "u-sam": { city: "lisbon", skills: ["growth"], hours: "6-10", seals: ["growth", "full_team"] },
  "u-maya": { city: "porto", skills: ["development"], hours: "6-10", seals: ["dev", "full_team", "demo_day"] },
  "u-nadia": { city: "lisbon", skills: ["development", "operations"], hours: "3-5", seals: ["first_team"] },
  "u-ines": { city: "porto", skills: ["growth", "sales"], hours: "6-10", seals: ["first_team"] },
  "u-joao": { city: "porto", skills: ["development"], hours: "10+", seals: ["dev", "first_team"] },
};

export const sealSerials: Record<string, string> = {
  founding_100: "fnd-100-037", first_team: "fnd-fi-0412", logo: "fnd-lo-0098", checkins: "fnd-ch-0231",
};
