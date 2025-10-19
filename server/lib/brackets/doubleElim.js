// lib/brackets/doubleElim.js

import { calculateCompositeScore } from './utils/tournamentSeeding.js';

import {
  applyManualSeedOverrides,
  avoidTeamConflicts,
  determineMatAssignments,
  estimateMatchSchedule,
  scaffoldFutureRounds,
  scaffoldConsolationMatches,
  generateLosersBracket,
  linkBracketProgression,
  assignByeAdvancements,
  generateRankingTable // <-- ADDED
} from './utils/bracketHelpers.js';

/**
 * Run double elimination logic
 * @param {Array<Object>} wrestlers
 * @param {Object} config
 * @returns {Object} matches and rankings
 */
export function runDoubleElimination(wrestlers, config = {}) {
  const {
    tournamentId,
    division,
    weight_class,
    manualSeedOrder = [],
    includeConsolationMatches = true,
    numMats = 4,
    startTime,
    matchIntervalMinutes
  } = config;

  let seeded = wrestlers;
  if (manualSeedOrder.length === 0) {
    seeded = wrestlers
      .map((w) => ({ ...w, _seedScore: calculateCompositeScore(w, config?.seedingWeights) }))
      .sort((a, b) => b._seedScore - a._seedScore);
  }
  if (manualSeedOrder.length > 0) {
    seeded = applyManualSeedOverrides(wrestlers, manualSeedOrder);
  }

  // Calculate bracket size (next power of 2)
  const n = seeded.length;
  const bracketSize = Math.pow(2, Math.ceil(Math.log2(n)));
  const byes = bracketSize - n;
  const bracketed = [...seeded, ...Array(byes).fill(null)];

  avoidTeamConflicts(bracketed);

  const winnerMatches = [];
  for (let i = 0; i < bracketed.length / 2; i++) {
    const w1 = bracketed[i];
    const w2 = bracketed[bracketed.length - 1 - i];

    winnerMatches.push({
      id: `${division}-${weight_class}-W-R1-${i + 1}`,
      tournamentId,
      round: 1,
      bracket: 'W',
      matNumber: determineMatAssignments(i, { numMats }),
      scheduled_at: estimateMatchSchedule(i, { startTime, matchIntervalMinutes }),
      competitor1Id: w1?.userId || null,
      competitor2Id: w2?.userId || null,
      scoreCompetitor1: 0,
      scoreCompetitor2: 0,
      winnerId: null,
      video_url: null,
      weight_class,
      division,
      isBye: !w1 || !w2
    });
  }

  const totalRounds = Math.log2(bracketSize);
  const scaffoldedWinnerRounds = scaffoldFutureRounds({
    tournamentId,
    division,
    weight_class,
    totalRounds,
    bracket: 'W',
    startingMatchId: winnerMatches.length + 1
  });

  const loserMatches = generateLosersBracket({
    winnerMatches,
    tournamentId,
    division,
    weight_class,
    numMats,
    startTime,
    matchIntervalMinutes
  });

  const allMatches = [
    ...winnerMatches,
    ...scaffoldedWinnerRounds,
    ...loserMatches
  ];

  if (includeConsolationMatches) {
    const consMatches = scaffoldConsolationMatches(allMatches, {
      tournamentId,
      division,
      weight_class,
      placementRange: [3, 5] // 3rd–5th place matches
    });
    allMatches.push(...consMatches);
  }

  linkBracketProgression(allMatches);
  assignByeAdvancements(allMatches);

  // Generate robust rankings using allMatches for stats
  const rankings = generateRankingTable(seeded, allMatches);

  return {
    matches: allMatches,
    rankings
  };
}
