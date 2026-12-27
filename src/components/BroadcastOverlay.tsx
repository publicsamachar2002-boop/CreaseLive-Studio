import { useEffect, useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import type { BallEvent, FlagSpinStyle, MatchState, Player } from '../types/cricket';
import {
  ballsToOvers,
  calcCRR,
  calcEcon,
  calcRRR,
  calcSR,
  findPlayer,
  formatClockParts,
  formatTotalExtras,
  getMatchEquation,
} from '../utils/cricketMath';
import {
  calcWinProbability,
  getCurrentPhaseLabel,
  getProjectedScores,
} from '../utils/matchAnalytics';
import { findBackgroundPreset, getAutoColorThemeForBg } from '../data/backgrounds';
import { findBroadcastSet } from '../data/broadcastSets';
import { StadiumBackdrop } from './StadiumBackdrop';
import { PlayerAvatar } from './PlayerAvatar';
import { CameraPiP } from './CameraPiP';

interface BroadcastOverlayProps {
  state: MatchState;
  stream: MediaStream | null;
  cameraActive: boolean;
  micActive: boolean;
  cameraError: string | null;
  onStartCamera?: () => void;
  onToggleMic?: () => void;
  onFlipCamera?: () => void;
  onEditPlayerPhoto?: (teamId: 'teamA' | 'teamB', playerId: string) => void;
  onEditTeamLogo?: (teamId: 'teamA' | 'teamB') => void;
  commentarySubtitle?: string | null;
  interactiveControls?: boolean;
  className?: string;
}

function ballTileStyle(ball: BallEvent): string {
  if (ball.isWicket) return 'bg-emerald-600 text-white border-emerald-300';
  if (ball.isSix) return 'bg-amber-400 text-slate-950 border-amber-200';
  if (ball.isFour) return 'bg-blue-600 text-white border-blue-300';
  if (ball.extraType === 'wide' || ball.extraType === 'noball') {
    return 'bg-orange-500 text-white border-orange-200';
  }
  if (ball.runsTotal === 0) return 'bg-slate-200 text-slate-700 border-white';
  return 'bg-white text-slate-950 border-slate-300';
}

function bannerStyle(tone: MatchState['banner']['tone']): {
  bg: string;
  text: string;
  border: string;
} {
  switch (tone) {
    case 'four':
      return { bg: 'linear-gradient(135deg,#1d4ed8,#2563eb)', text: '#ffffff', border: '#93c5fd' };
    case 'six':
      return { bg: 'linear-gradient(135deg,#d97706,#facc15)', text: '#0f172a', border: '#fef08a' };
    case 'wicket':
      return { bg: 'linear-gradient(135deg,#991b1b,#dc2626)', text: '#ffffff', border: '#fca5a5' };
    case 'extra':
      return { bg: 'linear-gradient(135deg,#c2410c,#f97316)', text: '#ffffff', border: '#fed7aa' };
    case 'break':
      return { bg: 'linear-gradient(135deg,#0f172a,#334155)', text: '#facc15', border: '#facc15' };
    default:
      return { bg: 'linear-gradient(180deg,#ffffff,#f1f5f9)', text: '#b91c1c', border: '#cbd5e1' };
  }
}

function CricketBallIcon({ size = 34, spin = false }: { size?: number; spin?: boolean }) {
  return (
    <svg
      viewBox="0 0 36 36"
      width={size}
      height={size}
      className={`shrink-0 ${spin ? 'animate-ball-spin' : ''}`}
      aria-hidden="true"
    >
      <circle cx="18" cy="18" r="15" fill="#dc2626" stroke="#7f1d1d" strokeWidth="2" />
      <path d="M 10 6 Q 18 18 10 30" fill="none" stroke="#fef2f2" strokeWidth="2" strokeDasharray="3 2" />
      <path d="M 14 5 Q 22 18 14 31" fill="none" stroke="#fef2f2" strokeWidth="2" strokeDasharray="3 2" />
    </svg>
  );
}

function TeamEmblem({
  shortCode,
  logoUrl,
  primaryColor,
  secondaryColor,
  accentColor = '#facc15',
  sizeClass = 'w-[82px] h-[82px]',
  textClass = 'text-[26px]',
  spin = true,
  spinStyle = 'rotate',
  onClick,
  editTitle,
}: {
  shortCode: string;
  logoUrl?: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor?: string;
  sizeClass?: string;
  textClass?: string;
  spin?: boolean;
  spinStyle?: FlagSpinStyle;
  onClick?: () => void;
  editTitle?: string;
}) {
  const [failed, setFailed] = useState(false);

  // Reset image error whenever a new logoUrl is uploaded
  useEffect(() => {
    setFailed(false);
  }, [logoUrl]);

  const innerSpinClass = !spin
    ? ''
    : spinStyle === 'coin'
    ? 'animate-flag-coin'
    : spinStyle === 'rotate'
    ? 'animate-flag-rotate'
    : '';

  const disc =
    logoUrl && !failed ? (
      <img
        src={logoUrl}
        alt={shortCode}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover rounded-full ${innerSpinClass}`}
      />
    ) : (
      <div
        className={`w-full h-full rounded-full flex flex-col items-center justify-center ${innerSpinClass}`}
        style={{
          background: `radial-gradient(circle at 32% 28%, ${secondaryColor}, ${primaryColor} 78%)`,
        }}
      >
        <span className={`font-broadcast ${textClass} font-black leading-none text-white tracking-tight drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)]`}>
          {shortCode.slice(0, 3)}
        </span>
      </div>
    );

  const ringContent = (
    <div
      className={`${sizeClass} relative rounded-full shrink-0 p-[4px] flex items-center justify-center`}
      style={{
        boxShadow: `0 0 20px ${accentColor}88, 0 4px 16px rgba(0,0,0,0.72)`,
      }}
    >
      {/* Continuously orbiting neon conic-gradient ring */}
      <div className="absolute inset-0 rounded-full overflow-hidden">
        <div
          className={`w-full h-full ${spin ? 'animate-ring-spin' : ''}`}
          style={{
            background: `conic-gradient(from 0deg, ${accentColor}, #ffffff, ${secondaryColor}, ${primaryColor}, ${accentColor})`,
          }}
        />
      </div>
      {/* Inner circular flag medallion */}
      <div className="relative w-full h-full rounded-full overflow-hidden bg-slate-950 ring-2 ring-black/65 flex items-center justify-center">
        {disc}
      </div>
    </div>
  );

  if (!onClick) return ringContent;

  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative shrink-0 cursor-pointer focus:outline-none rounded-full"
      title={editTitle || 'Upload / Edit Team Flag or Logo'}
    >
      {ringContent}
      <span className="absolute inset-0 rounded-full bg-black/55 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
        <Camera className="w-3.5 h-3.5 text-amber-300" />
      </span>
    </button>
  );
}

