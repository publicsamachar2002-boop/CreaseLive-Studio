import { useState } from 'react';
import { Camera, FolderPlus, Plus, Trash2, Upload, Users } from 'lucide-react';
import type { MatchState, Player, PlayerRole, Team } from '../types/cricket';
import { compressImageToDataUrl, getShortName } from '../utils/cricketMath';
import { sanitizeText, validateImageFile } from '../utils/security';
import { PlayerAvatar } from './PlayerAvatar';

interface SquadManagerProps {
  state: MatchState;
  onUpdateTeam: (teamId: 'teamA' | 'teamB', patch: Partial<Team>) => void;
  onUpdatePlayer: (teamId: 'teamA' | 'teamB', playerId: string, patch: Partial<Player>) => void;
  onAddPlayer: (teamId: 'teamA' | 'teamB', name: string, role: PlayerRole) => void;
  onBulkAddPlayers: (teamId: 'teamA' | 'teamB', names: string[]) => void;
  onDeletePlayer: (teamId: 'teamA' | 'teamB', playerId: string) => void;
  onAssignRoleOnStream: (slot: 'striker' | 'nonStriker' | 'bowler', playerId: string) => void;
  onEditPlayerPhoto?: (teamId: 'teamA' | 'teamB', playerId: string) => void;
  onEditTeamLogo?: (teamId: 'teamA' | 'teamB') => void;
  onOpenTeamLibrary: (teamId: 'teamA' | 'teamB', initialTab?: 'create' | 'saved') => void;
  onSaveTeamToLibrary: (teamId: 'teamA' | 'teamB') => void;
}

