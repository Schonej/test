// /server/lib/brackets/utils/bracketHelpers.js

/**
 * Apply manual seed overrides with validation and fallback
 */
export function applyManualSeedOverrides(wrestlers, manualSeedOrder = []) {
    const idMap = new Map(wrestlers.map(w => [w.userId, w]));
    const seen = new Set();
  
    const manualSeeds = manualSeedOrder.map((id, index) => {
      const wrestler = idMap.get(id);
      if (wrestler) {
        seen.add(id);
        return {
          ...wrestler,
          seed: index + 1,
          seedOrigin: 'manual'
        };
      }
      return null;
    }).filter(Boolean);
  
    const remaining = wrestlers
      .filter(w => !seen.has(w.userId))
      .map((w, i) => ({
        ...w,
        seed: manualSeeds.length + i + 1,
        seedOrigin: 'fallback'
      }));
  
    return [...manualSeeds, ...remaining];
  }

  export function assignByeAdvancements(matches) {
    matches.forEach(match => {
      if (match.isBye && match.competitor1Id && !match.winnerId) {
        match.winnerId = match.competitor1Id;
      }
    });
    return matches;
  }
  
  
  /**
   * Try to avoid team conflicts in initial matches
   */
  export function avoidTeamConflicts(wrestlers) {
    const teams = new Map();
  
    wrestlers.forEach((w) => {
      if (!w.teamId) return;
      if (!teams.has(w.teamId)) teams.set(w.teamId, []);
      teams.get(w.teamId).push(w);
    });
  
    // Separate strong team clusters
    const half = Math.ceil(wrestlers.length / 2);
    const firstHalf = [];
    const secondHalf = [];
    const unassigned = [];
  
    wrestlers.forEach((w) => {
      const team = teams.get(w.teamId);
      if (team && team.length > 1) {
        if (firstHalf.length <= secondHalf.length) {
          firstHalf.push(w);
        } else {
          secondHalf.push(w);
        }
      } else {
        unassigned.push(w);
      }
    });
  
    return [...firstHalf, ...secondHalf, ...unassigned];
  }
  
  
  /**
 * Determine consistent mat assignment per division/weight_class
 */
export function determineMatAssignments(index, {
    numMats = 4,
    division = '',
    weight_class = ''
  }) {
    // Create a unique hash for the bracket group
    const hash = `${division}-${weight_class}`;
    let hashValue = 0;
    for (let i = 0; i < hash.length; i++) {
      hashValue += hash.charCodeAt(i);
    }
  
    // Assign starting mat for this group (even distribution)
    const matsPerGroup = Math.floor(numMats / 2) || 1;
    const groupStart = (hashValue % (numMats - matsPerGroup + 1)) + 1;
  
    // Rotate within group (2 mats per group)
    return ((index % matsPerGroup) + groupStart);
  }
  
  
  /**
   * Estimate match start time based on index
   */
  export function estimateMatchSchedule(index, {
    startTime = new Date(),
    matchIntervalMinutes = 8,
    matchesPerMat = 1,
    matNumber = 1
  }) {
    const totalOffset = (index * matchesPerMat + (matNumber - 1)) * matchIntervalMinutes;
    const scheduledTime = new Date(startTime.getTime() + totalOffset * 60000);
    return scheduledTime.toISOString();
  }
  
  
  /**
   * Create future rounds scaffolding (empty placeholders)
   */
  export function scaffoldFutureRounds({ tournamentId, division, weight_class, totalRounds, bracket, startingMatchId = 1 }) {
    const scaffolded = [];
    let matchId = startingMatchId;
    for (let r = 2; r <= totalRounds; r++) {
      const matchesInRound = Math.pow(2, totalRounds - r);
      for (let i = 0; i < matchesInRound; i++) {
        scaffolded.push({
          id: `${division}-${weight_class}-${bracket}-R${r}-${i + 1}`,
          tournamentId,
          division,
          weight_class,
          bracket,
          round: r,
          matNumber: determineMatAssignments(matchId),
          scheduled_at: estimateMatchSchedule(matchId, { startTime: Date.now(), matchIntervalMinutes: 8 }),
          competitor1Id: null,
          competitor2Id: null,
          scoreCompetitor1: 0,
          scoreCompetitor2: 0,
          winnerId: null,
          isBye: false,
        });
        matchId++;
      }
    }
    return scaffolded;
  }
  
  /**
 * Hook for match linking including next match winner/loser logic
 */
