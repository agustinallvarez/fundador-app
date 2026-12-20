import type { Metadata } from "next";
import { LEGAL_CONTACT, LegalPage } from "@/components/legal/legal-page";

export const metadata: Metadata = { title: "privacy policy · fundador" };

export default function Privacy() {
  return (
    <LegalPage title="privacy policy">
      <p>fundador helps people join startup ideas, form teams and build together. this policy explains what we collect, why, and the choices you have.</p>

      <h2>what we collect</h2>
      <ul>
        <li>account data: your email, name, age confirmation, skills and profile details you add.</li>
        <li>project data: ideas you post or join, tasks, check-ins, chat messages and meetings inside your teams.</li>
        <li>billing data: your plan and subscription status. payments are processed by stripe; we never see or store your card number.</li>
        <li>device data: push notification tokens and basic technical logs needed to run the service.</li>
      </ul>

      <h2>connected calendars and video accounts</h2>
      <p>if you choose to connect google, microsoft (outlook / teams) or zoom, we ask only for the access needed to schedule your team meetings:</p>
      <ul>
        <li>google calendar: create, update and cancel the events for meetings you organize in fundador, with a google meet link, and send the invitations to your team.</li>
        <li>microsoft outlook: the same for outlook calendar events with a teams link.</li>
        <li>zoom: create and cancel zoom meetings you organize in fundador.</li>
      </ul>
      <p>we also read the email address of the connected account so you can see which account is linked. we do not read, store or analyze your other calendar events, emails or meetings. access tokens are stored encrypted at rest, are only used by our servers, and are deleted when you disconnect the account in settings → calendars + meetings or delete your fundador account. you can also revoke access at any time from your google, microsoft or zoom account settings.</p>
      <p>fundador&apos;s use and transfer of information received from google apis adheres to the <a className="underline" href="https://developers.google.com/terms/api-services-user-data-policy">google api services user data policy</a>, including the limited use requirements. we do not use this data for advertising, do not sell it, and do not use it to train ai models.</p>

      <h2>how we use data</h2>
      <ul>
        <li>to run the app: match people with ideas, run team workspaces, send reminders and notifications.</li>
        <li>fundi, our ai project manager, uses your team&apos;s project data to draft plans, reminders and weekly recaps for that team only.</li>
        <li>to handle billing, security, abuse reports and support.</li>
      </ul>

      <h2>who we share it with</h2>
      <p>we use service providers to run fundador: supabase (database and sign-in), cloudflare (hosting), stripe (payments), anthropic (ai for fundi) and, only if you connect them, google, microsoft and zoom. other members of your team see what you share inside that team. we never sell personal data.</p>

      <h2>your choices</h2>
      <ul>
        <li>edit your profile, disconnect calendars or delete your account at any time.</li>
        <li>ask us for a copy of your data or to delete it by writing to {LEGAL_CONTACT}.</li>
      </ul>

      <h2>age</h2>
      <p>the fundador app is for people 18 and older.</p>

      <h2>contact</h2>
      <p>questions about this policy: {LEGAL_CONTACT}</p>
    </LegalPage>
  );
}
