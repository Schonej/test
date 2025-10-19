'use client';

import React, { useState } from 'react';
import Button from '@/components/ui/Button';
import socket from '@/lib/utils/socket';
import ScoreController from '@/components/match/ScoreController';
import type { Match } from '@/types/Match';
import type { Wrestler } from '@/types/Wrestler';

interface MatchActionsProps {
  match?: Match | null;
  matches?: Match[] | null;
  tournamentId?: number;
  onStart?: (matchId: number) => Promise<void>;
  onComplete?: (matchId: number) => Promise<void>;
  onReset?: (matchId: number) => Promise<void>;
  onRegenerate?: (matches: Match[]) => Promise<void>;
  onDelete?: (matches: Match[]) => Promise<void>;
  onAddNewMatch?: (tournamentId: number) => Promise<void>;
  onEditMatch?: (matchId: number) => Promise<void>;
  onReassignMat?: (matchId: number) => Promise<void>;
  onAddWrestler?: (matches: Match[], wrestler: Wrestler) => Promise<void>;
  onScoreUpdate?: (matchId: number, scoreA: number, scoreB: number) => Promise<void>;
}

export default function MatchActions({
  match,
  matches,
  tournamentId,
  onStart,
  onComplete,
  onReset,
  onRegenerate,
  onDelete,
  onAddNewMatch,
  onEditMatch,
  onReassignMat,
  onAddWrestler,
  onScoreUpdate,
}: MatchActionsProps) {
  const [loading, setLoading] = useState<string | null>(null);
  const [scoreA, setScoreA] = useState<number>(match?.scoreCompetitor1 ?? 0);
  const [scoreB, setScoreB] = useState<number>(match?.scoreCompetitor2 ?? 0);

  // Socket scoring (event-driven)
  const handleScoreControllerUpdate = (
    mid: string,
    color: 'red' | 'green',
    delta: number,
    eventKey: string
  ) => {
    socket.emit('updateScore', {
      matchId: Number(mid),
      color,
      delta,
      eventKey,
    });
  };

  const canBulk = (matches && matches.length > 0) || typeof tournamentId === 'number';

  // Bulk operations
  const handleBulk = async (action: 'regenerate' | 'delete' | 'addWrestler' | 'addNew') => {
    if (!canBulk) return;
    setLoading(action);
    try {
      if (action === 'regenerate') {
        if (matches?.length && onRegenerate) {
          try {
            await onRegenerate(matches);
          } catch {
            if (typeof tournamentId === 'number') socket.emit('regenerateMatches', tournamentId);
          }
        } else if (typeof tournamentId === 'number') {
          socket.emit('regenerateMatches', tournamentId);
        }
      }

      if (action === 'delete') {
        if (matches?.length && onDelete) {
          try {
            await onDelete(matches);
          } catch {
            if (typeof tournamentId === 'number') socket.emit('deleteMatches', tournamentId);
          }
        } else if (typeof tournamentId === 'number') {
          socket.emit('deleteMatches', tournamentId);
        }
      }

      if (action === 'addWrestler') {
        if (!matches?.length) return;
        const widRaw = typeof window !== 'undefined' ? window.prompt('Enter Wrestler ID to add:') : '';
        const wid = widRaw ? Number(widRaw) : NaN;
        if (!Number.isFinite(wid)) return;
        const w: Wrestler = { id: wid, first_name: 'Temp', last_name: 'Wrestler' };
        if (onAddWrestler) {
          try {
            await onAddWrestler(matches, w);
          } catch {
            if (typeof tournamentId === 'number') socket.emit('addWrestler', { tournamentId, wrestler: w });
          }
        } else if (typeof tournamentId === 'number') {
          socket.emit('addWrestler', { tournamentId, wrestler: w });
        }
      }

      if (action === 'addNew') {
        if (typeof tournamentId !== 'number') return;
        if (onAddNewMatch) {
          try {
            await onAddNewMatch(tournamentId);
          } catch {
            socket.emit('addNewMatch', tournamentId);
          }
        } else {
          socket.emit('addNewMatch', tournamentId);
        }
      }
    } catch (err) {
      console.error(`Bulk "${action}" failed:`, err);
    } finally {
      setLoading(null);
    }
  };

  // Match-scoped actions
  const handleMatchAction = async (action: 'score' | 'start' | 'complete' | 'reset' | 'edit' | 'reassign') => {
    if (!match) return;
    setLoading(action);
    try {
      if (action === 'score' && onScoreUpdate) {
        try {
          await onScoreUpdate(match.id, scoreA, scoreB);
        } catch {
          if (scoreA !== (match.scoreCompetitor1 ?? 0)) {
            socket.emit('updateScore', {
              matchId: match.id,
              color: 'red',
              delta: scoreA - (match.scoreCompetitor1 ?? 0),
              eventKey: 'manual',
            });
          }
          if (scoreB !== (match.scoreCompetitor2 ?? 0)) {
            socket.emit('updateScore', {
              matchId: match.id,
              color: 'green',
              delta: scoreB - (match.scoreCompetitor2 ?? 0),
              eventKey: 'manual',
            });
          }
        }
      }
      if (action === 'start') {
        if (onStart) {
          try { await onStart(match.id); } catch { socket.emit('startMatch', match.id); }
        } else {
          socket.emit('startMatch', match.id);
        }
      }
      if (action === 'complete') {
        if (onComplete) {
          try { await onComplete(match.id); } catch { socket.emit('completeMatch', match.id); }
        } else {
          socket.emit('completeMatch', match.id);
        }
      }
      if (action === 'reset') {
        if (onReset) {
          try { await onReset(match.id); } catch { socket.emit('resetMatch', match.id); }
        } else {
          socket.emit('resetMatch', match.id);
        }
      }
      if (action === 'edit') await onEditMatch?.(match.id);
      if (action === 'reassign') await onReassignMat?.(match.id);
    } catch (err) {
      console.error(`Match action "${action}" failed:`, err);
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="flex flex-col gap-4 mt-4">
      {/* Bulk toolbar (always visible on list page) */}
      {canBulk && (
        <div className="flex flex-wrap items-center justify-between gap-3 border rounded-lg p-3 bg-white/60 dark:bg-zinc-900/60">
          <div className="text-sm opacity-80">
            {typeof tournamentId === 'number' ? `Tournament #${tournamentId}` : 'Matches'}
            {matches?.length ? ` • ${matches.length} match(es)` : ''}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="primary" onClick={() => handleBulk('regenerate')} disabled={loading !== null}>
              {loading === 'regenerate' ? 'Regenerating…' : 'Regenerate'}
            </Button>
            <Button size="sm" variant="danger" onClick={() => handleBulk('delete')} disabled={loading !== null}>
              {loading === 'delete' ? 'Deleting…' : 'Delete All'}
            </Button>
            <Button size="sm" variant="secondary" onClick={() => handleBulk('addWrestler')} disabled={loading !== null}>
              Add Wrestler
            </Button>
            {typeof tournamentId === 'number' && (
              <Button size="sm" variant="success" onClick={() => handleBulk('addNew')} disabled={loading !== null}>
                Add New Match
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Match-scoped controls (detail page) */}
      {match && (
        <>
          <ScoreController matchId={match.id.toString()} onUpdate={handleScoreControllerUpdate} />

          <div className="flex items-center gap-2">
            <input
              type="number"
              value={scoreA}
              onChange={(e) => setScoreA(Number(e.target.value))}
              className="w-16 p-1 border rounded"
              placeholder="Red"
            />
            <input
              type="number"
              value={scoreB}
              onChange={(e) => setScoreB(Number(e.target.value))}
              className="w-16 p-1 border rounded"
              placeholder="Green"
            />
            <Button
              variant="primary"
              size="sm"
              onClick={() => handleMatchAction('score')}
              disabled={loading !== null}
            >
              {loading === 'score' ? 'Updating…' : 'Update Score'}
            </Button>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="success" size="sm" onClick={() => handleMatchAction('start')} disabled={loading !== null}>
              {loading === 'start' ? 'Starting…' : 'Start Match'}
            </Button>
            <Button variant="danger" size="sm" onClick={() => handleMatchAction('complete')} disabled={loading !== null}>
              {loading === 'complete' ? 'Completing…' : 'Complete Match'}
            </Button>
            <Button variant="secondary" size="sm" onClick={() => handleMatchAction('reset')} disabled={loading !== null}>
              {loading === 'reset' ? 'Resetting…' : 'Reset'}
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleMatchAction('edit')} disabled={loading !== null}>
              Edit
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleMatchAction('reassign')} disabled={loading !== null}>
              Reassign Mat
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
