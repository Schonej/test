// GET /api/test/brackets/:type
import { runSingleElimination } from '@/lib/brackets/singleElim';
import { runDoubleElimination } from '@/lib/brackets/doubleElim';
import { runRoundRobin } from '@/lib/brackets/roundRobin';
import { runPoolPlay } from '@/lib/brackets/poolPlay';

export async function testBracket(req, res) {
  const { type } = req.params;
  const sampleWrestlers = await prisma.tournamentWrestler.findMany({
    where: { tournamentId: 123 }, // replace with a real one
    include: { user: true },
  });

  const groups = {
    'HighSchool::132': sampleWrestlers.map(w => ({
      ...w,
      userId: w.userId,
      full_name: w.user.full_name,
      first_name: w.user.first_name,
      last_name: w.user.last_name,
      win_count: w.user.win_count,
      loss_count: w.user.loss_count,
      state_rank: w.user.state_rank,
      coach_rank: w.user.flags?.coachRank ?? null,
      teamId: w.user.teamId,
      school: w.user.school,
    })),
  };

  const config = {
    tournamentId: 123,
    division: 'HighSchool',
    weight_class: '132',
    numMats: 4,
    matchIntervalMinutes: 8,
    startTime: Date.now(),
    trueSecond: true,
    seedingWeights: {
      winLossRatio: 1.0,
      coachRank: 1.2,
      stateRank: 0.8
    }
  };

  let result;
  switch (type) {
    case 'single':
      result = runSingleElimination({ tournamentId: 123, groups, config });
      break;
    case 'double':
      result = runDoubleElimination(groups['HighSchool::132'], config);
      break;
    case 'roundrobin':
      result = runRoundRobin(groups['HighSchool::132'], config);
      break;
    case 'pool':
      result = runPoolPlay(groups['HighSchool::132'], config);
      break;
    default:
      return res.status(400).json({ error: 'Invalid bracket type' });
  }

  return res.json(result);
}
