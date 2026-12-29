import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service - Family Keeper",
  description: "Terms of Service for Family Keeper",
};

export default function TermsOfServicePage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-3xl font-bold text-gray-900">Terms of Service</h1>
      <p className="mt-2 text-sm text-gray-500">Last updated: April 12, 2026</p>

      <div className="mt-8 space-y-8 text-gray-700 leading-relaxed">
        <section>
          <h2 className="text-xl font-semibold text-gray-900">1. Acceptance of Terms</h2>
          <p className="mt-2">
            By accessing or using Family Keeper (&quot;the Service&quot;), available at
            familykeeper.app, you agree to be bound by these Terms of Service. If you do not agree to
            these terms, please do not use the Service.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-gray-900">2. Description of Service</h2>
          <p className="mt-2">
            Family Keeper is a family management application that enables families to collaborate on
            shared lists, tasks, and calendars. The Service includes integration with Google Calendar
            for viewing family members&apos; schedules and AI-powered image-to-list functionality.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-gray-900">3. User Accounts</h2>
          <ul className="mt-2 list-disc space-y-1 pl-6">
            <li>You must provide accurate and complete information when creating an account.</li>
            <li>You are responsible for maintaining the security of your account credentials.</li>
            <li>You may register using an email and password or by signing in with your Google account.</li>
            <li>You must notify us immediately of any unauthorized use of your account.</li>
            <li>You may delete your account at any time through the Account Settings page.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-gray-900">4. Family Groups</h2>
          <ul className="mt-2 list-disc space-y-1 pl-6">
            <li>Users may create or join family groups using invite codes.</li>
            <li>Family administrators can manage members, settings, and shared content.</li>
            <li>Content shared within a family (lists, tasks, calendar events) is visible to all family members.</li>
            <li>When you leave or are removed from a family, your access to that family&apos;s shared content is revoked.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-gray-900">5. Google Calendar Integration</h2>
          <p className="mt-2">
            Family Keeper integrates with Google Calendar to provide a shared family calendar view.
            By connecting your Google Calendar:
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-6">
            <li>You grant us read-only access to your Google Calendar data.</li>
            <li>Calendar events you choose to share will be visible to members of your family groups.</li>
            <li>You may disconnect Google Calendar at any time, which immediately revokes our access.</li>
            <li>
              Our use of Google data is governed by our{" "}
              <Link href="/privacy" className="text-indigo-600 underline hover:text-indigo-500">
                Privacy Policy
              </Link>{" "}
              and complies with{" "}
              <a
                href="https://developers.google.com/terms/api-services-user-data-policy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-indigo-600 underline hover:text-indigo-500"
              >
                Google API Services User Data Policy
              </a>
              , including the Limited Use requirements.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-gray-900">6. Acceptable Use</h2>
          <p className="mt-2">You agree not to:</p>
          <ul className="mt-2 list-disc space-y-1 pl-6">
            <li>Use the Service for any unlawful purpose.</li>
            <li>Attempt to gain unauthorized access to the Service or its systems.</li>
            <li>Upload malicious content or attempt to exploit vulnerabilities.</li>
            <li>Impersonate other users or misrepresent your identity.</li>
            <li>Use the Service to harass, abuse, or harm other users.</li>
            <li>Interfere with the proper functioning of the Service.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-gray-900">7. Content</h2>
          <p className="mt-2">
            You retain ownership of content you create within Family Keeper (lists, tasks, photos).
            By using the Service, you grant us a limited license to store and display your content to
            other members of your family groups as necessary to provide the Service.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-gray-900">8. Service Availability</h2>
          <p className="mt-2">
            We strive to maintain high availability but do not guarantee uninterrupted access. The
            Service may be temporarily unavailable for maintenance, updates, or due to circumstances
            beyond our control. We are not liable for any loss or inconvenience caused by downtime.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-gray-900">9. Limitation of Liability</h2>
          <p className="mt-2">
            Family Keeper is provided &quot;as is&quot; and &quot;as available&quot; without
            warranties of any kind, either express or implied. To the fullest extent permitted by
            law, we shall not be liable for any indirect, incidental, special, consequential, or
            punitive damages arising from your use of the Service.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-gray-900">10. Termination</h2>
          <p className="mt-2">
            We reserve the right to suspend or terminate your account if you violate these Terms. You
            may terminate your account at any time by deleting it through the Account Settings page.
            Upon termination, your right to use the Service ceases immediately.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-gray-900">11. Changes to Terms</h2>
          <p className="mt-2">
            We may modify these Terms from time to time. Continued use of the Service after changes
            constitutes acceptance of the updated Terms. We will update the &quot;Last updated&quot;
            date at the top of this page for any changes.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-gray-900">12. Contact</h2>
          <p className="mt-2">
            For questions about these Terms, please contact us at{" "}
            <a href="mailto:support@familykeeper.app" className="text-indigo-600 underline hover:text-indigo-500">
              support@familykeeper.app
            </a>.
          </p>
        </section>
      </div>

      <div className="mt-12 border-t border-gray-200 pt-6">
        <Link href="/" className="text-sm text-indigo-600 hover:text-indigo-500">
          &larr; Back to Home
        </Link>
      </div>
    </main>
  );
}
