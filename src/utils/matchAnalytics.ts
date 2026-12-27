import type { BallEvent, MatchState, Player } from '../types/cricket';
import { calcEcon, calcSR } from './cricketMath';

export interface WinProbability {
  batPct: number;
  bowlPct: number;
  isManual: boolean;
  label: string;
}

export interface OverBar {
  overNumber: number;
  runs: number;
  wickets: number;
  isCurrent: boolean;
  balls: BallEvent[];
}

export interface PhaseStats {
  name: string;
  range: string;
  runs: number;
  wickets: number;
  legalBalls: number;
  runRate: string;
}

export interface ProjectedRow {
  label: string;
  rate: string;
  score: number;
}

export interface TopPerformer {
  player: Player;
  teamShortCode: string;
  teamColor: string;
  points: number;
  summary: string;
}

export interface BoundaryBreakdown {
  fourRuns: number;
  sixRuns: number;
  runningRuns: number;
  extraRuns: number;
  dotBalls: number;
  totalLegalBalls: number;
  dotPct: number;
  boundaryPct: number;
}

export function getCurrentPhaseLabel(state: MatchState): string {
  const ov = state.legalBalls / 6;
  const pp = state.meta?.powerplayOvers ?? 6;
  const total = state.totalOvers;
  if (state.inningsNumber === 2 && state.targetScore && state.runs >= state.targetScore) {
    return 'RESULT';
  }
  if (state.wickets >= 10 || state.legalBalls >= total * 6) {
    return state.inningsNumber === 2 ? 'COMPLETE' : 'INNINGS BREAK';
  }
  if (ov < pp && pp > 0) return `POWERPLAY (1-${pp})`;
  if (total >= 10 && ov >= Math.max(pp, total - Math.min(5, Math.floor(total * 0.25)))) {
    return 'DEATH OVERS';
  }
  return 'MIDDLE OVERS';
}

export function calcWinProbability(state: MatchState): WinProbability {
  const manual = state.meta?.winProbOverride;
  if (typeof manual === 'number' && Number.isFinite(manual)) {
    const batPct = Math.round(Math.min(100, Math.max(0, manual)));
    return {
      batPct,
      bowlPct: 100 - batPct,
      isManual: true,
      label: 'Manual Override',
    };
  }

  const totalBalls = Math.max(6, state.totalOvers * 6);
  const ballsLeft = Math.max(0, totalBalls - state.legalBalls);
  const wicketsLeft = Math.max(0, 10 - state.wickets);
  const crr = state.legalBalls > 0 ? (state.runs / state.legalBalls) * 6 : 7.5;

  if (state.inningsNumber === 2 && state.targetScore) {
    const need = state.targetScore - state.runs;
    if (need <= 0) {
      return { batPct: 100, bowlPct: 0, isManual: false, label: 'Chased Successfully' };
    }
    if (wicketsLeft <= 0 || ballsLeft <= 0) {
      return { batPct: 0, bowlPct: 100, isManual: false, label: 'Target Defended' };
    }

    const rrr = (need / ballsLeft) * 6;
    const rateDiff = crr - rrr;
    // Balanced T20/ODI chase heuristic combining wickets-in-hand, RRR pressure, and balls left
    const resourceFactor = (wicketsLeft / 10) * 1.15;
    const difficulty = (rrr - 8) * 0.38;
    const rawLogit =
      rateDiff * 0.42 +
      (resourceFactor - 0.52) * 3.1 -
      difficulty +
      (ballsLeft <= 12 && rrr > 12 ? -1.4 : 0) +
      (need <= 12 && wicketsLeft >= 4 ? 1.8 : 0);

    const batPct = Math.round(Math.min(97, Math.max(3, 100 / (1 + Math.exp(-rawLogit)))));
    return {
      batPct,
      bowlPct: 100 - batPct,
      isManual: false,
      label: rrr <= 6.5 ? 'Batting in Command' : rrr >= 13 ? 'High Chase Pressure' : 'Live Win Predictor',
    };
  }

  // 1st innings comparison against venue par score
  const par = state.meta?.avgFirstInningsScore || state.totalOvers * 8.2;
  const projected = crr * state.totalOvers;
  const wicketPenalty = Math.max(0, state.wickets - Math.floor((state.legalBalls / totalBalls) * 4)) * 7;
  const rawScore = 50 + (projected - par) * 0.9 - wicketPenalty;
  const batPct = Math.round(Math.min(88, Math.max(12, rawScore)));
  return {
    batPct,
    bowlPct: 100 - batPct,
    isManual: false,
    label: 'vs Venue Par Score',
  };
}

export function getProjectedScores(state: MatchState): ProjectedRow[] {
  const ballsLeft = Math.max(0, state.totalOvers * 6 - state.legalBalls);
  const oversLeft = ballsLeft / 6;
  const crr = state.legalBalls > 0 ? (state.runs / state.legalBalls) * 6 : 7.5;
  const baseRates = [
    { label: 'At Current RR', r: crr },
    { label: 'At 8.0 RPO', r: 8 },
    { label: 'At 10.0 RPO', r: 10 },
    { label: 'At 12.0 RPO', r: 12 },
  ];
  return baseRates.map((item) => ({
    label: item.label,
    rate: item.r.toFixed(2),
    score: Math.round(state.runs + oversLeft * item.r),
  }));
}