export function BroadcastOverlay({
  state,
  stream,
  cameraActive,
  micActive,
  cameraError,
  onStartCamera,
  onToggleMic,
  onFlipCamera,
  onEditPlayerPhoto,
  onEditTeamLogo,
  commentarySubtitle,
  interactiveControls = false,
  className = '',
}: BroadcastOverlayProps) {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(1);
  const [now, setNow] = useState(() => new Date());
  const [visibleFlashId, setVisibleFlashId] = useState<number>(0);

  const aspectMode = state.graphics.aspectMode;
  const isVertical = aspectMode === '9:16';
  const isSquare = aspectMode === '1:1';
  const LOGICAL_W = isSquare ? 900 : isVertical ? 720 : 1280;
  const LOGICAL_H = isSquare ? 900 : isVertical ? 1280 : 720;

  useEffect(() => {
    const el = outerRef.current;
    if (!el) return;
    const update = () => {
      const w = el.clientWidth;
      if (w > 0) setScale(w / LOGICAL_W);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [LOGICAL_W]);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (state.banner.showFlash && state.banner.flashId > 0) {
      setVisibleFlashId(state.banner.flashId);
      const timer = setTimeout(() => {
        setVisibleFlashId((curr) => (curr === state.banner.flashId ? 0 : curr));
      }, 2600);
      return () => clearTimeout(timer);
    }
  }, [state.banner.flashId, state.banner.showFlash]);

  const battingTeam = state.teams[state.battingTeamId];
  const bowlingTeam = state.teams[state.bowlingTeamId];
  const striker = findPlayer(battingTeam.players, state.strikerId);
  const nonStriker = findPlayer(battingTeam.players, state.nonStrikerId);
  const bowler = findPlayer(bowlingTeam.players, state.bowlerId);

  const crr = calcCRR(state.runs, state.legalBalls);
  const rrr = calcRRR(state.targetScore, state.runs, state.legalBalls, state.totalOvers);
  const equation = getMatchEquation(state);
  const clock = formatClockParts(now);
  const lastOver = state.oversHistory[state.oversHistory.length - 1];
  const currentOverNum = Math.floor(state.legalBalls / 6) + 1;
  const currentOverRuns = state.currentOverBalls.reduce((s, b) => s + b.runsTotal, 0);
  const lastFow = state.fallOfWickets[state.fallOfWickets.length - 1];
  const activeBanner = bannerStyle(state.banner.tone);
  const isFlashActive = visibleFlashId > 0 && visibleFlashId === state.banner.flashId;
  const winProb = calcWinProbability(state);
  const phaseLabel = getCurrentPhaseLabel(state);
  const projectedCrr = getProjectedScores(state)[0]?.score ?? state.runs;
  const anim = state.graphics.animationsEnabled !== false;
  const pauseCls = anim ? '' : 'animations-paused';
  const flagSpinStyle: FlagSpinStyle = state.graphics.flagSpinStyle || 'rotate';
  const flagSize = state.graphics.flagSize || 'lg';
  const activeSet = findBroadcastSet(state.graphics.broadcastSetId);

  // Unique frame shape classes derived from active BroadcastSet (gives each of the 60 sets a distinct silhouette!)
  const scoreShapeCls = (() => {
    switch (activeSet?.scoreStyle) {
      case 'skew':
        return 'rounded-sm -skew-x-6 border-2';
      case 'capsule':
        return 'rounded-[28px] border-2';
      case 'bevel':
        return 'set-clip-bevel border-2';
      case 'neon':
        return 'rounded-xl border-[3px]';
      case 'double':
        return 'rounded-xl border-4 ring-1 ring-white/50';
      case 'minimal':
        return 'rounded-md border';
      case 'cyber':
        return 'set-clip-cyber border-2';
      case 'glass':
        return 'rounded-2xl border set-glass-panel';
      case 'stripe':
        return 'rounded-r-2xl rounded-l-sm border-l-[6px] border-y-2 border-r-2';
      default:
        return 'rounded-xl border-2';
    }
  })();

  const badgeShapeCls = (() => {
    switch (activeSet?.badgeStyle) {
      case 'circle':
        return 'rounded-full border-2';
      case 'pill':
        return 'rounded-full border-2';
      case 'hex':
        return 'set-clip-hex border-2';
      case 'shield':
        return 'set-clip-shield border-2';
      case 'skew':
        return 'rounded-md -skew-x-12 border-2';
      default:
        return 'rounded-xl border-2';
    }
  })();

  const barShapeCls = (() => {
    switch (activeSet?.barStyle) {
      case 'pill':
        return 'rounded-full border';
      case 'skew':
        return '-skew-x-6 rounded-sm border';
      case 'neon':
        return 'rounded-md border-2';
      case 'glass':
        return 'rounded-xl border set-glass-panel';
      case 'double':
        return 'rounded-md border-2 ring-1 ring-white/30';
      default:
        return 'rounded-md border';
    }
  })();

  const playerCardShapeCls = (() => {
    switch (activeSet?.cardStyle) {
      case 'angled':
        return 'rounded-md -skew-x-3 border-2';
      case 'glass':
        return 'rounded-2xl border set-glass-panel';
      case 'capsule':
        return 'rounded-[22px] border-2';
      case 'cyber':
        return 'set-clip-cyber border-2';
      case 'royal':
        return 'rounded-t-2xl rounded-b-md border-[3px] ring-1 ring-white/40';
      case 'minimal':
        return 'rounded-md border';
      case 'floating':
        return 'rounded-2xl border-2 -translate-y-1';
      case 'neon':
        return 'rounded-xl border-[3px]';
      case 'split':
        return 'rounded-r-xl rounded-l-none border-l-4 border-y-2 border-r-2';
      default:
        return 'rounded-xl border-2';
    }
  })();

  // Prominent big circular rotating flag sticker sizes per aspect mode
  const sqFlagSizeCls =
    flagSize === 'xl'
      ? 'w-[116px] h-[116px]'
      : flagSize === 'md'
      ? 'w-[86px] h-[86px]'
      : 'w-[102px] h-[102px]';
  const vFlagSizeCls =
    flagSize === 'xl'
      ? 'w-[104px] h-[104px]'
      : flagSize === 'md'
      ? 'w-[76px] h-[76px]'
      : 'w-[90px] h-[90px]';
  const lFlagSizeCls =
    flagSize === 'xl'
      ? 'w-[118px] h-[118px]'
      : flagSize === 'md'
      ? 'w-[90px] h-[90px]'
      : 'w-[106px] h-[106px]';

  // Resolve full cohesive broadcast color theme (either auto-matched to BG or user's custom colors)
  const bgPreset = findBackgroundPreset(state.graphics.bgPresetId);
  const ct = state.graphics.colorTheme;
  const palette = state.graphics.autoMatchBgColors
    ? getAutoColorThemeForBg(bgPreset)
    : ct;

  const batBgStyle = palette.useCustomBoxColors
    ? `linear-gradient(135deg, ${palette.batBoxBg} 0%, ${palette.eqBgEnd} 100%)`
    : `linear-gradient(135deg, ${battingTeam.primaryColor} 0%, ${battingTeam.secondaryColor} 100%)`;

  const bowlBgStyle = palette.useCustomBoxColors
    ? `linear-gradient(135deg, ${palette.bowlBoxBg} 0%, ${palette.barBgColor} 100%)`
    : `linear-gradient(135deg, ${bowlingTeam.secondaryColor} 0%, ${bowlingTeam.primaryColor} 100%)`;

  const batCardBgStyle = palette.useCustomBoxColors
    ? `linear-gradient(125deg, ${palette.batBoxBg} 0%, ${palette.eqBgStart} 58%, ${palette.barBgColor} 100%)`
    : `linear-gradient(125deg, ${battingTeam.primaryColor} 0%, ${battingTeam.secondaryColor} 58%, #0f172a 100%)`;

  const bowlCardBgStyle = palette.useCustomBoxColors
    ? `linear-gradient(125deg, ${palette.bowlBoxBg} 0%, ${palette.eqBgEnd} 58%, ${palette.barBgColor} 100%)`
    : `linear-gradient(125deg, ${bowlingTeam.primaryColor} 0%, ${bowlingTeam.secondaryColor} 58%, #0f172a 100%)`;

  const glowVars = {
    '--accent-glow': palette.borderColor,
    '--accent-glow-soft': `${palette.borderColor}88`,
  } as React.CSSProperties;

  const tickerItems = [
    state.meta.breakingHeadline ? `BREAKING: ${state.meta.breakingHeadline}` : null,
    `${phaseLabel} · ${state.meta.matchFormat}`,
    `WIN PROB: ${battingTeam.shortCode} ${winProb.batPct}% | ${bowlingTeam.shortCode} ${winProb.bowlPct}%`,
    `${state.inningsNumber === 2 ? '2ND INNING' : '1ST INNING'}`,
    `4s: ${state.fours}  |  6s: ${state.sixes}`,
    `EXTRAS: ${formatTotalExtras(state.extras)} (WD ${state.extras.wides}, NB ${state.extras.noBalls}, LB ${state.extras.legByes}, B ${state.extras.byes})`,
    `DRS LEFT: ${battingTeam.shortCode} ${state.meta.drsReviewsBat} | ${bowlingTeam.shortCode} ${state.meta.drsReviewsBowl}`,
    `PROJECTED: ${projectedCrr}`,
    lastFow ? `LAST WKT: ${lastFow.batsmanName} ${lastFow.runs}(${lastFow.balls}) ${lastFow.dismissalText}` : null,
    state.meta.weather ? `WEATHER: ${state.meta.weather}` : null,
    state.meta.umpire1 ? `UMPIRES: ${state.meta.umpire1} & ${state.meta.umpire2}` : null,
    state.isFreeHit ? 'FREE HIT ACTIVE' : null,
    state.graphics.tickerCustomMessage || null,
    state.tossText || null,
  ].filter(Boolean) as string[];

  const renderClickableAvatar = (
    player: Player | undefined,
    teamId: 'teamA' | 'teamB',
    primary: string,
    secondary: string,
    sizeClass: string
  ) => {
    const avatar = (
      <PlayerAvatar
        name={player?.name || 'PLAYER'}
        photoUrl={player?.photoUrl}
        primaryColor={primary}
        secondaryColor={secondary}
        showPhoto={state.graphics.showPlayerPhotos}
        sizeClass={sizeClass}
      />
    );

    if (!interactiveControls || !player || !onEditPlayerPhoto) {
      return avatar;
    }

    return (
      <button
        type="button"
        onClick={() => onEditPlayerPhoto(teamId, player.id)}
        className="group relative shrink-0 overflow-hidden cursor-pointer focus:outline-none"
        title={`Edit ${player.name}'s photo`}
      >
        {avatar}
        <span className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center gap-0.5 transition-opacity">
          <Camera className="w-6 h-6 text-amber-300" />
          <span className="font-broadcast text-[13px] font-bold text-white uppercase">EDIT</span>
        </span>
      </button>
    );
  };

  // =========================================================================
  // 1:1 SQUARE BROADCAST LAYOUT (900×900) — Default Sticky Stage
  // =========================================================================
  if (isSquare) {
    const sqPipSizes = {
      sm: 'w-[240px] h-[180px]',
      md: 'w-[295px] h-[220px]',
      lg: 'w-[350px] h-[260px]',
    };
    const fs = state.graphics.overlayFontScale || 'large';
    const sqText =
      fs === 'xlarge'
        ? {
            topH: 'h-[124px]',
            teamName: 'text-[27px]',
            score: 'text-[78px]',
            overs: 'text-[42px]',
            banner: 'text-[46px]',
            eqBarH: 'h-[48px]',
            eq: 'text-[29px]',
            ovBarH: 'h-[48px]',
            ovSub: 'text-[24px]',
            ovText: 'text-[24px]',
            ovBall: 'min-w-[34px] h-[34px] text-[24px]',
            tickerH: 'h-[40px]',
            ticker: 'text-[28px]',
            subtitle: 'text-[30px]',
            cardH: 'h-[178px]',
            roleTag: 'text-[19px]',
            playerName: 'text-[34px]',
            playerStat: 'text-[64px]',
            playerBalls: 'text-[32px]',
            footerH: 'h-[46px]',
            footerText: 'text-[25px]',
            topOffset: 'top-[276px] bottom-[234px]',
          }
        : fs === 'normal'
        ? {
            topH: 'h-[100px]',
            teamName: 'text-[20px]',
            score: 'text-[58px]',
            overs: 'text-[32px]',
            banner: 'text-[36px]',
            eqBarH: 'h-[38px]',
            eq: 'text-[21px]',
            ovBarH: 'h-[38px]',
            ovSub: 'text-[19px]',
            ovText: 'text-[18px]',
            ovBall: 'min-w-[26px] h-[26px] text-[18px]',
            tickerH: 'h-[32px]',
            ticker: 'text-[20px]',
            subtitle: 'text-[22px]',
            cardH: 'h-[154px]',
            roleTag: 'text-[14px]',
            playerName: 'text-[25px]',
            playerStat: 'text-[48px]',
            playerBalls: 'text-[24px]',
            footerH: 'h-[36px]',
            footerText: 'text-[18px]',
            topOffset: 'top-[224px] bottom-[198px]',
          }
        : {
            // 'large' default
            topH: 'h-[114px]',
            teamName: 'text-[25px]',
            score: 'text-[72px]',
            overs: 'text-[38px]',
            banner: 'text-[42px]',
            eqBarH: 'h-[44px]',
            eq: 'text-[26px]',
            ovBarH: 'h-[44px]',
            ovSub: 'text-[22px]',
            ovText: 'text-[21px]',
            ovBall: 'min-w-[31px] h-[31px] text-[22px]',
            tickerH: 'h-[38px]',
            ticker: 'text-[25px]',
            subtitle: 'text-[27px]',
            cardH: 'h-[170px]',
            roleTag: 'text-[17px]',
            playerName: 'text-[31px]',
            playerStat: 'text-[58px]',
            playerBalls: 'text-[30px]',
            footerH: 'h-[42px]',
            footerText: 'text-[23px]',
            topOffset: 'top-[258px] bottom-[220px]',
          };

    return (
      <div
        ref={outerRef}
        style={glowVars}
        className={`relative w-full aspect-square overflow-hidden bg-slate-950 select-none ${pauseCls} ${className}`}
      >
        <div
          className="absolute top-0 left-0 w-[900px] h-[900px] origin-top-left overflow-hidden"
          style={{ transform: `scale(${scale})` }}
        >
          <StadiumBackdrop
            theme={state.graphics.stadiumTheme}
            bgPresetId={state.graphics.bgPresetId}
            animationsEnabled={anim}
            customBgUrl={state.graphics.customBgUrl}
          />

          {/* TOP SCOREBOARD BAR (Screenshot-inspired symmetric hero layout with BIG circular rotating flags!) */}
          <div className="absolute top-0 inset-x-0 z-20 px-2 pt-2 space-y-1.5">
            <div className={`flex items-center gap-1.5 ${sqText.topH}`}>
              {/* Left Big Circular Rotating Team Flag Sticker */}
              <TeamEmblem
                shortCode={battingTeam.shortCode}
                logoUrl={battingTeam.logoUrl}
                primaryColor={battingTeam.primaryColor}
                secondaryColor={battingTeam.secondaryColor}
                accentColor={palette.borderColor}
                sizeClass={sqFlagSizeCls}
                textClass="text-[28px]"
                spin={anim}
                spinStyle={flagSpinStyle}
                onClick={
                  interactiveControls && onEditTeamLogo
                    ? () => onEditTeamLogo(state.battingTeamId)
                    : undefined
                }
                editTitle={`Upload / Edit ${battingTeam.name} flag or logo`}
              />

              {/* Batting Team Score Box */}
              <div
                className={`flex-1 h-full ${scoreShapeCls} shadow-xl overflow-hidden flex flex-col ${
                  anim ? 'animate-sheen-sweep animate-strike-glow' : ''
                }`}
                style={{
                  background: batBgStyle,
                  borderColor: palette.borderColor,
                }}
              >
                <div
                  className="h-[34px] px-2 flex items-center justify-center border-b border-white/25"
                  style={{ backgroundColor: `${palette.barBgColor}cc` }}
                >
                  <span
                    className={`font-broadcast ${sqText.teamName} font-black tracking-wide uppercase truncate`}
                    style={{ color: palette.scoreTextColor }}
                  >
                    {battingTeam.name}
                  </span>
                </div>
                <div className="flex-1 flex items-center justify-center gap-2 px-1 tabular-nums">
                  <span
                    key={`sq-score-${state.runs}-${state.wickets}`}
                    className={`font-broadcast ${sqText.score} font-black leading-none ${
                      anim ? 'animate-score-pop' : ''
                    }`}
                    style={{ color: palette.scoreTextColor }}
                  >
                    <span className={anim ? 'animate-score-breathe' : ''}>
                      {state.runs}/{state.wickets}
                    </span>
                  </span>
                  <span
                    key={`sq-ov-${state.legalBalls}`}
                    className={`font-broadcast ${sqText.overs} font-extrabold leading-none ${
                      anim ? 'animate-score-pop' : ''
                    }`}
                    style={{ color: palette.accentTextColor }}
                  >
                    {ballsToOvers(state.legalBalls)}
                  </span>
                </div>
              </div>

              {/* Center Event Badge (Shaped by BroadcastSet!) */}
              <div
                key={`sq-ban-${state.banner.flashId}-${state.banner.text}`}
                className={`w-[126px] h-[94%] ${badgeShapeCls} shadow-xl flex flex-col items-center justify-center px-1 shrink-0 ${
                  anim ? 'animate-sheen-sweep animate-badge-float animate-score-pop' : ''
                }`}
                style={{ background: activeBanner.bg, borderColor: activeBanner.border }}
              >
                <span
                  className={`font-broadcast ${sqText.banner} font-black leading-none uppercase text-center`}
                  style={{ color: activeBanner.text }}
                >
                  {(state.banner.text || 'BALL').slice(0, 7)}
                </span>
                <CricketBallIcon size={24} spin={anim} />
              </div>

              {/* Bowling / 1st Innings Score Box */}
              <div
                className={`flex-1 h-full ${scoreShapeCls} shadow-xl overflow-hidden flex flex-col ${
                  anim ? 'animate-sheen-sweep sheen-delay-2' : ''
                }`}
                style={{
                  background: bowlBgStyle,
                  borderColor: `${palette.borderColor}cc`,
                }}
              >
                <div
                  className="h-[34px] px-2 flex items-center justify-center border-b border-white/25"
                  style={{ backgroundColor: `${palette.barBgColor}cc` }}
                >
                  <span
                    className={`font-broadcast ${sqText.teamName} font-black tracking-wide uppercase truncate`}
                    style={{ color: palette.scoreTextColor }}
                  >
                    {bowlingTeam.name}
                  </span>
                </div>
                <div className="flex-1 flex items-center justify-center gap-1.5 px-1 tabular-nums">
                  {state.firstInnings ? (
                    <>
                      <span
                        className={`font-broadcast ${sqText.score} font-black leading-none drop-shadow`}
                        style={{ color: palette.scoreTextColor }}
                      >
                        {state.firstInnings.runs}-{state.firstInnings.wickets}
                      </span>
                      <span
                        className="font-broadcast text-[22px] font-bold"
                        style={{ color: palette.accentTextColor }}
                      >
                        ({ballsToOvers(state.firstInnings.balls)})
                      </span>
                    </>
                  ) : (
                    <div className="flex flex-col items-center leading-none">
                      <span
                        className="font-broadcast text-[18px] font-bold uppercase"
                        style={{ color: palette.accentTextColor }}
                      >
                        {state.targetScore ? 'TARGET' : 'BOWLING'}
                      </span>
                      <span
                        className="font-broadcast text-[44px] font-black"
                        style={{ color: palette.scoreTextColor }}
                      >
                        {state.targetScore ? state.targetScore : `${state.totalOvers} OV`}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Big Circular Rotating Team Flag Sticker */}
              <TeamEmblem
                shortCode={bowlingTeam.shortCode}
                logoUrl={bowlingTeam.logoUrl}
                primaryColor={bowlingTeam.primaryColor}
                secondaryColor={bowlingTeam.secondaryColor}
                accentColor={palette.borderColor}
                sizeClass={sqFlagSizeCls}
                textClass="text-[28px]"
                spin={anim}
                spinStyle={flagSpinStyle}
                onClick={
                  interactiveControls && onEditTeamLogo
                    ? () => onEditTeamLogo(state.bowlingTeamId)
                    : undefined
                }
                editTitle={`Upload / Edit ${bowlingTeam.name} flag or logo`}
              />
            </div>

            {/* Equation & Rate Bar */}
            <div
              className={`flex items-center justify-between ${sqText.eqBarH} ${barShapeCls} overflow-hidden shadow tabular-nums ${anim ? 'animate-sheen-sweep sheen-delay-1' : ''}`}
              style={{
                backgroundColor: `${palette.barBgColor}f0`,
                borderColor: `${palette.borderColor}88`,
              }}
            >
              <div
                className={`flex items-center px-3 gap-3 font-broadcast ${sqText.eq} font-extrabold`}
                style={{ color: palette.scoreTextColor }}
              >
                <span>
                  <span style={{ color: palette.accentTextColor }}>CRR</span> {crr}
                </span>
                {state.inningsNumber === 2 && state.targetScore ? (
                  <>
                    <span className="text-white/35">|</span>
                    <span>
                      <span style={{ color: palette.accentTextColor }}>RRR</span> {rrr}
                    </span>
                  </>
                ) : null}
                <span className="text-white/35">|</span>
                <span>
                  <span style={{ color: palette.accentTextColor }}>P&apos;SHIP</span> {state.partnershipRuns}({state.partnershipBalls})
                </span>
              </div>
              <div
                className={`h-full px-3.5 flex items-center ${
                  anim ? 'animate-gradient-flow' : ''
                }`}
                style={{
                  background: `linear-gradient(90deg, ${palette.eqBgStart}, ${palette.eqBgEnd}, ${palette.eqBgStart})`,
                }}
              >
                <span
                  className={`font-broadcast ${sqText.eq} font-extrabold tracking-wide uppercase whitespace-nowrap`}
                  style={{ color: palette.accentTextColor }}
                >
                  {equation}
                </span>
              </div>
            </div>

            {/* Subscribe + Current Over Strip */}
            {state.graphics.showOversStrip && (
              <div
                className={`${sqText.ovBarH} ${barShapeCls} px-2.5 flex items-center gap-2.5 overflow-hidden tabular-nums`}
                style={{
                  backgroundColor: `${palette.barBgColor}eb`,
                  borderColor: `${palette.borderColor}55`,
                }}
              >
                {state.graphics.showSubscribe && (
                  <div className={`shrink-0 bg-red-600 text-white font-broadcast font-black ${sqText.ovSub} tracking-wider px-3 py-0.5 rounded animate-sub-pulse shadow`}>
                    SUBSCRIBE
                  </div>
                )}
                <div className="flex items-center gap-1.5 overflow-hidden flex-1">
                  {lastOver && (
                    <div className="flex items-center gap-1 shrink-0 mr-2 opacity-90">
                      <span className={`font-broadcast ${sqText.ovText} font-bold text-slate-300`}>
                        {lastOver.overNumber}:
                      </span>
                      {lastOver.balls.slice(-6).map((b) => (
                        <span
                          key={b.id}
                          className={`${sqText.ovBall} px-0.5 rounded-[4px] border flex items-center justify-center font-broadcast font-black leading-none ${ballTileStyle(b)}`}
                        >
                          {b.ballLabel.slice(0, 2)}
                        </span>
                      ))}
                    </div>
                  )}
                  <span
                    className={`font-broadcast ${sqText.ovText} font-bold shrink-0`}
                    style={{ color: palette.accentTextColor }}
                  >
                    OV {currentOverNum}:
                  </span>
                  {state.currentOverBalls.length === 0 ? (
                    <span className={`font-broadcast ${sqText.ovText} text-slate-300`}>WAIT</span>
                  ) : (
                    state.currentOverBalls.map((b) => (
                      <span
                        key={b.id}
                        className={`${sqText.ovBall} px-1 rounded-[4px] border flex items-center justify-center font-broadcast font-black leading-none ${ballTileStyle(b)} ${
                          anim ? 'animate-tile-pop' : ''
                        } ${
                          anim && (b.isFour || b.isSix || b.isWicket) ? 'animate-boundary-pulse' : ''
                        }`}
                      >
                        {b.ballLabel}
                      </span>
                    ))
                  )}
                  <span
                    key={`sq-ovruns-${currentOverRuns}`}
                    className={`font-broadcast ${sqText.ovSub} font-black ml-auto shrink-0 ${
                      anim ? 'animate-score-pop' : ''
                    }`}
                    style={{ color: palette.accentTextColor }}
                  >
                    = {currentOverRuns}
                  </span>
                </div>
              </div>
            )}

            {/* Ticker */}
            {state.graphics.showTicker && (
              <div
                className={`${sqText.tickerH} ${barShapeCls} overflow-hidden flex items-center`}
                style={{
                  background: `linear-gradient(90deg, ${palette.barBgColor}, ${palette.tickerBgColor}, ${palette.barBgColor})`,
                  borderColor: `${palette.borderColor}66`,
                }}
              >
                <div
                  className={`animate-broadcast-marquee font-broadcast ${sqText.ticker} font-bold tracking-wider uppercase`}
                  style={{ color: palette.tickerTextColor }}
                >
                  {[...tickerItems, ...tickerItems].map((item, idx) => (
                    <span key={idx} className="inline-flex items-center gap-4 mr-8 whitespace-nowrap">
                      <span style={{ color: idx % 2 === 0 ? palette.accentTextColor : palette.tickerTextColor }}>
                        {item}
                      </span>
                      <span style={{ color: palette.borderColor }}>•</span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* CENTER ARENA: Clock & Comment (Left) + Camera PiP (Right) */}
          <div className={`absolute ${sqText.topOffset} inset-x-0 z-20 px-5 flex items-center justify-between gap-4`}>
            {/* Left stack: Clock + Channel + Pinned Comment */}
            <div className="flex flex-col items-start gap-3 max-w-[440px]">
              {state.graphics.showClock && (
                <div
                  className="flex items-stretch rounded-md overflow-hidden shadow-2xl border-2 border-white/75"
                  style={{ transform: 'skewX(-6deg)' }}
                >
                  <div className="bg-red-600 text-white px-3 py-1.5 flex flex-col items-center justify-center leading-none">
                    <span className="font-broadcast text-[16px] font-bold">{clock.month}</span>
                    <span className="font-broadcast text-[30px] font-black tabular-nums">{clock.day}</span>
                  </div>
                  <div className="bg-white text-slate-950 px-4 py-1.5 flex flex-col justify-center leading-tight">
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-mono text-[24px] font-bold tabular-nums">{clock.time}</span>
                      <span className="font-broadcast text-[16px] font-extrabold text-slate-700">{clock.ampm}</span>
                    </div>
                    <span className="font-broadcast text-[14px] font-extrabold tracking-wider text-slate-600">
                      {clock.weekday} {clock.year}
                    </span>
                  </div>
                </div>
              )}

              <div className="bg-black/75 border border-white/30 px-3 py-1 rounded-md font-broadcast text-[18px] font-bold tracking-wider text-white">
                {state.channelHandle}
              </div>

              {state.graphics.showPinnedComment && state.pinnedComment.visible && state.pinnedComment.message && (
                <div className="w-full max-w-[410px]">
                  <div
                    className={`rounded-xl overflow-hidden shadow-2xl border-2 ${
                      state.pinnedComment.isSuperChat
                        ? 'border-amber-300 bg-amber-500 text-slate-950'
                        : 'border-white/80 bg-white text-slate-950'
                    }`}
                  >
                    <div
                      className={`px-3 py-1 flex items-center justify-between gap-2 text-[15px] font-broadcast font-black tracking-wide uppercase ${
                        state.pinnedComment.isSuperChat
                          ? 'bg-amber-600 text-white'
                          : 'bg-slate-900 text-amber-300'
                      }`}
                    >
                      <span className="truncate">{state.pinnedComment.handle}</span>
                      {state.pinnedComment.isSuperChat && state.pinnedComment.amount && (
                        <span className="bg-white text-amber-700 px-1.5 rounded text-[13px] shrink-0">
                          {state.pinnedComment.amount}
                        </span>
                      )}
                    </div>
                    <div className="px-3 py-2 text-[18px] font-bold leading-snug">
                      {state.pinnedComment.message}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Right: Creator Camera PiP */}
            {state.graphics.showCamPiP && (
              <div className="shrink-0">
                <CameraPiP
                  stream={stream}
                  cameraActive={cameraActive}
                  micActive={micActive}
                  mirrored={state.graphics.pipMirrored}
                  borderColor={state.graphics.pipBorderColor}
                  label={state.graphics.pipLabel}
                  error={cameraError}
                  onStartCamera={onStartCamera}
                  onToggleMic={onToggleMic}
                  onFlipCamera={onFlipCamera}
                  sizeClass={sqPipSizes[state.graphics.pipSize]}
                  interactiveControls={interactiveControls}
                />
              </div>
            )}
          </div>

          {/* TRANSIENT EVENT FLASH */}
          {isFlashActive && (
            <div
              key={state.banner.flashId}
              className="pointer-events-none absolute inset-x-0 top-[340px] z-40 flex flex-col items-center justify-center animate-event-pop"
            >
              <div
                className="px-14 py-4 rounded-2xl border-4 shadow-[0_24px_60px_rgba(0,0,0,0.7)] flex flex-col items-center"
                style={{ background: activeBanner.bg, borderColor: activeBanner.border }}
              >
                <span
                  className="font-broadcast text-[98px] font-black leading-none uppercase drop-shadow"
                  style={{ color: activeBanner.text }}
                >
                  {state.banner.text}
                </span>
                {state.banner.subtext && (
                  <span
                    className="font-broadcast text-[26px] font-extrabold tracking-[0.12em] uppercase mt-1"
                    style={{ color: activeBanner.text }}
                  >
                    {state.banner.subtext}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Optional Scorecard Overlay for 1:1 */}
          {state.graphics.streamOverlayMode === 'scorecard' && (
            <div className="absolute inset-x-5 top-[242px] bottom-[210px] z-[35] rounded-xl bg-slate-950/95 border-2 border-amber-300 shadow-2xl overflow-hidden flex flex-col">
              <div
                className="px-4 py-2 flex items-center justify-between border-b border-white/20"
                style={{ background: `linear-gradient(90deg, ${battingTeam.primaryColor}, #0f172a)` }}
              >
                <span className="font-broadcast text-[26px] font-black text-white uppercase">
                  {battingTeam.name} SCORECARD
                </span>
                <span className="font-broadcast text-[26px] font-black text-amber-300 tabular-nums">
                  {state.runs}/{state.wickets} ({ballsToOvers(state.legalBalls)})
                </span>
              </div>
              <div className="flex-1 p-3 overflow-hidden">
                <table className="w-full font-broadcast tabular-nums text-[19px]">
                  <thead>
                    <tr className="text-amber-300 border-b border-white/20 text-left">
                      <th className="py-1">BATTER</th>
                      <th className="py-1 text-right">R</th>
                      <th className="py-1 text-right">B</th>
                      <th className="py-1 text-right">4s</th>
                      <th className="py-1 text-right">6s</th>
                      <th className="py-1 text-right">SR</th>
                    </tr>
                  </thead>
                  <tbody>
                    {battingTeam.players
                      .filter((p) => p.batted || p.id === state.strikerId || p.id === state.nonStrikerId)
                      .slice(0, 8)
                      .map((p) => {
                        const onCrease = p.id === state.strikerId || p.id === state.nonStrikerId;
                        return (
                          <tr key={p.id} className={`border-b border-white/10 ${onCrease ? 'bg-amber-400/15 text-white' : 'text-slate-200'}`}>
                            <td className="py-1.5 font-bold truncate max-w-[300px]">
                              {p.name}
                              {p.id === state.strikerId ? ' *' : ''}
                            </td>
                            <td className="py-1.5 text-right font-black">{p.runs}</td>
                            <td className="py-1.5 text-right text-slate-300">{p.balls}</td>
                            <td className="py-1.5 text-right">{p.fours}</td>
                            <td className="py-1.5 text-right">{p.sixes}</td>
                            <td className="py-1.5 text-right text-sky-300">{calcSR(p.runs, p.balls)}</td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Optional Summary Overlay for 1:1 */}
          {state.graphics.streamOverlayMode === 'summary' && (
            <div className="absolute inset-x-8 top-[275px] z-[35] rounded-2xl bg-slate-950/94 border-2 border-white/60 shadow-2xl overflow-hidden text-center">
              <div className="px-5 py-2.5 bg-gradient-to-r from-indigo-900 via-slate-900 to-indigo-900 border-b border-white/20">
                <div className="font-broadcast text-[19px] font-bold text-amber-300 uppercase">
                  {state.seriesName} · {state.meta.matchNumber}
                </div>
                <div className="font-broadcast text-[34px] font-black text-white uppercase leading-tight">
                  {battingTeam.shortCode} vs {bowlingTeam.shortCode}
                </div>
              </div>
              <div className="p-5 space-y-2.5 tabular-nums">
                <div className="font-broadcast text-[62px] font-black text-white leading-none">
                  {state.runs}/{state.wickets}{' '}
                  <span className="text-[30px] text-amber-300">({ballsToOvers(state.legalBalls)})</span>
                </div>
                <div className="font-broadcast text-[26px] font-black text-amber-300">{equation}</div>
                <div className="flex items-center justify-center gap-4 text-[18px] font-broadcast font-bold text-slate-200">
                  <span>{phaseLabel}</span>
                  <span>·</span>
                  <span>DRS {battingTeam.shortCode}:{state.meta.drsReviewsBat} / {bowlingTeam.shortCode}:{state.meta.drsReviewsBowl}</span>
                  <span>·</span>
                  <span>PROJ {projectedCrr}</span>
                </div>
                <div className="font-broadcast text-[18px] text-slate-400">
                  {state.venue} · {state.meta.weather}
                </div>
                {state.meta.umpire1 && (
                  <div className="font-broadcast text-[16px] text-sky-300">
                    Umpires: {state.meta.umpire1}, {state.meta.umpire2} · Ref: {state.meta.matchReferee}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Optional Equation / Win Prob Overlay for 1:1 */}
          {state.graphics.streamOverlayMode === 'equation' && (
            <div className="absolute inset-x-10 top-[300px] z-[35] rounded-2xl bg-slate-950/95 border-2 border-amber-300/80 shadow-2xl overflow-hidden text-center">
              <div className="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950 font-broadcast text-[24px] font-black uppercase tracking-wider">
                LIVE WIN PREDICTOR &amp; EQUATION
              </div>
              <div className="p-5 space-y-3 tabular-nums">
                <div className="font-broadcast text-[32px] font-black text-white leading-tight">
                  {equation}
                </div>
                <div className="space-y-1.5 px-2">
                  <div className="flex justify-between font-broadcast text-[24px] font-black">
                    <span className="text-amber-300">{battingTeam.shortCode} {winProb.batPct}%</span>
                    <span className="text-sky-300">{bowlingTeam.shortCode} {winProb.bowlPct}%</span>
                  </div>
                  <div className="w-full h-5 rounded-full overflow-hidden bg-slate-800 flex border border-white/25">
                    <div style={{ width: `${winProb.batPct}%`, background: battingTeam.primaryColor }} className="h-full" />
                    <div style={{ width: `${winProb.bowlPct}%`, background: bowlingTeam.primaryColor }} className="h-full" />
                  </div>
                </div>
                <div className="font-broadcast text-[20px] font-bold text-slate-300">
                  CRR {crr} {state.targetScore ? `· RRR ${rrr}` : ''} · P&apos;SHIP {state.partnershipRuns}({state.partnershipBalls}) · PROJ {projectedCrr}
                </div>
              </div>
            </div>
          )}

          {/* Live Commentary Subtitle (1:1) */}
          {commentarySubtitle && (
            <div className="pointer-events-none absolute inset-x-4 bottom-[238px] z-30 flex justify-center">
              <div className="px-4 py-2 rounded-lg bg-slate-950/92 border-2 border-amber-300/80 shadow-xl text-center max-w-[840px]">
                <span className={`font-broadcast ${sqText.subtitle} font-bold tracking-wide text-amber-200 leading-snug`}>
                  {commentarySubtitle}
                </span>
              </div>
            </div>
          )}

          {/* BOTTOM TRIO PLAYER CARDS (Non-Striker | Striker | Bowler) */}
          <div className="absolute bottom-0 inset-x-0 z-20 px-2.5 pb-2.5 grid grid-cols-3 gap-2 items-end">
            {[
              { player: nonStriker, isStriker: false },
              { player: striker, isStriker: true },
            ].map(({ player, isStriker }) => (
              <div
                key={isStriker ? 'sq-striker' : 'sq-nonstriker'}
                className={`${playerCardShapeCls} overflow-hidden bg-slate-950/92 shadow-2xl ${
                  isStriker ? 'animate-strike-glow' : ''
                }`}
                style={{ borderColor: isStriker ? palette.borderColor : `${palette.borderColor}70` }}
              >
                <div
                  className={`flex items-end ${sqText.cardH} px-2 pt-1 overflow-hidden ${
                    anim ? (isStriker ? 'animate-sheen-sweep sheen-delay-1' : 'animate-sheen-sweep sheen-delay-2') : ''
                  }`}
                  style={{ background: batCardBgStyle }}
                >
                  {renderClickableAvatar(
                    player,
                    state.battingTeamId,
                    battingTeam.primaryColor,
                    battingTeam.secondaryColor,
                    'w-[100px] h-[142px] -mb-1 rounded-t-lg border-t border-x border-white/35 bg-slate-900/40'
                  )}
                  <div className="flex-1 pl-2 pb-2 flex flex-col items-end justify-end min-w-0">
                    <span
                      className={`font-broadcast px-2 py-[2px] ${sqText.roleTag} font-black tracking-wider uppercase rounded ${
                        isStriker ? 'bg-red-600 text-white border animate-badge-float' : 'bg-red-700 text-white'
                      }`}
                      style={isStriker ? { borderColor: palette.accentTextColor } : undefined}
                    >
                      {isStriker ? 'ON-STRIKE' : 'BATTER'}
                    </span>
                    <div
                      className={`font-broadcast ${sqText.playerName} font-black uppercase leading-tight truncate max-w-full mt-1`}
                      style={{ color: palette.scoreTextColor }}
                    >
                      {player?.shortName || 'BATTER'}
                    </div>
                    <div className="flex items-baseline gap-1 tabular-nums leading-none mt-0.5">
                      <span
                        key={`${player?.id}-r-${player?.runs ?? 0}`}
                        className={`font-broadcast ${sqText.playerStat} font-black ${
                          anim ? 'animate-score-pop' : ''
                        }`}
                        style={{ color: palette.scoreTextColor }}
                      >
                        {player?.runs ?? 0}
                      </span>
                      <span
                        className={`font-broadcast ${sqText.playerBalls} font-bold`}
                        style={{ color: palette.accentTextColor }}
                      >
                        ({player?.balls ?? 0})
                      </span>
                    </div>
                  </div>
                </div>
                <div
                  className={`${sqText.footerH} border-t border-white/25 px-2.5 flex items-center justify-between font-broadcast ${sqText.footerText} font-bold tabular-nums`}
                  style={{ backgroundColor: palette.cardFooterBg, color: palette.scoreTextColor }}
                >
                  <span>
                    <span style={{ color: palette.accentTextColor }}>4s:</span> {player?.fours ?? 0}
                  </span>
                  <span>
                    <span style={{ color: palette.accentTextColor }}>6s:</span> {player?.sixes ?? 0}
                  </span>
                  <span>
                    <span style={{ color: palette.borderColor }}>SR:</span> {calcSR(player?.runs ?? 0, player?.balls ?? 0)}
                  </span>
                </div>
              </div>
            ))}

            {/* Bowler Card */}
            <div
              className={`${playerCardShapeCls} overflow-hidden bg-slate-950/92 shadow-2xl`}
              style={{ borderColor: `${palette.borderColor}88` }}
            >
              <div
                className={`flex items-end ${sqText.cardH} px-2 pt-1 overflow-hidden ${
                  anim ? 'animate-sheen-sweep sheen-delay-3' : ''
                }`}
                style={{ background: bowlCardBgStyle }}
              >
                {renderClickableAvatar(
                  bowler,
                  state.bowlingTeamId,
                  bowlingTeam.primaryColor,
                  bowlingTeam.secondaryColor,
                  'w-[100px] h-[142px] -mb-1 rounded-t-lg border-t border-x border-white/35 bg-slate-900/40'
                )}
                <div className="flex-1 pl-2 pb-2 flex flex-col items-end justify-end min-w-0">
                  <span className={`font-broadcast px-2 py-[2px] ${sqText.roleTag} font-black tracking-wider uppercase rounded bg-red-600 text-white border border-white/40`}>
                    BOWLER
                  </span>
                  <div
                    className={`font-broadcast ${sqText.playerName} font-black uppercase leading-tight truncate max-w-full mt-1`}
                    style={{ color: palette.scoreTextColor }}
                  >
                    {bowler?.shortName || 'BOWLER'}
                  </div>
                  <div className="flex items-baseline gap-1 tabular-nums leading-none mt-0.5">
                    <span
                      key={`bw-${bowler?.wickets ?? 0}-${bowler?.runsConceded ?? 0}`}
                      className={`font-broadcast ${sqText.playerStat} font-black ${
                        anim ? 'animate-score-pop' : ''
                      }`}
                      style={{ color: palette.scoreTextColor }}
                    >
                      {bowler?.wickets ?? 0}-{bowler?.runsConceded ?? 0}
                    </span>
                    <span
                      className={`font-broadcast ${sqText.playerBalls} font-bold`}
                      style={{ color: palette.accentTextColor }}
                    >
                      ({ballsToOvers(bowler?.ballsBowled ?? 0)})
                    </span>
                  </div>
                </div>
              </div>
              <div
                className={`${sqText.footerH} border-t border-white/25 px-2.5 flex items-center justify-between font-broadcast ${sqText.footerText} font-bold tabular-nums`}
                style={{ backgroundColor: palette.cardFooterBg, color: palette.scoreTextColor }}
              >
                <span>
                  <span style={{ color: palette.accentTextColor }}>EC:</span>{' '}
                  {calcEcon(bowler?.runsConceded ?? 0, bowler?.ballsBowled ?? 0)}
                </span>
                <span className="opacity-90">
                  WD:{bowler?.wides ?? 0} NB:{bowler?.noBalls ?? 0}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 9:16 VERTICAL (TikTok / YouTube Shorts / Reels) BROADCAST LAYOUT (720×1280)
  // =========================================================================
  if (isVertical) {
    const vertPipSizes = {
      sm: 'w-[280px] h-[220px]',
      md: 'w-[350px] h-[270px]',
      lg: 'w-[440px] h-[340px]',
    };

    return (
      <div
        ref={outerRef}
        style={glowVars}
        className={`relative w-full aspect-[9/16] overflow-hidden bg-slate-950 select-none ${pauseCls} ${className}`}
      >
        <div
          className="absolute top-0 left-0 w-[720px] h-[1280px] origin-top-left overflow-hidden"
          style={{ transform: `scale(${scale})` }}
        >
          {/* Stadium Background */}
          <StadiumBackdrop
            theme={state.graphics.stadiumTheme}
            bgPresetId={state.graphics.bgPresetId}
            animationsEnabled={anim}
            customBgUrl={state.graphics.customBgUrl}
          />

          {/* TOP VERTICAL HEADER (With BIG flanking circular rotating flags!) */}
          <div className="absolute top-0 inset-x-0 z-20 px-2.5 pt-3 space-y-2">
            {/* Teams Score Duo + Big Circular Rotating Flags */}
            <div className="flex items-center gap-2">
              <TeamEmblem
                shortCode={battingTeam.shortCode}
                logoUrl={battingTeam.logoUrl}
                primaryColor={battingTeam.primaryColor}
                secondaryColor={battingTeam.secondaryColor}
                accentColor={palette.borderColor}
                sizeClass={vFlagSizeCls}
                textClass="text-[24px]"
                spin={anim}
                spinStyle={flagSpinStyle}
                onClick={
                  interactiveControls && onEditTeamLogo
                    ? () => onEditTeamLogo(state.battingTeamId)
                    : undefined
                }
                editTitle={`Upload / Edit ${battingTeam.name} flag or logo`}
              />

              {/* Batting Team Card */}
              <div
                className={`flex-1 ${scoreShapeCls} shadow-2xl overflow-hidden flex flex-col ${
                  anim ? 'animate-sheen-sweep animate-strike-glow' : ''
                }`}
                style={{
                  background: batBgStyle,
                  borderColor: palette.borderColor,
                }}
              >
                <div
                  className="h-[32px] px-2 flex items-center justify-center border-b border-white/25"
                  style={{ backgroundColor: `${palette.barBgColor}cc` }}
                >
                  <span
                    className="font-broadcast text-[19px] font-black tracking-wider uppercase truncate"
                    style={{ color: palette.scoreTextColor }}
                  >
                    {battingTeam.name}
                  </span>
                </div>
                <div className="py-2 px-1.5 flex items-baseline justify-center gap-1.5 tabular-nums">
                  <span
                    key={`v-score-${state.runs}-${state.wickets}`}
                    className={`font-broadcast text-[56px] font-black leading-none drop-shadow-[0_3px_4px_rgba(0,0,0,0.45)] ${
                      anim ? 'animate-score-pop' : ''
                    }`}
                    style={{ color: palette.scoreTextColor }}
                  >
                    <span className={anim ? 'animate-score-breathe' : ''}>
                      {state.runs}/{state.wickets}
                    </span>
                  </span>
                  <span
                    key={`v-ov-${state.legalBalls}`}
                    className={`font-broadcast text-[28px] font-extrabold leading-none ${
                      anim ? 'animate-score-pop' : ''
                    }`}
                    style={{ color: palette.accentTextColor }}
                  >
                    {ballsToOvers(state.legalBalls)}
                  </span>
                </div>
              </div>

              {/* Bowling / 1st Innings Score Card */}
              <div
                className={`flex-1 ${scoreShapeCls} shadow-2xl overflow-hidden flex flex-col ${
                  anim ? 'animate-sheen-sweep sheen-delay-2' : ''
                }`}
                style={{
                  background: bowlBgStyle,
                  borderColor: `${palette.borderColor}cc`,
                }}
              >
                <div
                  className="h-[32px] px-2 flex items-center justify-center border-b border-white/25"
                  style={{ backgroundColor: `${palette.barBgColor}cc` }}
                >
                  <span
                    className="font-broadcast text-[19px] font-black tracking-wider uppercase truncate"
                    style={{ color: palette.scoreTextColor }}
                  >
                    {bowlingTeam.name}
                  </span>
                </div>
                <div className="py-2 px-1.5 flex items-baseline justify-center gap-1.5 tabular-nums">
                  {state.firstInnings ? (
                    <>
                      <span
                        className="font-broadcast text-[52px] font-black leading-none drop-shadow"
                        style={{ color: palette.scoreTextColor }}
                      >
                        {state.firstInnings.runs}-{state.firstInnings.wickets}
                      </span>
                      <span
                        className="font-broadcast text-[20px] font-bold"
                        style={{ color: palette.accentTextColor }}
                      >
                        ({ballsToOvers(state.firstInnings.balls)})
                      </span>
                    </>
                  ) : (
                    <div className="flex flex-col items-center leading-none">
                      <span
                        className="font-broadcast text-[16px] font-bold uppercase"
                        style={{ color: palette.accentTextColor }}
                      >
                        {state.targetScore ? 'TARGET' : 'OVERS'}
                      </span>
                      <span
                        className="font-broadcast text-[42px] font-black"
                        style={{ color: palette.scoreTextColor }}
                      >
                        {state.targetScore ? state.targetScore : `${state.totalOvers}`}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <TeamEmblem
                shortCode={bowlingTeam.shortCode}
                logoUrl={bowlingTeam.logoUrl}
                primaryColor={bowlingTeam.primaryColor}
                secondaryColor={bowlingTeam.secondaryColor}
                accentColor={palette.borderColor}
                sizeClass={vFlagSizeCls}
                textClass="text-[24px]"
                spin={anim}
                spinStyle={flagSpinStyle}
                onClick={
                  interactiveControls && onEditTeamLogo
                    ? () => onEditTeamLogo(state.bowlingTeamId)
                    : undefined
                }
                editTitle={`Upload / Edit ${bowlingTeam.name} flag or logo`}
              />
            </div>

            {/* Full-Width Live Event Banner */}
            <div
              key={`v-ban-${state.banner.flashId}-${state.banner.text}`}
              className={`h-[62px] ${badgeShapeCls} shadow-xl flex items-center justify-center gap-3 px-4 ${
                anim ? 'animate-sheen-sweep animate-badge-float animate-score-pop' : ''
              }`}
              style={{ background: activeBanner.bg, borderColor: activeBanner.border }}
            >
              <span
                className="font-broadcast text-[50px] font-black leading-none uppercase tracking-tight"
                style={{ color: activeBanner.text }}
              >
                {state.banner.text || 'BALL'}
              </span>
              <CricketBallIcon size={32} spin={anim} />
              {state.isFreeHit && (
                <span className="font-broadcast text-[18px] font-black tracking-wider bg-slate-950 text-amber-300 px-2.5 py-0.5 rounded uppercase">
                  FREE HIT
                </span>
              )}
            </div>

            {/* Equation & Rate Strip */}
            <div
              className={`${barShapeCls} overflow-hidden shadow-lg`}
              style={{ borderColor: `${palette.borderColor}88` }}
            >
              <div
                className={`py-1.5 px-3 text-center ${
                  anim ? 'animate-gradient-flow' : ''
                }`}
                style={{
                  background: `linear-gradient(90deg, ${palette.eqBgStart}, ${palette.eqBgEnd}, ${palette.eqBgStart})`,
                }}
              >
                <span
                  className="font-broadcast text-[28px] font-black tracking-wider uppercase"
                  style={{ color: palette.accentTextColor }}
                >
                  {equation}
                </span>
              </div>
              <div
                className="py-1 px-4 flex items-center justify-center gap-5 font-broadcast text-[23px] font-extrabold tabular-nums"
                style={{ backgroundColor: `${palette.barBgColor}f0`, color: palette.scoreTextColor }}
              >
                <span>
                  <span style={{ color: palette.accentTextColor }}>CRR</span> {crr}
                </span>
                {state.inningsNumber === 2 && state.targetScore ? (
                  <>
                    <span className="text-white/35">|</span>
                    <span>
                      <span style={{ color: palette.accentTextColor }}>RRR</span> {rrr}
                    </span>
                  </>
                ) : null}
                <span className="text-white/35">|</span>
                <span>
                  <span style={{ color: palette.accentTextColor }}>P&apos;SHIP</span> {state.partnershipRuns}({state.partnershipBalls})
                </span>
              </div>
            </div>

            {/* Subscribe + Recent Overs Strip */}
            {state.graphics.showOversStrip && (
              <div
                className={`${barShapeCls} px-2.5 py-1.5 flex items-center gap-2.5 overflow-hidden tabular-nums`}
                style={{
                  backgroundColor: `${palette.barBgColor}eb`,
                  borderColor: `${palette.borderColor}55`,
                }}
              >
                {state.graphics.showSubscribe && (
                  <div className="shrink-0 bg-red-600 text-white font-broadcast font-black text-[20px] tracking-wider px-3 py-0.5 rounded animate-sub-pulse shadow">
                    SUBSCRIBE
                  </div>
                )}
                <div className="flex items-center gap-1.5 overflow-hidden flex-1">
                  <span
                    className="font-broadcast text-[18px] font-bold shrink-0"
                    style={{ color: palette.accentTextColor }}
                  >
                    OV {currentOverNum}:
                  </span>
                  {state.currentOverBalls.length === 0 ? (
                    <span className="font-broadcast text-[18px] text-slate-400">WAITING</span>
                  ) : (
                    state.currentOverBalls.map((b) => (
                      <span
                        key={b.id}
                        className={`min-w-[30px] px-1 h-[30px] rounded-[5px] border flex items-center justify-center font-broadcast text-[20px] font-black leading-none ${ballTileStyle(b)} ${
                          anim ? 'animate-tile-pop' : ''
                        } ${
                          anim && (b.isFour || b.isSix || b.isWicket) ? 'animate-boundary-pulse' : ''
                        }`}
                      >
                        {b.ballLabel}
                      </span>
                    ))
                  )}
                  <span
                    className="font-broadcast text-[20px] font-black ml-auto shrink-0"
                    style={{ color: palette.accentTextColor }}
                  >
                    = {currentOverRuns}
                  </span>
                </div>
              </div>
            )}

            {/* Ticker Strip */}
            {state.graphics.showTicker && (
              <div
                className={`h-[32px] ${barShapeCls} overflow-hidden flex items-center`}
                style={{
                  background: `linear-gradient(90deg, ${palette.barBgColor}, ${palette.tickerBgColor}, ${palette.barBgColor})`,
                  borderColor: `${palette.borderColor}66`,
                }}
              >
                <div
                  className="animate-broadcast-marquee font-broadcast text-[20px] font-bold tracking-wider uppercase"
                  style={{ color: palette.tickerTextColor }}
                >
                  {[...tickerItems, ...tickerItems].map((item, idx) => (
                    <span key={idx} className="inline-flex items-center gap-4 mr-8 whitespace-nowrap">
                      <span style={{ color: idx % 2 === 0 ? palette.accentTextColor : palette.tickerTextColor }}>
                        {item}
                      </span>
                      <span style={{ color: palette.borderColor }}>•</span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* CENTER VERTICAL ARENA: Clock + Pinned Comment + Large Camera PiP */}
          <div className="absolute top-[392px] bottom-[370px] inset-x-0 z-20 px-4 flex flex-col items-center justify-center gap-4">
            {/* Clock + Channel row */}
            {state.graphics.showClock && (
              <div className="flex items-center gap-3">
                <div
                  className="flex items-stretch rounded-md overflow-hidden shadow-2xl border-2 border-white/75"
                  style={{ transform: 'skewX(-6deg)' }}
                >
                  <div className="bg-red-600 text-white px-3 py-1 flex flex-col items-center justify-center leading-none">
                    <span className="font-broadcast text-[16px] font-bold">{clock.month}</span>
                    <span className="font-broadcast text-[28px] font-black tabular-nums">{clock.day}</span>
                  </div>
                  <div className="bg-white text-slate-950 px-4 py-1 flex flex-col justify-center leading-tight">
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-mono text-[24px] font-bold tabular-nums">{clock.time}</span>
                      <span className="font-broadcast text-[16px] font-extrabold text-slate-700">{clock.ampm}</span>
                    </div>
                    <span className="font-broadcast text-[14px] font-extrabold tracking-wider text-slate-600">
                      {clock.weekday} {clock.year}
                    </span>
                  </div>
                </div>
                <div className="bg-black/75 border border-white/30 px-3 py-1.5 rounded-md font-broadcast text-[19px] font-bold tracking-wider text-white">
                  {state.channelHandle}
                </div>
              </div>
            )}

            {/* Camera PiP (prominent center box for vertical screen share!) */}
            {state.graphics.showCamPiP && (
              <CameraPiP
                stream={stream}
                cameraActive={cameraActive}
                micActive={micActive}
                mirrored={state.graphics.pipMirrored}
                borderColor={state.graphics.pipBorderColor}
                label={state.graphics.pipLabel}
                error={cameraError}
                onStartCamera={onStartCamera}
                onToggleMic={onToggleMic}
                onFlipCamera={onFlipCamera}
                sizeClass={vertPipSizes[state.graphics.pipSize]}
                interactiveControls={interactiveControls}
              />
            )}

            {/* Pinned Comment Bubble */}
            {state.graphics.showPinnedComment && state.pinnedComment.visible && state.pinnedComment.message && (
              <div className="w-full max-w-[560px]">
                <div
                  className={`rounded-xl overflow-hidden shadow-2xl border-2 ${
                    state.pinnedComment.isSuperChat
                      ? 'border-amber-300 bg-amber-500 text-slate-950'
                      : 'border-white/80 bg-white text-slate-950'
                  }`}
                >
                  <div
                    className={`px-3.5 py-1 flex items-center justify-between gap-2 text-[17px] font-broadcast font-black tracking-wide uppercase ${
                      state.pinnedComment.isSuperChat
                        ? 'bg-amber-600 text-white'
                        : 'bg-slate-900 text-amber-300'
                    }`}
                  >
                    <span className="truncate">{state.pinnedComment.handle}</span>
                    {state.pinnedComment.isSuperChat && state.pinnedComment.amount && (
                      <span className="bg-white text-amber-700 px-2 rounded text-[15px] shrink-0">
                        {state.pinnedComment.amount}
                      </span>
                    )}
                  </div>
                  <div className="px-3.5 py-2 text-[20px] font-bold leading-snug text-center">
                    {state.pinnedComment.message}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* TRANSIENT EVENT FLASH */}
          {isFlashActive && (
            <div
              key={state.banner.flashId}
              className="pointer-events-none absolute inset-x-0 top-[470px] z-40 flex flex-col items-center justify-center animate-event-pop"
            >
              <div
                className="px-14 py-5 rounded-2xl border-4 shadow-[0_24px_60px_rgba(0,0,0,0.7)] flex flex-col items-center"
                style={{ background: activeBanner.bg, borderColor: activeBanner.border }}
              >
                <span
                  className="font-broadcast text-[104px] font-black leading-none uppercase drop-shadow"
                  style={{ color: activeBanner.text }}
                >
                  {state.banner.text}
                </span>
                {state.banner.subtext && (
                  <span
                    className="font-broadcast text-[28px] font-extrabold tracking-[0.12em] uppercase mt-1"
                    style={{ color: activeBanner.text }}
                  >
                    {state.banner.subtext}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* OPTIONAL VERTICAL SCORECARD OVERLAY */}
          {state.graphics.streamOverlayMode === 'scorecard' && (
            <div className="absolute inset-x-4 top-[392px] bottom-[370px] z-[35] rounded-xl bg-slate-950/95 border-2 border-amber-300 shadow-2xl overflow-hidden flex flex-col">
              <div
                className="px-4 py-2 flex items-center justify-between border-b border-white/20"
                style={{ background: `linear-gradient(90deg, ${battingTeam.primaryColor}, #0f172a)` }}
              >
                <span className="font-broadcast text-[26px] font-black text-white uppercase">
                  {battingTeam.shortCode} SCORECARD
                </span>
                <span className="font-broadcast text-[26px] font-black text-amber-300 tabular-nums">
                  {state.runs}/{state.wickets} ({ballsToOvers(state.legalBalls)})
                </span>
              </div>
              <div className="flex-1 p-3 overflow-hidden">
                <table className="w-full font-broadcast tabular-nums text-[19px]">
                  <thead>
                    <tr className="text-amber-300 border-b border-white/20 text-left">
                      <th className="py-1">BATTER</th>
                      <th className="py-1 text-right">R</th>
                      <th className="py-1 text-right">B</th>
                      <th className="py-1 text-right">4s</th>
                      <th className="py-1 text-right">6s</th>
                      <th className="py-1 text-right">SR</th>
                    </tr>
                  </thead>
                  <tbody>
                    {battingTeam.players
                      .filter((p) => p.batted || p.id === state.strikerId || p.id === state.nonStrikerId)
                      .slice(0, 9)
                      .map((p) => {
                        const onCrease = p.id === state.strikerId || p.id === state.nonStrikerId;
                        return (
                          <tr key={p.id} className={`border-b border-white/10 ${onCrease ? 'bg-amber-400/15 text-white' : 'text-slate-200'}`}>
                            <td className="py-1.5 font-bold truncate max-w-[260px]">
                              {p.name}
                              {p.id === state.strikerId ? ' *' : ''}
                            </td>
                            <td className="py-1.5 text-right font-black">{p.runs}</td>
                            <td className="py-1.5 text-right text-slate-300">{p.balls}</td>
                            <td className="py-1.5 text-right">{p.fours}</td>
                            <td className="py-1.5 text-right">{p.sixes}</td>
                            <td className="py-1.5 text-right text-sky-300">{calcSR(p.runs, p.balls)}</td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* OPTIONAL VERTICAL SUMMARY OVERLAY */}
          {state.graphics.streamOverlayMode === 'summary' && (
            <div className="absolute inset-x-4 top-[420px] z-[35] rounded-2xl bg-slate-950/94 border-2 border-white/60 shadow-2xl overflow-hidden text-center">
              <div className="px-4 py-3 bg-gradient-to-r from-indigo-900 via-slate-900 to-indigo-900 border-b border-white/20">
                <div className="font-broadcast text-[20px] font-bold text-amber-300 uppercase">
                  {state.seriesName} · {state.meta.matchNumber}
                </div>
                <div className="font-broadcast text-[34px] font-black text-white uppercase">
                  {battingTeam.shortCode} vs {bowlingTeam.shortCode}
                </div>
              </div>
              <div className="p-5 space-y-2.5 tabular-nums">
                <div className="font-broadcast text-[62px] font-black text-white leading-none">
                  {state.runs}/{state.wickets}{' '}
                  <span className="text-[32px] text-amber-300">({ballsToOvers(state.legalBalls)})</span>
                </div>
                <div className="font-broadcast text-[28px] font-black text-amber-300">
                  {equation}
                </div>
                <div className="font-broadcast text-[20px] font-bold text-slate-200">
                  {phaseLabel} · DRS {state.meta.drsReviewsBat}/{state.meta.drsReviewsBowl} · PROJ {projectedCrr}
                </div>
                <div className="font-broadcast text-[19px] text-slate-400">
                  {state.venue} · {state.meta.weather}
                </div>
                {state.meta.umpire1 && (
                  <div className="font-broadcast text-[17px] text-sky-300">
                    Umpires: {state.meta.umpire1} &amp; {state.meta.umpire2}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* OPTIONAL VERTICAL EQUATION OVERLAY */}
          {state.graphics.streamOverlayMode === 'equation' && (
            <div className="absolute inset-x-5 top-[450px] z-[35] rounded-2xl bg-slate-950/95 border-2 border-amber-300/80 shadow-2xl overflow-hidden text-center">
              <div className="px-4 py-2.5 bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950 font-broadcast text-[22px] font-black uppercase">
                LIVE WIN PREDICTOR
              </div>
              <div className="p-5 space-y-3 tabular-nums">
                <div className="font-broadcast text-[30px] font-black text-white leading-tight">
                  {equation}
                </div>
                <div className="flex justify-between font-broadcast text-[26px] font-black px-1">
                  <span className="text-amber-300">{battingTeam.shortCode} {winProb.batPct}%</span>
                  <span className="text-sky-300">{bowlingTeam.shortCode} {winProb.bowlPct}%</span>
                </div>
                <div className="w-full h-5 rounded-full overflow-hidden bg-slate-800 flex border border-white/25">
                  <div style={{ width: `${winProb.batPct}%`, background: battingTeam.primaryColor }} className="h-full" />
                  <div style={{ width: `${winProb.bowlPct}%`, background: bowlingTeam.primaryColor }} className="h-full" />
                </div>
                <div className="font-broadcast text-[20px] text-slate-300">
                  CRR {crr} {state.targetScore ? `· RRR ${rrr}` : ''} · PROJ {projectedCrr}
                </div>
              </div>
            </div>
          )}

          {/* Live Commentary Subtitle (9:16) */}
          {commentarySubtitle && (
            <div className="pointer-events-none absolute inset-x-4 bottom-[366px] z-30 flex justify-center">
              <div className="px-4 py-1.5 rounded-lg bg-slate-950/90 border border-amber-300/70 shadow-xl text-center max-w-[660px]">
                <span className="font-broadcast text-[22px] font-bold tracking-wide text-amber-200 leading-snug">
                  {commentarySubtitle}
                </span>
              </div>
            </div>
          )}

          {/* BOTTOM VERTICAL PLAYER TRIO (2 Batters on top + Full-Width Bowler below) */}
          <div className="absolute bottom-0 inset-x-0 z-20 px-2.5 pb-3 space-y-2">
            {/* Row 1: Non-Striker & Striker */}
            <div className="grid grid-cols-2 gap-2">
              {[
                { player: nonStriker, isStriker: false },
                { player: striker, isStriker: true },
              ].map(({ player, isStriker }) => (
                <div
                  key={isStriker ? 'v-striker' : 'v-nonstriker'}
                  className={`${playerCardShapeCls} overflow-hidden bg-slate-950/92 shadow-2xl ${
                    isStriker ? 'animate-strike-glow' : ''
                  }`}
                  style={{ borderColor: isStriker ? palette.borderColor : `${palette.borderColor}70` }}
                >
                  <div
                    className={`flex items-end h-[142px] px-2 pt-1 overflow-hidden ${
                      anim ? (isStriker ? 'animate-sheen-sweep sheen-delay-1' : 'animate-sheen-sweep sheen-delay-2') : ''
                    }`}
                    style={{ background: batCardBgStyle }}
                  >
                    {renderClickableAvatar(
                      player,
                      state.battingTeamId,
                      battingTeam.primaryColor,
                      battingTeam.secondaryColor,
                      'w-[122px] h-[132px] -mb-1 rounded-t-lg border-t border-x border-white/35 bg-slate-900/40'
                    )}
                    <div className="flex-1 pl-2.5 pb-2 flex flex-col items-end justify-end min-w-0">
                      <span
                        className={`font-broadcast px-2 py-[1px] text-[15px] font-black tracking-wider uppercase rounded ${
                          isStriker ? 'bg-red-600 text-white border' : 'bg-red-700 text-white'
                        }`}
                        style={isStriker ? { borderColor: palette.accentTextColor } : undefined}
                      >
                        {isStriker ? 'ON-STRIKE' : 'BATSMAN'}
                      </span>
                      <div
                        className="font-broadcast text-[26px] font-black uppercase leading-tight truncate max-w-full mt-1"
                        style={{ color: palette.scoreTextColor }}
                      >
                        {player?.shortName || 'BATTER'}
                      </div>
                      <div className="flex items-baseline gap-1.5 tabular-nums leading-none mt-0.5">
                        <span
                          key={`v-${player?.id}-${player?.runs ?? 0}`}
                          className={`font-broadcast text-[50px] font-black ${anim ? 'animate-score-pop' : ''}`}
                          style={{ color: palette.scoreTextColor }}
                        >
                          {player?.runs ?? 0}
                        </span>
                        <span
                          className="font-broadcast text-[26px] font-bold"
                          style={{ color: palette.accentTextColor }}
                        >
                          ({player?.balls ?? 0})
                        </span>
                      </div>
                    </div>
                  </div>
                  <div
                    className="h-[34px] border-t border-white/25 px-3 flex items-center justify-between font-broadcast text-[19px] font-bold tabular-nums"
                    style={{ backgroundColor: palette.cardFooterBg, color: palette.scoreTextColor }}
                  >
                    <span>
                      <span style={{ color: palette.accentTextColor }}>4s:</span> {player?.fours ?? 0}
                    </span>
                    <span>
                      <span style={{ color: palette.accentTextColor }}>6s:</span> {player?.sixes ?? 0}
                    </span>
                    <span>
                      <span style={{ color: palette.borderColor }}>SR:</span> {calcSR(player?.runs ?? 0, player?.balls ?? 0)}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Row 2: Full-Width Bowler Hero Card */}
            <div
              className={`${playerCardShapeCls} overflow-hidden bg-slate-950/92 shadow-2xl`}
              style={{ borderColor: `${palette.borderColor}88` }}
            >
              <div
                className={`flex items-end h-[126px] px-3 pt-1 overflow-hidden ${
                  anim ? 'animate-sheen-sweep sheen-delay-3' : ''
                }`}
                style={{ background: bowlCardBgStyle }}
              >
                {renderClickableAvatar(
                  bowler,
                  state.bowlingTeamId,
                  bowlingTeam.primaryColor,
                  bowlingTeam.secondaryColor,
                  'w-[126px] h-[120px] -mb-1 rounded-t-lg border-t border-x border-white/40 bg-slate-900/40'
                )}
                <div className="flex-1 pl-4 pb-2.5 flex items-end justify-between gap-2 min-w-0">
                  <div className="min-w-0">
                    <span className="inline-block font-broadcast px-2.5 py-[1px] text-[16px] font-black tracking-wider uppercase rounded bg-red-600 text-white border border-white/40">
                      BOWLER
                    </span>
                    <div
                      className="font-broadcast text-[38px] font-black uppercase leading-tight truncate mt-1 drop-shadow"
                      style={{ color: palette.scoreTextColor }}
                    >
                      {bowler?.name || 'BOWLER'}
                    </div>
                  </div>
                  <div className="flex flex-col items-end leading-none tabular-nums shrink-0">
                    <span
                      key={`vbw-${bowler?.wickets ?? 0}-${bowler?.runsConceded ?? 0}`}
                      className={`font-broadcast text-[58px] font-black drop-shadow ${anim ? 'animate-score-pop' : ''}`}
                      style={{ color: palette.scoreTextColor }}
                    >
                      {bowler?.wickets ?? 0}-{bowler?.runsConceded ?? 0}
                    </span>
                    <span
                      className="font-broadcast text-[28px] font-bold mt-0.5"
                      style={{ color: palette.accentTextColor }}
                    >
                      ({ballsToOvers(bowler?.ballsBowled ?? 0)} OV)
                    </span>
                  </div>
                </div>
              </div>
              <div
                className="h-[34px] border-t border-white/25 px-4 flex items-center justify-between font-broadcast text-[20px] font-bold tabular-nums"
                style={{ backgroundColor: palette.cardFooterBg, color: palette.scoreTextColor }}
              >
                <span>
                  <span style={{ color: palette.accentTextColor }}>ECONOMY:</span>{' '}
                  {calcEcon(bowler?.runsConceded ?? 0, bowler?.ballsBowled ?? 0)}
                </span>
                <span className="opacity-90">
                  WD: {bowler?.wides ?? 0} &nbsp;|&nbsp; NB: {bowler?.noBalls ?? 0}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 16:9 LANDSCAPE (YouTube Desktop) BROADCAST LAYOUT (1280×720)
  // =========================================================================
  const pipSizeMap = {
    sm: 'w-[215px] h-[160px]',
    md: 'w-[265px] h-[196px]',
    lg: 'w-[320px] h-[235px]',
  };

  const pipPositionMap = {
    'top-right': 'top-[222px] right-[18px]',
    'center-right': 'top-[275px] right-[18px]',
    'top-left': 'top-[222px] left-[18px]',
    'bottom-right': 'bottom-[152px] right-[18px]',
  };

  const showClockLeft = state.graphics.showClock && state.graphics.pipPosition !== 'top-left';

  const renderBatterCard = (player: Player | undefined, isStriker: boolean) => {
    const safeName = player?.shortName || 'BATTER';
    const runs = player?.runs ?? 0;
    const balls = player?.balls ?? 0;
    const fours = player?.fours ?? 0;
    const sixes = player?.sixes ?? 0;
    const sr = calcSR(runs, balls);

    return (
      <div
        className={`relative flex flex-col justify-between overflow-hidden ${playerCardShapeCls} bg-slate-950/90 shadow-2xl ${
          isStriker ? 'animate-strike-glow z-10' : ''
        }`}
        style={{ borderColor: isStriker ? palette.borderColor : `${palette.borderColor}70` }}
      >
        <div
          className={`relative flex items-end h-[112px] px-2 pt-1 overflow-hidden ${
            anim ? (isStriker ? 'animate-sheen-sweep sheen-delay-1' : 'animate-sheen-sweep sheen-delay-2') : ''
          }`}
          style={{ background: batCardBgStyle }}
        >
          {renderClickableAvatar(
            player,
            state.battingTeamId,
            battingTeam.primaryColor,
            battingTeam.secondaryColor,
            'w-[104px] h-[108px] -mb-1 rounded-t-md border-t border-x border-white/30 bg-slate-900/40'
          )}

          <div className="flex-1 pl-3 pb-2 flex flex-col items-end justify-end min-w-0">
            <div
              className={`font-broadcast px-2.5 py-[1px] text-[15px] font-black tracking-wider uppercase rounded-[3px] shadow ${
                isStriker
                  ? 'bg-red-600 text-white border'
                  : 'bg-red-700/95 text-white border border-white/40'
              }`}
              style={isStriker ? { borderColor: palette.accentTextColor } : undefined}
            >
              {isStriker ? 'ON-STRIKE' : 'BATSMAN'}
            </div>
            <div
              className="font-broadcast text-[28px] font-extrabold tracking-wide uppercase leading-tight truncate max-w-full drop-shadow mt-1"
              style={{ color: palette.scoreTextColor }}
            >
              {safeName}
            </div>
            <div className="flex items-baseline gap-2 leading-none mt-0.5 tabular-nums">
              <span
                key={`l-${player?.id}-${runs}`}
                className={`font-broadcast text-[46px] font-black drop-shadow ${anim ? 'animate-score-pop' : ''}`}
                style={{ color: palette.scoreTextColor }}
              >
                {runs}
              </span>
              <span
                className="font-broadcast text-[27px] font-bold drop-shadow"
                style={{ color: palette.accentTextColor }}
              >
                ({balls})
              </span>
              {isStriker && (
                <span
                  className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-white text-slate-950 font-broadcast text-[13px] font-black mb-1"
                  title="On Strike"
                >
                  *
                </span>
              )}
            </div>
          </div>
        </div>

        <div
          className="h-[31px] border-t border-white/25 px-3 flex items-center justify-between font-broadcast text-[18px] font-bold tracking-wide tabular-nums"
          style={{ backgroundColor: palette.cardFooterBg, color: palette.scoreTextColor }}
        >
          <span>
            <span style={{ color: palette.accentTextColor }}>4s:</span> {fours}
          </span>
          <span>
            <span style={{ color: palette.accentTextColor }}>6s:</span> {sixes}
          </span>
          <span>
            <span style={{ color: palette.borderColor }}>SR:</span> {sr}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div
      ref={outerRef}
      style={glowVars}
      className={`relative w-full aspect-video overflow-hidden bg-slate-950 select-none ${pauseCls} ${className}`}
    >
      <div
        className="absolute top-0 left-0 w-[1280px] h-[720px] origin-top-left overflow-hidden"
        style={{ transform: `scale(${scale})` }}
      >
        <StadiumBackdrop
          theme={state.graphics.stadiumTheme}
          bgPresetId={state.graphics.bgPresetId}
          animationsEnabled={anim}
          customBgUrl={state.graphics.customBgUrl}
        />

        {/* Top Scoreboard Bar (BIG hero circular spinning flags + BroadcastSet frame shapes!) */}
        <div className="absolute top-0 inset-x-0 z-20 px-2.5 pt-2">
          <div className="flex items-center gap-2.5 h-[112px]">
            <TeamEmblem
              shortCode={battingTeam.shortCode}
              logoUrl={battingTeam.logoUrl}
              primaryColor={battingTeam.primaryColor}
              secondaryColor={battingTeam.secondaryColor}
              accentColor={palette.borderColor}
              sizeClass={lFlagSizeCls}
              textClass="text-[34px]"
              spin={anim}
              spinStyle={flagSpinStyle}
              onClick={
                interactiveControls && onEditTeamLogo
                  ? () => onEditTeamLogo(state.battingTeamId)
                  : undefined
              }
              editTitle={`Upload / Edit ${battingTeam.name} flag or logo`}
            />

            <div
              className={`flex-1 h-[92px] ${scoreShapeCls} shadow-xl overflow-hidden flex flex-col ${
                anim ? 'animate-sheen-sweep animate-strike-glow' : ''
              }`}
              style={{
                background: batBgStyle,
                borderColor: palette.borderColor,
              }}
            >
              <div
                className="h-[26px] flex items-center justify-center border-b border-white/25 px-3"
                style={{ backgroundColor: `${palette.barBgColor}cc` }}
              >
                <span
                  className="font-broadcast text-[19px] font-extrabold tracking-[0.12em] uppercase truncate"
                  style={{ color: palette.scoreTextColor }}
                >
                  {battingTeam.name}
                </span>
              </div>
              <div className="flex-1 flex items-center justify-center gap-3 px-3 tabular-nums">
                <span
                  key={`l-score-${state.runs}-${state.wickets}`}
                  className={`font-broadcast text-[64px] font-black leading-none drop-shadow-[0_3px_4px_rgba(0,0,0,0.45)] tracking-tight ${
                    anim ? 'animate-score-pop' : ''
                  }`}
                  style={{ color: palette.scoreTextColor }}
                >
                  <span className={anim ? 'animate-score-breathe' : ''}>
                    {state.runs}/{state.wickets}
                  </span>
                </span>
                <span
                  key={`l-ov-${state.legalBalls}`}
                  className={`font-broadcast text-[38px] font-extrabold leading-none drop-shadow-[0_2px_3px_rgba(0,0,0,0.5)] ${
                    anim ? 'animate-score-pop' : ''
                  }`}
                  style={{ color: palette.accentTextColor }}
                >
                  {ballsToOvers(state.legalBalls)}
                </span>
              </div>
            </div>

            <div
              key={`l-ban-${state.banner.flashId}-${state.banner.text}`}
              className={`w-[250px] h-[92px] ${badgeShapeCls} shadow-xl flex flex-col items-center justify-center px-2 transition-colors duration-200 ${
                anim ? 'animate-sheen-sweep animate-badge-float animate-score-pop' : ''
              }`}
              style={{ background: activeBanner.bg, borderColor: activeBanner.border }}
            >
              <div className="flex items-center justify-center gap-2.5">
                <span
                  className="font-broadcast text-[54px] font-black leading-none tracking-tight uppercase"
                  style={{ color: activeBanner.text }}
                >
                  {state.banner.text || 'BALL'}
                </span>
                <CricketBallIcon size={34} spin={anim} />
              </div>
              {state.isFreeHit && (
                <span className="font-broadcast text-[13px] font-black tracking-[0.14em] bg-slate-950 text-amber-300 px-2 py-[1px] rounded uppercase -mt-0.5">
                  FREE HIT
                </span>
              )}
            </div>

            <div
              className={`flex-1 h-[92px] ${scoreShapeCls} shadow-xl overflow-hidden flex flex-col ${
                anim ? 'animate-sheen-sweep sheen-delay-2' : ''
              }`}
              style={{
                background: bowlBgStyle,
                borderColor: `${palette.borderColor}cc`,
              }}
            >
              <div
                className="h-[26px] flex items-center justify-center border-b border-white/25 px-3"
                style={{ backgroundColor: `${palette.barBgColor}cc` }}
              >
                <span
                  className="font-broadcast text-[19px] font-extrabold tracking-[0.12em] uppercase truncate"
                  style={{ color: palette.scoreTextColor }}
                >
                  {bowlingTeam.name}
                </span>
              </div>
              <div className="flex-1 flex items-center justify-center gap-2 px-3 tabular-nums">
                {state.firstInnings ? (
                  <>
                    <span
                      className="font-broadcast text-[62px] font-black leading-none drop-shadow-[0_3px_4px_rgba(0,0,0,0.45)]"
                      style={{ color: palette.scoreTextColor }}
                    >
                      {state.firstInnings.runs}-{state.firstInnings.wickets}
                    </span>
                    <span
                      className="font-broadcast text-[22px] font-bold"
                      style={{ color: palette.accentTextColor }}
                    >
                      ({ballsToOvers(state.firstInnings.balls)})
                    </span>
                  </>
                ) : (
                  <div className="flex flex-col items-center leading-none">
                    <span
                      className="font-broadcast text-[18px] font-bold tracking-wider uppercase"
                      style={{ color: palette.accentTextColor }}
                    >
                      {state.targetScore ? 'TARGET' : 'BOWLING'}
                    </span>
                    <span
                      className="font-broadcast text-[44px] font-black drop-shadow"
                      style={{ color: palette.scoreTextColor }}
                    >
                      {state.targetScore ? state.targetScore : `${state.totalOvers} OV`}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <TeamEmblem
              shortCode={bowlingTeam.shortCode}
              logoUrl={bowlingTeam.logoUrl}
              primaryColor={bowlingTeam.primaryColor}
              secondaryColor={bowlingTeam.secondaryColor}
              accentColor={palette.borderColor}
              sizeClass={lFlagSizeCls}
              textClass="text-[34px]"
              spin={anim}
              spinStyle={flagSpinStyle}
              onClick={
                interactiveControls && onEditTeamLogo
                  ? () => onEditTeamLogo(state.bowlingTeamId)
                  : undefined
              }
              editTitle={`Upload / Edit ${bowlingTeam.name} flag or logo`}
            />
          </div>

          {/* Stats & Equation Ribbon */}
          <div
            className={`mt-1.5 flex items-center justify-between h-[32px] ${barShapeCls} overflow-hidden shadow-lg tabular-nums ${
              anim ? 'animate-sheen-sweep sheen-delay-1' : ''
            }`}
            style={{
              backgroundColor: `${palette.barBgColor}f0`,
              borderColor: `${palette.borderColor}88`,
            }}
          >
            <div
              className="flex items-center h-full px-3 gap-4 font-broadcast text-[21px] font-extrabold tracking-wide"
              style={{ color: palette.scoreTextColor }}
            >
              <span>
                <span style={{ color: palette.accentTextColor }}>CRR</span> {crr}
              </span>
              <span className="text-white/40">|</span>
              {state.inningsNumber === 2 && state.targetScore ? (
                <>
                  <span>
                    <span style={{ color: palette.accentTextColor }}>RRR</span> {rrr}
                  </span>
                  <span className="text-white/40">|</span>
                </>
              ) : null}
              <span>
                <span style={{ color: palette.accentTextColor }}>P&apos;SHIP</span> {state.partnershipRuns}({state.partnershipBalls})
              </span>
            </div>
            <div
              className={`h-full px-4 flex items-center ${anim ? 'animate-gradient-flow' : ''}`}
              style={{
                background: `linear-gradient(90deg, ${palette.eqBgStart}, ${palette.eqBgEnd}, ${palette.eqBgStart})`,
              }}
            >
              <span
                className="font-broadcast text-[21px] font-extrabold tracking-wider uppercase whitespace-nowrap"
                style={{ color: palette.accentTextColor }}
              >
                {equation}
              </span>
            </div>
          </div>

          {/* Subscribe + Ball-by-Ball Overs Strip */}
          {state.graphics.showOversStrip && (
            <div
              className={`mt-1 flex items-center h-[32px] ${barShapeCls} px-2 gap-3 shadow overflow-hidden`}
              style={{
                backgroundColor: `${palette.barBgColor}eb`,
                borderColor: `${palette.borderColor}55`,
              }}
            >
              {state.graphics.showSubscribe && (
                <div className="shrink-0 bg-red-600 text-white font-broadcast font-black text-[18px] tracking-wider px-3 h-[24px] rounded flex items-center justify-center uppercase animate-sub-pulse shadow">
                  SUBSCRIBE
                </div>
              )}

              <div className="flex items-center gap-3 overflow-hidden flex-1 tabular-nums">
                {lastOver && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-broadcast text-[15px] font-bold text-slate-300 uppercase">
                      OVER {lastOver.overNumber}
                    </span>
                    {lastOver.balls.map((b) => (
                      <span
                        key={b.id}
                        className={`w-[24px] h-[24px] rounded-[4px] border flex items-center justify-center font-broadcast text-[16px] font-black leading-none ${ballTileStyle(b)}`}
                      >
                        {b.ballLabel.slice(0, 3)}
                      </span>
                    ))}
                    <span
                      className="font-broadcast text-[16px] font-extrabold ml-0.5"
                      style={{ color: palette.accentTextColor }}
                    >
                      = {lastOver.runs}
                    </span>
                  </div>
                )}

                {lastOver && <span className="text-white/30">|</span>}

                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    className="font-broadcast text-[15px] font-bold uppercase"
                    style={{ color: palette.accentTextColor }}
                  >
                    OVER {currentOverNum}
                  </span>
                  {state.currentOverBalls.length === 0 ? (
                    <span className="font-broadcast text-[15px] text-slate-400">WAITING</span>
                  ) : (
                    state.currentOverBalls.map((b) => (
                      <span
                        key={b.id}
                        className={`min-w-[24px] px-1 h-[24px] rounded-[4px] border flex items-center justify-center font-broadcast text-[16px] font-black leading-none ${ballTileStyle(b)} ${
                          anim ? 'animate-tile-pop' : ''
                        } ${
                          anim && (b.isFour || b.isSix || b.isWicket) ? 'animate-boundary-pulse' : ''
                        }`}
                      >
                        {b.ballLabel}
                      </span>
                    ))
                  )}
                  <span
                    className="font-broadcast text-[16px] font-extrabold ml-0.5"
                    style={{ color: palette.accentTextColor }}
                  >
                    = {currentOverRuns}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Scrolling Ticker Strip */}
          {state.graphics.showTicker && (
            <div
              className={`mt-1 h-[26px] ${barShapeCls} overflow-hidden flex items-center`}
              style={{
                background: `linear-gradient(90deg, ${palette.barBgColor}, ${palette.tickerBgColor}, ${palette.barBgColor})`,
                borderColor: `${palette.borderColor}66`,
              }}
            >
              <div
                className="animate-broadcast-marquee font-broadcast text-[16px] font-bold tracking-wider uppercase"
                style={{ color: palette.tickerTextColor }}
              >
                {[...tickerItems, ...tickerItems].map((item, idx) => (
                  <span key={idx} className="inline-flex items-center gap-4 mr-8 whitespace-nowrap">
                    <span style={{ color: idx % 2 === 0 ? palette.accentTextColor : palette.tickerTextColor }}>
                      {item}
                    </span>
                    <span style={{ color: palette.borderColor }}>•</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Live Date & Clock Card */}
        {showClockLeft && (
          <div className="absolute top-[224px] left-[22px] z-20 flex flex-col items-start gap-2.5">
            <div
              className="flex items-stretch rounded-md overflow-hidden shadow-2xl border-2 border-white/75"
              style={{ transform: 'skewX(-6deg)' }}
            >
              <div className="bg-red-600 text-white px-3 py-1.5 flex flex-col items-center justify-center leading-none">
                <span className="font-broadcast text-[15px] font-bold tracking-wider">{clock.month}</span>
                <span className="font-broadcast text-[28px] font-black tabular-nums">{clock.day}</span>
              </div>
              <div className="bg-white text-slate-950 px-3.5 py-1.5 flex flex-col justify-center leading-tight">
                <div className="flex items-baseline gap-1.5">
                  <span className="font-mono text-[22px] font-bold tracking-tight tabular-nums">{clock.time}</span>
                  <span className="font-broadcast text-[15px] font-extrabold text-slate-700">{clock.ampm}</span>
                </div>
                <span className="font-broadcast text-[14px] font-extrabold tracking-wider text-slate-600 uppercase">
                  {clock.weekday} {clock.year}
                </span>
              </div>
            </div>
            <div className="bg-black/70 border border-white/30 px-2.5 py-0.5 rounded font-broadcast text-[15px] font-bold tracking-wider text-white">
              {state.channelHandle}
            </div>
          </div>
        )}

        {/* Pinned Viewer Comment */}
        {state.graphics.showPinnedComment && state.pinnedComment.visible && state.pinnedComment.message && (
          <div className="absolute top-[342px] left-[22px] z-20 max-w-[330px]">
            <div
              className={`rounded-lg overflow-hidden shadow-2xl border-2 ${
                state.pinnedComment.isSuperChat
                  ? 'border-amber-300 bg-amber-500 text-slate-950'
                  : 'border-white/75 bg-white text-slate-950'
              }`}
            >
              <div
                className={`px-3 py-1 flex items-center justify-between gap-2 text-[13px] font-broadcast font-black tracking-wide uppercase ${
                  state.pinnedComment.isSuperChat ? 'bg-amber-600 text-white' : 'bg-slate-900 text-amber-300'
                }`}
              >
                <span className="truncate">{state.pinnedComment.handle}</span>
                {state.pinnedComment.isSuperChat && state.pinnedComment.amount && (
                  <span className="bg-white text-amber-700 px-1.5 rounded text-[12px] shrink-0">
                    {state.pinnedComment.amount}
                  </span>
                )}
              </div>
              <div className="px-3 py-1.5 text-[15px] font-bold leading-snug">
                {state.pinnedComment.message}
              </div>
            </div>
          </div>
        )}

        {/* Creator Camera PiP */}
        {state.graphics.showCamPiP && (
          <div className={`absolute z-30 ${pipPositionMap[state.graphics.pipPosition]}`}>
            <CameraPiP
              stream={stream}
              cameraActive={cameraActive}
              micActive={micActive}
              mirrored={state.graphics.pipMirrored}
              borderColor={state.graphics.pipBorderColor}
              label={state.graphics.pipLabel}
              error={cameraError}
              onStartCamera={onStartCamera}
              onToggleMic={onToggleMic}
              onFlipCamera={onFlipCamera}
              sizeClass={pipSizeMap[state.graphics.pipSize]}
              interactiveControls={interactiveControls}
            />
          </div>
        )}

        {/* Transient Event Flash */}
        {isFlashActive && (
          <div
            key={state.banner.flashId}
            className="pointer-events-none absolute inset-x-0 top-[240px] z-40 flex flex-col items-center justify-center animate-event-pop"
          >
            <div
              className="px-14 py-4 rounded-2xl border-4 shadow-[0_24px_60px_rgba(0,0,0,0.65)] flex flex-col items-center"
              style={{ background: activeBanner.bg, borderColor: activeBanner.border }}
            >
              <span
                className="font-broadcast text-[96px] font-black leading-none tracking-tight uppercase drop-shadow"
                style={{ color: activeBanner.text }}
              >
                {state.banner.text}
              </span>
              {state.banner.subtext && (
                <span
                  className="font-broadcast text-[28px] font-extrabold tracking-[0.12em] uppercase mt-1 opacity-95"
                  style={{ color: activeBanner.text }}
                >
                  {state.banner.subtext}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Optional On-Stream Scorecard */}
        {state.graphics.streamOverlayMode === 'scorecard' && (
          <div className="absolute inset-x-[36px] top-[196px] bottom-[158px] z-[35] rounded-xl bg-slate-950/94 border-2 border-amber-300/80 shadow-2xl overflow-hidden flex flex-col">
            <div
              className="px-5 py-2 flex items-center justify-between border-b border-white/20"
              style={{ background: `linear-gradient(90deg, ${battingTeam.primaryColor}, #0f172a)` }}
            >
              <span className="font-broadcast text-[26px] font-black tracking-wide text-white uppercase">
                {battingTeam.name} — BATTING CARD
              </span>
              <span className="font-broadcast text-[26px] font-black text-amber-300 tabular-nums">
                {state.runs}/{state.wickets} ({ballsToOvers(state.legalBalls)})
              </span>
            </div>
            <div className="grid grid-cols-12 flex-1 overflow-hidden text-[15px]">
              <div className="col-span-7 border-r border-white/15 p-3 overflow-hidden">
                <table className="w-full font-broadcast tabular-nums">
                  <thead>
                    <tr className="text-amber-300 text-[16px] border-b border-white/15 text-left">
                      <th className="py-1 font-extrabold">BATTER</th>
                      <th className="py-1 font-extrabold text-right">R</th>
                      <th className="py-1 font-extrabold text-right">B</th>
                      <th className="py-1 font-extrabold text-right">4s</th>
                      <th className="py-1 font-extrabold text-right">6s</th>
                      <th className="py-1 font-extrabold text-right">SR</th>
                    </tr>
                  </thead>
                  <tbody>
                    {battingTeam.players
                      .filter((p) => p.batted || p.id === state.strikerId || p.id === state.nonStrikerId)
                      .slice(0, 8)
                      .map((p) => {
                        const onCrease = p.id === state.strikerId || p.id === state.nonStrikerId;
                        return (
                          <tr
                            key={p.id}
                            className={`border-b border-white/10 ${onCrease ? 'bg-amber-400/15 text-white' : 'text-slate-200'}`}
                          >
                            <td className="py-1 font-bold text-[17px] pr-2 truncate max-w-[260px]">
                              {p.name}
                              {p.id === state.strikerId ? ' *' : ''}
                              {p.isOut && (
                                <span className="text-[12px] text-slate-400 font-normal ml-2">
                                  {p.dismissalText}
                                </span>
                              )}
                            </td>
                            <td className="py-1 text-right font-black text-[18px]">{p.runs}</td>
                            <td className="py-1 text-right text-slate-300">{p.balls}</td>
                            <td className="py-1 text-right">{p.fours}</td>
                            <td className="py-1 text-right">{p.sixes}</td>
                            <td className="py-1 text-right text-sky-300">{calcSR(p.runs, p.balls)}</td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
              <div className="col-span-5 p-3 overflow-hidden">
                <table className="w-full font-broadcast tabular-nums">
                  <thead>
                    <tr className="text-fuchsia-300 text-[16px] border-b border-white/15 text-left">
                      <th className="py-1 font-extrabold">BOWLER</th>
                      <th className="py-1 font-extrabold text-right">O</th>
                      <th className="py-1 font-extrabold text-right">R</th>
                      <th className="py-1 font-extrabold text-right">W</th>
                      <th className="py-1 font-extrabold text-right">ECO</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bowlingTeam.players
                      .filter((p) => p.bowled || p.id === state.bowlerId)
                      .slice(0, 7)
                      .map((p) => (
                        <tr
                          key={p.id}
                          className={`border-b border-white/10 ${p.id === state.bowlerId ? 'bg-fuchsia-500/20 text-white' : 'text-slate-200'}`}
                        >
                          <td className="py-1 font-bold text-[17px] pr-2 truncate max-w-[180px]">
                            {p.name}
                          </td>
                          <td className="py-1 text-right">{ballsToOvers(p.ballsBowled)}</td>
                          <td className="py-1 text-right">{p.runsConceded}</td>
                          <td className="py-1 text-right font-black text-amber-300 text-[18px]">{p.wickets}</td>
                          <td className="py-1 text-right text-sky-300">
                            {calcEcon(p.runsConceded, p.ballsBowled)}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Optional Summary */}
        {state.graphics.streamOverlayMode === 'summary' && (
          <div className="absolute inset-x-[100px] top-[205px] z-[35] rounded-2xl bg-slate-950/94 border-2 border-white/60 shadow-2xl overflow-hidden">
            <div className="px-6 py-2.5 bg-gradient-to-r from-indigo-900 via-slate-900 to-indigo-900 border-b border-white/20 text-center">
              <div className="font-broadcast text-[19px] font-bold tracking-[0.14em] text-amber-300 uppercase">
                {state.seriesName} · {state.meta.matchNumber} · {state.venue}
              </div>
              <div className="font-broadcast text-[34px] font-black text-white uppercase">
                {state.teams.teamA.name} vs {state.teams.teamB.name}
              </div>
            </div>
            <div className="px-8 py-5 grid grid-cols-3 items-center gap-6 text-center tabular-nums">
              <div>
                <div className="font-broadcast text-[22px] font-bold text-sky-300 uppercase">
                  {battingTeam.name}
                </div>
                <div className="font-broadcast text-[54px] font-black text-white leading-none">
                  {state.runs}/{state.wickets}
                </div>
                <div className="font-broadcast text-[20px] font-bold text-slate-300">
                  {ballsToOvers(state.legalBalls)} / {state.totalOvers} OV
                </div>
              </div>
              <div className="border-x border-white/15 px-4 space-y-1">
                <div className="font-broadcast text-[17px] font-bold text-slate-400 uppercase">
                  {phaseLabel}
                </div>
                <div className="font-broadcast text-[26px] font-black text-amber-300 leading-tight">
                  {equation}
                </div>
                <div className="font-broadcast text-[17px] text-slate-200">
                  CRR {crr} {state.targetScore ? `· RRR ${rrr}` : ''} · PROJ {projectedCrr}
                </div>
                <div className="font-broadcast text-[16px] text-sky-300">
                  DRS {battingTeam.shortCode}:{state.meta.drsReviewsBat} / {bowlingTeam.shortCode}:{state.meta.drsReviewsBowl}
                </div>
              </div>
              <div>
                <div className="font-broadcast text-[22px] font-bold text-fuchsia-300 uppercase">
                  {bowlingTeam.name}
                </div>
                <div className="font-broadcast text-[54px] font-black text-white leading-none">
                  {state.firstInnings ? `${state.firstInnings.runs}-${state.firstInnings.wickets}` : 'YTB'}
                </div>
                <div className="font-broadcast text-[20px] font-bold text-slate-300">
                  {state.firstInnings ? `${ballsToOvers(state.firstInnings.balls)} OV` : 'BOWLING FIRST'}
                </div>
              </div>
            </div>
            <div className="px-6 py-2 bg-slate-900/90 border-t border-white/15 flex items-center justify-between text-[16px] font-broadcast text-slate-300">
              <span>{state.meta.weather}</span>
              <span>Umpires: {state.meta.umpire1}, {state.meta.umpire2}</span>
            </div>
          </div>
        )}

        {/* Optional Equation / Win Predictor Overlay (16:9) */}
        {state.graphics.streamOverlayMode === 'equation' && (
          <div className="absolute inset-x-[180px] top-[225px] z-[35] rounded-2xl bg-slate-950/95 border-2 border-amber-300/80 shadow-2xl overflow-hidden text-center">
            <div className="px-6 py-2.5 bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950 font-broadcast text-[26px] font-black uppercase tracking-wider">
              LIVE WIN PREDICTOR · {phaseLabel}
            </div>
            <div className="px-10 py-6 space-y-4 tabular-nums">
              <div className="font-broadcast text-[36px] font-black text-white leading-tight">
                {equation}
              </div>
              <div className="space-y-2">
                <div className="flex justify-between font-broadcast text-[28px] font-black">
                  <span className="text-amber-300">{battingTeam.name} {winProb.batPct}%</span>
                  <span className="text-sky-300">{bowlingTeam.name} {winProb.bowlPct}%</span>
                </div>
                <div className="w-full h-6 rounded-full overflow-hidden bg-slate-800 flex border border-white/25">
                  <div style={{ width: `${winProb.batPct}%`, background: battingTeam.primaryColor }} className="h-full" />
                  <div style={{ width: `${winProb.bowlPct}%`, background: bowlingTeam.primaryColor }} className="h-full" />
                </div>
              </div>
              <div className="font-broadcast text-[22px] font-bold text-slate-300">
                CRR {crr} {state.targetScore ? `· RRR ${rrr}` : ''} · P&apos;SHIP {state.partnershipRuns}({state.partnershipBalls}) · PROJECTED {projectedCrr}
              </div>
            </div>
          </div>
        )}

        {/* Live Commentary Subtitle (16:9) */}
        {commentarySubtitle && (
          <div className="pointer-events-none absolute inset-x-10 bottom-[154px] z-30 flex justify-center">
            <div className="px-5 py-1.5 rounded-lg bg-slate-950/90 border border-amber-300/70 shadow-xl text-center max-w-[920px]">
              <span className="font-broadcast text-[21px] font-bold tracking-wide text-amber-200 leading-snug">
                {commentarySubtitle}
              </span>
            </div>
          </div>
        )}

        {/* Bottom Trio Player Cards */}
        <div className="absolute bottom-0 inset-x-0 z-20 px-2 grid grid-cols-3 gap-1.5 items-end">
          {renderBatterCard(nonStriker, false)}
          {renderBatterCard(striker, true)}

          <div
            className={`relative flex flex-col justify-between overflow-hidden ${playerCardShapeCls} bg-slate-950/90 shadow-2xl`}
            style={{ borderColor: `${palette.borderColor}88` }}
          >
            <div
              className={`relative flex items-end h-[112px] px-2 pt-1 overflow-hidden ${
                anim ? 'animate-sheen-sweep sheen-delay-3' : ''
              }`}
              style={{ background: bowlCardBgStyle }}
            >
              {renderClickableAvatar(
                bowler,
                state.bowlingTeamId,
                bowlingTeam.primaryColor,
                bowlingTeam.secondaryColor,
                'w-[104px] h-[108px] -mb-1 rounded-t-md border-t border-x border-white/30 bg-slate-900/40'
              )}

              <div className="flex-1 pl-3 pb-2 flex flex-col items-end justify-end min-w-0">
                <div className="font-broadcast px-2.5 py-[1px] text-[15px] font-black tracking-wider uppercase rounded-[3px] bg-red-600 text-white border border-white/40 shadow">
                  BOWLER
                </div>
                <div
                  className="font-broadcast text-[28px] font-extrabold tracking-wide uppercase leading-tight truncate max-w-full drop-shadow mt-1"
                  style={{ color: palette.scoreTextColor }}
                >
                  {bowler?.shortName || 'BOWLER'}
                </div>
                <div className="flex items-baseline gap-2 leading-none mt-0.5 tabular-nums">
                  <span
                    key={`lbw-${bowler?.wickets ?? 0}-${bowler?.runsConceded ?? 0}`}
                    className={`font-broadcast text-[46px] font-black drop-shadow ${anim ? 'animate-score-pop' : ''}`}
                    style={{ color: palette.scoreTextColor }}
                  >
                    {bowler?.wickets ?? 0}-{bowler?.runsConceded ?? 0}
                  </span>
                  <span
                    className="font-broadcast text-[27px] font-bold drop-shadow"
                    style={{ color: palette.accentTextColor }}
                  >
                    ({ballsToOvers(bowler?.ballsBowled ?? 0)})
                  </span>
                </div>
              </div>
            </div>

            <div
              className="h-[31px] border-t border-white/25 px-3 flex items-center justify-between font-broadcast text-[18px] font-bold tracking-wide tabular-nums"
              style={{ backgroundColor: palette.cardFooterBg, color: palette.scoreTextColor }}
            >
              <span>
                <span style={{ color: palette.accentTextColor }}>Econ:</span>{' '}
                {calcEcon(bowler?.runsConceded ?? 0, bowler?.ballsBowled ?? 0)}
              </span>
              <span className="opacity-90">
                WD:{bowler?.wides ?? 0} NB:{bowler?.noBalls ?? 0}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
