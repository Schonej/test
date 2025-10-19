//web/src/components/tournament/CoachTournamentRoster.tsx
'use client';

import React, { useState } from 'react';
import { Wrestler } from '@/types/Wrestler';
import  Card  from '@/components/ui/Card';
import  Button  from '@/components/ui/Button';

interface CoachTournamentRosterProps {
  coachName: string;
  wrestlers: Wrestler[];
  onMessage?: (wrestlerId: number) => void;
  onRemove?: (wrestlerId: number) => void;
  onWeighIn?: (wrestlerId: number) => void;
}

export default function CoachTournamentRoster({
  coachName,
  wrestlers,
  onMessage,
  //onWeighIn,
    //onRemove,
}: CoachTournamentRosterProps) {
  const [messagedWrestlers, setMessagedWrestlers] = useState<Set<number>>(new Set());

  const handleMessage = (wrestlerId: number) => {
    if (onMessage) {
      onMessage(wrestlerId);
    }
    setMessagedWrestlers(prev => new Set(prev).add(wrestlerId));
  };

  return (
    <Card title={`👨‍🏫 ${coachName}'s Tournament Roster`} className="mb-6">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left border-b">
            <th className="py-2">Name</th>
            <th>Weight Class</th>
            <th>Division</th>
            <th>Checked In</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {wrestlers.map(wrestler => (
            <tr key={wrestler.id} className="border-b last:border-none">
              <td className="py-2">{wrestler.full_name}</td>
              <td>{wrestler.weight_class ?? '—'}</td>
              <td>{wrestler.division ?? '—'}</td>
              <td>{wrestler.has_weighed_in ? '✅' : '❌'}</td>
              <td>
                {messagedWrestlers.has(wrestler.id) ? (
                  <span className="text-green-600 text-xs">✅ Messaged</span>
                ) : (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleMessage(wrestler.id)}
                  >
                    Message
                  </Button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}