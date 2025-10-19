// File: components/weighin/WeighInPanel.tsx
'use client';

import React, { useState } from 'react';
import type { Wrestler } from '@/types/Wrestler';
import Button from '@/components/ui/Button';

interface WeighInPanelProps {
    wrestlers: Wrestler[];
    onSave: (id: number, data: { weight_at_weigh_in?: number; has_weighed_in?: boolean }) => void;
  }
  

export default function WeighInPanel({ wrestlers, onSave }: WeighInPanelProps) {
  const [localState, setLocalState] = useState<Record<number, {
    weight: number | '';
    has_weighed_in: boolean;
    saved: boolean;
  }>>(() =>
    wrestlers.reduce((acc, w) => {
      acc[w.id] = {
        weight: w.weight_at_weigh_in || '',
        has_weighed_in: w.has_weighed_in || false,
        saved: true,
      };
      return acc;
    }, {} as Record<number, {
      weight: number | '';
      has_weighed_in: boolean;
      saved: boolean;
    }>)
  );

  const handleChange = (
    id: number,
    field: 'weight' | 'has_weighed_in',
    value: number | boolean
  ) => {
    setLocalState(prev => ({
      ...prev,
      [id]: {
        ...prev[id],
        [field]: value,
        saved: false,
      },
    }));
  };

  const handleSave = (id: number) => {
    const { weight, has_weighed_in } = localState[id];
    if (weight === '' || isNaN(Number(weight))) return;
    onSave(id, { weight_at_weigh_in: Number(weight), has_weighed_in });
    setLocalState(prev => ({
      ...prev,
      [id]: { ...prev[id], saved: true },
    }));
  };
  

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">🏋️ Weigh-In Panel</h2>
      {wrestlers.map(w => {
        const state = localState[w.id];
        return (
          <div
            key={w.id}
            className="flex flex-col md:flex-row md:items-center justify-between border p-3 rounded shadow-sm bg-white dark:bg-zinc-800"
          >
            <div className="flex-1 mb-2 md:mb-0">
              <p className="font-medium">
                {w.first_name} {w.last_name}{' '}
                <span className="text-gray-500">({w.weight_class || '—'})</span>
              </p>
            </div>

            <div className="flex items-center gap-4 flex-wrap">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={state.has_weighed_in}
                  onChange={e =>
                    handleChange(w.id, 'has_weighed_in', e.target.checked)
                  }
                />
                Weighed In
              </label>

              <input
                type="number"
                className="border p-2 rounded text-sm w-24"
                placeholder="Weight"
                value={state.weight}
                onChange={e =>
                  handleChange(w.id, 'weight', parseFloat(e.target.value))
                }
              />

              <Button size="sm" onClick={() => handleSave(w.id)}>
                Save
              </Button>

              {state.saved && (
                <span className="text-green-500 text-sm">✅ Saved</span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
