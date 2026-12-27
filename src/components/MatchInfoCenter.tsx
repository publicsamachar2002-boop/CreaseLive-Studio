import { useState } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  Camera,
  CloudSun,
  Compass,
  ListOrdered,
  Megaphone,
  Minus,
  MonitorPlay,
  Plus,
  RotateCcw,
  Shield,
  Trash2,
  Trophy,
  Users,
} from 'lucide-react';
import type {
  MatchFormat,
  MatchMeta,
  MatchState,
  Player,
  PointsTableRow,
  StreamOverlayMode,
} from '../types/cricket';
import {
  ballsToOvers,
  calcCRR,
  calcRRR,
  findPlayer,
  formatTotalExtras,
  getMatchEquation,
} from '../utils/cricketMath';
import {
  calcWinProbability,
  getBoundaryBreakdown,
  getCurrentPhaseLabel,
  getOverBars,
  getPhaseBreakdown,
  getProjectedScores,
  getRecentMomentum,
  getTopPerformers,
} from '../utils/matchAnalytics';
import { sanitizeText } from '../utils/security';
import { PlayerAvatar } from './PlayerAvatar';

type InfoSubTab = 'overview' | 'ballbyball' | 'phases' | 'venue' | 'table' | 'xi';

interface MatchInfoCenterProps {
  state: MatchState;
  onUpdateMeta: (patch: Partial<MatchMeta>) => void;
  onUpdatePointsTable: (rows: PointsTableRow[]) => void;
  onUpdatePlayer: (teamId: 'teamA' | 'teamB', playerId: string, patch: Partial<Player>) => void;
  onEditPlayerPhoto: (teamId: 'teamA' | 'teamB', playerId: string) => void;
  onPushHeadlineToStream: (headline: string) => void;
  onShowOnStream: (mode: StreamOverlayMode) => void;
}

const MATCH_FORMATS: MatchFormat[] = ['T10', 'T20', 'ODI', 'TEST', 'CUSTOM'];

