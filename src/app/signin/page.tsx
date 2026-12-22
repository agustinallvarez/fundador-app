import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignInForm } from "./form";
import { TopBar } from "@/components/app/top-bar";
import { Phi } from "@/components/ui/phi";
import { isNativeApp } from "@/lib/native";

export const metadata = { title: "sign in" };

const safe = (n: unknown, d: string) => (typeof n === "string" && n.startsWith("/") && !n.startsWith("//") ? n : d);

// Figma 12.01 (welcome back) + 01.03 (create account). No passwords: apple, google, or a 6-digit email code.
// Creating an account asks the date of birth first (12.04); under 18 never gets an account (12.05).
export default async function SignIn({ searchParams }: PageProps<"/signin">) {
  const sp = await searchParams;
  const login = sp.mode === "login";
  const jar = await cookies();
  const adult = jar.get("fundador_adult")?.value;
  if (adult === "0") redirect("/signin/under-18");
  if (!login && adult !== "1") redirect(`/signin/age?next=${encodeURIComponent(safe(sp.next, "/onboarding"))}`);
  const next = safe(sp.next, login ? "/discover" : "/onboarding");

  return (
    <div className="mx-auto flex min-h-dvh max-w-[440px] flex-col pb-8">
      <TopBar back="/welcome" />
      <div className="flex flex-1 flex-col px-6">
        {login ? (
          <>
            <div className="flex flex-1 items-center justify-center py-6"><Phi size={200} dots={1000} /></div>
            <h1 className="t-title">welcome back.</h1>
            <p className="t-small mt-1 text-grey">build with people who have the skills you don&apos;t.</p>
          </>
        ) : (
          <>
            <p className="t-label text-cobalt">create account · step 2 of 4</p>
            <h1 className="t-title mt-1">create your account</h1>
            <p className="t-small mt-1 text-grey">one account for every idea you join or post.</p>
          </>
        )}
        {sp.error && <p className="t-small mt-4 rounded-[12px] bg-red-tint p-3 text-red">that link or code expired. try again.</p>}
        <SignInForm next={next} mode={login ? "login" : "create"} native={await isNativeApp()} />
        <div className="mt-6 space-y-3 text-center">
          {login ? (
            <Link href="/signin" className="t-small block text-cobalt">new here? create an account</Link>
          ) : (
            <Link href="/signin?mode=login" className="t-small block text-cobalt">i already have an account</Link>
          )}
          <Link href="/signin/trouble" className="t-label block text-grey">trouble signing in?</Link>
        </div>
        <p className="t-label mt-8 text-center text-grey">by continuing you accept the <Link href="/terms" className="underline">terms</Link> and <Link href="/privacy" className="underline">privacy policy</Link>. no tolerance for abusive content or people.</p>
      </div>
    </div>
  );
}
