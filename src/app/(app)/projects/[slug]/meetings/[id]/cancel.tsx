"use client";
import { useState, useTransition } from "react";
import { cancelMeeting } from "../../../meeting-actions";

export function CancelMeeting({ slug, meetingId }: { slug: string; meetingId: string }) {
  const [sure, setSure] = useState(false);
  const [pending, start] = useTransition();
  return (
    <div className="mt-8 flex items-center justify-center gap-3">
      {sure ? (
        <>
          <span className="t-small text-grey">cancel it for everyone?</span>
          <button type="button" disabled={pending} onClick={() => start(() => cancelMeeting(slug, meetingId))} className="t-small font-medium text-red">{pending ? "canceling…" : "yes, cancel"}</button>
          <button type="button" onClick={() => setSure(false)} className="t-small text-grey">keep it</button>
        </>
      ) : (
        <button type="button" onClick={() => setSure(true)} className="t-small text-grey hover:text-red">cancel meeting</button>
      )}
    </div>
  );
}
