// server/lib/brackets/roundRobin.js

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
 * Run Round Robin logic with support for pools, finals, and optional consolations.
 * @param {Array<Object>} wrestlers
 * @param {Object} config
 * @returns {Object} matches, rankings, pools
 */
export function runRoundRobin(wrestlers, config = {}) {
  const {
    tournamentId,
    division,
    weight_class,
    manualSeedOrder = [],
    poolSize = 6,
    enablePools = true,
    includePlacementMatches = true,
    includeConsolationMatches = false,
    trueSecond = false,
    numMats = 4,
    startTime,
    matchIntervalMinutes
  } = config;

  let seeded = wrestlers;
  if (manualSeedOrder.length === 0) {
    seeded = wrestlers
      .map((w) => ({ ...w, _seedScore: calculateCompositeScore(w) }))
      .sort((a, b) => b._seedScore - a._seedScore);
  }
  if (manualSeedOrder.length > 0) {
    seeded = applyManualSeedOverrides(wrestlers, manualSeedOrder);
  }

  avoidTeamConflicts(seeded);

  const allMatches = [];
  let pools = [];

  if (enablePools && seeded.length > poolSize) {
    pools = splitIntoPools(seeded, { poolSize });

    pools.forEach((pool, idx) => {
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
          });
        }
      }
    });

    if (includePlacementMatches) {
      const finals = generatePlacementMatches(pools, {
        tournamentId,
        division,
        weight_class,
        numMats,
        trueSecond
      });
      finals.forEach(match => match.bracketGroup = 'Placement');
      allMatches.push(...finals);
    }

  } else {
    for (let i = 0; i < seeded.length; i++) {
      for (let j = i + 1; j < seeded.length; j++) {
        allMatches.push({
          id: `${division}-${weight_class}-RR-${i + 1}-vs-${j + 1}`,
          tournamentId,
          division,
          weight_class,
          bracket: 'RR',
          bracketGroup: 'RoundRobin',
          round: 1,
          matNumber: determineMatAssignments(allMatches.length, { numMats }),
          scheduled_at: estimateMatchSchedule(allMatches.length, { startTime, matchIntervalMinutes }),
          competitor1Id: seeded[i]?.userId || null,
          competitor2Id: seeded[j]?.userId || null,
          scoreCompetitor1: 0,
          scoreCompetitor2: 0,
          winnerId: null,
          isBye: !seeded[i] || !seeded[j],
        });
      }
    }
  }

  // ---- Optional: Add generic consolation matches (e.g., 3rd–5th place) ----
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
    rankings: generateRankingTable(seeded, allMatches),
    pools
  };
}