export function linkBracketProgression(matches) {
    const byBracket = {};
  
    for (const match of matches) {
      const key = `${match.bracket}-${match.division}-${match.weight_class}`;
      if (!byBracket[key]) byBracket[key] = {};
      const round = match.round || 1;
      if (!byBracket[key][round]) byBracket[key][round] = [];
      byBracket[key][round].push(match);
    }
  
    for (const key in byBracket) {
      const rounds = byBracket[key];
      const sortedRounds = Object.keys(rounds).map(Number).sort((a, b) => a - b);
  
      for (let r = 0; r < sortedRounds.length - 1; r++) {
        const currentRound = rounds[sortedRounds[r]];
        const nextRound = rounds[sortedRounds[r + 1]];
  
        for (let i = 0; i < currentRound.length; i += 2) {
          const m1 = currentRound[i];
          const m2 = currentRound[i + 1];
          const next = nextRound[Math.floor(i / 2)];
  
          if (m1 && next) m1.nextMatchWinnerId = next.id;
          if (m2 && next) m2.nextMatchWinnerId = next.id;
  
          if (m1 && next) m1.nextMatchLoserId = `L-${next.id}`;
          if (m2 && next) m2.nextMatchLoserId = `L-${next.id}`;
        }
      }
    }
  
    return matches;
  }
  
  /**
 * Split wrestlers into fair pools based on division/weight_class and team spread
 * @param {Array<Object>} wrestlers
 * @param {Object} options
 * @param {number} options.poolSize – max number of wrestlers per pool (default: 6)
 * @param {boolean} options.shuffle – randomize entry order (default: true)
 * @returns {Array<Array<Object>>}
 */
