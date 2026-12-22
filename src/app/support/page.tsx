import type { Metadata } from "next";
import { LEGAL_CONTACT, LegalPage } from "@/components/legal/legal-page";

export const metadata: Metadata = { title: "support · fundador" };

// Support URL of the store listing: Apple asks for a public page with a way to reach us.
export default function Support() {
  return (
    <LegalPage title="support">
      <p>write to <a href={`mailto:${LEGAL_CONTACT}`} className="underline">{LEGAL_CONTACT}</a> and a person answers.</p>

      <h2>i can&apos;t sign in</h2>
      <p>use the email you joined with. the code can take a minute; check spam too. a new code replaces the last one.</p>

      <h2>cancel or change my plan</h2>
      <p>bought in the iphone app: iphone settings → your name → subscriptions → fundador. bought on the web: settings → plan + billing. you keep access until the end of the paid period.</p>

      <h2>i paid but my plan isn&apos;t open</h2>
      <p>on iphone, open the plans screen and tap restore purchases. use the same fundador account you bought it with.</p>

      <h2>report someone</h2>
      <p>open their profile, an idea or a message and choose report. you can block them there too. we review reports within 24 hours.</p>

      <h2>delete my account</h2>
      <p>settings → account → delete account. it happens right away. a plan bought in the iphone app has to be cancelled with apple too.</p>
    </LegalPage>
  );
}
