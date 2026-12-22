import { isNativeApp } from "@/lib/native";
import { TopBar } from "@/components/app/top-bar";

// Store apps: no prices or billing screens inside the app (see src/lib/native.ts).
export default async function BillingLayout({ children }: LayoutProps<"/billing">) {
  if (!(await isNativeApp())) return children;
  return (
    <div>
      <TopBar back="/profile" title="plan + billing" />
      <div className="mx-auto max-w-[440px] px-5 pb-10">
        <h1 className="t-title">manage your plan on the web.</h1>
        <p className="t-small mt-2 text-grey">open thefundador.com and sign in to change your plan, card or invoices.</p>
      </div>
    </div>
  );
}
