// File: components/athlete/UpcomingTournamentsList.tsx
'use client';

import Card from '@/components/ui/Card';

interface Tournament {
  id: number;
  name: string;
  date: string;
  location?: string;
}

interface UpcomingTournamentsListProps {
  tournaments: Tournament[];
}

export default function TournamentsList({ tournaments }: UpcomingTournamentsListProps) {
  if (!tournaments?.length) {
    return <p className="text-sm text-gray-500">No upcoming tournaments.</p>;
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {tournaments.map((tournament) => (
        <Card
          key={tournament.id}
          title={tournament.name}
          hrefToPage={`/tournament/${tournament.id}`}
        >
          <p className="text-sm text-gray-600">{tournament.date}</p>
          {tournament.location && (
            <p className="text-sm text-gray-600">{tournament.location}</p>
          )}
        </Card>
      ))}
    </div>
  );
}