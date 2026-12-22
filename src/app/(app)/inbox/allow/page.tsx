import { AllowPush } from "./allow";

export const metadata = { title: "notifications" };

// Figma 17.01 · asked right after joining a team, never on first launch.
export default async function Allow({ searchParams }: PageProps<"/inbox/allow">) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" && sp.next.startsWith("/") && !sp.next.startsWith("//") ? sp.next : "/projects";
  return <AllowPush next={next} />;
}
