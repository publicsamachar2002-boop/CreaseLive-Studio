import type {
  BallEvent,
  DismissalType,
  ExtraType,
  MatchState,
  Player,
} from '../types/cricket';

export function ballsToOvers(legalBalls: number): string {
  const safe = Math.max(0, Math.floor(legalBalls));
  const overs = Math.floor(safe / 6);
  const rem = safe % 6;
  return `${overs}.${rem}`;
}

export function calcCRR(runs: number, legalBalls: number): string {
  if (legalBalls <= 0) return '0.00';
  return ((runs / legalBalls) * 6).toFixed(2);
}

export function calcRRR(
  target: number | null,
  runs: number,
  legalBalls: number,
  totalOvers: number
): string {
  if (!target) return '0.00';
  const needed = target - runs;
  const remainingBalls = totalOvers * 6 - legalBalls;
  if (needed <= 0) return '0.00';
  if (remainingBalls <= 0) return '—';
  return ((needed / remainingBalls) * 6).toFixed(2);
}

export function calcSR(runs: number, balls: number): string {
  if (balls <= 0) return '0.00';
  return ((runs / balls) * 100).toFixed(2);
}

export function calcEcon(runsConceded: number, ballsBowled: number): string {
  if (ballsBowled <= 0) return '0.00';
  return ((runsConceded / ballsBowled) * 6).toFixed(2);
}

export function calcProjected(runs: number, legalBalls: number, totalOvers: number): number {
  if (legalBalls <= 0) return totalOvers * 8;
  return Math.round((runs / legalBalls) * (totalOvers * 6));
}

export function getShortName(fullName: string): string {
  const trimmed = fullName.trim();
  if (!trimmed) return 'PLAYER';
  const parts = trimmed.split(/\s+/);
  if (parts.length === 1) return parts[0].toUpperCase().slice(0, 12);
  return `${parts[0][0]} ${parts[parts.length - 1]}`.toUpperCase().slice(0, 14);
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'P';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatTotalExtras(extras: MatchState['extras']): number {
  return extras.wides + extras.noBalls + extras.byes + extras.legByes;
}

export function getMatchEquation(state: MatchState): string {
  const battingTeam = state.teams[state.battingTeamId];
  const remainingBalls = Math.max(0, state.totalOvers * 6 - state.legalBalls);

  if (state.winnerText) return state.winnerText;

  if (state.inningsNumber === 2 && state.targetScore) {
    const need = state.targetScore - state.runs;
    if (need <= 0) {
      const wLeft = Math.max(0, 10 - state.wickets);
      return `${battingTeam.shortCode} WON BY ${wLeft} WICKET${wLeft === 1 ? '' : 'S'}`;
    }
    if (remainingBalls <= 0 || state.wickets >= 10) {
      const bowlingTeam = state.teams[state.bowlingTeamId];
      if (need === 1) return 'MATCH TIED';
      return `${bowlingTeam.shortCode} WON BY ${need - 1} RUN${need - 1 === 1 ? '' : 'S'}`;
    }
    return `${battingTeam.shortCode} NEED ${need} RUN${need === 1 ? '' : 'S'} IN ${remainingBalls} BALL${remainingBalls === 1 ? '' : 'S'}`;
  }

  const projected = calcProjected(state.runs, state.legalBalls, state.totalOvers);
  return `1ST INNINGS · PROJECTED ${projected}`;
}

export function formatClockParts(now: Date): {
  month: string;
  day: string;
  time: string;
  ampm: string;
  weekday: string;
  year: string;
} {
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const weekdays = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
  const rawHours = now.getHours();
  const ampm = rawHours >= 12 ? 'PM' : 'AM';
  const h12 = rawHours % 12 || 12;
  const hh = String(h12).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');

  return {
    month: months[now.getMonth()],
    day: String(now.getDate()).padStart(2, '0'),
    time: `${hh}:${mm}:${ss}`,
    ampm,
    weekday: weekdays[now.getDay()],
    year: String(now.getFullYear()),
  };
}

export function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}

