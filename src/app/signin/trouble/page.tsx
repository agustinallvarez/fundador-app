import { TopBar } from "@/components/app/top-bar";
import { TroubleForm } from "./trouble-form";

export const metadata = { title: "can't get in?" };

// Figma 12.03 · lost access to that email? a person verifies you with the name and one
// project you're in, then moves the account. answered within a day.
export default function Trouble() {
  return (
    <div className="mx-auto min-h-dvh max-w-[440px] pb-8">
      <TopBar back="/signin?mode=login" />
      <div className="px-6">
        <p className="t-label text-cobalt">account recovery</p>
        <h1 className="t-title mt-1">can&apos;t get in?</h1>
        <p className="t-small mt-1 text-grey">pick what happened. a person on our team answers within a day.</p>
        <TroubleForm />
      </div>
    </div>
  );
}
