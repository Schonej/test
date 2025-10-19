// File: web/src/app/help/contact/page.tsx

import type { Metadata } from 'next';
import Link from 'next/link';
import SectionWrapper from '@/components/layout/SectionWrapper';

export const metadata: Metadata = {
  title: 'Contact Support | Smart Wrestler',
  description:
    'Get help with Smart Wrestler. Email or call our support team during business hours.',
  robots: { index: true, follow: true },
};

const SUPPORT_EMAIL =
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? 'smartwrestler.team@gmail.com';
const SUPPORT_PHONE_E164 =
  process.env.NEXT_PUBLIC_SUPPORT_PHONE_E164 ?? '+19012460752';
const SUPPORT_PHONE_DISPLAY =
  process.env.NEXT_PUBLIC_SUPPORT_PHONE_DISPLAY ?? '(901) 246-0752';
const SUPPORT_HOURS =
  process.env.NEXT_PUBLIC_SUPPORT_HOURS ?? 'Monday–Friday, 9 AM–5 PM CST';

export default function ContactSupportPage() {
  return (
    <SectionWrapper title="Contact Support">
      <div className="mx-auto max-w-3xl py-12 prose prose-zinc dark:prose-invert">
        <h2>Get in Touch</h2>
        <p>
          For support, feedback, or any questions about Smart Wrestler, reach out to our team:
        </p>
        <ul>
          <li>
            <strong>Email:</strong>{' '}
            <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
          </li>
          <li>
            <strong>Phone:</strong>{' '}
            <a href={`tel:${SUPPORT_PHONE_E164}`}>{SUPPORT_PHONE_DISPLAY}</a>
          </li>
          <li>
            <strong>Office Hours:</strong> {SUPPORT_HOURS}
          </li>
        </ul>
        <h3>Need urgent help?</h3>
        <p>
          If you’re experiencing a critical outage or bug, please also check our{' '}
          <Link href="/status">System Status</Link> page for live updates.
        </p>
      </div>
    </SectionWrapper>
  );
}
