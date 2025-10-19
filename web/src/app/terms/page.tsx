// File: web/src/app/terms/page.tsx
'use client';

import React from 'react';
import SectionWrapper from '@/components/layout/SectionWrapper';

export default function TermsOfUsePage() {
  return (
    <SectionWrapper title="Terms of Use">
      <div className="max-w-3xl space-y-4">
        <p className="text-gray-700 dark:text-gray-300">
          By using Smart Wrestler, you agree to the following terms:
        </p>

        <ul className="list-disc list-inside text-gray-700 dark:text-gray-300 space-y-2">
          <li>You will only use the platform for legitimate tournament operations and participation.</li>
          <li>You are responsible for ensuring any data you enter (e.g., wrestler info, match results) is accurate and respectful.</li>
          <li>You may not attempt to disrupt the platform or gain unauthorized access to other users’ data.</li>
          <li>Smart Wrestler reserves the right to suspend accounts for violations of fair play, abuse, or misuse.</li>
        </ul>

        <p className="text-gray-700 dark:text-gray-300">
          These terms may be updated periodically. Continued use of the platform implies acceptance of the latest version.
        </p>
      </div>
    </SectionWrapper>
  );
}