export function getOverBars(state: MatchState): OverBar[] {
  const bars: OverBar[] = state.oversHistory.map((ov) => ({
    overNumber: ov.overNumber,
    runs: ov.runs,
    wickets: ov.wickets,
    isCurrent: false,
    balls: ov.balls,
  }));
  if (state.currentOverBalls.length > 0) {
    bars.push({
      overNumber: Math.floor(state.legalBalls / 6) + 1,
      runs: state.currentOverBalls.reduce((sum, b) => sum + b.runsTotal, 0),
      wickets: state.currentOverBalls.filter((b) => b.isWicket).length,
      isCurrent: true,
      balls: state.currentOverBalls,
    });
  }
  return bars.sort((a, b) => a.overNumber - b.overNumber);
}

export function getAllBallEvents(state: MatchState): BallEvent[] {
  const all: BallEvent[] = [];
  for (const ov of state.oversHistory) {
    for (const b of ov.balls) all.push(b);
  }
  for (const b of state.currentOverBalls) all.push(b);
  return all;
}

export function getRecentMomentum(state: MatchState): {
  runs: number;
  wickets: number;
  legalBalls: number;
  runRate: string;
  label: string;
} {
  const all = getAllBallEvents(state);
  let runs = 0;
  let wickets = 0;
  let legal = 0;
  for (let i = all.length - 1; i >= 0 && legal < 30; i--) {
    const b = all[i];
    runs += b.runsTotal;
    if (b.isWicket) wickets += 1;
    if (b.isLegal) legal += 1;
  }
  const rr = legal > 0 ? ((runs / legal) * 6).toFixed(2) : '0.00';
  const oversLabel = `${Math.floor(legal / 6)}.${legal % 6}`;
  return {
    runs,
    wickets,
    legalBalls: legal,
    runRate: rr,
    label: `Last ${oversLabel} ov`,
  };
}

export function getPhaseBreakdown(state: MatchState): PhaseStats[] {
  const pp = Math.max(1, state.meta?.powerplayOvers ?? 6);
  const total = state.totalOvers;
  const deathStart = Math.max(pp + 1, total - Math.min(4, Math.floor(total * 0.25)) + 1);
  const all = getAllBallEvents(state);

  const buckets = [
    { name: 'Powerplay', min: 1, max: pp, runs: 0, wickets: 0, legalBalls: 0 },
    { name: 'Middle Overs', min: pp + 1, max: Math.max(pp + 1, deathStart - 1), runs: 0, wickets: 0, legalBalls: 0 },
    { name: 'Death Overs', min: deathStart, max: 99, runs: 0, wickets: 0, legalBalls: 0 },
  ];

  for (const b of all) {
    const target =
      b.overNumber <= pp ? buckets[0] : b.overNumber < deathStart ? buckets[1] : buckets[2];
    target.runs += b.runsTotal;
    if (b.isWicket) target.wickets += 1;
    if (b.isLegal) target.legalBalls += 1;
  }

  return buckets.map((bk) => ({
    name: bk.name,
    range: bk.max === 99 ? `Ov ${bk.min}–${total}` : `Ov ${bk.min}–${bk.max}`,
    runs: bk.runs,
    wickets: bk.wickets,
    legalBalls: bk.legalBalls,
    runRate: bk.legalBalls > 0 ? ((bk.runs / bk.legalBalls) * 6).toFixed(2) : '—',
  }));
}

export function getBoundaryBreakdown(state: MatchState): BoundaryBreakdown {
  const fourRuns = state.fours * 4;
  const sixRuns = state.sixes * 6;
  const extraRuns =
    state.extras.wides + state.extras.noBalls + state.extras.byes + state.extras.legByes;
  const runningRuns = Math.max(0, state.runs - fourRuns - sixRuns - extraRuns);
  const all = getAllBallEvents(state);
  const legalEvents = all.filter((b) => b.isLegal);
  const dotBalls = legalEvents.filter((b) => b.runsTotal === 0).length;
  const boundaryCount = state.fours + state.sixes;
  const denom = Math.max(1, legalEvents.length);
  return {
    fourRuns,
    sixRuns,
    runningRuns,
    extraRuns,
    dotBalls,
    totalLegalBalls: legalEvents.length,
    dotPct: legalEvents.length > 0 ? Math.round((dotBalls / denom) * 100) : 0,
    boundaryPct:
      state.runs > 0 ? Math.round(((fourRuns + sixRuns) / state.runs) * 100) : 0,
  };
}

export function getTopPerformers(state: MatchState, limit = 5): TopPerformer[] {
  const list: TopPerformer[] = [];
  const teams = [state.teams.teamA, state.teams.teamB];

  for (const team of teams) {
    for (const p of team.players) {
      if (!p.batted && !p.bowled) continue;
      // Clean original impact points: batting + boundaries + strike-rate bonus + bowling wickets & economy
      const batPts =
        p.runs +
        p.fours * 1 +
        p.sixes * 2 +
        (p.runs >= 30 && p.balls > 0 && (p.runs / p.balls) * 100 >= 135 ? 10 : 0);
      const bowlPts =
        p.wickets * 24 +
        p.maidens * 10 +
        (p.ballsBowled >= 12 && (p.runsConceded / p.ballsBowled) * 6 <= 7.0 ? 12 : 0);
      const totalPts = Math.round(batPts + bowlPts);
      if (totalPts <= 0) continue;

      const parts: string[] = [];
      if (p.batted || p.runs > 0) {
        parts.push(`${p.runs}(${p.balls}) SR ${calcSR(p.runs, p.balls)}`);
      }
      if (p.bowled || p.ballsBowled > 0) {
        parts.push(`${p.wickets}/${p.runsConceded} Ec ${calcEcon(p.runsConceded, p.ballsBowled)}`);
      }
      list.push({
        player: p,
        teamShortCode: team.shortCode,
        teamColor: team.primaryColor,
        points: totalPts,
        summary: parts.join(' · '),
      });
    }
  }

  return list.sort((a, b) => b.points - a.points).slice(0, limit);
}