export function MatchInfoCenter({
  state,
  onUpdateMeta,
  onUpdatePointsTable,
  onUpdatePlayer,
  onEditPlayerPhoto,
  onPushHeadlineToStream,
  onShowOnStream,
}: MatchInfoCenterProps) {
  const [subTab, setSubTab] = useState<InfoSubTab>('overview');
  const [headlineDraft, setHeadlineDraft] = useState(state.meta.breakingHeadline || '');
  const [newRowTeam, setNewRowTeam] = useState('');
  const [newRowCode, setNewRowCode] = useState('');

  const battingTeam = state.teams[state.battingTeamId];
  const bowlingTeam = state.teams[state.bowlingTeamId];
  const winProb = calcWinProbability(state);
  const phaseLabel = getCurrentPhaseLabel(state);
  const projected = getProjectedScores(state);
  const overBars = getOverBars(state);
  const momentum = getRecentMomentum(state);
  const phases = getPhaseBreakdown(state);
  const boundaries = getBoundaryBreakdown(state);
  const topPerformers = getTopPerformers(state, 5);
  const crr = calcCRR(state.runs, state.legalBalls);
  const rrr = calcRRR(state.targetScore, state.runs, state.legalBalls, state.totalOvers);
  const maxBarRuns = Math.max(12, ...overBars.map((b) => b.runs));

  const subTabs: Array<{ id: InfoSubTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'Live Analytics', icon: <BarChart3 className="w-3.5 h-3.5" /> },
    { id: 'ballbyball', label: 'Ball-by-Ball', icon: <ListOrdered className="w-3.5 h-3.5" /> },
    { id: 'phases', label: 'Phases & FOW', icon: <Activity className="w-3.5 h-3.5" /> },
    { id: 'venue', label: 'Venue & Officials', icon: <CloudSun className="w-3.5 h-3.5" /> },
    { id: 'table', label: 'Points & H2H', icon: <Trophy className="w-3.5 h-3.5" /> },
    { id: 'xi', label: 'Playing XI', icon: <Users className="w-3.5 h-3.5" /> },
  ];

  const handleAddTableRow = (e: React.FormEvent) => {
    e.preventDefault();
    const name = sanitizeText(newRowTeam, 40);
    const code = (sanitizeText(newRowCode, 4) || name.slice(0, 3)).toUpperCase();
    if (!name) return;
    onUpdatePointsTable([
      ...state.pointsTable,
      {
        id: `pt-${Date.now()}`,
        teamName: name,
        shortCode: code,
        played: 0,
        won: 0,
        lost: 0,
        tiedOrNr: 0,
        points: 0,
        nrr: '0.000',
      },
    ]);
    setNewRowTeam('');
    setNewRowCode('');
  };

  const updateRow = (id: string, patch: Partial<PointsTableRow>) => {
    onUpdatePointsTable(
      state.pointsTable.map((row) => (row.id === id ? { ...row, ...patch } : row))
    );
  };

  const deleteRow = (id: string) => {
    onUpdatePointsTable(state.pointsTable.filter((row) => row.id !== id));
  };

  const sortedTable = [...state.pointsTable].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    return parseFloat(b.nrr) - parseFloat(a.nrr);
  });

  const allOversDesc = [...overBars].sort((a, b) => b.overNumber - a.overNumber);

  const playerLookup = (id: string) =>
    findPlayer(battingTeam.players, id) || findPlayer(bowlingTeam.players, id);

  const h2hTotal = Math.max(1, state.meta.h2hTotal || 1);
  const h2hAPct = Math.round((state.meta.h2hTeamAWins / h2hTotal) * 100);
  const h2hBPct = Math.round((state.meta.h2hTeamBWins / h2hTotal) * 100);

  return (
    <div className="space-y-5">
      {/* Top Match Intelligence Banner */}
      <div className="bg-[#121826] border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 text-[11px] font-black uppercase tracking-wide">
                {state.meta.matchFormat}
              </span>
              <span className="text-xs font-semibold text-slate-300">
                {state.meta.matchNumber}
              </span>
              <span className="text-xs text-slate-500">·</span>
              <span className="text-xs font-bold text-emerald-300 uppercase tracking-wide">
                {phaseLabel}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-white leading-tight">
              {battingTeam.name} vs {bowlingTeam.name}
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              {state.seriesName} · {state.venue} · {state.tossText}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onShowOnStream(
                  state.graphics.streamOverlayMode === 'summary' ? 'none' : 'summary'
                )
              }
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                state.graphics.streamOverlayMode === 'summary'
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-slate-800 hover:bg-slate-700 text-white border border-slate-700'
              }`}
            >
              <MonitorPlay className="w-3.5 h-3.5" />
              {state.graphics.streamOverlayMode === 'summary' ? 'Hide Summary' : 'Flash Summary'}
            </button>
            <button
              type="button"
              onClick={() =>
                onShowOnStream(
                  state.graphics.streamOverlayMode === 'equation' ? 'none' : 'equation'
                )
              }
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                state.graphics.streamOverlayMode === 'equation'
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-red-600 hover:bg-red-500 text-white'
              }`}
            >
              <MonitorPlay className="w-3.5 h-3.5" />
              {state.graphics.streamOverlayMode === 'equation' ? 'Hide Equation' : 'Flash Equation'}
            </button>
          </div>
        </div>

        {/* Live Equation & Dual-Team Win Probability */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center pt-3 border-t border-slate-800">
          <div className="lg:col-span-5 flex items-baseline gap-4 tabular-nums">
            <span className="font-broadcast text-4xl font-black text-white leading-none">
              {state.runs}/{state.wickets}
            </span>
            <span className="font-broadcast text-xl font-bold text-amber-300">
              {ballsToOvers(state.legalBalls)} ov
            </span>
            <div className="text-xs text-slate-300 space-y-0.5">
              <div>
                CRR <strong className="text-white">{crr}</strong>
                {state.inningsNumber === 2 && (
                  <>
                    {' '}
                    · RRR <strong className="text-amber-300">{rrr}</strong>
                  </>
                )}
              </div>
              <div className="text-[11px] text-emerald-300 font-semibold">
                {getMatchEquation(state)}
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold tabular-nums">
              <span className="text-white">
                {battingTeam.shortCode} Win Prob:{' '}
                <span className="text-amber-300">{winProb.batPct}%</span>
              </span>
              <span className="text-[11px] font-medium text-slate-400">{winProb.label}</span>
              <span className="text-white">
                {bowlingTeam.shortCode}:{' '}
                <span className="text-sky-300">{winProb.bowlPct}%</span>
              </span>
            </div>
            <div className="w-full h-3 rounded-full overflow-hidden bg-slate-800 flex">
              <div
                className="h-full transition-all duration-300"
                style={{
                  width: `${winProb.batPct}%`,
                  background: `linear-gradient(90deg, ${battingTeam.primaryColor}, ${battingTeam.secondaryColor})`,
                }}
              />
              <div
                className="h-full transition-all duration-300"
                style={{
                  width: `${winProb.bowlPct}%`,
                  background: `linear-gradient(90deg, ${bowlingTeam.secondaryColor}, ${bowlingTeam.primaryColor})`,
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Sub-navigation bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {subTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
              subTab === tab.id
                ? 'bg-amber-400 text-slate-950'
                : 'bg-[#121826] border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* ========================= OVERVIEW & ANALYTICS ========================= */}
      {subTab === 'overview' && (
        <div className="space-y-4">
          {/* Quick Breaking News / Headline Broadcaster */}
          <div className="bg-[#121826] border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex items-center gap-2 shrink-0">
              <Megaphone className="w-4 h-4 text-red-400" />
              <span className="text-xs font-bold uppercase tracking-wide text-red-300">
                Live Breaking Flash
              </span>
            </div>
            <input
              type="text"
              maxLength={140}
              value={headlineDraft}
              onChange={(e) => setHeadlineDraft(e.target.value)}
              placeholder="Write breaking match update for ticker & banner..."
              className="flex-1 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
            />
            <button
              type="button"
              onClick={() => {
                const cleaned = sanitizeText(headlineDraft, 140);
                onUpdateMeta({ breakingHeadline: cleaned });
                onPushHeadlineToStream(cleaned);
              }}
              className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold whitespace-nowrap shrink-0"
            >
              Push Live
            </button>
          </div>

          {/* 4 Key Match Telemetry Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 tabular-nums">
            <div className="bg-[#121826] border border-slate-800 rounded-xl p-4">
              <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                Recent Form ({momentum.label})
              </p>
              <p className="font-broadcast text-2xl font-black text-white mt-1">
                {momentum.runs}/{momentum.wickets}
              </p>
              <p className="text-xs text-sky-300 mt-0.5">RR {momentum.runRate}</p>
            </div>

            <div className="bg-[#121826] border border-slate-800 rounded-xl p-4">
              <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                Current Partnership
              </p>
              <p className="font-broadcast text-2xl font-black text-amber-300 mt-1">
                {state.partnershipRuns} ({state.partnershipBalls})
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                RR{' '}
                {state.partnershipBalls > 0
                  ? ((state.partnershipRuns / state.partnershipBalls) * 6).toFixed(2)
                  : '0.00'}
              </p>
            </div>

            <div className="bg-[#121826] border border-slate-800 rounded-xl p-4">
              <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                Boundaries &amp; Dots
              </p>
              <p className="font-broadcast text-2xl font-black text-white mt-1">
                {state.fours}×4 · {state.sixes}×6
              </p>
              <p className="text-xs text-emerald-300 mt-0.5">
                {boundaries.boundaryPct}% runs in boundaries · {boundaries.dotPct}% dots
              </p>
            </div>

            <div className="bg-[#121826] border border-slate-800 rounded-xl p-4">
              <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                DRS Reviews Left
              </p>
              <p className="font-broadcast text-2xl font-black text-white mt-1">
                {battingTeam.shortCode} {state.meta.drsReviewsBat} · {bowlingTeam.shortCode}{' '}
                {state.meta.drsReviewsBowl}
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                Par 1st Inn: {state.meta.avgFirstInningsScore}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Manhattan Over-by-Over Runs Chart */}
            <div className="lg:col-span-7 bg-[#121826] border border-slate-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">Manhattan Over-by-Over Chart</h3>
                <span className="text-[11px] text-slate-400">
                  Red dot = wicket fell in that over
                </span>
              </div>

              {overBars.length === 0 ? (
                <p className="text-xs text-slate-500 py-8 text-center">
                  Start scoring deliveries in Studio to build the live over chart.
                </p>
              ) : (
                <div className="flex items-end gap-2 h-44 pt-6 pb-2 px-1 overflow-x-auto">
                  {overBars.map((bar) => {
                    const heightPct = Math.max(8, Math.round((bar.runs / maxBarRuns) * 100));
                    return (
                      <div
                        key={bar.overNumber}
                        className="flex flex-col items-center gap-1 min-w-[34px] h-full justify-end"
                      >
                        {bar.wickets > 0 && (
                          <div className="flex items-center gap-0.5">
                            {Array.from({ length: Math.min(3, bar.wickets) }).map((_, i) => (
                              <span
                                key={i}
                                className="w-2.5 h-2.5 rounded-full bg-red-500 border border-white/70"
                                title={`${bar.wickets} wicket(s)`}
                              />
                            ))}
                          </div>
                        )}
                        <span className="text-[11px] font-bold text-slate-200 tabular-nums">
                          {bar.runs}
                        </span>
                        <div
                          className="w-6 rounded-t transition-all duration-300"
                          style={{
                            height: `${heightPct}%`,
                            background: bar.isCurrent
                              ? 'linear-gradient(180deg,#facc15,#d97706)'
                              : `linear-gradient(180deg,${battingTeam.secondaryColor},${battingTeam.primaryColor})`,
                          }}
                        />
                        <span className="text-[10px] text-slate-400 font-semibold tabular-nums">
                          O{bar.overNumber}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Projected Score & Win Probability Override */}
            <div className="lg:col-span-5 bg-[#121826] border border-slate-800 rounded-xl p-5 space-y-4">
              <div>
                <h3 className="text-sm font-bold text-white mb-2.5">Projected Final Score</h3>
                <div className="grid grid-cols-2 gap-2 tabular-nums">
                  {projected.map((row) => (
                    <div
                      key={row.label}
                      className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between"
                    >
                      <div>
                        <p className="text-[11px] text-slate-400">{row.label}</p>
                        <p className="text-[10px] text-slate-500">{row.rate} RPO</p>
                      </div>
                      <span className="font-broadcast text-2xl font-black text-amber-300">
                        {row.score}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-300">
                    Win Prob Override ({battingTeam.shortCode}: {winProb.batPct}%)
                  </label>
                  {state.meta.winProbOverride !== null && (
                    <button
                      type="button"
                      onClick={() => onUpdateMeta({ winProbOverride: null })}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-400 hover:text-sky-300"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Auto
                    </button>
                  )}
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={winProb.batPct}
                  onChange={(e) => onUpdateMeta({ winProbOverride: Number(e.target.value) })}
                  className="w-full accent-amber-400"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Runs Scoring Breakdown */}
            <div className="lg:col-span-5 bg-[#121826] border border-slate-800 rounded-xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-white">Scoring Distribution</h3>
              <div className="space-y-2.5 text-xs tabular-nums">
                {[
                  { label: 'Running (1s/2s/3s)', value: boundaries.runningRuns, color: 'bg-sky-400' },
                  { label: 'Fours (4s)', value: boundaries.fourRuns, color: 'bg-blue-500' },
                  { label: 'Sixes (6s)', value: boundaries.sixRuns, color: 'bg-amber-400' },
                  { label: 'Extras', value: boundaries.extraRuns, color: 'bg-orange-500' },
                ].map((item) => {
                  const pct = state.runs > 0 ? Math.round((item.value / state.runs) * 100) : 0;
                  return (
                    <div key={item.label} className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-300">{item.label}</span>
                        <span className="font-bold text-white">
                          {item.value} runs ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div className={`h-full ${item.color}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Live MVP / Player of the Match Impact Watch */}
            <div className="lg:col-span-7 bg-[#121826] border border-slate-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-300" />
                <h3 className="text-sm font-bold text-white">Top Performers · MVP Impact Watch</h3>
              </div>
              {topPerformers.length === 0 ? (
                <p className="text-xs text-slate-500 py-4">No player stats recorded yet.</p>
              ) : (
                <div className="divide-y divide-slate-800/80">
                  {topPerformers.map((item, idx) => (
                    <div
                      key={item.player.id}
                      className="py-2 flex items-center justify-between gap-3 tabular-nums"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-5 text-xs font-black text-amber-300">#{idx + 1}</span>
                        <PlayerAvatar
                          name={item.player.name}
                          photoUrl={item.player.photoUrl}
                          primaryColor={item.teamColor}
                          secondaryColor={item.teamColor}
                          showPhoto={true}
                          sizeClass="w-8 h-8 rounded-full"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">
                            {item.player.name}{' '}
                            <span className="text-[10px] font-semibold text-slate-400">
                              ({item.teamShortCode})
                            </span>
                          </p>
                          <p className="text-[11px] text-slate-400 truncate">{item.summary}</p>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded bg-slate-900 border border-slate-700 text-xs font-black text-emerald-300 shrink-0">
                        {item.points} pts
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================= BALL BY BALL LOG ========================= */}
      {subTab === 'ballbyball' && (
        <div className="bg-[#121826] border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">Complete Over &amp; Ball-by-Ball Log</h3>
            <span className="text-xs text-slate-400">
              {allOversDesc.length} over(s) recorded
            </span>
          </div>

          {allOversDesc.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">
              No balls bowled yet. Record deliveries in Studio tab to see ball-by-ball details.
            </p>
          ) : (
            <div className="space-y-3">
              {allOversDesc.map((ov) => (
                <div
                  key={ov.overNumber}
                  className="rounded-xl bg-slate-900/90 border border-slate-800 p-3.5 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-broadcast text-sm font-black">
                        OVER {ov.overNumber}
                      </span>
                      {ov.isCurrent && (
                        <span className="text-[11px] font-bold text-emerald-300 uppercase">
                          In Progress
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-bold text-white tabular-nums">
                      {ov.runs} run{ov.runs !== 1 ? 's' : ''} · {ov.wickets} wkt
                      {ov.wickets !== 1 ? 's' : ''}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {ov.balls.map((b) => {
                      const batName = playerLookup(b.batsmanId)?.shortName || 'BAT';
                      const bowlName = playerLookup(b.bowlerId)?.shortName || 'BOWL';
                      const badgeClass = b.isWicket
                        ? 'bg-red-600 text-white'
                        : b.isSix
                        ? 'bg-amber-400 text-slate-950'
                        : b.isFour
                        ? 'bg-blue-600 text-white'
                        : b.extraType === 'wide' || b.extraType === 'noball'
                        ? 'bg-orange-500 text-white'
                        : b.runsTotal === 0
                        ? 'bg-slate-700 text-slate-200'
                        : 'bg-white text-slate-950';
                      return (
                        <div
                          key={b.id}
                          className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#121826] border border-slate-800"
                        >
                          <span
                            className={`w-7 h-7 rounded font-broadcast text-sm font-black flex items-center justify-center shrink-0 ${badgeClass}`}
                          >
                            {b.ballLabel}
                          </span>
                          <div className="text-[11px] leading-tight">
                            <p className="font-semibold text-white">
                              {bowlName} → {batName}
                            </p>
                            {b.wicketText && (
                              <p className="text-red-300 font-medium">{b.wicketText}</p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ========================= PHASES, PARTNERSHIPS & FOW ========================= */}
      {subTab === 'phases' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 tabular-nums">
            {phases.map((ph) => (
              <div
                key={ph.name}
                className="bg-[#121826] border border-slate-800 rounded-xl p-4 space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    {ph.name}
                  </span>
                  <span className="text-[11px] text-slate-400">{ph.range}</span>
                </div>
                <p className="font-broadcast text-3xl font-black text-white">
                  {ph.runs}/{ph.wickets}
                </p>
                <p className="text-xs text-slate-400">
                  {ballsToOvers(ph.legalBalls)} ov · Run Rate{' '}
                  <strong className="text-sky-300">{ph.runRate}</strong>
                </p>
              </div>
            ))}
          </div>

          {state.firstInnings && (
            <div className="bg-[#121826] border border-slate-800 rounded-xl p-5">
              <h3 className="text-sm font-bold text-white mb-3">Innings Comparison</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 tabular-nums text-xs">
                <div className="p-3.5 rounded-lg bg-slate-900 border border-slate-800 space-y-1">
                  <p className="font-bold text-slate-300 uppercase">
                    1st Innings · {state.teams[state.firstInnings.battingTeamId].name}
                  </p>
                  <p className="font-broadcast text-3xl font-black text-white">
                    {state.firstInnings.runs}/{state.firstInnings.wickets}{' '}
                    <span className="text-lg text-slate-400">
                      ({ballsToOvers(state.firstInnings.balls)})
                    </span>
                  </p>
                  <p className="text-slate-400">
                    4s: {state.firstInnings.fours} · 6s: {state.firstInnings.sixes} · Extras:{' '}
                    {formatTotalExtras(state.firstInnings.extras)}
                  </p>
                </div>
                <div className="p-3.5 rounded-lg bg-slate-900 border border-amber-400/30 space-y-1">
                  <p className="font-bold text-amber-300 uppercase">
                    2nd Innings · {battingTeam.name}
                  </p>
                  <p className="font-broadcast text-3xl font-black text-white">
                    {state.runs}/{state.wickets}{' '}
                    <span className="text-lg text-slate-400">
                      ({ballsToOvers(state.legalBalls)})
                    </span>
                  </p>
                  <p className="text-slate-400">
                    4s: {state.fours} · 6s: {state.sixes} · Extras:{' '}
                    {formatTotalExtras(state.extras)}
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="bg-[#121826] border border-slate-800 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-white">Fall of Wickets Timeline</h3>
            {state.fallOfWickets.length === 0 ? (
              <p className="text-xs text-slate-500">No wickets fallen in this innings yet.</p>
            ) : (
              <div className="space-y-2 tabular-nums">
                {state.fallOfWickets.map((f) => (
                  <div
                    key={f.wicketNumber}
                    className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg bg-slate-900 border border-slate-800 text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <span className="px-2 py-0.5 rounded bg-red-600/25 border border-red-500/40 text-red-200 font-black">
                        {f.score}-{f.wicketNumber}
                      </span>
                      <span className="font-bold text-white">{f.batsmanName}</span>
                      <span className="text-slate-400">
                        {f.runs} ({f.balls}) · {f.dismissalText}
                      </span>
                    </div>
                    <span className="text-amber-300 font-bold">Over {f.over}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================= VENUE, OFFICIALS, PITCH & DRS ========================= */}
      {subTab === 'venue' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-[#121826] border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-amber-300" />
              <h3 className="text-sm font-bold text-white">Match Format, Pitch &amp; Weather</h3>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Match Number / Label</label>
                <input
                  type="text"
                  maxLength={40}
                  value={state.meta.matchNumber}
                  onChange={(e) => onUpdateMeta({ matchNumber: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Format</label>
                <select
                  value={state.meta.matchFormat}
                  onChange={(e) =>
                    onUpdateMeta({ matchFormat: e.target.value as MatchFormat })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                >
                  {MATCH_FORMATS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Powerplay Overs</label>
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={state.meta.powerplayOvers}
                  onChange={(e) =>
                    onUpdateMeta({ powerplayOvers: Math.max(0, Math.min(20, Number(e.target.value) || 0)) })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Avg 1st Inn Par Score</label>
                <input
                  type="number"
                  min={20}
                  max={600}
                  value={state.meta.avgFirstInningsScore}
                  onChange={(e) =>
                    onUpdateMeta({
                      avgFirstInningsScore: Math.max(20, Math.min(600, Number(e.target.value) || 160)),
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Weather Conditions</label>
              <input
                type="text"
                maxLength={120}
                value={state.meta.weather}
                onChange={(e) => onUpdateMeta({ weather: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Pitch Report</label>
              <textarea
                rows={3}
                maxLength={220}
                value={state.meta.pitchReport}
                onChange={(e) => onUpdateMeta({ pitchReport: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          <div className="bg-[#121826] border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-sky-300" />
              <h3 className="text-sm font-bold text-white">Match Officials &amp; DRS Reviews</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">On-Field Umpire 1</label>
                <input
                  type="text"
                  maxLength={50}
                  value={state.meta.umpire1}
                  onChange={(e) => onUpdateMeta({ umpire1: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">On-Field Umpire 2</label>
                <input
                  type="text"
                  maxLength={50}
                  value={state.meta.umpire2}
                  onChange={(e) => onUpdateMeta({ umpire2: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Third / TV Umpire</label>
                <input
                  type="text"
                  maxLength={50}
                  value={state.meta.thirdUmpire}
                  onChange={(e) => onUpdateMeta({ thirdUmpire: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Match Referee</label>
                <input
                  type="text"
                  maxLength={50}
                  value={state.meta.matchReferee}
                  onChange={(e) => onUpdateMeta({ matchReferee: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800 space-y-3">
              <p className="text-xs font-bold text-white">Remaining DRS Reviews</p>
              <div className="grid grid-cols-2 gap-3 tabular-nums">
                <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] text-slate-400">Batting ({battingTeam.shortCode})</p>
                    <p className="font-broadcast text-2xl font-black text-amber-300">
                      {state.meta.drsReviewsBat}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateMeta({ drsReviewsBat: Math.max(0, state.meta.drsReviewsBat - 1) })
                      }
                      className="w-7 h-7 rounded bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center"
                      aria-label="Decrease batting reviews"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateMeta({ drsReviewsBat: Math.min(5, state.meta.drsReviewsBat + 1) })
                      }
                      className="w-7 h-7 rounded bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center"
                      aria-label="Increase batting reviews"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] text-slate-400">Bowling ({bowlingTeam.shortCode})</p>
                    <p className="font-broadcast text-2xl font-black text-sky-300">
                      {state.meta.drsReviewsBowl}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateMeta({ drsReviewsBowl: Math.max(0, state.meta.drsReviewsBowl - 1) })
                      }
                      className="w-7 h-7 rounded bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center"
                      aria-label="Decrease bowling reviews"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateMeta({ drsReviewsBowl: Math.min(5, state.meta.drsReviewsBowl + 1) })
                      }
                      className="w-7 h-7 rounded bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center"
                      aria-label="Increase bowling reviews"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================= POINTS TABLE & H2H ========================= */}
      {subTab === 'table' && (
        <div className="space-y-4">
          {/* Head-to-Head Summary */}
          <div className="bg-[#121826] border border-slate-800 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-white">Head-to-Head Record (Editable)</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Total Matches</label>
                <input
                  type="number"
                  min={0}
                  max={999}
                  value={state.meta.h2hTotal}
                  onChange={(e) =>
                    onUpdateMeta({ h2hTotal: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm font-bold text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  {state.teams.teamA.shortCode} Won
                </label>
                <input
                  type="number"
                  min={0}
                  max={999}
                  value={state.meta.h2hTeamAWins}
                  onChange={(e) =>
                    onUpdateMeta({ h2hTeamAWins: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm font-bold text-amber-300"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  {state.teams.teamB.shortCode} Won
                </label>
                <input
                  type="number"
                  min={0}
                  max={999}
                  value={state.meta.h2hTeamBWins}
                  onChange={(e) =>
                    onUpdateMeta({ h2hTeamBWins: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm font-bold text-sky-300"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">NR / Tied</label>
                <input
                  type="number"
                  min={0}
                  max={999}
                  value={state.meta.h2hNoResult}
                  onChange={(e) =>
                    onUpdateMeta({ h2hNoResult: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm font-bold text-slate-300"
                />
              </div>
            </div>
            <div className="w-full h-3 rounded-full overflow-hidden bg-slate-800 flex">
              <div
                style={{ width: `${h2hAPct}%`, background: state.teams.teamA.primaryColor }}
                className="h-full"
              />
              <div
                style={{ width: `${h2hBPct}%`, background: state.teams.teamB.primaryColor }}
                className="h-full"
              />
            </div>
          </div>

          {/* Points Table */}
          <div className="bg-[#121826] border border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-white">Tournament Points Table (Local)</h3>
              <form onSubmit={handleAddTableRow} className="flex items-center gap-1.5">
                <input
                  type="text"
                  maxLength={40}
                  value={newRowTeam}
                  onChange={(e) => setNewRowTeam(e.target.value)}
                  placeholder="Team name"
                  className="px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-xs text-white w-32"
                />
                <input
                  type="text"
                  maxLength={4}
                  value={newRowCode}
                  onChange={(e) => setNewRowCode(e.target.value.toUpperCase())}
                  placeholder="CODE"
                  className="px-2 py-1.5 rounded bg-slate-900 border border-slate-700 text-xs text-white w-16 uppercase"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add
                </button>
              </form>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs tabular-nums">
                <thead>
                  <tr className="text-left text-slate-400 border-b border-slate-800">
                    <th className="py-2.5 px-4 font-semibold">#</th>
                    <th className="py-2.5 px-3 font-semibold">Team</th>
                    <th className="py-2.5 px-2 text-center font-semibold">M</th>
                    <th className="py-2.5 px-2 text-center font-semibold">W</th>
                    <th className="py-2.5 px-2 text-center font-semibold">L</th>
                    <th className="py-2.5 px-2 text-center font-semibold">NRR</th>
                    <th className="py-2.5 px-2 text-center font-semibold">Pts</th>
                    <th className="py-2.5 px-3 text-right font-semibold" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {sortedTable.map((row, idx) => (
                    <tr key={row.id} className="hover:bg-slate-800/35">
                      <td className="py-2 px-4 font-bold text-amber-300">{idx + 1}</td>
                      <td className="py-2 px-3">
                        <input
                          type="text"
                          value={row.teamName}
                          onChange={(e) => updateRow(row.id, { teamName: e.target.value })}
                          className="bg-transparent text-white font-semibold focus:outline-none focus:underline w-36"
                        />
                      </td>
                      <td className="py-2 px-2 text-center">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={row.played}
                          onChange={(e) =>
                            updateRow(row.id, { played: Math.max(0, Number(e.target.value) || 0) })
                          }
                          className="w-11 text-center rounded bg-slate-900 border border-slate-700 py-1 text-white"
                        />
                      </td>
                      <td className="py-2 px-2 text-center">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={row.won}
                          onChange={(e) =>
                            updateRow(row.id, { won: Math.max(0, Number(e.target.value) || 0) })
                          }
                          className="w-11 text-center rounded bg-slate-900 border border-slate-700 py-1 text-emerald-300"
                        />
                      </td>
                      <td className="py-2 px-2 text-center">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={row.lost}
                          onChange={(e) =>
                            updateRow(row.id, { lost: Math.max(0, Number(e.target.value) || 0) })
                          }
                          className="w-11 text-center rounded bg-slate-900 border border-slate-700 py-1 text-red-300"
                        />
                      </td>
                      <td className="py-2 px-2 text-center">
                        <input
                          type="text"
                          maxLength={10}
                          value={row.nrr}
                          onChange={(e) => updateRow(row.id, { nrr: e.target.value })}
                          className="w-16 text-center rounded bg-slate-900 border border-slate-700 py-1 text-sky-300"
                        />
                      </td>
                      <td className="py-2 px-2 text-center">
                        <input
                          type="number"
                          min={0}
                          max={200}
                          value={row.points}
                          onChange={(e) =>
                            updateRow(row.id, { points: Math.max(0, Number(e.target.value) || 0) })
                          }
                          className="w-12 text-center rounded bg-slate-900 border border-slate-700 py-1 font-black text-amber-300"
                        />
                      </td>
                      <td className="py-2 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => deleteRow(row.id)}
                          className="text-slate-500 hover:text-red-400"
                          aria-label={`Remove ${row.teamName}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================= PLAYING XI COMPARE ========================= */}
      {subTab === 'xi' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {(['teamA', 'teamB'] as const).map((tid) => {
            const team = state.teams[tid];
            return (
              <div
                key={tid}
                className="bg-[#121826] border border-slate-800 rounded-xl overflow-hidden"
              >
                <div
                  className="px-4 py-3 border-b border-slate-800 flex items-center justify-between"
                  style={{ background: `linear-gradient(90deg, ${team.primaryColor}88, transparent)` }}
                >
                  <span className="font-broadcast text-xl font-black text-white uppercase tracking-wide">
                    {team.name} XI
                  </span>
                  <span className="text-xs font-semibold text-white/80">
                    {team.players.length} players
                  </span>
                </div>
                <div className="divide-y divide-slate-800/70">
                  {team.players.map((p) => (
                    <div key={p.id} className="p-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <button
                          type="button"
                          onClick={() => onEditPlayerPhoto(tid, p.id)}
                          className="relative group shrink-0 rounded-full overflow-hidden"
                          title={`Change ${p.name}'s photo`}
                        >
                          <PlayerAvatar
                            name={p.name}
                            photoUrl={p.photoUrl}
                            primaryColor={team.primaryColor}
                            secondaryColor={team.secondaryColor}
                            showPhoto={true}
                            sizeClass="w-10 h-10 rounded-full"
                          />
                          <span className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                            <Camera className="w-3.5 h-3.5 text-amber-300" />
                          </span>
                        </button>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-bold text-white truncate">
                              {p.name}
                            </span>
                            {p.isCaptain && (
                              <span className="text-[10px] font-black text-amber-300">(C)</span>
                            )}
                            {p.isWicketKeeper && (
                              <span className="text-[10px] font-black text-sky-300">(WK)</span>
                            )}
                            {p.jerseyNumber !== undefined && (
                              <span className="text-[10px] text-slate-400">#{p.jerseyNumber}</span>
                            )}
                            <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-bold text-slate-300">
                              {p.role}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            <input
                              type="text"
                              maxLength={32}
                              value={p.battingStyle || ''}
                              placeholder="Batting style"
                              onChange={(e) =>
                                onUpdatePlayer(tid, p.id, { battingStyle: e.target.value })
                              }
                              className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-[11px] text-slate-300 w-32 focus:outline-none focus:border-amber-400"
                            />
                            <input
                              type="text"
                              maxLength={32}
                              value={p.bowlingStyle || ''}
                              placeholder="Bowling style"
                              onChange={(e) =>
                                onUpdatePlayer(tid, p.id, { bowlingStyle: e.target.value })
                              }
                              className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-[11px] text-slate-300 w-36 focus:outline-none focus:border-amber-400"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
