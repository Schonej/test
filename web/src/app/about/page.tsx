import React from 'react';
import PageWrapper from '@/components/layout/SectionWrapper';
import SectionHeader from '@/components/layout/PageHeader';

export const metadata = {
  title: 'About Smart Wrestler',
  description:
    'Learn how Smart Wrestler streamlines youth and high school wrestling tournaments from registration to mat-side scoring.',
};

export default function AboutPage() {
  return (
    <PageWrapper>
      <SectionHeader title="About Smart Wrestler" />
      <div className="text-gray-300 space-y-4 max-w-3xl">
        <p>
          Smart Wrestler was built to simplify how youth and high school wrestling tournaments are run. 
          Our goal is to provide a seamless, mobile-first experience for organizers, coaches, wrestlers, and parents — from registration to mat-side scoring.
        </p>
      </div>
    </PageWrapper>
  );
}
