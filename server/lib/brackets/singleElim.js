// server/lib/brackets/singleElim.js

import { calculateCompositeScore } from './utils/tournamentSeeding.js';
import {
  avoidTeamConflicts,
  assignByeAdvancements,
  scaffoldFutureRounds,
  determineMatAssignments,
  estimateMatchSchedule,
  applyManualSeedOverrides,
  scaffoldConsolationMatches,
  linkBracketProgression,
  generateRankingTable,
} from './utils/bracketHelpers.js';

/**
 * PUBLIC API (shim):
 * Supports BOTH call styles seamlessly:
 *
 * 1) Old style (per-group array):
 *    runSingleElimination(wrestlersArray, {
 *      tournamentId, division, weight_class, numMats, includeConsolationMatches, ...
 *    })
 *
 * 2) New style (multi-group map):
 *    runSingleElimination({ tournamentId, groups, includeConsolationMatches, config, ... })
 */
export function runSingleElimination(arg1, arg2) {
  // New-style call: single object with { tournamentId, groups, ... }
  if (!Array.isArray(arg1) && typeof arg1 === 'object') {
    return _runSingleElimination(arg1);
  }

  // Old-style call: (wrestlersArray, cfg)
  const wrestlers = Array.isArray(arg1) ? arg1 : [];
  const cfg = arg2 || {};
  const key = `${cfg.division || 'Any'}::${cfg.weight_class || 'Open'}`;
  const groups = { [key]: wrestlers };

  return _runSingleElimination({
    tournamentId: cfg.tournamentId,
    groups,
    seedingWeights: cfg.seedingWeights,
    manualSeedOrder: cfg.manualSeedOrder || {},
    avoidSameTeamMatchups: cfg.avoidSameTeamMatchups ?? true,
    includeConsolationMatches: cfg.includeConsolationMatches ?? false,
    config: {
      numMats: cfg.numMats,
      startTime: cfg.startTime,
      matchIntervalMinutes: cfg.matchIntervalMinutes,
    },
  });
}

/**
 * INTERNAL IMPLEMENTATION (new style):
 * Generates single-elimination matches for multiple groups (Division::Weight).
 *
 * @param {Object} params
 * @param {number} params.tournamentId
 * @param {Record<string, Array<Object>>} params.groups  // { 'Division::Weight': [wrestler, ...] }
 * @param {Object} [params.seedingWeights]
 * @param {Object} [params.manualSeedOrder]              // { 'Division::Weight': [userId1, userId2, ...] }
 * @param {boolean} [params.avoidSameTeamMatchups=true]
 * @param {boolean} [params.includeConsolationMatches=false]
 * @param {Object} [params.config]                       // { numMats, startTime, matchIntervalMinutes }
 * @returns {{ matches: Array<Object>, rankingsByGroup: Record<string, any> }}
 */
export function _runSingleElimination({
  tournamentId,
  groups,
  seedingWeights,
  manualSeedOrder = {},
  avoidSameTeamMatchups = true,
  includeConsolationMatches = false,
  config = {},
}) {
  const allMatches = [];
  const rankingsByGroup = {};

  for (const [key, wrestlers] of Object.entries(groups || {})) {
    const [division, weight_class] = key.split('::');

    // 1) Seeding: manual order wins; otherwise composite score
    const overrideOrder = manualSeedOrder[key];
    let sorted = overrideOrder
      ? applyManualSeedOverrides(wrestlers, overrideOrder)
      : wrestlers
          .map((w) => ({
            ...w,
            _seedScore: calculateCompositeScore(w, seedingWeights),
          }))
          .sort((a, b) => b._seedScore - a._seedScore);

    // 2) Pad to nearest power of two (BYEs)
    const totalSlots = Math.pow(2, Math.ceil(Math.log2(sorted.length || 1)));
    const byesNeeded = totalSlots - sorted.length;
    const bracketed = [...sorted, ...Array(byesNeeded).fill(null)];

    // 3) Optional: minimize same-team R1 matchups
    if (avoidSameTeamMatchups) {
      avoidTeamConflicts(bracketed);
    }

    // 4) Generate Round 1
    const firstRound = [];
    for (let i = 0; i < totalSlots / 2; i++) {
      const idx = i * 2;
      const p1 = bracketed[idx];
      const p2 = bracketed[idx + 1];

      const m = {
        id: `${division}-${weight_class}-R1-${i + 1}`,
        tournamentId,
        round: 1,
        matNumber: determineMatAssignments(i, {
          numMats: config.numMats,
          division,
          weight_class,
        }),
        scheduled_at: estimateMatchSchedule(i, {
          startTime: config.startTime,
          matchIntervalMinutes: config.matchIntervalMinutes,
          matNumber: undefined,
          matchesPerMat: 1,
        }),
        video_url: null,
        weight_class,
        division,
        competitor1Id: p1?.userId ?? null,
        competitor2Id: p2?.userId ?? null,
        scoreCompetitor1: 0,
        scoreCompetitor2: 0,
        winnerId: null,
        isBye: p2 === null, // single-elim convention: top seed advances if BYE
      };

      if (m.isBye && p1?.userId) {
        m.winnerId = p1.userId; // auto-advance bye
      }

      firstRound.push(m);
    }

    allMatches.push(...firstRound);

    // 5) Scaffold future rounds (placeholders)
    const totalRounds = Math.log2(totalSlots);
    const futureRounds = scaffoldFutureRounds({
      tournamentId,
      division,
      weight_class,
      bracket: 'W',
      totalRounds,
      // keep IDs stable-ish by using current count as starting index
      startingMatchId: allMatches.length + 1,
    });
    allMatches.push(...futureRounds);

    // 6) Optional placement/consolation matches (e.g., 3rd–5th)
    if (includeConsolationMatches) {
      const consMatches = scaffoldConsolationMatches(allMatches, {
        tournamentId,
        division,
        weight_class,
        placementRange: [3, 5],
      });
      allMatches.push(...consMatches);
    }

    // 7) Rankings per group (use latest match set for stats)
    rankingsByGroup[key] = generateRankingTable(wrestlers, allMatches);
  }

  // 8) Link next-match progression + auto-advance BYEs
  linkBracketProgression(allMatches);
  assignByeAdvancements(allMatches);

  return {
    matches: allMatches,
    rankingsByGroup,
  };
}
