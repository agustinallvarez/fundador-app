import Link from "next/link";

export const LEGAL_CONTACT = "contact@avaz.studio";
export const LEGAL_UPDATED = "december 22, 2026";

export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-[720px] px-6 py-12">
      <Link href="/welcome" className="t-small text-grey">← fundador</Link>
      <h1 className="t-display mt-6">{title}</h1>
      <p className="t-small mt-2 text-grey">last updated {LEGAL_UPDATED}</p>
      <div className="legal mt-8 space-y-6 text-[15px] leading-relaxed [&_h2]:mt-8 [&_h2]:text-[17px] [&_h2]:font-medium [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
        {children}
      </div>
    </main>
  );
}
