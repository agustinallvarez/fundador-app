"use client";
import Link from "next/link";
import { useTransition } from "react";
import { blockPerson } from "../../../projects/actions";
import { Button } from "@/components/ui/button";

export function BlockConfirm({ id, back }: { id: string; back: string }) {
  const [pending, start] = useTransition();
  return (
    <div className="mt-8 space-y-3">
      <Button variant="dark" disabled={pending} onClick={() => start(() => blockPerson(id, back))}>{pending ? "blocking…" : "block"}</Button>
      <Link href={back} className="t-small block text-center text-cobalt">cancel</Link>
    </div>
  );
}
