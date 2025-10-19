// File: components/dashboard/DashboardSection.tsx
import PageWrapper from '@/components/layout/SectionWrapper';
import SectionHeader from '@/components/layout/PageHeader';

export default function DashboardSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <PageWrapper>
      <SectionHeader title={title} />
      {children}
    </PageWrapper>
  );
}
