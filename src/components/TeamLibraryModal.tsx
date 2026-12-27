import { useEffect, useState } from 'react';
import { Check, FolderHeart, Plus, Trash2, Upload, X } from 'lucide-react';
import type { PlayerRole, SavedTeamPreset } from '../types/cricket';
import { compressImageToDataUrl } from '../utils/cricketMath';
import { sanitizeText, validateImageFile } from '../utils/security';

interface TeamLibraryModalProps {
  open: boolean;
  initialTab?: 'create' | 'saved';
  targetTeamId: 'teamA' | 'teamB';
  savedTeams: SavedTeamPreset[];
  onClose: () => void;
  onApplyPresetToSlot: (
    slot: 'teamA' | 'teamB',
    preset: {
      name: string;
      shortCode: string;
      primaryColor: string;
      secondaryColor: string;
      textColor: string;
      logoUrl?: string;
      players?: SavedTeamPreset['players'];
    },
    replaceSquad: boolean
  ) => void;
  onSaveCustomTeam: (team: SavedTeamPreset) => void;
  onDeleteCustomTeam: (id: string) => void;
}

function parseBulkPlayers(text: string): SavedTeamPreset['players'] {
  const lines = text
    .split('\n')
    .map((l) => sanitizeText(l.replace(/^\d+[.)\s-]+/, ''), 48))
    .filter(Boolean)
    .slice(0, 22);

  return lines.map((line, idx) => {
    const role: PlayerRole =
      idx === 0 || idx === 1 || idx === 2 || idx === 3
        ? 'BAT'
        : idx === 4
        ? 'WK'
        : idx <= 6
        ? 'AR'
        : 'BOWL';
    return {
      name: line,
      role,
      isCaptain: idx === 0,
      isWicketKeeper: role === 'WK',
    };
  });
}

