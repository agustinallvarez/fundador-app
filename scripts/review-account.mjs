// The account Apple's reviewer signs in with: founder plan, onboarded, leading a sample team
// that nobody else can see (status "active" is not listed in discover).
//   REVIEW_EMAIL=… node --use-env-proxy scripts/review-account.mjs            create or reset it
//   REVIEW_EMAIL=… node --use-env-proxy scripts/review-account.mjs --delete   remove it
// Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY. Sign-in uses REVIEW_CODE on the server.
import { createClient } from "@supabase/supabase-js";

const email = process.env.REVIEW_EMAIL?.trim().toLowerCase();
const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/(rest|auth)\/v1\/?$/, "").replace(/\/+$/, "");
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!email || !url || !key) throw new Error("set REVIEW_EMAIL, NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY");
// a second guard: this script deletes the accounts it manages, so it only ever touches review ones
if (!email.startsWith("review")) throw new Error("REVIEW_EMAIL must start with \"review\", e.g. review@thefundador.com");
const mate = email.replace("@", "-teammate@");
const sb = createClient(url, key, { auth: { persistSession: false } });
const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data; };

for (const e of [email, mate]) {
  const [row] = ok(await sb.from("profiles").select("id").eq("email", e));
  if (row) {
    ok(await sb.from("messages").delete().eq("user_id", row.id));
    ok(await sb.auth.admin.deleteUser(row.id));
  }
}
if (process.argv.includes("--delete")) {
  console.log("removed");
  process.exit();
}

const person = async (e, fields) => {
  const { user } = ok(await sb.auth.admin.createUser({ email: e, email_confirm: true }));
  ok(await sb.from("profiles").update({ is_adult: true, onboarded_at: new Date().toISOString(), hours: "6-10", city: "lisbon", ...fields }).eq("id", user.id));
  return user.id;
};
const me = await person(email, { name: "alex review", skills: ["product"], plan: "founder" });
const sam = await person(mate, { name: "sam sample", skills: ["design"], plan: "builder" });

const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const [idea] = ok(await sb.from("ideas").insert({ slug: `orchard-${me.slice(0, 6)}`, owner_id: me, title: "orchard", pitch: "a weekly box from farms near you.", city: "lisbon", status: "active" }).select("id, slug"));
ok(await sb.from("memberships").upsert([{ idea_id: idea.id, user_id: me, role: "idea", skill: "product" }, { idea_id: idea.id, user_id: sam, role: "member", skill: "design" }]));
ok(await sb.from("tasks").insert([
  { idea_id: idea.id, owner_id: me, title: "talk to 5 farms", week: 1, hours: 3, due_on: day(2) },
  { idea_id: idea.id, owner_id: me, title: "write the first offer", week: 1, hours: 2, due_on: day(4) },
  { idea_id: idea.id, owner_id: sam, title: "landing page, first pass", week: 1, hours: 4, due_on: day(3) },
]));
ok(await sb.from("messages").insert([{ idea_id: idea.id, user_id: sam, body: "hey! i start the landing page today." }]));
// the sample team earns seals; don't greet the reviewer with their pop-ups
ok(await sb.from("seals").update({ seen_at: new Date().toISOString() }).in("user_id", [me, sam]));
console.log(`ready: ${email} leads /projects/${idea.slug}`);