export interface ScoreDeliveryInput {
  runsBat: number;
  extraType: ExtraType;
  extraRuns?: number; // extra penalty runs (default 1 for wd/nb, or bye/lb count)
  isWicket?: boolean;
  dismissalType?: DismissalType;
  dismissedBatsmanId?: string;
  fielderName?: string;
  newBatsmanId?: string;
}

export function applyDelivery(prev: MatchState, input: ScoreDeliveryInput): MatchState {
  const next = deepClone(prev);
  const battingTeam = next.teams[next.battingTeamId];
  const bowlingTeam = next.teams[next.bowlingTeamId];

  const striker = battingTeam.players.find((p) => p.id === next.strikerId);
  const bowler = bowlingTeam.players.find((p) => p.id === next.bowlerId);
  if (!striker || !bowler) return prev;

  const extraType = input.extraType;
  const isLegal = extraType !== 'wide' && extraType !== 'noball';
  const isWicket = Boolean(input.isWicket);

  let runsTotal = input.runsBat;
  let extraPenalty = 0;

  if (extraType === 'wide') {
    extraPenalty = input.extraRuns ?? 1;
    runsTotal = extraPenalty + input.runsBat;
    next.extras.wides += runsTotal;
    bowler.wides += runsTotal;
    bowler.runsConceded += runsTotal;
  } else if (extraType === 'noball') {
    extraPenalty = 1;
    runsTotal = 1 + input.runsBat;
    next.extras.noBalls += 1;
    bowler.noBalls += 1;
    bowler.runsConceded += runsTotal;
    striker.runs += input.runsBat;
    striker.balls += 1;
    striker.batted = true;
    next.isFreeHit = true;
  } else if (extraType === 'bye') {
    const byeRuns = input.extraRuns ?? input.runsBat;
    runsTotal = byeRuns;
    next.extras.byes += byeRuns;
    striker.balls += 1;
    striker.batted = true;
    next.isFreeHit = false;
  } else if (extraType === 'legbye') {
    const lbRuns = input.extraRuns ?? input.runsBat;
    runsTotal = lbRuns;
    next.extras.legByes += lbRuns;
    striker.balls += 1;
    striker.batted = true;
    next.isFreeHit = false;
  } else {
    runsTotal = input.runsBat;
    striker.runs += input.runsBat;
    striker.balls += 1;
    striker.batted = true;
    bowler.runsConceded += input.runsBat;
    next.isFreeHit = false;
  }

  const isFour = extraType !== 'bye' && extraType !== 'legbye' && input.runsBat === 4;
  const isSix = extraType !== 'bye' && extraType !== 'legbye' && input.runsBat === 6;

  if (isFour) {
    striker.fours += 1;
    next.fours += 1;
  }
  if (isSix) {
    striker.sixes += 1;
    next.sixes += 1;
  }

  next.runs += runsTotal;
  next.partnershipRuns += runsTotal;
  if (isLegal) {
    next.legalBalls += 1;
    next.partnershipBalls += 1;
    bowler.ballsBowled += 1;
    bowler.bowled = true;
  }

  let ballLabel = String(runsTotal);
  if (isWicket) {
    ballLabel = 'W';
  } else if (extraType === 'wide') {
    ballLabel = input.runsBat > 0 ? `WD+${input.runsBat}` : 'WD';
  } else if (extraType === 'noball') {
    ballLabel = input.runsBat > 0 ? `NB+${input.runsBat}` : 'NB';
  } else if (extraType === 'bye') {
    ballLabel = `B${runsTotal}`;
  } else if (extraType === 'legbye') {
    ballLabel = `LB${runsTotal}`;
  } else if (runsTotal === 0) {
    ballLabel = '•';
  }

  const currentOverNumber = Math.floor((isLegal ? next.legalBalls - 1 : next.legalBalls) / 6) + 1;
  let wicketText: string | undefined;

  if (isWicket) {
    const outId = input.dismissedBatsmanId || next.strikerId;
    const outPlayer = battingTeam.players.find((p) => p.id === outId);
    const dtype = input.dismissalType || 'Caught';
    const fielder = input.fielderName?.trim();

    if (dtype === 'Bowled') wicketText = `b ${bowler.name.split(' ').slice(-1)[0]}`;
    else if (dtype === 'LBW') wicketText = `lbw b ${bowler.name.split(' ').slice(-1)[0]}`;
    else if (dtype === 'Stumped') wicketText = `st ${fielder || 'WK'} b ${bowler.name.split(' ').slice(-1)[0]}`;
    else if (dtype === 'Run Out') wicketText = `run out${fielder ? ` (${fielder})` : ''}`;
    else if (dtype === 'Hit Wicket') wicketText = `hit wkt b ${bowler.name.split(' ').slice(-1)[0]}`;
    else wicketText = `c ${fielder || 'Sub'} b ${bowler.name.split(' ').slice(-1)[0]}`;

    if (outPlayer) {
      outPlayer.isOut = true;
      outPlayer.batted = true;
      outPlayer.dismissalText = wicketText;
    }

    next.wickets = Math.min(10, next.wickets + 1);
    if (dtype !== 'Run Out') {
      bowler.wickets += 1;
    }

    next.fallOfWickets.push({
      wicketNumber: next.wickets,
      score: next.runs,
      over: ballsToOvers(next.legalBalls),
      batsmanName: outPlayer?.shortName || 'BATTER',
      runs: outPlayer?.runs ?? 0,
      balls: outPlayer?.balls ?? 0,
      dismissalText: wicketText,
    });

    next.partnershipRuns = 0;
    next.partnershipBalls = 0;

    if (input.newBatsmanId) {
      const incoming = battingTeam.players.find((p) => p.id === input.newBatsmanId);
      if (incoming) incoming.batted = true;
      if (outId === next.strikerId) {
        next.strikerId = input.newBatsmanId;
      } else {
        next.nonStrikerId = input.newBatsmanId;
      }
    }
  }

  const event: BallEvent = {
    id: `ball-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    overNumber: Math.max(1, currentOverNumber),
    ballLabel,
    runsTotal,
    runsBat: input.runsBat,
    extraType,
    isLegal,
    isWicket,
    isFour,
    isSix,
    batsmanId: striker.id,
    bowlerId: bowler.id,
    wicketText,
  };

  next.currentOverBalls.push(event);

  // Rotate strike on odd runs scored off bat / byes / legbyes
  const runningRuns =
    extraType === 'wide' ? input.runsBat : extraType === 'noball' ? input.runsBat : runsTotal;
  if (!isWicket && runningRuns % 2 === 1) {
    const tmp = next.strikerId;
    next.strikerId = next.nonStrikerId;
    next.nonStrikerId = tmp;
  }

  // Complete over on 6th legal ball
  const completedOver = isLegal && next.legalBalls > 0 && next.legalBalls % 6 === 0;
  if (completedOver) {
    const overRuns = next.currentOverBalls.reduce((sum, b) => sum + b.runsTotal, 0);
    const overWkts = next.currentOverBalls.filter((b) => b.isWicket).length;
    if (overRuns === 0) bowler.maidens += 1;
    next.oversHistory.push({
      overNumber: Math.floor(next.legalBalls / 6),
      balls: [...next.currentOverBalls],
      runs: overRuns,
      wickets: overWkts,
      bowlerId: bowler.id,
    });
    next.currentOverBalls = [];
    // Rotate strike at end of over
    const tmp = next.strikerId;
    next.strikerId = next.nonStrikerId;
    next.nonStrikerId = tmp;
  }

  // Trigger broadcast banner
  const flashId = (prev.banner.flashId || 0) + 1;
  if (isWicket) {
    next.banner = {
      text: 'WICKET!',
      subtext: wicketText,
      tone: 'wicket',
      showFlash: true,
      flashId,
    };
  } else if (isSix) {
    next.banner = {
      text: 'SIX!',
      subtext: `${striker.shortName} · MAXIMUM`,
      tone: 'six',
      showFlash: true,
      flashId,
    };
  } else if (isFour) {
    next.banner = {
      text: 'FOUR!',
      subtext: `${striker.shortName} · BOUNDARY`,
      tone: 'four',
      showFlash: true,
      flashId,
    };
  } else if (extraType === 'wide') {
    next.banner = { text: 'WIDE', subtext: `+${runsTotal}`, tone: 'extra', showFlash: false, flashId };
  } else if (extraType === 'noball') {
    next.banner = { text: 'NO BALL', subtext: 'FREE HIT', tone: 'extra', showFlash: true, flashId };
  } else if (extraType === 'legbye') {
    next.banner = { text: `LB ${runsTotal}`, tone: 'extra', showFlash: false, flashId };
  } else if (extraType === 'bye') {
    next.banner = { text: `BYE ${runsTotal}`, tone: 'extra', showFlash: false, flashId };
  } else if (completedOver) {
    next.banner = {
      text: 'OVER',
      subtext: `END OF OVER ${Math.floor(next.legalBalls / 6)}`,
      tone: 'default',
      showFlash: false,
      flashId,
    };
  } else {
    next.banner = {
      text: runsTotal === 0 ? 'DOT' : `${runsTotal} RUN${runsTotal > 1 ? 'S' : ''}`,
      tone: 'default',
      showFlash: false,
      flashId,
    };
  }

  return next;
}

export function startSecondInningsState(prev: MatchState): MatchState {
  const next = deepClone(prev);
  const firstBattingId = next.battingTeamId;
  const firstBowlingId = next.bowlingTeamId;

  next.firstInnings = {
    battingTeamId: firstBattingId,
    bowlingTeamId: firstBowlingId,
    runs: next.runs,
    wickets: next.wickets,
    balls: next.legalBalls,
    fours: next.fours,
    sixes: next.sixes,
    extras: { ...next.extras },
    oversHistory: [...next.oversHistory],
    fallOfWickets: [...next.fallOfWickets],
  };

  next.inningsNumber = 2;
  next.battingTeamId = firstBowlingId;
  next.bowlingTeamId = firstBattingId;
  next.targetScore = next.runs + 1;
  next.runs = 0;
  next.wickets = 0;
  next.legalBalls = 0;
  next.partnershipRuns = 0;
  next.partnershipBalls = 0;
  next.fours = 0;
  next.sixes = 0;
  next.extras = { wides: 0, noBalls: 0, byes: 0, legByes: 0 };
  next.currentOverBalls = [];
  next.oversHistory = [];
  next.fallOfWickets = [];
  next.isFreeHit = false;
  next.winnerText = undefined;
  next.matchStatus = 'LIVE';

  const newBat = next.teams[next.battingTeamId].players;
  const newBowl = next.teams[next.bowlingTeamId].players;
  if (newBat[0]) {
    newBat[0].batted = true;
    next.strikerId = newBat[0].id;
  }
  if (newBat[1]) {
    newBat[1].batted = true;
    next.nonStrikerId = newBat[1].id;
  }
  const preferredBowler = newBowl.find((p) => p.role === 'BOWL') || newBowl[newBowl.length - 1] || newBowl[0];
  if (preferredBowler) {
    preferredBowler.bowled = true;
    next.bowlerId = preferredBowler.id;
  }

  next.banner = {
    text: 'TARGET',
    subtext: `${next.targetScore} TO WIN`,
    tone: 'break',
    showFlash: true,
    flashId: (prev.banner.flashId || 0) + 1,
  };

  return next;
}

export async function compressImageToDataUrl(
  file: File,
  maxSize = 320,
  quality = 0.82
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;
        if (width > maxSize || height > maxSize) {
          if (width >= height) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          } else {
            width = Math.round((width * maxSize) / height);
            height = maxSize;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('Could not read image'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Could not load file'));
    reader.readAsDataURL(file);
  });
}

export function findPlayer(players: Player[], id: string): Player | undefined {
  return players.find((p) => p.id === id) || players[0];
}