export function TeamLibraryModal({
  open,
  initialTab = 'create',
  targetTeamId,
  savedTeams,
  onClose,
  onApplyPresetToSlot,
  onSaveCustomTeam,
  onDeleteCustomTeam,
}: TeamLibraryModalProps) {
  const [tab, setTab] = useState<'create' | 'saved'>(initialTab);
  const [slot, setSlot] = useState<'teamA' | 'teamB'>(targetTeamId);
  const [replaceSquad, setReplaceSquad] = useState(true);

  // Create New Team form
  const [newName, setNewName] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newPrimary, setNewPrimary] = useState('#1d4ed8');
  const [newSecondary, setNewSecondary] = useState('#38bdf8');
  const [newLogoUrl, setNewLogoUrl] = useState<string | undefined>(undefined);
  const [bulkNames, setBulkNames] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [justSavedMsg, setJustSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setSlot(targetTeamId);
      setTab(initialTab);
      setUploadError(null);
      setJustSavedMsg(null);
    }
  }, [open, targetTeamId, initialTab]);

  if (!open) return null;

  const handleLogoFile = async (file: File) => {
    const check = validateImageFile(file);
    if (!check.ok) {
      setUploadError(check.reason);
      return;
    }
    try {
      setUploadError(null);
      const dataUrl = await compressImageToDataUrl(file, 260, 0.88);
      setNewLogoUrl(dataUrl);
    } catch {
      setUploadError('Could not process image. Try a JPG, PNG, or WebP.');
    }
  };

  const handleCreateSubmit = (loadImmediately: boolean) => {
    const cleanName = sanitizeText(newName, 40);
    if (!cleanName) {
      setUploadError('Please enter a Team Name first');
      return;
    }
    const cleanCode = (sanitizeText(newCode, 4) || cleanName.slice(0, 3)).toUpperCase();
    const parsedPlayers = parseBulkPlayers(bulkNames);

    const created: SavedTeamPreset = {
      id: `custom-${Date.now()}`,
      name: cleanName,
      shortCode: cleanCode,
      primaryColor: newPrimary,
      secondaryColor: newSecondary,
      textColor: '#ffffff',
      logoUrl: newLogoUrl,
      players: parsedPlayers,
    };

    onSaveCustomTeam(created);
    if (loadImmediately) {
      onApplyPresetToSlot(slot, created, parsedPlayers.length >= 2);
      onClose();
    } else {
      setJustSavedMsg(`Saved "${cleanName}" to My Teams!`);
      setNewName('');
      setNewCode('');
      setBulkNames('');
      setNewLogoUrl(undefined);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-3xl max-h-[90vh] bg-[#121826] border border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white">
              Create &amp; Manage Custom Teams
            </h2>
            <p className="text-xs text-slate-400">
              Upload your own team flag or logo, pick colors, and save your full squad
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-slate-900 border border-slate-800 rounded-lg p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setSlot('teamA')}
                className={`px-2.5 py-1 rounded ${
                  slot === 'teamA' ? 'bg-amber-400 text-slate-950' : 'text-slate-300'
                }`}
              >
                Team A
              </button>
              <button
                type="button"
                onClick={() => setSlot('teamB')}
                className={`px-2.5 py-1 rounded ${
                  slot === 'teamB' ? 'bg-amber-400 text-slate-950' : 'text-slate-300'
                }`}
              >
                Team B
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-5 pt-3 flex flex-wrap items-center gap-2 border-b border-slate-800 pb-3">
          <button
            type="button"
            onClick={() => setTab('create')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-bold ${
              tab === 'create'
                ? 'bg-emerald-500 text-slate-950'
                : 'bg-slate-900 text-slate-300 hover:text-white border border-slate-800'
            }`}
          >
            <Plus className="w-4 h-4" />
            Create New Team
          </button>
          <button
            type="button"
            onClick={() => setTab('saved')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-bold ${
              tab === 'saved'
                ? 'bg-sky-500 text-slate-950'
                : 'bg-slate-900 text-slate-300 hover:text-white border border-slate-800'
            }`}
          >
            <FolderHeart className="w-4 h-4" />
            My Saved Teams ({savedTeams.length})
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* ================= CREATE NEW TEAM ================= */}
          {tab === 'create' && (
            <div className="space-y-4">
              {justSavedMsg && (
                <div className="px-3.5 py-2.5 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-sm font-semibold text-emerald-200 flex items-center gap-2">
                  <Check className="w-4 h-4" />
                  {justSavedMsg}
                </div>
              )}
              {uploadError && (
                <div className="px-3.5 py-2.5 rounded-lg bg-red-500/15 border border-red-400/40 text-sm font-semibold text-red-200">
                  {uploadError}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-5 bg-slate-900/80 border border-slate-800 rounded-xl p-4 space-y-4">
                  <div className="flex items-center gap-3">
                    {newLogoUrl ? (
                      <img
                        src={newLogoUrl}
                        alt="Team logo"
                        className="w-16 h-16 rounded-xl object-cover border-2 border-white/75 shrink-0"
                      />
                    ) : (
                      <div
                        className="w-16 h-16 rounded-xl border-2 border-white/75 shrink-0 flex items-center justify-center shadow-lg"
                        style={{
                          background: `linear-gradient(145deg, ${newSecondary}, ${newPrimary})`,
                        }}
                      >
                        <span className="font-broadcast text-xl font-black text-white uppercase">
                          {(newCode || newName.slice(0, 3) || 'TM').slice(0, 3).toUpperCase()}
                        </span>
                      </div>
                    )}
                    <div className="space-y-1.5">
                      <p className="text-sm font-bold text-white">Your Flag / Logo</p>
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-xs font-bold text-slate-950 cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        {newLogoUrl ? 'Change Image' : 'Upload Image'}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleLogoFile(f);
                            e.target.value = '';
                          }}
                        />
                      </label>
                      {newLogoUrl && (
                        <button
                          type="button"
                          onClick={() => setNewLogoUrl(undefined)}
                          className="block text-xs text-red-300 hover:underline"
                        >
                          Remove image
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="col-span-2">
                      <label className="block text-xs text-slate-400 mb-1">Team Name *</label>
                      <input
                        type="text"
                        maxLength={40}
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        placeholder="e.g., Kanpur Warriors"
                        className="w-full px-3 py-2 rounded-lg bg-[#121826] border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-400"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Code</label>
                      <input
                        type="text"
                        maxLength={4}
                        value={newCode}
                        onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                        placeholder="KNW"
                        className="w-full px-2.5 py-2 rounded-lg bg-[#121826] border border-slate-700 text-sm font-bold text-white uppercase"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-4 pt-1">
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                      <input
                        type="color"
                        value={newPrimary}
                        onChange={(e) => setNewPrimary(e.target.value)}
                        className="w-8 h-8 rounded bg-transparent cursor-pointer border-0"
                      />
                      Primary Color
                    </label>
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                      <input
                        type="color"
                        value={newSecondary}
                        onChange={(e) => setNewSecondary(e.target.value)}
                        className="w-8 h-8 rounded bg-transparent cursor-pointer border-0"
                      />
                      Accent Color
                    </label>
                  </div>
                </div>

                <div className="md:col-span-7 bg-slate-900/80 border border-slate-800 rounded-xl p-4 space-y-2">
                  <label className="block text-sm font-bold text-white">
                    Players List (One Name Per Line)
                  </label>
                  <p className="text-xs text-slate-400">
                    Paste up to 11+ player names below. First player is marked Captain automatically.
                  </p>
                  <textarea
                    rows={8}
                    value={bulkNames}
                    onChange={(e) => setBulkNames(e.target.value)}
                    placeholder={`Player 1\nPlayer 2\nPlayer 3\nPlayer 4\nPlayer 5`}
                    className="w-full px-3 py-2.5 rounded-lg bg-[#121826] border border-slate-700 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-amber-400 font-mono"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => handleCreateSubmit(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-bold text-white"
                >
                  Save to My Teams
                </button>
                <button
                  type="button"
                  onClick={() => handleCreateSubmit(true)}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-sm font-bold text-white"
                >
                  Save &amp; Load as {slot === 'teamA' ? 'Team A' : 'Team B'}
                </button>
              </div>
            </div>
          )}

          {/* ================= MY SAVED TEAMS ================= */}
          {tab === 'saved' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                <span>Load any saved team into {slot === 'teamA' ? 'Team A' : 'Team B'}.</span>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={replaceSquad}
                    onChange={(e) => setReplaceSquad(e.target.checked)}
                    className="accent-amber-400"
                  />
                  Replace squad players too
                </label>
              </div>

              {savedTeams.length === 0 ? (
                <div className="py-10 text-center space-y-2 border border-dashed border-slate-700 rounded-xl">
                  <p className="text-sm font-semibold text-slate-300">No custom teams saved yet</p>
                  <p className="text-xs text-slate-500">
                    Use &ldquo;Create New Team&rdquo; or save your edited squad from Teams &amp; Logos.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {savedTeams.map((t) => (
                    <div
                      key={t.id}
                      className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {t.logoUrl ? (
                          <img
                            src={t.logoUrl}
                            alt={t.name}
                            className="w-12 h-12 rounded-lg object-cover border border-white/60 shrink-0"
                          />
                        ) : (
                          <div
                            className="w-12 h-12 rounded-lg border border-white/60 shrink-0 flex items-center justify-center"
                            style={{
                              background: `linear-gradient(145deg, ${t.secondaryColor}, ${t.primaryColor})`,
                            }}
                          >
                            <span className="font-broadcast text-base font-black text-white uppercase">
                              {t.shortCode.slice(0, 3)}
                            </span>
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-white truncate">{t.name}</p>
                          <p className="text-xs text-slate-400">
                            {t.shortCode} · {t.players.length} players saved
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            onApplyPresetToSlot(slot, t, replaceSquad && t.players.length >= 2);
                            onClose();
                          }}
                          className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold"
                        >
                          Load
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteCustomTeam(t.id)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-slate-800"
                          aria-label={`Delete ${t.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
