import { SignInForm } from "./form";
import { TopBar } from "@/components/app/top-bar";

export const metadata = { title: "create your account" };

// Figma 01.03 + 12 · apple, google or email magic link. 18+ stated up front.
export default async function SignIn({ searchParams }: PageProps<"/signin">) {
  const sp = await searchParams;
  return (
    <div className="mx-auto min-h-dvh max-w-[440px]">
      <TopBar back="/welcome" />
      <div className="px-6">
        <h1 className="t-title">{sp.mode === "login" ? "welcome back" : "create your account"}</h1>
        <p className="t-small mt-1 text-grey">one account for every idea you join or post.</p>
        <SignInForm next={typeof sp.next === "string" ? sp.next : "/onboarding"} />
        <div className="mt-6 flex items-center gap-3 rounded-[12px] bg-fog p-3">
          <span className="t-label rounded-pill bg-ink px-2 py-1 text-white">18+</span>
          <p className="t-label text-grey">fundador is for adults. ideas, equity and teams are real.</p>
        </div>
        <p className="t-label mt-10 text-center text-grey">by continuing you accept the terms and privacy policy.</p>
      </div>
    </div>
  );
}
