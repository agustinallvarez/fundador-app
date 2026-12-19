import { redirect } from "next/navigation";
import { db } from "@/lib/data";
import { Sidebar, TabBar } from "@/components/app/nav";
import { BillingStrip } from "@/components/billing/billing-strip";
import { NativeBridge } from "@/components/app/native-bridge";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const viewer = await db.viewer();
  if (!viewer) redirect("/welcome");
  if (!viewer.onboarded) redirect("/onboarding");
  const unread = (await db.notifications()).filter((n) => !n.read).length;
  return (
    <div className="min-h-dvh lg:pl-[232px]">
      <Sidebar unread={unread} viewer={viewer} />
      <BillingStrip />
      <main className="mx-auto max-w-[480px] pb-[84px] lg:max-w-[880px] lg:pb-10">{children}</main>
      <TabBar unread={unread} />
      <NativeBridge />
    </div>
  );
}
