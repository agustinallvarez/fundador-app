import Link from "next/link";
import { clsx } from "clsx";
import type { ComponentProps } from "react";

type Variant = "primary" | "secondary" | "dark" | "mint" | "ghost" | "white";
const styles: Record<Variant, string> = {
  primary: "bg-cobalt text-white shadow-[inset_0_1px_0_rgba(255,255,255,.18),0_1px_2px_rgba(36,51,255,.25)] hover:bg-[#1a28e6] hover:shadow-[inset_0_1px_0_rgba(255,255,255,.18),0_8px_20px_-8px_rgba(36,51,255,.55)]",
  secondary: "bg-white text-ink border border-line hover:border-ink/30",
  dark: "bg-ink text-white shadow-[inset_0_1px_0_rgba(255,255,255,.1)] hover:bg-black",
  mint: "bg-mint text-ink shadow-[inset_0_1px_0_rgba(255,255,255,.35)] hover:bg-[#3fd894] hover:shadow-[inset_0_1px_0_rgba(255,255,255,.35),0_8px_20px_-8px_rgba(75,227,161,.6)]",
  ghost: "bg-transparent text-cobalt hover:underline",
  white: "bg-white text-ink hover:bg-fog",
};
const base =
  "press inline-flex items-center justify-center gap-2 rounded-pill font-medium disabled:opacity-40 disabled:pointer-events-none select-none";
const sizes = { md: "h-12 px-6 text-[15px] w-full", sm: "h-8 px-4 text-[13px]" };

type Common = { variant?: Variant; size?: keyof typeof sizes };

export function Button({ variant = "primary", size = "md", className, ...rest }: Common & ComponentProps<"button">) {
  return <button className={clsx(base, styles[variant], sizes[size], className)} {...rest} />;
}

export function ButtonLink({ variant = "primary", size = "md", className, ...rest }: Common & ComponentProps<typeof Link>) {
  return <Link className={clsx(base, styles[variant], sizes[size], className)} {...rest} />;
}
