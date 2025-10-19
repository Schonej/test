// web/src/components/weighin/WeighInActions.tsx
'use client';

//import React, { useState } from 'react';
import Button from '@/components/ui/Button';

interface WeighInActionsProps {
  wrestlerId: number;
  onWeighIn?: (id: number) => void;
  onRemove?: (id: number) => void;
  loadingId?: number | null;
}

export default function WeighInActions({
  wrestlerId,
  onWeighIn,
  onRemove,
  loadingId
}: WeighInActionsProps) {
  const isLoading = loadingId === wrestlerId;

  return (
    <div className="flex gap-2">
      {onWeighIn && (
        <Button
          size="sm"
          variant="primary"
          onClick={() => onWeighIn(wrestlerId)}
          disabled={isLoading}
        >
          {isLoading ? 'Weighing in...' : 'Weigh-In'}
        </Button>
      )}
      {onRemove && (
        <Button
          size="sm"
          variant="danger"
          onClick={() => onRemove(wrestlerId)}
          disabled={isLoading}
        >
          {isLoading ? 'Removing...' : 'Remove'}
        </Button>
      )}
    </div>
  );
}
