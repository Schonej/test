// server/lib/brackets/poolElim.js

import { calculateCompositeScore } from './utils/tournamentSeeding.js';
import {
  applyManualSeedOverrides,
  avoidTeamConflicts,
  determineMatAssignments,
  estimateMatchSchedule,
  linkBracketProgression,
  generateRankingTable,
  splitIntoPools,
  generatePlacementMatches,
  assignByeAdvancements,
  scaffoldConsolationMatches
} from './utils/bracketHelpers.js';

/**
 * Run Pool Play logic with optional finals, rankings, and generic placement/consolation support.
 * @param {Array<Object>} wrestlers
 * @param {Object} config
 * @returns {Object} matches, rankings, and pools
 */
export function runPoolPlay(wrestlers, config = {}) {
  const {
    tournamentId,
    division,
    weight_class,
    manualSeedOrder = [],
    poolSize = 6,
    includePlacementMatches = true,
    includeConsolationMatches = false,  // <--- default: false
    trueSecond = false,
    numMats = 4,
    startTime,
    matchIntervalMinutes,
    seedingWeights = {},
    advancementCutoff = 2,
    useTiebreakers = true,
  } = config;

  let seeded = wrestlers;
  if (manualSeedOrder.length === 0) {
    seeded = wrestlers
      .map((w) => ({ ...w, _seedScore: calculateCompositeScore(w, seedingWeights) }))
      .sort((a, b) => b._seedScore - a._seedScore);
  }
  if (manualSeedOrder.length > 0) {
    seeded = applyManualSeedOverrides(wrestlers, manualSeedOrder);
  }

  avoidTeamConflicts(seeded);

  const allMatches = [];
  const poolAssignments = splitIntoPools(seeded, { poolSize });

  poolAssignments.forEach((pool, idx) => {
    for (let i = 0; i < pool.length; i++) {
      for (let j = i + 1; j < pool.length; j++) {
        allMatches.push({
          id: `${division}-${weight_class}-POOL${idx + 1}-${i + 1}-vs-${j + 1}`,
          tournamentId,
          division,
          weight_class,
          bracket: `P${idx + 1}`,
          bracketGroup: `Pool-${idx + 1}`,
          round: 1,
          matNumber: determineMatAssignments(allMatches.length, { numMats }),
          scheduled_at: estimateMatchSchedule(allMatches.length, { startTime, matchIntervalMinutes }),
          competitor1Id: pool[i]?.userId || null,
          competitor2Id: pool[j]?.userId || null,
          scoreCompetitor1: 0,
          scoreCompetitor2: 0,
          winnerId: null,
          isBye: !pool[i] || !pool[j],
          poolLabel: `Pool ${idx + 1}`,
          poolIndex: idx,
        });
      }
    }
  });

  // Rankings by pool, using tiebreakers if requested
  const poolRankings = poolAssignments.map(pool =>
    generateRankingTable(pool, allMatches, { useTiebreakers })
  );

  // Finals/placement logic (optional)
  if (includePlacementMatches) {
    const finals = generatePlacementMatches(
      poolAssignments.map((_, i) => poolRankings[i].slice(0, advancementCutoff)),
      {
        tournamentId,
        division,
        weight_class,
        numMats,
        trueSecond,
      }
    );
    finals.forEach(match => match.bracketGroup = 'Placement');
    allMatches.push(...finals);
  }

  // Generic placement/consolation matches (optional)
  if (includeConsolationMatches) {
    const consMatches = scaffoldConsolationMatches(allMatches, {
      tournamentId,
      division,
      weight_class,
      placementRange: [3, 5]
    });
    allMatches.push(...consMatches);
  }

  linkBracketProgression(allMatches);
  assignByeAdvancements(allMatches);

  return {
    matches: allMatches,
    rankings: poolRankings,
    pools: poolAssignments
  };
}
