"use client";
import { ViewTransition, type ReactNode } from "react";
import { usePathname } from "next/navigation";

/**
 * Page transitions between screens (React <ViewTransition> + the browser View Transitions API).
 * Links say what kind of move they are with transitionTypes:
 *   nav-module  → tab bar / sidebar: old screen fades, new one rises in
 *   nav-forward → opening something (card, row): content moves left
 *   nav-back    → back button: content moves right
 *   (none)      → forms, redirects, refreshes: a quick crossfade
 * The CSS lives in globals.css (.vt-*). Keyed by pathname so ?query changes (desktop panels) don't move the page.
 */
const MAP = { "nav-module": "vt-module", "nav-forward": "vt-forward", "nav-back": "vt-back", default: "vt-fade" };

export function RouteTransition({ children, scope }: { children: ReactNode; scope?: "project" }) {
  const path = usePathname();
  // The project space keeps its header + tabs (layout) mounted; its own RouteTransition swaps the tab content.
  const key = scope ? path : (path.match(/^\/projects\/[^/]+/)?.[0] ?? path);
  return (
    <ViewTransition key={key} enter={MAP} exit={MAP} update="none" default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}

/** Same-place content swap (desktop side panels): a short fade + rise when the key changes. */
export function Crossfade({ k, children }: { k: string; children: ReactNode }) {
  return (
    <ViewTransition key={k} enter="vt-panel" exit="vt-panel" update="none" default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}

/** Anchors a block (e.g. the project header) so it doesn't slide with the page. */
export function Anchor({ name, children }: { name: string; children: ReactNode }) {
  return <div style={{ viewTransitionName: name }}>{children}</div>;
}

export const T = { module: ["nav-module"], forward: ["nav-forward"], back: ["nav-back"] };
