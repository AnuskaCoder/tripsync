import { Link } from 'react-router-dom';

interface StaticInfoPageProps {
  variant?: 'terms' | 'privacy';
  route?: 'terms' | 'privacy';
}

const CONTENT = {
  terms: {
    title: 'Terms of Service',
    updated: 'Last updated: December 2026',
    sections: [
      {
        heading: '1. Acceptance of Terms',
        body: 'By creating an account or using TripSync, you agree to these Terms of Service. If you do not agree, please do not use the service. TripSync provides tools to plan group trips, track shared expenses, settle balances, and share memories with trip participants.',
      },
      {
        heading: '2. Accounts',
        body: 'You are responsible for keeping your credentials confidential and for activity under your account. Provide accurate information, keep your email up to date, and notify us promptly of any unauthorised access. You must be old enough to enter a binding contract in your jurisdiction, or use the service through a parent or guardian.',
      },
      {
        heading: '3. Trip Content and Expenses',
        body: 'You are responsible for content you upload, including photos, captions, itineraries, and expense records. Only add expenses you have a good-faith basis for, and respect other participants’ records. TripSync displays calculations to help groups settle up but does not guarantee that a split matches any external agreement.',
      },
      {
        heading: '4. Acceptable Use',
        body: 'Do not misuse the service: no unlawful activity, no attempts to access other users’ accounts or data, no scraping or automated abuse, no uploading malicious files, and no harassment of other participants. We may suspend accounts that violate these terms.',
      },
      {
        heading: '5. Payments and Settlements',
        body: 'TripSync records settlements and may generate payment intents (for example UPI) to help participants pay each other. TripSync is not a bank or payment processor for those transfers; payments occur between participants through their chosen methods, and we are not responsible for failed or disputed external payments.',
      },
      {
        heading: '6. Availability and Changes',
        body: 'We aim for reliable service but do not guarantee uninterrupted availability. Features may change over time. Material changes to these terms will be posted here with an updated date; continued use after changes take effect constitutes acceptance.',
      },
      {
        heading: '7. Limitation of Liability',
        body: 'To the maximum extent permitted by law, TripSync is not liable for indirect or consequential losses arising from use of the service, including disputes between trip participants. Our total liability is limited to amounts you have paid us, if any, in the preceding three months.',
      },
      {
        heading: '8. Contact',
        body: 'Questions about these terms can be sent via the contact options in the app. We will respond within a reasonable timeframe.',
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    updated: 'Last updated: December 2026',
    sections: [
      {
        heading: '1. Information We Collect',
        body: 'Account data (name, email, avatar, phone and UPI ID you choose to provide), trip data (destinations, dates, itineraries), expense and settlement records, media you upload, preferences such as locale, timezone and notification settings, and basic technical data needed to operate and secure the service, including session information.',
      },
      {
        heading: '2. How We Use Information',
        body: 'To provide trip planning, expense splitting and settlement features; to show balances and analytics to trip participants; to send notifications you have enabled; to secure accounts, prevent abuse, and improve reliability. We do not sell your personal data.',
      },
      {
        heading: '3. Sharing Within Trips',
        body: 'Content you add to a trip (expenses, media, comments, announcements) is visible to that trip’s participants according to their roles. Public share links, when enabled by an organiser, may expose limited trip information to anyone with the link. Manage sharing carefully.',
      },
      {
        heading: '4. Storage and Security',
        body: 'Data is stored with access controls and encrypted transport. Uploaded files are stored in object storage and served via time-limited signed URLs where applicable. No system is completely secure; please use a strong password and rotate it if you suspect compromise.',
      },
      {
        heading: '5. Your Choices',
        body: 'You can update your profile, change notification preferences, revoke active sessions, and delete your account from Settings. Deleting your account removes your personal data subject to legal retention requirements. You may request a copy of your data via support.',
      },
      {
        heading: '6. Cookies and Local Storage',
        body: 'We use local storage for authentication tokens and preferences so the app can keep you signed in. We do not use advertising trackers.',
      },
      {
        heading: '7. Children',
        body: 'TripSync is not directed at children. If you believe a minor has provided us personal data, contact us and we will delete it.',
      },
      {
        heading: '8. Changes',
        body: 'We will post updates to this policy here with a revised date. Significant changes will be communicated in-app where feasible. Continued use after changes constitutes acceptance.',
      },
    ],
  },
} as const;

export function StaticInfoPage({ variant, route }: StaticInfoPageProps) {
  const kind = route ?? variant ?? 'terms';
  const content = CONTENT[kind];
  const other = kind === 'terms' ? 'privacy' : 'terms';

  return (
    <div className="min-h-screen bg-navy-50 px-4 py-12">
      <div className="mx-auto w-full max-w-3xl">
        <Link to="/" className="text-sm font-medium text-primary-600 hover:text-primary-700">&larr; Back to TripSync</Link>
        <div className="card mt-6">
          <div className="card-body space-y-6">
            <div>
              <h1 className="text-3xl font-bold text-navy-900">{content.title}</h1>
              <p className="mt-1 text-sm text-navy-500">{content.updated}</p>
            </div>
            {content.sections.map((section) => (
              <section key={section.heading}>
                <h2 className="text-lg font-semibold text-navy-900">{section.heading}</h2>
                <p className="mt-2 leading-relaxed text-navy-700">{section.body}</p>
              </section>
            ))}
            <div className="border-t border-navy-200 pt-4 text-sm">
              <p className="text-navy-600">
                See also our{' '}
                <Link to={`/${other}`} className="font-medium text-primary-600 hover:text-primary-700">
                  {other === 'terms' ? 'Terms of Service' : 'Privacy Policy'}
                </Link>
                .
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
