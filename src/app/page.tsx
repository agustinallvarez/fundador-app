import { redirect } from "next/navigation";
import { db } from "@/lib/data";

export default async function Root() {
  const viewer = await db.viewer();
  redirect(!viewer ? "/welcome" : viewer.onboarded ? "/discover" : "/onboarding");
}
