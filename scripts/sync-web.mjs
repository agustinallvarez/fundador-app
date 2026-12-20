// Copies the marketing site (web/) into public/site/ before every build, so the app's own
// worker serves it at /site/ while the app is closed (APP_GATE=waitlist) and there's no
// separate host for the web yet. The waitlist form then posts to the same origin.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

const out = "public/site";
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync("web", out, { recursive: true, filter: (p) => !p.endsWith("README.md") });
const html = readFileSync(`${out}/index.html`, "utf8")
  .replace(/<meta name="fundador-api" content="[^"]*">/, '<meta name="fundador-api" content="">');
writeFileSync(`${out}/index.html`, html);
console.log("web → public/site");