export function SquadManager({
  state,
  onUpdateTeam,
  onUpdatePlayer,
  onAddPlayer,
  onBulkAddPlayers,
  onDeletePlayer,
  onAssignRoleOnStream,
  onEditPlayerPhoto,
  onEditTeamLogo,
  onOpenTeamLibrary,
  onSaveTeamToLibrary,
}: SquadManagerProps) {
  const [activeTeamId, setActiveTeamId] = useState<'teamA' | 'teamB'>('teamA');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<PlayerRole>('BAT');
  const [showBulkBox, setShowBulkBox] = useState(false);
  const [bulkText, setBulkText] = useState('');

  const team = state.teams[activeTeamId];
  const isBattingTeam = state.battingTeamId === activeTeamId;

  const handlePhotoUpload = async (playerId: string, file: File) => {
    const check = validateImageFile(file);
    if (!check.ok) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, 260, 0.82);
      onUpdatePlayer(activeTeamId, playerId, { photoUrl: dataUrl });
    } catch {
      // ignore invalid file
    }
  };

  const handleLogoUpload = async (file: File) => {
    const check = validateImageFile(file);
    if (!check.ok) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, 220, 0.85);
      onUpdateTeam(activeTeamId, { logoUrl: dataUrl });
    } catch {
      // ignore invalid file
    }
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onAddPlayer(activeTeamId, newName.trim(), newRole);
    setNewName('');
  };

  const handleBulkSubmit = () => {
    const names = bulkText
      .split('\n')
      .map((l) => sanitizeText(l.replace(/^\d+[.)\s-]+/, ''), 48))
      .filter(Boolean);
    if (names.length === 0) return;
    onBulkAddPlayers(activeTeamId, names);
    setBulkText('');
    setShowBulkBox(false);
  };

  return (
    <div className="space-y-4">
      {/* Header + Team Switcher + Library Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white">Teams, Logos &amp; Squads</h1>
          <p className="text-sm text-slate-400">
            Upload your own team flag/logo, edit names and colors, create new teams, and manage player photos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenTeamLibrary(activeTeamId, 'create')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Create New Team
          </button>
          <button
            type="button"
            onClick={() => onOpenTeamLibrary(activeTeamId, 'saved')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0"
          >
            <Users className="w-4 h-4" />
            My Teams
          </button>
        </div>
      </div>

      {/* Team A / B switcher */}
      <div className="flex flex-wrap items-center gap-2">
        {(['teamA', 'teamB'] as const).map((tid) => {
          const t = state.teams[tid];
          return (
            <button
              key={tid}
              type="button"
              onClick={() => setActiveTeamId(tid)}
              className={`inline-flex items-center gap-2.5 px-4 py-2 rounded-xl text-sm font-bold border transition-colors ${
                activeTeamId === tid
                  ? 'bg-amber-400/15 border-amber-400 text-white'
                  : 'bg-[#121826] border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              {t.logoUrl ? (
                <img
                  src={t.logoUrl}
                  alt={t.name}
                  className="w-7 h-7 rounded object-cover border border-white/60"
                />
              ) : (
                <div
                  className="w-8 h-6 rounded border border-white/60 flex items-center justify-center shrink-0"
                  style={{
                    background: `linear-gradient(145deg, ${t.secondaryColor}, ${t.primaryColor})`,
                  }}
                >
                  <span className="font-broadcast text-[11px] font-black text-white leading-none">
                    {t.shortCode.slice(0, 3)}
                  </span>
                </div>
              )}
              <span>
                {tid === 'teamA' ? 'Team A' : 'Team B'}: {t.shortCode} · {t.name} ({t.players.length})
              </span>
            </button>
          );
        })}
      </div>

      {/* Inline Active Team Editor Card */}
      <div className="bg-[#121826] border border-slate-800 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center gap-4">
        <div className="flex items-center gap-3 shrink-0">
          {team.logoUrl ? (
            <img
              src={team.logoUrl}
              alt={team.name}
              className="w-16 h-14 rounded-lg object-cover border-2 border-white/75"
            />
          ) : (
            <div
              className="w-16 h-14 rounded-lg border-2 border-white/75 flex items-center justify-center shadow"
              style={{
                background: `linear-gradient(145deg, ${team.secondaryColor}, ${team.primaryColor})`,
              }}
            >
              <span className="font-broadcast text-xl font-black text-white uppercase">
                {team.shortCode.slice(0, 3)}
              </span>
            </div>
          )}
          <div className="space-y-1.5">
            {onEditTeamLogo ? (
              <button
                type="button"
                onClick={() => onEditTeamLogo(activeTeamId)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-xs font-bold text-slate-950"
              >
                <Upload className="w-3.5 h-3.5" />
                {team.logoUrl ? 'Edit Flag / Logo' : 'Upload Flag / Logo'}
              </button>
            ) : (
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-xs font-bold text-slate-950 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                Upload Flag / Logo
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleLogoUpload(file);
                  }}
                />
              </label>
            )}
            {team.logoUrl && (
              <button
                type="button"
                onClick={() => onUpdateTeam(activeTeamId, { logoUrl: undefined })}
                className="block text-xs text-red-400 hover:text-red-300 font-semibold"
              >
                Remove image
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 grid grid-cols-2 sm:grid-cols-12 gap-2.5 items-end">
          <div className="col-span-2 sm:col-span-5">
            <label className="block text-[11px] text-slate-400 mb-1">Edit Team Name</label>
            <input
              type="text"
              maxLength={40}
              value={team.name}
              onChange={(e) => onUpdateTeam(activeTeamId, { name: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm font-bold text-white focus:outline-none focus:border-amber-400"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] text-slate-400 mb-1">Code</label>
            <input
              type="text"
              maxLength={4}
              value={team.shortCode}
              onChange={(e) =>
                onUpdateTeam(activeTeamId, { shortCode: e.target.value.toUpperCase() })
              }
              className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm font-bold text-white uppercase focus:outline-none focus:border-amber-400"
            />
          </div>
          <div className="flex items-center gap-2 sm:col-span-3 pb-1">
            <label className="flex items-center gap-1 text-[11px] text-slate-300">
              <input
                type="color"
                value={team.primaryColor}
                onChange={(e) => onUpdateTeam(activeTeamId, { primaryColor: e.target.value })}
                className="w-7 h-7 rounded bg-transparent cursor-pointer border-0"
              />
              Main
            </label>
            <label className="flex items-center gap-1 text-[11px] text-slate-300">
              <input
                type="color"
                value={team.secondaryColor}
                onChange={(e) => onUpdateTeam(activeTeamId, { secondaryColor: e.target.value })}
                className="w-7 h-7 rounded bg-transparent cursor-pointer border-0"
              />
              Accent
            </label>
          </div>
          <div className="col-span-2 sm:col-span-2 flex justify-end">
            <button
              type="button"
              onClick={() => onSaveTeamToLibrary(activeTeamId)}
              className="inline-flex items-center justify-center gap-1.5 w-full px-3 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold whitespace-nowrap"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              Save Team
            </button>
          </div>
        </div>
      </div>

      {/* Add single player + toggle Bulk Add */}
      <form
        onSubmit={handleAdd}
        className="bg-[#121826] border border-slate-800 rounded-xl p-4 space-y-3"
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="text"
            maxLength={48}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder={`Add new player to ${team.name}...`}
            className="flex-1 min-w-[200px] px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
          />
          <select
            value={newRole}
            onChange={(e) => setNewRole(e.target.value as PlayerRole)}
            className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white"
          >
            <option value="BAT">Batter (BAT)</option>
            <option value="BOWL">Bowler (BOWL)</option>
            <option value="AR">All-Rounder (AR)</option>
            <option value="WK">Wicket-Keeper (WK)</option>
          </select>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add Player
          </button>
          <button
            type="button"
            onClick={() => setShowBulkBox((v) => !v)}
            className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-sky-300 whitespace-nowrap shrink-0"
          >
            {showBulkBox ? 'Close Bulk Add' : 'Paste 11 Players'}
          </button>
        </div>

        {showBulkBox && (
          <div className="pt-2 border-t border-slate-800 space-y-2">
            <p className="text-[11px] text-slate-400">
              Paste player names one per line — they will be added to <strong>{team.name}</strong> instantly.
            </p>
            <textarea
              rows={5}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder={`Player 1\nPlayer 2\nPlayer 3...`}
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white font-mono focus:outline-none focus:border-amber-400"
            />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleBulkSubmit}
                className="px-4 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold"
              >
                Add All Listed Players
              </button>
            </div>
          </div>
        )}
      </form>

      {/* Player grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {team.players.map((p) => {
          const isStriker = state.strikerId === p.id;
          const isNonStriker = state.nonStrikerId === p.id;
          const isBowler = state.bowlerId === p.id;

          return (
            <div
              key={p.id}
              className={`bg-[#121826] border rounded-xl p-3 flex items-start gap-3 transition-colors ${
                isStriker || isNonStriker || isBowler
                  ? 'border-amber-400/70'
                  : 'border-slate-800'
              }`}
            >
              {/* Photo edit / upload target */}
              {onEditPlayerPhoto ? (
                <button
                  type="button"
                  onClick={() => onEditPlayerPhoto(activeTeamId, p.id)}
                  className="group relative cursor-pointer shrink-0 rounded-lg overflow-hidden"
                  title="Edit / Upload player photo"
                >
                  <PlayerAvatar
                    name={p.name}
                    photoUrl={p.photoUrl}
                    primaryColor={team.primaryColor}
                    secondaryColor={team.secondaryColor}
                    sizeClass="w-16 h-16 rounded-lg"
                  />
                  <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                    <Camera className="w-5 h-5 text-white" />
                  </div>
                </button>
              ) : (
                <label className="group relative cursor-pointer shrink-0 rounded-lg overflow-hidden">
                  <PlayerAvatar
                    name={p.name}
                    photoUrl={p.photoUrl}
                    primaryColor={team.primaryColor}
                    secondaryColor={team.secondaryColor}
                    sizeClass="w-16 h-16 rounded-lg"
                  />
                  <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                    <Camera className="w-5 h-5 text-white" />
                  </div>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handlePhotoUpload(p.id, file);
                    }}
                  />
                </label>
              )}

              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    maxLength={48}
                    value={p.name}
                    onChange={(e) =>
                      onUpdatePlayer(activeTeamId, p.id, {
                        name: e.target.value,
                        shortName: getShortName(e.target.value),
                      })
                    }
                    className="flex-1 min-w-0 px-2 py-1 rounded bg-slate-900 border border-slate-700/80 text-sm font-bold text-white focus:outline-none focus:border-amber-400"
                  />
                  <button
                    type="button"
                    onClick={() => onDeletePlayer(activeTeamId, p.id)}
                    className="p-1.5 rounded text-slate-500 hover:text-red-400 hover:bg-slate-800 shrink-0"
                    aria-label="Remove player"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs">
                  <div className="flex items-center gap-1">
                    <select
                      value={p.role}
                      onChange={(e) =>
                        onUpdatePlayer(activeTeamId, p.id, { role: e.target.value as PlayerRole })
                      }
                      className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-[11px] font-semibold text-slate-300"
                    >
                      <option value="BAT">BAT</option>
                      <option value="BOWL">BOWL</option>
                      <option value="AR">AR</option>
                      <option value="WK">WK</option>
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdatePlayer(activeTeamId, p.id, { isCaptain: !p.isCaptain })
                      }
                      className={`px-1.5 py-0.5 rounded text-[10px] font-black border ${
                        p.isCaptain
                          ? 'bg-amber-400 text-slate-950 border-amber-300'
                          : 'bg-slate-900 text-slate-400 border-slate-700'
                      }`}
                      title="Toggle Captain"
                    >
                      C
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdatePlayer(activeTeamId, p.id, { isWicketKeeper: !p.isWicketKeeper })
                      }
                      className={`px-1.5 py-0.5 rounded text-[10px] font-black border ${
                        p.isWicketKeeper
                          ? 'bg-sky-500 text-white border-sky-400'
                          : 'bg-slate-900 text-slate-400 border-slate-700'
                      }`}
                      title="Toggle Wicket Keeper"
                    >
                      WK
                    </button>
                  </div>

                  <span className="text-[11px] text-slate-400 tabular-nums">
                    {isBattingTeam
                      ? `${p.runs}(${p.balls})`
                      : `${p.wickets}-${p.runsConceded}`}
                  </span>
                </div>

                {/* Quick assign buttons */}
                <div className="flex flex-wrap items-center gap-1 pt-0.5">
                  {isBattingTeam ? (
                    <>
                      <button
                        type="button"
                        onClick={() => onAssignRoleOnStream('striker', p.id)}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          isStriker
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                        }`}
                      >
                        {isStriker ? 'On Strike *' : 'Set Striker'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onAssignRoleOnStream('nonStriker', p.id)}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          isNonStriker
                            ? 'bg-sky-500 text-white'
                            : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                        }`}
                      >
                        {isNonStriker ? 'Non-Striker' : 'Set Non-Str'}
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onAssignRoleOnStream('bowler', p.id)}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        isBowler
                          ? 'bg-fuchsia-500 text-white'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                      }`}
                    >
                      {isBowler ? 'Active Bowler' : 'Set Bowler'}
                    </button>
                  )}
                  {p.photoUrl && (
                    <button
                      type="button"
                      onClick={() => onUpdatePlayer(activeTeamId, p.id, { photoUrl: undefined })}
                      className="text-[10px] text-slate-400 hover:text-red-300 ml-auto"
                    >
                      Clear photo
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
