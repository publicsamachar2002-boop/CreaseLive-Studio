import { useState } from 'react';
import { MonitorPlay } from 'lucide-react';
import type { MatchState, StreamOverlayMode } from '../types/cricket';
import {
  ballsToOvers,
  calcCRR,
  calcEcon,
  calcSR,
  formatTotalExtras,
  getMatchEquation,
} from '../utils/cricketMath';
import { getBoundaryBreakdown, getCurrentPhaseLabel, calcWinProbability } from '../utils/matchAnalytics';

interface ScorecardViewProps {
  state: MatchState;
  onShowOnStream: (mode: StreamOverlayMode) => void;
}

export function ScorecardView({ state, onShowOnStream }: ScorecardViewProps) {
  const [viewInnings, setViewInnings] = useState<1 | 2>(state.inningsNumber);
  const effectiveInnings = state.firstInnings ? viewInnings : state.inningsNumber;
  const isViewingFirst = effectiveInnings === 1 && state.firstInnings !== null;

  const battingTeam = isViewingFirst
    ? state.teams[state.firstInnings!.battingTeamId]
    : state.teams[state.battingTeamId];
  const bowlingTeam = isViewingFirst
    ? state.teams[state.firstInnings!.bowlingTeamId]
    : state.teams[state.bowlingTeamId];
  const extras = isViewingFirst ? state.firstInnings!.extras : state.extras;
  const totalExtras = formatTotalExtras(extras);
  const runsDisplay = isViewingFirst ? state.firstInnings!.runs : state.runs;
  const wicketsDisplay = isViewingFirst ? state.firstInnings!.wickets : state.wickets;
  const ballsDisplay = isViewingFirst ? state.firstInnings!.balls : state.legalBalls;
  const foursDisplay = isViewingFirst ? state.firstInnings!.fours : state.fours;
  const sixesDisplay = isViewingFirst ? state.firstInnings!.sixes : state.sixes;
  const boundaries = getBoundaryBreakdown(state);
  const winProb = calcWinProbability(state);

  const battingList = isViewingFirst && state.firstInnings?.playersSnapshot?.batting?.length
    ? state.firstInnings.playersSnapshot.batting
    : battingTeam.players.filter((p) => p.batted || p.id === state.strikerId || p.id === state.nonStrikerId);

  const bowlingList = isViewingFirst && state.firstInnings?.playersSnapshot?.bowling?.length
    ? state.firstInnings.playersSnapshot.bowling
    : bowlingTeam.players.filter((p) => p.bowled || p.id === state.bowlerId);

  const yetToBat = battingTeam.players.filter(
    (p) => !p.batted && p.id !== state.strikerId && p.id !== state.nonStrikerId
  );

  const topBatter = [...battingList].sort((a, b) => b.runs - a.runs)[0];
  const topBowler = [...bowlingList].sort((a, b) => b.wickets - a.wickets || a.runsConceded - b.runsConceded)[0];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white">Full Scorecard</h1>
          <p className="text-sm text-slate-400">
            {state.seriesName} · {state.meta.matchNumber} · {state.venue} · {getMatchEquation(state)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {state.firstInnings && (
            <div className="inline-flex rounded-lg bg-slate-900 border border-slate-800 p-1">
              <button
                type="button"
                onClick={() => setViewInnings(1)}
                className={`px-3 py-1.5 rounded text-xs font-bold ${
                  effectiveInnings === 1 ? 'bg-amber-400 text-slate-950' : 'text-slate-300'
                }`}
              >
                1st Innings
              </button>
              <button
                type="button"
                onClick={() => setViewInnings(2)}
                className={`px-3 py-1.5 rounded text-xs font-bold ${
                  effectiveInnings === 2 ? 'bg-amber-400 text-slate-950' : 'text-slate-300'
                }`}
              >
                2nd Innings
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={() =>
              onShowOnStream(
                state.graphics.streamOverlayMode === 'scorecard' ? 'none' : 'scorecard'
              )
            }
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors ${
              state.graphics.streamOverlayMode === 'scorecard'
                ? 'bg-amber-400 text-slate-950'
                : 'bg-red-600 hover:bg-red-500 text-white'
            }`}
          >
            <MonitorPlay className="w-3.5 h-3.5" />
            {state.graphics.streamOverlayMode === 'scorecard'
              ? 'Hide from Live Stream'
              : 'Flash on Live Stream'}
          </button>
        </div>
      </div>

      {/* Match Highlights Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 tabular-nums">
        <div className="bg-[#121826] border border-slate-800 rounded-xl px-4 py-3">
          <p className="text-[11px] text-slate-400 uppercase font-semibold">Phase &amp; Win %</p>
          <p className="text-sm font-bold text-white mt-0.5">{getCurrentPhaseLabel(state)}</p>
          <p className="text-xs text-amber-300 font-semibold">
            {state.teams[state.battingTeamId].shortCode} {winProb.batPct}% · {state.teams[state.bowlingTeamId].shortCode} {winProb.bowlPct}%
          </p>
        </div>
        <div className="bg-[#121826] border border-slate-800 rounded-xl px-4 py-3">
          <p className="text-[11px] text-slate-400 uppercase font-semibold">Top Scorer</p>
          <p className="text-sm font-bold text-white mt-0.5 truncate">
            {topBatter ? topBatter.name : '—'}
          </p>
          <p className="text-xs text-sky-300 font-semibold">
            {topBatter ? `${topBatter.runs}(${topBatter.balls}) · SR ${calcSR(topBatter.runs, topBatter.balls)}` : 'No stats yet'}
          </p>
        </div>
        <div className="bg-[#121826] border border-slate-800 rounded-xl px-4 py-3">
          <p className="text-[11px] text-slate-400 uppercase font-semibold">Best Bowler</p>
          <p className="text-sm font-bold text-white mt-0.5 truncate">
            {topBowler ? topBowler.name : '—'}
          </p>
          <p className="text-xs text-emerald-300 font-semibold">
            {topBowler ? `${topBowler.wickets}/${topBowler.runsConceded} · Ec ${calcEcon(topBowler.runsConceded, topBowler.ballsBowled)}` : 'No stats yet'}
          </p>
        </div>
        <div className="bg-[#121826] border border-slate-800 rounded-xl px-4 py-3">
          <p className="text-[11px] text-slate-400 uppercase font-semibold">Boundaries &amp; Dots</p>
          <p className="text-sm font-bold text-white mt-0.5">
            {foursDisplay}×4 · {sixesDisplay}×6 ({foursDisplay * 4 + sixesDisplay * 6} runs)
          </p>
          <p className="text-xs text-slate-400">
            Dots {isViewingFirst ? '—' : `${boundaries.dotBalls} (${boundaries.dotPct}%)`}
          </p>
        </div>
      </div>

      {/* Batting Table */}
      <div className="bg-[#121826] border border-slate-800 rounded-xl overflow-hidden">
        <div
          className="px-5 py-3 flex items-center justify-between border-b border-slate-800"
          style={{ background: `linear-gradient(90deg, ${battingTeam.primaryColor}88, transparent)` }}
        >
          <span className="font-broadcast text-xl font-black text-white tracking-wide uppercase">
            {battingTeam.name} Batting
          </span>
          <span className="font-broadcast text-2xl font-black text-amber-300 tabular-nums">
            {runsDisplay}/{wicketsDisplay} ({ballsToOvers(ballsDisplay)} ov · CRR {calcCRR(runsDisplay, ballsDisplay)})
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm tabular-nums">
            <thead>
              <tr className="text-left text-xs text-slate-400 border-b border-slate-800">
                <th className="py-2.5 px-5 font-semibold">Batter</th>
                <th className="py-2.5 px-3 font-semibold">Status</th>
                <th className="py-2.5 px-3 text-right font-semibold">R</th>
                <th className="py-2.5 px-3 text-right font-semibold">B</th>
                <th className="py-2.5 px-3 text-right font-semibold">4s</th>
                <th className="py-2.5 px-3 text-right font-semibold">6s</th>
                <th className="py-2.5 px-5 text-right font-semibold">SR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {battingList.map((p) => {
                  const isActive = !isViewingFirst && (p.id === state.strikerId || p.id === state.nonStrikerId);
                  return (
                    <tr key={p.id} className={isActive ? 'bg-amber-400/10' : 'hover:bg-slate-800/35'}>
                      <td className="py-2.5 px-5 font-semibold text-white whitespace-nowrap">
                        {p.name}
                        {!isViewingFirst && p.id === state.strikerId ? ' *' : ''}
                      </td>
                      <td className="py-2.5 px-3 text-xs text-slate-400">
                        {p.isOut ? p.dismissalText || 'out' : isActive ? 'batting' : 'not out'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-white">{p.runs}</td>
                      <td className="py-2.5 px-3 text-right text-slate-300">{p.balls}</td>
                      <td className="py-2.5 px-3 text-right text-slate-300">{p.fours}</td>
                      <td className="py-2.5 px-3 text-right text-slate-300">{p.sixes}</td>
                      <td className="py-2.5 px-5 text-right text-sky-300">{calcSR(p.runs, p.balls)}</td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <span>
            Extras: <strong className="text-white">{totalExtras}</strong> (WD {extras.wides}, NB {extras.noBalls}, LB {extras.legByes}, B {extras.byes})
          </span>
          {!isViewingFirst && yetToBat.length > 0 && (
            <span>
              Yet to bat: {yetToBat.map((p) => p.shortName).join(', ')}
            </span>
          )}
        </div>
      </div>

      {/* Bowling Table */}
      <div className="bg-[#121826] border border-slate-800 rounded-xl overflow-hidden">
        <div
          className="px-5 py-3 flex items-center justify-between border-b border-slate-800"
          style={{ background: `linear-gradient(90deg, ${bowlingTeam.primaryColor}88, transparent)` }}
        >
          <span className="font-broadcast text-xl font-black text-white tracking-wide uppercase">
            {bowlingTeam.name} Bowling
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm tabular-nums">
            <thead>
              <tr className="text-left text-xs text-slate-400 border-b border-slate-800">
                <th className="py-2.5 px-5 font-semibold">Bowler</th>
                <th className="py-2.5 px-3 text-right font-semibold">O</th>
                <th className="py-2.5 px-3 text-right font-semibold">M</th>
                <th className="py-2.5 px-3 text-right font-semibold">R</th>
                <th className="py-2.5 px-3 text-right font-semibold">W</th>
                <th className="py-2.5 px-3 text-right font-semibold">WD</th>
                <th className="py-2.5 px-3 text-right font-semibold">NB</th>
                <th className="py-2.5 px-5 text-right font-semibold">Econ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {bowlingList.map((p) => (
                  <tr
                    key={p.id}
                    className={!isViewingFirst && p.id === state.bowlerId ? 'bg-fuchsia-500/12' : 'hover:bg-slate-800/35'}
                  >
                    <td className="py-2.5 px-5 font-semibold text-white whitespace-nowrap">
                      {p.name}
                      {!isViewingFirst && p.id === state.bowlerId ? ' *' : ''}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-300">{ballsToOvers(p.ballsBowled)}</td>
                    <td className="py-2.5 px-3 text-right text-slate-300">{p.maidens}</td>
                    <td className="py-2.5 px-3 text-right text-slate-300">{p.runsConceded}</td>
                    <td className="py-2.5 px-3 text-right font-bold text-amber-300">{p.wickets}</td>
                    <td className="py-2.5 px-3 text-right text-slate-400">{p.wides}</td>
                    <td className="py-2.5 px-3 text-right text-slate-400">{p.noBalls}</td>
                    <td className="py-2.5 px-5 text-right text-sky-300">
                      {calcEcon(p.runsConceded, p.ballsBowled)}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Fall of Wickets */}
      {state.fallOfWickets.length > 0 && (
        <div className="bg-[#121826] border border-slate-800 rounded-xl p-5">
          <h3 className="text-sm font-bold text-white mb-3">Fall of Wickets</h3>
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-300 tabular-nums">
            {state.fallOfWickets.map((f) => (
              <span key={f.wicketNumber}>
                <strong className="text-amber-300">
                  {f.score}-{f.wicketNumber}
                </strong>{' '}
                {f.batsmanName} ({f.over})
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