export function splitIntoPools(wrestlers, { poolSize = 6, shuffle = true } = {}) {
    // Group by division + weight class for isolation
    const grouped = {};
    for (const w of wrestlers) {
      const key = `${w.division || 'Any'}-${w.weight_class || 'Open'}`;
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(w);
    }
  
    const pools = [];
  
    for (const groupKey in grouped) {
      let group = grouped[groupKey];
  
      // Optional shuffle (e.g., random pool distribution)
      if (shuffle) {
        group = [...group].sort(() => 0.5 - Math.random());
      }
  
      // Distribute wrestlers across pools in round-robin to avoid team clustering
      const numPools = Math.ceil(group.length / poolSize);
      const groupPools = Array.from({ length: numPools }, () => []);
  
      let pointer = 0;
      for (const w of group) {
        groupPools[pointer].push(w);
        pointer = (pointer + 1) % numPools;
      }
  
      pools.push(...groupPools);
    }
  
    return pools;
  }
  
  
  /**
   * Placement match logic (e.g., Pool A winner vs Pool B winner)
   */
  export function generatePlacementMatches(pools, config) {
    const matches = [];
    const { tournamentId, division, weight_class, numMats, trueSecond } = config;
  
    if (pools.length >= 2) {
      const poolWinners = pools.map(p => p[0]);
      for (let i = 0; i < poolWinners.length - 1; i += 2) {
        const A = poolWinners[i];
        const B = poolWinners[i + 1];
  
        matches.push({
          id: `${division}-${weight_class}-FINALS-${i / 2 + 1}`,
          tournamentId,
          division,
          weight_class,
          round: 99,
          bracket: 'F',
          bracketGroup: 'Finals',
          matNumber: determineMatAssignments(i, { numMats }),
          scheduled_at: estimateMatchSchedule(i, { startTime: Date.now(), matchIntervalMinutes: 8 }),
          competitor1Id: A?.userId || null,
          competitor2Id: B?.userId || null,
          isBye: !A || !B
        });
      }
  
      if (trueSecond) {
        const runnerUps = pools.map(p => p[1]).filter(Boolean);
        for (let i = 0; i < runnerUps.length - 1; i += 2) {
          const A2 = runnerUps[i];
          const B2 = runnerUps[i + 1];
          matches.push({
            id: `${division}-${weight_class}-TRUE2ND-${i / 2 + 1}`,
            tournamentId,
            division,
            weight_class,
            round: 99,
            bracket: 'F',
            bracketGroup: 'Placement',
            matNumber: determineMatAssignments(i + 100, { numMats }),
            scheduled_at: estimateMatchSchedule(i + 100, { startTime: Date.now(), matchIntervalMinutes: 8 }),
            competitor1Id: A2.userId,
            competitor2Id: B2.userId,
            isBye: false
          });
        }
      }
    }
  
    return matches;
  }
  
  /**
   * Calculate composite seeding score based on config
   */
  export function generateSeeds(wrestlers, options = {}) {
    const {
      useCoachRank = true,
      useWinLoss = true,
      useStateRank = true,
      customWeights = {},
    } = options;
  
    return wrestlers.map((w, i) => {
      const win = w.win_count ?? 0;
      const loss = w.loss_count ?? 0;
      const total = win + loss;
      const winRatio = total > 0 ? win / total : 0;
  
      const coachRank = w.coach_rank ?? null;
      const stateRank = w.state_rank ?? null;
  
      const coachScore = coachRank !== null ? 1 / (coachRank + 1) : 0;
      const stateScore = stateRank !== null ? 1 / (stateRank + 1) : 0;
  
      const score =
        (useCoachRank ? (customWeights.coachRank ?? 1.0) * coachScore : 0) +
        (useWinLoss ? (customWeights.winLossRatio ?? 1.0) * winRatio : 0) +
        (useStateRank ? (customWeights.stateRank ?? 1.0) * stateScore : 0);
  
      return {
        userId: w.userId,
        fullName: w.full_name ?? `${w.first_name} ${w.last_name}`,
        seed: i + 1,
        compositeScore: score,
        coachRank,
        stateRank,
        winLossRatio: winRatio.toFixed(3),
        teamId: w.teamId ?? null,
        school: w.school?.name ?? null,
      };
    }).sort((a, b) => b.compositeScore - a.compositeScore)
      .map((entry, idx) => ({ ...entry, seed: idx + 1 }));
  }
  
  /**
   * Scaffold 3rd–5th place matches
   */
  export function scaffoldConsolationMatches(existingMatches, config) {
    const { tournamentId, division, weight_class, placementRange = [3, 5] } = config;
    const matches = [];
    for (let place = placementRange[0]; place <= placementRange[1]; place++) {
      matches.push({
        id: `${division}-${weight_class}-CONSOL-${place}`,
        tournamentId,
        division,
        weight_class,
        bracketGroup: 'Consolation',
        round: 100 + place,
        competitor1Id: null,
        competitor2Id: null,
        isBye: true
      });
    }
    return matches;
  }
  
  /**
 * Generate losers bracket matches for double elimination
 */
