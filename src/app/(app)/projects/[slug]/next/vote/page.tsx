import { redirect } from "next/navigation";
import { db } from "@/lib/data";
import { hoursUntil } from "@/lib/season";
import { NEXT_CHOICES } from "@/lib/projects/types";
import { Avatar, Label } from "@/components/ui/bits";
import { ButtonLink } from "@/components/ui/button";
import { TopBar } from "@/components/app/top-bar";
import { loadProject } from "../../data";
import { VoteButtons } from "./vote-buttons";

const QUESTION = { keep: "keep building?", outside: "take it outside?", archive: "archive it?" } as const;

// Figma 15.03 · team vote: each owner says yes or no in 48 h. who says no can leave with their vested part.
export default async function Vote({ params }: PageProps<"/projects/[slug]/next/vote">) {
  const { slug } = await params;
  const { idea, viewer } = await loadProject(slug);
  const vote = await db.nextVote(idea.id);
  if (!vote) redirect(`/projects/${slug}/next/propose`);
  const hours = hoursUntil(vote.closesAt);
  const mine = vote.ballots.find((b) => b.user.id === viewer.id)?.vote ?? null;
  const proposer = vote.proposedBy.id === viewer.id ? "you" : vote.proposedBy.name.split(" ")[0];
  const outcome = vote.choice === "keep" ? "season" : vote.choice === "outside" ? "export" : "closed";
  return (
    <div>
      <TopBar back={`/projects/${slug}/next`} />
      <div className="px-5 pb-10 lg:px-10">
        <Label tone="cobalt">team vote · {vote.result === "pending" ? `${hours} h left` : vote.result}</Label>
        <h1 className="t-title mt-1">{QUESTION[vote.choice]}</h1>
        <p className="t-small mt-2 text-grey">{proposer} proposed: {NEXT_CHOICES[vote.choice].body} majority wins.</p>
        <div className="mt-5">
          {vote.ballots.map((b) => (
            <div key={b.user.id} className="flex items-center gap-3 border-b border-line py-3">
              <Avatar src={b.user.avatarUrl} name={b.user.name} size={30} />
              <p className="flex-1 text-[14px]">{b.user.name}{b.user.id === viewer.id ? " (you)" : ""}</p>
              <span className={`t-label ${b.vote === "yes" ? "text-[#12935b]" : b.vote === "no" ? "text-red" : "text-grey"}`}>{b.vote ?? (b.user.id === viewer.id ? "–" : "waiting")}</span>
            </div>
          ))}
        </div>
        <div className="mt-8">
          {vote.result === "passed" ? (
            <ButtonLink href={`/projects/${slug}/next/${outcome}`}>the team said yes →</ButtonLink>
          ) : vote.result === "failed" ? (
            <div className="space-y-2">
              <p className="t-small text-grey">the team said no. propose another path.</p>
              <ButtonLink href={`/projects/${slug}/next/propose`}>propose again</ButtonLink>
            </div>
          ) : mine ? (
            <p className="t-small text-center text-grey">you voted {mine}. fundi tells you when everyone has answered.</p>
          ) : (
            <VoteButtons slug={slug} yesLabel={`yes, ${NEXT_CHOICES[vote.choice].title}`} />
          )}
        </div>
      </div>
    </div>
  );
}
