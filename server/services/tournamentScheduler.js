/**
 * Calculate scheduling details for a tournament.
 *
 * @param {Object} params - Scheduling parameters.
 * @param {number} params.numWrestlers - Number of wrestlers in the tournament.
 * @param {string} params.bracketType - Tournament format: 'Single Elimination', 'Double Elimination', or 'Round Robin'.
 * @param {number} params.numMats - Number of mats available (concurrent matches).
 * @param {number} params.periodDuration - Duration of each period in minutes.
 * @param {number} params.breakDuration - Break time between periods in minutes.
 * @param {number} params.numPeriods - Number of periods per match.
 * @param {Array} params.matZones - Array of available mat zones (e.g., ['Zone A', 'Zone B', ...]).
 * @param {number} [params.adminBuffer=0] - Additional buffer time in minutes for administrative tasks between rounds.
 * @returns {Object} - Scheduling details, including rounds, total duration, and an estimated end time.
 */
export function calculateTournamentSchedule({
  numWrestlers,
  bracketType,
  numMats,
  periodDuration,
  breakDuration,
  numPeriods,
  matZones,
  adminBuffer = 0 // default to 0 minutes if not provided
}) {
  // Calculate the total expected duration of one match (including breaks between periods)
  // Total match duration = (periodDuration * numPeriods) + (breakDuration * (numPeriods - 1))
  const totalMatchDuration = (periodDuration * numPeriods) + (breakDuration * (numPeriods - 1));

  if (bracketType === 'Single Elimination') {
    // For single elimination, number of rounds = ceil(log2(numWrestlers))
    const rounds = Math.ceil(Math.log2(numWrestlers));
    let totalTournamentDuration = 0;
    const roundDetails = [];
    let remainingCompetitors = numWrestlers;

    for (let round = 1; round <= rounds; round++) {
      // Number of matches in this round is roughly half of the remaining competitors
      const matchesThisRound = Math.ceil(remainingCompetitors / 2);
      // Determine how many slots are needed based on available mats
      const slots = Math.ceil(matchesThisRound / numMats);
      // Assume each slot takes (totalMatchDuration + slotBreak) minutes.
      const slotBreak = 2; // Extra break between slots (e.g., 2 minutes)
      const durationThisRound = slots * (totalMatchDuration + slotBreak) + adminBuffer;
      totalTournamentDuration += durationThisRound;
      roundDetails.push({
        round,
        bracket: 'Winners',
        matches: matchesThisRound,
        slots,
        durationThisRound,
        adminBuffer
      });
      remainingCompetitors = matchesThisRound;
    }

    return {
      bracketType,
      rounds,
      roundDetails,
      totalTournamentDuration,
      estimatedEndTime: new Date(Date.now() + totalTournamentDuration * 60000),
      matZones
    };

  } else if (bracketType === 'Double Elimination') {
    // Simplified double elimination calculation:
    const winnersRounds = Math.ceil(Math.log2(numWrestlers));
    const losersRounds = winnersRounds; // Simplified assumption
    const totalRounds = winnersRounds + losersRounds;
    let totalTournamentDuration = 0;
    const roundDetails = [];

    // Process winners bracket rounds first
    for (let round = 1; round <= winnersRounds; round++) {
      const matchesThisRound = Math.ceil(numWrestlers / Math.pow(2, round));
      const slots = Math.ceil(matchesThisRound / numMats);
      const slotBreak = 2;
      const durationThisRound = slots * (totalMatchDuration + slotBreak) + adminBuffer;
      totalTournamentDuration += durationThisRound;
      roundDetails.push({
        round,
        bracket: 'Winners',
        matches: matchesThisRound,
        slots,
        durationThisRound,
        adminBuffer
      });
    }
    // Process losers bracket rounds (simplified calculation)
    for (let round = winnersRounds + 1; round <= totalRounds; round++) {
      const matchesThisRound = Math.ceil(numWrestlers / Math.pow(2, round - winnersRounds + 1));
      const slots = Math.ceil(matchesThisRound / numMats);
      const slotBreak = 2;
      const durationThisRound = slots * (totalMatchDuration + slotBreak) + adminBuffer;
      totalTournamentDuration += durationThisRound;
      roundDetails.push({
        round,
        bracket: 'Losers',
        matches: matchesThisRound,
        slots,
        durationThisRound,
        adminBuffer
      });
    }

    return {
      bracketType,
      winnersRounds,
      losersRounds,
      totalRounds,
      roundDetails,
      totalTournamentDuration,
      estimatedEndTime: new Date(Date.now() + totalTournamentDuration * 60000),
      matZones
    };

  } else if (bracketType === 'Round Robin') {
    // Round Robin: total matches = n*(n-1)/2
    const totalMatches = (numWrestlers * (numWrestlers - 1)) / 2;
    const slots = Math.ceil(totalMatches / numMats);
    const totalTournamentDuration = slots * (totalMatchDuration + breakDuration) + adminBuffer;
    return {
      bracketType,
      totalMatches,
      slots,
      totalTournamentDuration,
      estimatedEndTime: new Date(Date.now() + totalTournamentDuration * 60000),
      matZones,
      adminBuffer
    };
  } else {
    throw new Error('Bracket type not supported');
  }
}
