'use client';
import React, { useEffect, useState } from 'react';
import PageWrapper from '@/components/layout/SectionWrapper';
import SectionHeader from '@/components/layout/PageHeader';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import Link from 'next/link';

interface Wrestler {
  id: number;
  full_name?: string;
  first_name?: string;
  last_name?: string;
  weight_class?: string;
  school?: string;
  team?: string;
}

export default function WrestlerIndexPage() {
  const [wrestlers, setWrestlers] = useState<Wrestler[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    async function fetchWrestlers() {
      try {
        const res = await fetch('/api/wrestlers');
        if (!res.ok) throw new Error('Failed to load wrestlers');
        const data = await res.json();
        setWrestlers(data);
      } catch (err) {
        console.error(err);
        setWrestlers([]);
      } finally {
        setLoading(false);
      }
    }

    fetchWrestlers();
  }, []);

  const filtered = wrestlers.filter((w) => {
    const name = (w.full_name || `${w.first_name ?? ''} ${w.last_name ?? ''}`).toLowerCase();
    const school = w.school?.toLowerCase() ?? '';
    const team = w.team?.toLowerCase() ?? '';
    const term = searchTerm.toLowerCase();

    return (
      name.includes(term) || school.includes(term) || team.includes(term)
    );
  });

  return (
    <PageWrapper>
      <SectionHeader title="Wrestler Directory" />
      <div className="mb-4">
        <input
          type="text"
          placeholder="Search by name, school, or team"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full p-2 border rounded text-black"
        />
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : filtered.length === 0 ? (
        <p className="text-gray-400">No wrestlers found.</p>
      ) : (
        <ul className="divide-y divide-gray-700">
          {filtered.map((wrestler) => (
            <li key={wrestler.id} className="py-2">
              <Link href={`/wrestler/${wrestler.id}`} className="text-blue-400 hover:underline">
                {wrestler.full_name || `${wrestler.first_name ?? ''} ${wrestler.last_name ?? ''}`}
              </Link>
              <div className="text-sm text-gray-400">
                {wrestler.school || wrestler.team || '—'} • {wrestler.weight_class || '—'}
              </div>
            </li>
          ))}
        </ul>
      )}
    </PageWrapper>
  );
}
