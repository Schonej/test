// web/src/lib/hooks/useMatchSocket.ts
import { useEffect } from 'react';
import socket from '@/lib/utils/socket';

import type { Match } from '@/types/Match';

interface MatchSocketHandlers {
  onMatchUpdate?: (match: Match) => void;
  onMatchStarted?: (match: Match) => void;
  onMatchCompleted?: (match: Match) => void;
  onMatchReset?: (match: Match) => void;
  onError?: (error: Error) => void;
}

export function useMatchSocket(
  matchId: string,
  handlers: MatchSocketHandlers = {}
) {
  useEffect(() => {
    if (!matchId) return;

    socket.emit('joinMatch', matchId);

    if (handlers.onMatchUpdate) {
      socket.on('matchUpdate', handlers.onMatchUpdate);
    }
    if (handlers.onMatchStarted) {
      socket.on('matchStarted', handlers.onMatchStarted);
    }
    if (handlers.onMatchCompleted) {
      socket.on('matchCompleted', handlers.onMatchCompleted);
    }
    if (handlers.onMatchReset) {
      socket.on('matchReset', handlers.onMatchReset);
    }
    if (handlers.onError) {
      socket.on('error', handlers.onError);
    }

    return () => {
      socket.emit('leaveMatch', matchId);
      socket.off('matchUpdate');
      socket.off('matchStarted');
      socket.off('matchCompleted');
      socket.off('matchReset');
      socket.off('error');
    };
  }, [matchId, handlers]);
}
