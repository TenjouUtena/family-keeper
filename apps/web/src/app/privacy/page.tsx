import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy - Family Keeper",
  description: "Privacy Policy for Family Keeper",
};

export default function PrivacyPolicyPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-3xl font-bold text-gray-900">Privacy Policy</h1>
      <p className="mt-2 text-sm text-gray-500">Last updated: December 29, 2026</p>

      <div className="mt-8 space-y-8 text-gray-700 leading-relaxed">
        <section>
          <h2 className="text-xl font-semibold text-gray-900">1. Introduction</h2>
          <p className="mt-2">
            Family Keeper (&quot;we,&quot; &quot;our,&quot; or &quot;us&quot;) is a family management
            application that helps families organize shared lists, tasks, and calendars. This Privacy
            Policy explains how we collect, use, store, and protect your information when you use our
            application at familykeeper.app.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-gray-900">2. Information We Collect</h2>

          <h3 className="mt-4 text-lg font-medium text-gray-800">Account Information</h3>
          <ul className="mt-2 list-disc space-y-1 pl-6">
            <li>Email address</li>
            <li>Username</li>
            <li>Password (hashed, for local accounts only)</li>
            <li>Profile avatar URL</li>
          </ul>

          <h3 className="mt-4 text-lg font-medium text-gray-800">Google Account Data</h3>
          <p className="mt-2">
            If you sign in with Google or connect Google Calendar, we receive and store the following
            from your Google account:
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-6">
            <li>Google user ID (for authentication)</li>
            <li>Email address and profile name</li>
            <li>
              Google Calendar data (read-only) — calendar names and events within the date range you
              view. <strong>Calendar event data is not permanently stored</strong>; it is fetched
              on-demand and cached temporarily for up to 5 minutes.
            </li>
            <li>
              OAuth tokens (access and refresh tokens) — encrypted at rest using Fernet symmetric
              encryption and stored securely in our database.
            </li>
          </ul>

          <h3 className="mt-4 text-lg font-medium text-gray-800">Usage Data</h3>
          <ul className="mt-2 list-disc space-y-1 pl-6">
            <li>Lists, tasks, items, schedules, and events you create within your families</li>
            <li>
              Photos attached to list items, including the file name and any details embedded in the
              photo, such as location, device, and date taken
            </li>
            <li>
              Photos you submit to the image-to-list and image-to-schedule features (processed to
              extract list items or events; we do not store them)
            </li>
            <li>Family membership information</li>
            <li>Push notification subscription data (for sending you notifications)</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-gray-900">3. How We Use Your Information</h2>
          <p className="mt-2">We use your information to:</p>
          <ul className="mt-2 list-disc space-y-1 pl-6">
            <li>Authenticate your identity and maintain your account</li>
            <li>Display shared family calendars by fetching events from Google Calendar</li>
            <li>Enable family collaboration on shared lists and tasks</li>
            <li>Turn photos into list items or schedule events, when you choose to use those features</li>
            <li>Send push notifications for task assignments and updates</li>
            <li>Monitor application errors and performance (via Sentry, when configured)</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-gray-900">4. Google API Services — Limited Use Disclosure</h2>
          <p className="mt-2">
            Family Keeper&apos;s use and transfer of information received from Google APIs adheres to
            the{" "}
            <a
              href="https://developers.google.com/terms/api-services-user-data-policy"
              target="_blank"
              rel="noopener noreferrer"
              className="text-indigo-600 underline hover:text-indigo-500"
            >
              Google API Services User Data Policy
            </a>
            , including the Limited Use requirements. Specifically:
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-6">
            <li>
              We only request the minimum scopes necessary: <code className="rounded bg-gray-100 px-1 text-sm">openid</code>,{" "}
              <code className="rounded bg-gray-100 px-1 text-sm">email</code>,{" "}
              <code className="rounded bg-gray-100 px-1 text-sm">profile</code>, and{" "}
              <code className="rounded bg-gray-100 px-1 text-sm">calendar.readonly</code>.
            </li>
            <li>We do not share Google user data with third parties.</li>
            <li>We do not use Google user data for advertising or marketing purposes.</li>
            <li>We do not allow humans to read your Google data except with your explicit consent, to comply with applicable law, or for security purposes.</li>
            <li>
              Google Calendar data is used solely to display a merged family calendar view within
              the application.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-gray-900">5. Data Storage and Security</h2>
          <ul className="mt-2 list-disc space-y-1 pl-6">
            <li>All data is transmitted over HTTPS with HSTS enforcement.</li>
            <li>Passwords are hashed using bcrypt before storage.</li>
            <li>Google OAuth tokens are encrypted at rest using Fernet symmetric encryption.</li>
            <li>Calendar event data is cached in memory (Redis) for up to 5 minutes and is never written to persistent storage.</li>
            <li>Our application enforces strict Content Security Policy (CSP) and security headers.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-gray-900">6. Data Sharing</h2>
          <p className="mt-2">
            We do not sell, trade, or rent your personal information to third parties. We may share
            limited data with:
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-6">
            <li>
              <strong>Family members</strong> — Your username and calendar events are visible to
              members of families you join, based on your sharing settings. Photos attached to list
              items can be viewed by members of that family.
            </li>
            <li>
              <strong>Service providers</strong> — We use Vercel (hosting), Railway (backend hosting),
              Cloudflare R2 (file storage), and Sentry (error tracking) to operate the service. These
              providers process data only as needed to provide their services.
            </li>
            <li>
              <strong>Anthropic (AI processing)</strong> — When you use the image-to-list or
              image-to-schedule feature, the photo you submit (and, for lists, the type of list) is
              sent to Anthropic, whose Claude AI model reads the list items or events from the photo. We do not send your name, email address, or Google user
              data with it, and we remove embedded photo details, such as location, device, and date
              taken, before sending. Anything visible in the photo is still included, so please avoid
              submitting photos that contain sensitive information. If you do not use these features, no data is
              sent to Anthropic. See{" "}
              <a
                href="https://www.anthropic.com/legal/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-indigo-600 underline hover:text-indigo-500"
              >
                Anthropic&apos;s Privacy Policy
              </a>
              .
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-gray-900">7. Data Retention and Deletion</h2>
          <p className="mt-2">
            We retain your data for as long as your account is active. You may delete your account at
            any time from the Account Settings page. When you delete your account:
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-6">
            <li>Your user profile, authentication tokens, and push subscriptions are permanently deleted.</li>
            <li>Your Google OAuth tokens are revoked with Google and deleted from our database.</li>
            <li>Your family memberships and shared calendar settings are removed.</li>
            <li>
              Lists, items, schedules, and events you created remain visible to other family members
              but are no longer associated with your account.
            </li>
            <li>
              Photos you attached to list items also remain available to your family and are no longer
              linked to your account.
            </li>
          </ul>
          <p className="mt-2">
            Deleting a list item or list removes its photos from the application, but the photo files
            may remain in our file storage. To have photo files erased, contact us at{" "}
            <a href="mailto:support@familykeeper.app" className="text-indigo-600 underline hover:text-indigo-500">
              support@familykeeper.app
            </a>.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-gray-900">8. Your Rights</h2>
          <p className="mt-2">You have the right to:</p>
          <ul className="mt-2 list-disc space-y-1 pl-6">
            <li>Access your personal data through your account profile.</li>
            <li>Update your username and profile information.</li>
            <li>Disconnect Google Calendar at any time from your member settings.</li>
            <li>Delete your account and personal data, as described in Section 7.</li>
            <li>
              Contact us with questions about your data at{" "}
              <a href="mailto:support@familykeeper.app" className="text-indigo-600 underline hover:text-indigo-500">
                support@familykeeper.app
              </a>.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-gray-900">9. Children&apos;s Privacy</h2>
          <p className="mt-2">
            Family Keeper is designed for families. Children under 13 may use the application under
            the supervision and with the consent of a parent or guardian who manages the family
            account.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-gray-900">10. Changes to This Policy</h2>
          <p className="mt-2">
            We may update this Privacy Policy from time to time. We will notify users of material
            changes by updating the &quot;Last updated&quot; date at the top of this page.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-gray-900">11. Contact Us</h2>
          <p className="mt-2">
            If you have questions about this Privacy Policy or your data, please contact us at{" "}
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
