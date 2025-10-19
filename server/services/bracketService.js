// server/services/bracketService.js

import prisma from "../prisma.js";
import lodash from "lodash";
const { shuffle } = lodash;

// Import real bracket logic for new/modern strategies
import { runSingleElimination } from '../lib/brackets/singleElim.js';
import { runDoubleElimination } from '../lib/brackets/doubleElim.js';
import { runRoundRobin } from '../lib/brackets/roundRobin.js';
import { runPoolPlay } from '../lib/brackets/poolElim.js';

/**
 * Generates bracket matches based on the tournament type.
 * Supports: single elimination, round robin, double elimination, pool.
 * @param {number} tournamentId
 * @param {string} strategy - 'single_elim', 'round_robin', 'double_elim', 'pool'
 * @param {string} seeding - 'random' (default), or 'ranked'
 * @param {object} options - Additional bracket options
 * @returns {Promise<number>} Number of matches created
 */
export async function generateMatches(
  tournamentId,
  strategy = "single_elim",
  seeding = "random",
  options = {}
) {
  const tournament = await prisma.tournaments.findUnique({
    where: { id: tournamentId },
    include: { users: true },
  });

  if (!tournament) throw new Error("Tournament not found");

  let wrestlers = tournament.users.filter(u => u.role === "wrestler" && u.weight_class);
  if (wrestlers.length < 2) throw new Error("Not enough valid wrestlers with weight class");

  // Seeding
  let competitors = [...wrestlers];
  if (seeding === "random") competitors = shuffle(competitors);
  else if (seeding === "ranked") competitors.sort((a, b) => (a.state_rank || 999) - (b.state_rank || 999));

  // LEGACY/COMPAT PATHS: keep for old usages
  if (strategy === "single_elim_legacy") {
    // Legacy logic preserved
    const matches = [];
    let matchId = 1;
    for (let i = 0; i < competitors.length / 2; i++) {
      const red = competitors[i];
      const green = competitors[competitors.length - 1 - i];
      matches.push({
        tournament_id: tournamentId,
        competitor1_id: red.id,
        competitor2_id: green.id,
        match_number: matchId++,
        bracket_round: "Round 1",
        round: 1,
        mat_number: (i % 3) + 1,
        match_status: "scheduled",
        score_red: 0,
        score_green: 0,
        is_auto_generated: true,
      });
    }
    await prisma.matches.createMany({ data: matches });
    return matches.length;
  }

  if (strategy === "round_robin_legacy") {
    // Legacy logic preserved
    const matches = [];
    let matchId = 1;
    for (let i = 0; i < competitors.length; i++) {
      for (let j = i + 1; j < competitors.length; j++) {
        matches.push({
          tournament_id: tournamentId,
          competitor1_id: competitors[i].id,
          competitor2_id: competitors[j].id,
          match_number: matchId++,
          bracket_round: "Group Play",
          round: 1,
          mat_number: ((i + j) % 3) + 1,
          match_status: "scheduled",
          score_red: 0,
          score_green: 0,
          is_auto_generated: true,
        });
      }
    }
    await prisma.matches.createMany({ data: matches });
    return matches.length;
  }

  // MODERN PATH: use robust bracket logic for all other strategies
  // Assume all wrestlers in a single group; for production, support by-division/weight split if needed.
  const groupKey = `${competitors[0]?.division || 'Any'}::${competitors[0]?.weight_class}`;
  const groups = { [groupKey]: competitors };
  let bracketMatches = [];

  if (strategy === "single_elim") {
    bracketMatches = runSingleElimination({
      tournamentId,
      groups,
      ...options
    });
  } else if (strategy === "double_elim") {
    bracketMatches = runDoubleElimination(competitors, { tournamentId, ...options });
  } else if (strategy === "round_robin") {
    const result = runRoundRobin(competitors, { tournamentId, ...options });
    bracketMatches = result.matches;
  } else if (strategy === "pool") {
    const result = runPoolPlay(competitors, { tournamentId, ...options });
    bracketMatches = result.matches;
  } else {
    throw new Error("Unsupported bracket type");
  }

  // Normalize bracket matches to DB format
  const dbMatches = bracketMatches.map(m => ({
    tournament_id: tournamentId,
    competitor1_id: m.competitor1Id || m.competitor1_id || null,
    competitor2_id: m.competitor2Id || m.competitor2_id || null,
    match_number: m.match_number || (typeof m.id === 'number' ? m.id : undefined),
    bracket_round: m.bracketGroup || m.bracket_round || (m.round ? `Round ${m.round}` : "Round"),
    round: m.round || 1,
    mat_number: m.matNumber || m.mat_number || 1,
    match_status: m.match_status || "scheduled",
    score_red: m.scoreCompetitor1 || 0,
    score_green: m.scoreCompetitor2 || 0,
    is_auto_generated: true,
  }));

  if (dbMatches.length) {
    await prisma.matches.createMany({ data: dbMatches });
  }
  return dbMatches.length;
}
