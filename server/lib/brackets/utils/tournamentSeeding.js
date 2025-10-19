// lib/brackets/utils/tournamentSeeding.js

/**
 * Calculate composite seeding score based on coach ranking, win/loss ratio, and state rank
 * @param {Object} wrestler - TournamentWrestler w/ extended fields
 * @param {number} [wrestler.coachRank] - 1 (best) to 10 (lowest) or undefined
 * @param {number} [wrestler.win_count] - number of wins
 * @param {number} [wrestler.loss_count] - number of losses
 * @param {number} [wrestler.state_rank] - 1 = best, higher = worse
 * @returns {number} composite score
 */
export function calculateCompositeScore(wrestler) {
    const {
      coachRank = 5, // midpoint if missing
      win_count = 0,
      loss_count = 0,
      state_rank,
    } = wrestler;
  
    const winLossRatio = (win_count + loss_count) > 0
      ? win_count / (win_count + loss_count)
      : 0.5; // default if no matches
  
    const coachScore = (11 - coachRank) / 10; // higher is better
    const stateScore = state_rank ? (1 / state_rank) : 0.25; // lower rank is better
  
    // Weighted score: 50% coach, 30% win/loss, 20% state
    const composite = (coachScore * 0.5) + (winLossRatio * 0.3) + (stateScore * 0.2);
    return parseFloat(composite.toFixed(3));
  }
  