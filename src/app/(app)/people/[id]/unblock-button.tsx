"use client";
import { usePathname } from "next/navigation";
import { useTransition } from "react";
import { unblockPerson } from "../../projects/actions";

export function UnblockButton({ id }: { id: string }) {
  const path = usePathname();
  const [pending, start] = useTransition();
  return <button disabled={pending} onClick={() => start(() => unblockPerson(id, path))} className="t-label text-cobalt">unblock</button>;
}
