import { redirect } from "next/navigation";
import { db } from "@/lib/data";
import { Onboarding } from "./flow";

export const metadata = { title: "welcome" };

export default async function Page() {
  const viewer = await db.viewer();
  if (!viewer) redirect("/welcome");
  return <Onboarding firstName={viewer.name.split(" ")[0] || "there"} initial={{ skills: viewer.skills, hours: viewer.hours, city: viewer.city ?? "" }} />;
}
