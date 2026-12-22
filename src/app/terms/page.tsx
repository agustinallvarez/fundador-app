import type { Metadata } from "next";
import Link from "next/link";
import { LEGAL_CONTACT, LegalPage } from "@/components/legal/legal-page";

export const metadata: Metadata = { title: "terms of service · fundador" };

export default function Terms() {
  return (
    <LegalPage title="terms of service">
      <p>by using fundador you agree to these terms. if you don&apos;t agree, please don&apos;t use the service.</p>

      <h2>the service</h2>
      <p>fundador is a community where people post startup ideas, join teams with their skills and build together in seasons, with fundi, an ai project manager, keeping the team on track. we may change or improve features over time.</p>

      <h2>your account</h2>
      <ul>
        <li>you must be 18 or older and give accurate information.</li>
        <li>you are responsible for activity on your account. keep your sign-in secure.</li>
      </ul>

      <h2>plans and payments</h2>
      <p>paid plans are billed through stripe on the web or by apple in the iphone app. plans bought in the iphone app are charged to your apple id, renew every month and are cancelled in your apple id settings. trials, renewals and cancellations follow what is shown at checkout. you can cancel any time; access continues until the end of the paid period.</p>

      <h2>teams and ideas</h2>
      <ul>
        <li>agreements between team members, including how a project is owned, are between those members. fundador shows an equal split as the community default but is not a party to your agreements and does not give legal, tax or financial advice.</li>
        <li>only post ideas and content you have the right to share. you keep ownership of what you create; you give us permission to host and show it to run the service.</li>
      </ul>

      <h2>connected accounts</h2>
      <p>if you connect google, fundador acts on your behalf only to create and manage the meetings you organize. see the <Link className="underline" href="/privacy">privacy policy</Link>.</p>

      <h2>acceptable use</h2>
      <p>no harassment, spam, illegal content or attempts to break or misuse the service. there is no tolerance for objectionable content or abusive people. you can report and block anyone in the app; we review reports within 24 hours, remove the content and close the accounts that break these rules.</p>

      <h2>disclaimers</h2>
      <p>the service is provided as is. to the extent the law allows, fundador is not liable for indirect losses or for the outcome of any project built by a team.</p>

      <h2>contact</h2>
      <p>{LEGAL_CONTACT}</p>
    </LegalPage>
  );
}
