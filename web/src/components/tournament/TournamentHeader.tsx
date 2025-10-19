// web/src/components/tournament/TournamentHeader.tsx
'use client';

import React from 'react';
import type { Tournament } from '@/types/Tournament';
import { formatDateShort } from '../../lib/utils/dateFormat';

interface TournamentHeaderProps {
  Tournament: Tournament;
}

export default function TournamentHeader({ Tournament }: TournamentHeaderProps) {
  const {
    name,
    date,
    city,
    state,
    status,
    entry_fee,
    num_mats,
    //bracketStructure,
    //tournamentType,
    //sport,
    location_venue,
    description,
    registration_deadline,
  } = Tournament;

  

  return (
    <div className="bg-white dark:bg-zinc-800 rounded-lg shadow p-4 mb-4 w-full">
      {/* Top Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{name}</h2>
          <p className="text-sm text-gray-600 dark:text-gray-300">
            {formatDateShort(date)} • {city}, {state}
          </p>
        </div>
        <div className="text-sm font-medium px-2 py-1 rounded bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 mt-2 md:mt-0">
          {status}
        </div>
      </div>

      {/* Info Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-sm text-gray-700 dark:text-gray-200">
        {/*sport?.name && <div><strong>Sport:</strong> {sport.name}</div>}
        {tournamentType?.name && <div><strong>Type:</strong> {tournamentType.name}</div>}
        {bracketStructure?.name && <div><strong>Bracket:</strong> {bracketStructure.name}</div>*/}
        {entry_fee !== null && <div><strong>Entry Fee:</strong> ${entry_fee}</div>}
        {num_mats !== null && <div><strong>Mats:</strong> {num_mats}</div>}
        {location_venue && <div><strong>Venue:</strong> {location_venue}</div>}
        {registration_deadline && (
          <div>
            <strong>Registration Deadline:</strong> {formatDateShort(registration_deadline)}
          </div>
        )}
      </div>

      {description && (
        <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">{description}</p>
      )}
    </div>
  );
}