export function generateLosersBracket({
    winnerMatches,
    tournamentId,
    division,
    weight_class,
    numMats = 4,
    startTime = Date.now(),
    matchIntervalMinutes = 8
  }) {
    const loserMatches = [];
    const totalWinnerRounds = Math.max(...winnerMatches.map(m => m.round));
    let matchId = 1;
  
    // Track matches by round
    const rounds = {};
    for (const m of winnerMatches) {
      if (!rounds[m.round]) rounds[m.round] = [];
      rounds[m.round].push(m);
    }
  
    // For each round AFTER the first, create loser round matches
    for (let r = 2; r <= totalWinnerRounds; r++) {
      const prevRound = rounds[r - 1];
      if (!prevRound) continue;
  
      const roundMatches = [];
  
      for (let i = 0; i < prevRound.length; i++) {
        const match = prevRound[i];
        roundMatches.push({
          id: `${division}-${weight_class}-L-R${r}-${i + 1}`,
          tournamentId,
          round: r,
          bracket: 'L',
          division,
          weight_class,
          matNumber: determineMatAssignments(matchId, { numMats }),
          scheduled_at: estimateMatchSchedule(matchId, { startTime, matchIntervalMinutes }),
          competitor1Id: null, // loser of some winner match
          competitor2Id: null, // loser of some winner match
          scoreCompetitor1: 0,
          scoreCompetitor2: 0,
          winnerId: null,
          isBye: false
        });
        matchId++;
      }
  
      loserMatches.push(...roundMatches);
    }
  
    return loserMatches;
  }

  /**
 * Generate a robust ranking table for a set of wrestlers and their matches
 * - Ranks by: wins DESC, head-to-head, points diff, seed/composite
 * @param {Array<Object>} wrestlers - The wrestlers in the pool/bracket
 * @param {Array<Object>} matches - All matches (from bracket or pool)
 * @param {Object} options
 * @param {boolean} options.useTiebreakers
 * @returns {Array<Object>} ranked wrestlers with stats & tiebreaks
 */
export function generateRankingTable(
    wrestlers,
    matches = [],
    options = {}
  ) {
    const { useTiebreakers = true } = options;
  
    // Helper: Get all matches for a wrestler
    function getWrestlerMatches(wrestler) {
      return matches.filter(
        (m) =>
          m.competitor1Id === wrestler.userId ||
          m.competitor2Id === wrestler.userId
      );
    }
  
    // Calculate stats per wrestler
    const wrestlerStats = wrestlers.map((wrestler) => {
      const wMatches = getWrestlerMatches(wrestler);
  
      let wins = 0;
      let losses = 0;
      let pointsFor = 0;
      let pointsAgainst = 0;
      const opponents = {};
  
      wMatches.forEach((m) => {
        const is1 = m.competitor1Id === wrestler.userId;
        const is2 = m.competitor2Id === wrestler.userId;
        const myScore = is1 ? m.scoreCompetitor1 : m.scoreCompetitor2;
        const oppScore = is1 ? m.scoreCompetitor2 : m.scoreCompetitor1;
        const oppId = is1 ? m.competitor2Id : m.competitor1Id;
  
        if (oppId) opponents[oppId] = { win: myScore > oppScore };
  
        if (myScore > oppScore) wins++;
        else if (myScore < oppScore) losses++;
  
        if (typeof myScore === 'number') pointsFor += myScore;
        if (typeof oppScore === 'number') pointsAgainst += oppScore;
      });
  
      return {
        ...wrestler,
        wins,
        losses,
        pointsFor,
        pointsAgainst,
        pointsDiff: pointsFor - pointsAgainst,
        opponents, // for H2H lookup
      };
    });
  
    // Sorting logic with tiebreakers:
    wrestlerStats.sort((a, b) => {
      // 1. More wins
      if (b.wins !== a.wins) return b.wins - a.wins;
      // 2. Fewer losses
      if (a.losses !== b.losses) return a.losses - b.losses;
      // 3. Head-to-head (if tied and have played)
      if (useTiebreakers && a.opponents[b.userId] && b.opponents[a.userId]) {
        if (a.opponents[b.userId].win && !b.opponents[a.userId].win) return -1;
        if (!a.opponents[b.userId].win && b.opponents[a.userId].win) return 1;
      }
      // 4. Points differential
      if (b.pointsDiff !== a.pointsDiff) return b.pointsDiff - a.pointsDiff;
      // 5. Points scored (for)
      if (b.pointsFor !== a.pointsFor) return b.pointsFor - a.pointsFor;
      // 6. Use seed or compositeScore if present
      if (a.seed !== undefined && b.seed !== undefined)
        return a.seed - b.seed;
      if (a.compositeScore !== undefined && b.compositeScore !== undefined)
        return b.compositeScore - a.compositeScore;
      // Otherwise stable
      return 0;
    });
  
    // Add rank numbers
    return wrestlerStats.map((w, idx) => ({
      ...w,
      rank: idx + 1,
    }));
  }
  
  
  