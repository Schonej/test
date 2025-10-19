// web/src/components/match/MatchTimer.tsx
'use client';

import React, { useEffect, useState } from 'react';
import Button from '@/components/ui/Button';

interface MatchTimerProps {
  /** total duration in seconds (default 3:00) */
  duration?: number;
  /** fires each second with elapsed total */
  onTimeChange?: (secondsElapsed: number) => void;
  /** called when timer reaches duration */
  onComplete?: () => void;
  /** called when user presses Start/Resume */
  onStart?: () => void;
  /** called when user presses Stop (pause) with current elapsed */
  onStop?: (secondsElapsed: number) => void;
}

export default function MatchTimer({
  duration = 180,
  onTimeChange,
  onComplete,
  onStart,
  onStop,
}: MatchTimerProps) {
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    if (seconds >= duration) return;

    const id = setInterval(() => {
      setSeconds((prev) => {
        const next = prev + 1;
        onTimeChange?.(next);
        if (next >= duration) {
          clearInterval(id);
          setRunning(false);
          onComplete?.();
        }
        return next;
      });
    }, 1000);

    return () => clearInterval(id);
  }, [running, seconds, duration, onTimeChange, onComplete]);

  const format = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  const handleStart = () => {
    if (!running) {
      setRunning(true);
      onStart?.();
    }
  };

  const handleStop = () => {
    if (running) {
      setRunning(false);
      onStop?.(seconds);
    }
  };

  const handleReset = () => {
    setRunning(false);
    setSeconds(0);
    onTimeChange?.(0);
  };

  const canStart = !running && seconds < duration;
  const canStop = running;
  const canReset = seconds > 0;

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="text-4xl font-mono tabular-nums" aria-live="polite">
        {format(seconds)}
      </div>
      <div className="flex gap-2">
        <Button
          variant="primary"
          size="sm"
          onClick={handleStart}
          disabled={!canStart}
        >
          {seconds === 0 ? 'START' : 'RESUME'}
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={handleStop}
          disabled={!canStop}
        >
          STOP
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={handleReset}
          disabled={!canReset}
        >
          RESET
        </Button>
      </div>
    </div>
  );
}
