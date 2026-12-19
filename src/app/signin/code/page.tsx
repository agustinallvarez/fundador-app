import { TopBar } from "@/components/app/top-bar";
import { CodeForm } from "./code-form";

export const metadata = { title: "check your email" };

// Figma 12.02 · 6-digit code. It fills itself from the mail app; resend after 30 s.
export default async function Code({ searchParams }: PageProps<"/signin/code">) {
  const sp = await searchParams;
  const email = typeof sp.email === "string" ? sp.email.slice(0, 200) : "";
  const next = typeof sp.next === "string" && sp.next.startsWith("/") && !sp.next.startsWith("//") ? sp.next : "/discover";
  return (
    <div className="mx-auto min-h-dvh max-w-[440px]">
      <TopBar back="/signin?mode=login" />
      <div className="px-6">
        <p className="t-label text-cobalt">sign in · step 2 of 2</p>
        <h1 className="t-title mt-1">check your email</h1>
        <p className="t-small mt-1 text-grey">we sent an email to {email || "your email"}. tap the link in it on this device, or type the 6-digit code if it shows one. check spam too.</p>
        <CodeForm email={email} next={next} />
      </div>
    </div>
  );
}
