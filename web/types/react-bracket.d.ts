// web/types/react-bracket.d.ts
declare module 'react-bracket' {
    import * as React from 'react';
  
    // very loose props so you won't get TS errors when passing your data
    export interface BracketProps {
      rounds: Array<{
        round: number;
        seeds: Array<{
          id: string;
          name: string;
          nextMatchId?: string;
          meta?: unknown;
        }>;
      }>;
      // you can add more props here (e.g. renderSeed) if you use them
    }
  
    // export the Bracket component itself
    export const Bracket: React.ComponentType<BracketProps>;
  }

    