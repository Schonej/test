// server/services/doubleElimGenerator.js

import { v4 as uuidv4 } from "uuid";

/**
 * Build a double elimination bracket for a given set of wrestler IDs.
 * This is a structure generator only – does not persist to DB.
 * Assumes all wrestlers are seeded (order matters).
 */
export function generateDoubleElimBracket(wrestlers) {
  if (wrestlers.length < 2) throw new Error("At least 2 wrestlers are required");
  
  const matches = [];
  const upperBracket = [];
  const lowerBracket = [];
  let matchNumber = 1;

  // ROUND 1 – Upper Bracket (Initial Pairings)
  const pairCount = Math.floor(wrestlers.length / 2);
  for (let i = 0; i < pairCount; i++) {
    const red = wrestlers[i];
    const green = wrestlers[wrestlers.length - 1 - i];
    const matchId = uuidv4();
    upperBracket.push(matchId);
    matches.push({
      id: matchId,
      round: 1,
      bracket_round: "Winners Round 1",
      match_number: matchNumber++,
      competitor1_id: red,
      competitor2_id: green,
      mat_number: (i % 3) + 1,
      match_status: "scheduled",
      is_auto_generated: true,
      bracket: "winners"
    });
  }

  // LOSERS ROUND 1 placeholders
  for (let i = 0; i < pairCount; i++) {
    const matchId = uuidv4();
    lowerBracket.push(matchId);
    matches.push({
      id: matchId,
      round: 1,
      bracket_round: "Losers Round 1",
      match_number: matchNumber++,
      competitor1_id: null, // will be filled later
      competitor2_id: null,
      mat_number: (i % 3) + 1,
      match_status: "pending",
      is_auto_generated: true,
      bracket: "losers"
    });
  }

  // Finals placeholder
  const finalsId = uuidv4();
  matches.push({
    id: finalsId,
    round: 3,
    bracket_round: "Finals",
    match_number: matchNumber++,
    competitor1_id: null,
    competitor2_id: null,
    mat_number: 1,
    match_status: "pending",
    is_auto_generated: true,
    bracket: "finals"
  });

  return matches;
}
