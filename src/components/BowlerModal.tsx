import { useState } from 'react';
import { Camera, UserPlus, X } from 'lucide-react';
import type { MatchState } from '../types/cricket';
import { ballsToOvers } from '../utils/cricketMath';
import { PlayerAvatar } from './PlayerAvatar';

interface BowlerModalProps {
  open: boolean;
  state: MatchState;
  onClose: () => void;
  onSelectBowler: (bowlerId: string) => void;
  onAddNewBowler: (name: string) => void;
  onEditPlayerPhoto: (teamId: 'teamA' | 'teamB', playerId: string) => void;
}

export function BowlerModal({
  open,
  state,
  onClose,
  onSelectBowler,
  onAddNewBowler,
  onEditPlayerPhoto,
}: BowlerModalProps) {
  const [newName, setNewName] = useState('');
  if (!open) return null;

  const bowlingTeam = state.teams[state.bowlingTeamId];

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onAddNewBowler(newName.trim());
    setNewName('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-xl bg-[#121826] border border-slate-700 shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 bg-fuchsia-700/95 flex items-center justify-between">
          <div>
            <h2 className="font-broadcast text-2xl font-black tracking-wide text-white uppercase leading-none">
              Change Bowler
            </h2>
            <p className="text-xs text-fuchsia-100 mt-0.5">
              Select next bowler and click camera icon to update their photo
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-black/25 hover:bg-black/40 text-white flex items-center justify-center"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
            {bowlingTeam.players.map((p) => {
              const active = p.id === state.bowlerId;
              return (
                <div
                  key={p.id}
                  className={`flex items-center gap-2.5 p-2 rounded-lg border transition-colors ${
                    active
                      ? 'border-fuchsia-400 bg-fuchsia-500/15'
                      : 'border-slate-800 bg-slate-900 hover:border-slate-600'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onEditPlayerPhoto(state.bowlingTeamId, p.id)}
                    className="group relative shrink-0 rounded-md overflow-hidden"
                    title="Upload / Edit bowler photo"
                  >
                    <PlayerAvatar
                      name={p.name}
                      photoUrl={p.photoUrl}
                      primaryColor={bowlingTeam.primaryColor}
                      secondaryColor={bowlingTeam.secondaryColor}
                      sizeClass="w-11 h-11 rounded-md"
                    />
                    <span className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                      <Camera className="w-4 h-4 text-white" />
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onSelectBowler(p.id);
                      onClose();
                    }}
                    className="flex-1 min-w-0 text-left"
                  >
                    <div className="text-xs font-bold text-white truncate">{p.name}</div>
                    <div className="text-[11px] text-slate-400 tabular-nums">
                      {p.wickets}-{p.runsConceded} ({ballsToOvers(p.ballsBowled)}) · {p.role}
                    </div>
                  </button>
                </div>
              );
            })}
          </div>

          <form onSubmit={handleAdd} className="pt-3 border-t border-slate-800 flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Or add new bowler name..."
              className="flex-1 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-fuchsia-400"
            />
            <button
              type="submit"
              className="px-3.5 py-2 rounded-lg bg-fuchsia-600 hover:bg-fuchsia-500 text-white text-xs font-bold whitespace-nowrap shrink-0"
            >
              Add & Set
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
