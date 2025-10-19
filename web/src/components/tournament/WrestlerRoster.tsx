//web/src/components/tournament/WrestlerRoster.tsx
'use client';

import React from 'react';
import { Wrestler } from '@/types/Wrestler';
import { Role } from '@/constants/enums';
//import Button from '@/components/ui/Button';
import WeighInActions from '../weighin/weignInActions';

interface WrestlerRosterProps {
  wrestlers: Wrestler[];
  wrestler?: Wrestler;
  userRole: Role;
  onRemove?: (id: number) => void;
  onWeighIn?: (id: number) => void;
  className?: string;
}

export default function WrestlerRoster({
  wrestlers,
    //wrestler,
  userRole,
  onRemove,
  onWeighIn,
  className = ''
}: WrestlerRosterProps) {
  return (
    <div className={`space-y-3 ${className}`}>
      {wrestlers.map((wrestler) => (
        <div
          key={wrestler.id}
          className="flex flex-col md:flex-row md:items-center justify-between p-3 border rounded bg-white dark:bg-zinc-800 shadow-sm"
        >
          <div className="text-sm md:text-base">
            <p className="font-medium">
              {wrestler.first_name} {wrestler.last_name}{' '}
              <span className="text-gray-500">({wrestler.weight_class || '—'})</span>
            </p>
            {wrestler.team?.name && (
              <p className="text-sm text-gray-500">Team: {wrestler.team.name}</p>
            )}
          </div>

          {userRole === 'Admin' || userRole === 'Coach' ? (
            <div className="flex space-x-2 mt-2 md:mt-0">
              <WeighInActions
                wrestlerId={wrestler.id}
                onWeighIn={onWeighIn}
                onRemove={onRemove}
                loadingId={wrestler.id}
                />

            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
}
