import { useRef, useState } from 'react';
import { Check, Copy, Download, ExternalLink, Plus, RotateCcw, ShieldCheck, Smartphone, Trash2, Upload } from 'lucide-react';
import type { MatchState, Team } from '../types/cricket';
import { TEAM_COLOR_PRESETS } from '../data/defaults';
import { compressImageToDataUrl } from '../utils/cricketMath';
import { validateImageFile } from '../utils/security';
import { isNativeTtsAvailable } from '../utils/commentary';

const DIRECT_APK_URL =
  'https://github.com/publicsamachar2002-boop/CreaseLive-Studio/releases/download/latest-apk/CreaseLive-Studio.apk';
const RELEASES_PAGE_URL =
  'https://github.com/publicsamachar2002-boop/CreaseLive-Studio/releases/latest';
const ACTIONS_PAGE_URL =
  'https://github.com/publicsamachar2002-boop/CreaseLive-Studio/actions';

interface PreMatchSetupProps {
  state: MatchState;
  onUpdateMatch: (patch: Partial<MatchState>) => void;
  onUpdateTeam: (teamId: 'teamA' | 'teamB', patch: Partial<Team>) => void;
  onEditTeamLogo?: (teamId: 'teamA' | 'teamB') => void;
  onOpenTeamLibrary: (teamId: 'teamA' | 'teamB', initialTab?: 'create' | 'saved') => void;
  onExportJson: () => void;
  onImportJson: (jsonText: string) => void;
  onResetFreshMatch: () => void;
  onLoadDemoMatch: () => void;
  onWipeLocalData: () => void;
}

export function PreMatchSetup({
  state,
  onUpdateMatch,
  onUpdateTeam,
  onEditTeamLogo,
  onOpenTeamLibrary,
  onExportJson,
  onImportJson,
  onResetFreshMatch,
  onLoadDemoMatch,
  onWipeLocalData,
}: PreMatchSetupProps) {
  const [copiedKey, setCopiedKey] = useState<'title' | 'desc' | 'apk' | null>(null);
  const [confirmWipe, setConfirmWipe] = useState(false);
  const importRef = useRef<HTMLInputElement | null>(null);
  const isNativeApp = isNativeTtsAvailable();

  const ytTitle = `${state.teams.teamA.shortCode} vs ${state.teams.teamB.shortCode} Live Score | ${state.teams.teamA.name} vs ${state.teams.teamB.name} | ${state.seriesName}`;
  const ytDesc = `Watch ${state.teams.teamA.name} vs ${state.teams.teamB.name} live scorecard updates ball-by-ball with live commentary on ${state.channelName} (${state.channelHandle}).\n\nVenue: ${state.venue}\nFormat: ${state.totalOvers} Overs\nToss: ${state.tossText}\n\n#${state.teams.teamA.shortCode}vs${state.teams.teamB.shortCode} #CricketLive #LiveScore #${state.seriesName.replace(/\s+/g, '')}`;

  const copyText = (text: string, key: 'title' | 'desc' | 'apk') => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleLogoUpload = async (teamId: 'teamA' | 'teamB', file: File) => {
    const check = validateImageFile(file);
    if (!check.ok) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, 220, 0.85);
      onUpdateTeam(teamId, { logoUrl: dataUrl });
    } catch {
      // ignore invalid image
    }
  };

  const renderTeamEditor = (teamId: 'teamA' | 'teamB', label: string) => {
    const team = state.teams[teamId];
    return (
      <div className="bg-[#121826] border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">{label}</h3>
          <button
            type="button"
            onClick={() =>
              onUpdateMatch({
                battingTeamId: teamId,
                bowlingTeamId: teamId === 'teamA' ? 'teamB' : 'teamA',
              })
            }
            className={`px-2.5 py-1 rounded text-[11px] font-bold transition-colors ${
              state.battingTeamId === teamId
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            {state.battingTeamId === teamId ? 'Currently Batting' : 'Set Batting'}
          </button>
        </div>

        <div className="flex items-center gap-4">
          <div
            className="relative w-16 h-14 rounded-xl overflow-hidden border-2 border-dashed border-slate-500 flex items-center justify-center shrink-0"
            style={{
              background: team.logoUrl
                ? '#0f172a'
                : `linear-gradient(145deg, ${team.secondaryColor}, ${team.primaryColor})`,
            }}
          >
            {team.logoUrl ? (
              <img src={team.logoUrl} alt={team.name} className="w-full h-full object-cover" />
            ) : (
              <span className="font-broadcast text-xl font-black text-white uppercase">
                {team.shortCode.slice(0, 3)}
              </span>
            )}
          </div>
          <div className="flex-1 space-y-1.5">
            <p className="text-xs font-semibold text-slate-200">Your Team Flag / Logo</p>
            <div className="flex flex-wrap items-center gap-2">
              {onEditTeamLogo ? (
                <button
                  type="button"
                  onClick={() => onEditTeamLogo(teamId)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {team.logoUrl ? 'Edit Flag / Logo' : 'Upload Flag / Logo'}
                </button>
              ) : (
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  Upload Flag / Logo
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleLogoUpload(teamId, file);
                    }}
                  />
                </label>
              )}
              <button
                type="button"
                onClick={() => onOpenTeamLibrary(teamId, 'create')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600/90 hover:bg-emerald-500 text-white text-xs font-bold"
              >
                <Plus className="w-3.5 h-3.5" />
                New Team
              </button>
            </div>
            {team.logoUrl && (
              <button
                type="button"
                onClick={() => onUpdateTeam(teamId, { logoUrl: undefined })}
                className="text-xs text-red-400 hover:text-red-300 font-semibold"
              >
                Remove image
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2">
            <label className="block text-xs text-slate-400 mb-1">Full Name</label>
            <input
              type="text"
              value={team.name}
              onChange={(e) => onUpdateTeam(teamId, { name: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-400"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Short Code</label>
            <input
              type="text"
              maxLength={4}
              value={team.shortCode}
              onChange={(e) => onUpdateTeam(teamId, { shortCode: e.target.value.toUpperCase() })}
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm font-bold text-white uppercase focus:outline-none focus:border-amber-400"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-slate-400 mb-1.5">Broadcast Jersey Colors</label>
          <div className="flex items-center gap-3 mb-2">
            <label className="flex items-center gap-1.5 text-xs text-slate-300">
              <input
                type="color"
                value={team.primaryColor}
                onChange={(e) => onUpdateTeam(teamId, { primaryColor: e.target.value })}
                className="w-7 h-7 rounded bg-transparent cursor-pointer border-0"
              />
              Primary
            </label>
            <label className="flex items-center gap-1.5 text-xs text-slate-300">
              <input
                type="color"
                value={team.secondaryColor}
                onChange={(e) => onUpdateTeam(teamId, { secondaryColor: e.target.value })}
                className="w-7 h-7 rounded bg-transparent cursor-pointer border-0"
              />
              Accent
            </label>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {TEAM_COLOR_PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() =>
                  onUpdateTeam(teamId, {
                    primaryColor: preset.primary,
                    secondaryColor: preset.secondary,
                    textColor: preset.text,
                  })
                }
                title={preset.name}
                className="w-6 h-6 rounded-full border border-white/40 hover:scale-110 transition-transform"
                style={{ background: `linear-gradient(135deg, ${preset.primary}, ${preset.secondary})` }}
              />
            ))}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header action bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white">Pre-Match Setup</h1>
          <p className="text-sm text-slate-400">
            Configure teams, colors, target score, and YouTube details before going live. Changes auto-save locally.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExportJson}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100"
          >
            <Download className="w-3.5 h-3.5" />
            Save Preset
          </button>
          <button
            type="button"
            onClick={() => importRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100"
          >
            <Upload className="w-3.5 h-3.5" />
            Load Preset
          </button>
          <input
            ref={importRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const reader = new FileReader();
              reader.onload = () => onImportJson(String(reader.result));
              reader.readAsText(file);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={onResetFreshMatch}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-red-600/20 hover:bg-red-600/35 border border-red-500/40 text-red-200"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Fresh 0/0 Match
          </button>
          <button
            type="button"
            onClick={onLoadDemoMatch}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200"
          >
            Restore Demo
          </button>
        </div>
      </div>

      {/* Direct 1-Tap Android APK Download (hidden when already inside native APK) */}
      {!isNativeApp && (
        <div className="bg-emerald-950/40 border border-emerald-500/40 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center shrink-0">
              <Smartphone className="w-4.5 h-4.5 text-emerald-300" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white leading-tight">
                Android APK Download (1-Tap · No ZIP)
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                Pehle GitHub Actions build green (✅) hone dein, phir seedha <span className="font-mono text-emerald-200">CreaseLive-Studio.apk</span> download karein (bina ZIP extract kiye).
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={DIRECT_APK_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Download APK
            </a>
            <button
              type="button"
              onClick={() => copyText(DIRECT_APK_URL, 'apk')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-100 whitespace-nowrap"
            >
              {copiedKey === 'apk' ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedKey === 'apk' ? 'Link Copied' : 'Copy Link'}
            </button>
            <a
              href={ACTIONS_PAGE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-300 whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Build Status
            </a>
            <a
              href={RELEASES_PAGE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-300 whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Releases
            </a>
          </div>
        </div>
      )}

      {/* Team Editors */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {renderTeamEditor('teamA', 'Team A')}
        {renderTeamEditor('teamB', 'Team B')}
      </div>

      {/* Match Info & Manual Overrides */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-[#121826] border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-bold text-white">Match &amp; Channel Details</h3>
            {state.channelLogoUrl && (
              <img
                src={state.channelLogoUrl}
                alt={state.channelName}
                className="h-9 w-auto rounded border border-slate-700 bg-slate-950 object-contain"
              />
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Series / Tournament</label>
              <input
                type="text"
                value={state.seriesName}
                onChange={(e) => onUpdateMatch({ seriesName: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-400"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Stadium / Venue</label>
              <input
                type="text"
                value={state.venue}
                onChange={(e) => onUpdateMatch({ venue: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-400"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Your YouTube Channel Handle</label>
              <input
                type="text"
                value={state.channelHandle}
                onChange={(e) => onUpdateMatch({ channelHandle: e.target.value })}
                placeholder="@YourChannel"
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-400"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Total Overs</label>
              <div className="flex items-center gap-1.5">
                {[5, 10, 20, 50].map((ov) => (
                  <button
                    key={ov}
                    type="button"
                    onClick={() => onUpdateMatch({ totalOvers: ov })}
                    className={`px-2.5 py-2 rounded-lg text-xs font-bold border ${
                      state.totalOvers === ov
                        ? 'bg-amber-400 text-slate-950 border-amber-300'
                        : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                    }`}
                  >
                    {ov}
                  </button>
                ))}
                <input
                  type="number"
                  min={1}
                  max={90}
                  value={state.totalOvers}
                  onChange={(e) =>
                    onUpdateMatch({ totalOvers: Math.max(1, Number(e.target.value) || 20) })
                  }
                  className="w-16 px-2 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white text-center tabular-nums"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Toss Info / Ticker Note</label>
            <input
              type="text"
              value={state.tossText}
              onChange={(e) => onUpdateMatch({ tossText: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-400"
            />
          </div>

          <div className="pt-3 border-t border-slate-800">
            <h4 className="text-xs font-bold text-slate-300 mb-2">
              Quick Score Correction (Manual Sync with Live Match)
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 tabular-nums">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Innings</label>
                <select
                  value={state.inningsNumber}
                  onChange={(e) =>
                    onUpdateMatch({ inningsNumber: Number(e.target.value) as 1 | 2 })
                  }
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                >
                  <option value={1}>1st Innings</option>
                  <option value={2}>2nd Innings</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Runs</label>
                <input
                  type="number"
                  min={0}
                  value={state.runs}
                  onChange={(e) => onUpdateMatch({ runs: Math.max(0, Number(e.target.value) || 0) })}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Wickets</label>
                <input
                  type="number"
                  min={0}
                  max={10}
                  value={state.wickets}
                  onChange={(e) =>
                    onUpdateMatch({ wickets: Math.min(10, Math.max(0, Number(e.target.value) || 0)) })
                  }
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Legal Balls</label>
                <input
                  type="number"
                  min={0}
                  value={state.legalBalls}
                  onChange={(e) =>
                    onUpdateMatch({ legalBalls: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Target</label>
                <input
                  type="number"
                  min={0}
                  value={state.targetScore ?? ''}
                  placeholder="Auto"
                  onChange={(e) =>
                    onUpdateMatch({
                      targetScore: e.target.value ? Math.max(1, Number(e.target.value)) : null,
                    })
                  }
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                />
              </div>
            </div>
          </div>
        </div>

        {/* YouTube Title & Description Generator */}
        <div className="lg:col-span-5 bg-[#121826] border border-slate-800 rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-white">YouTube Live Title & Description</h3>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs text-slate-400">Ready-to-Paste Stream Title</label>
              <button
                type="button"
                onClick={() => copyText(ytTitle, 'title')}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-300 hover:text-amber-200"
              >
                {copiedKey === 'title' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                {copiedKey === 'title' ? 'Copied' : 'Copy'}
              </button>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 leading-relaxed">
              {ytTitle}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs text-slate-400">Stream Description & Hashtags</label>
              <button
                type="button"
                onClick={() => copyText(ytDesc, 'desc')}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-300 hover:text-amber-200"
              >
                {copiedKey === 'desc' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                {copiedKey === 'desc' ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre className="p-2.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-300 font-sans whitespace-pre-wrap leading-relaxed">
              {ytDesc}
            </pre>
          </div>
        </div>
      </div>

      {/* Privacy & Local Data Controls */}
      <div className="bg-[#121826] border border-slate-800 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-white">Local-Only Privacy &amp; Security</h3>
            <p className="text-xs text-slate-400 mt-0.5 max-w-xl">
              Your match data, player photos, camera feed, and voice commentary stay inside your browser—nothing is uploaded to external servers, and no API keys are required.
            </p>
          </div>
        </div>
        {confirmWipe ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmWipe(false)}
              className="px-3 py-1.5 rounded-lg bg-slate-800 text-xs font-semibold text-slate-200"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onWipeLocalData();
                setConfirmWipe(false);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-bold text-white"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Confirm Wipe
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmWipe(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-600/15 hover:bg-red-600/30 border border-red-500/40 text-xs font-semibold text-red-200"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear All Local Data
          </button>
        )}
      </div>
    </div>
  );
}
