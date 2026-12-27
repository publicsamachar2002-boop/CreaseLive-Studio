import { useEffect, useState } from 'react';
import { Camera, UserPlus, X } from 'lucide-react';
import type { DismissalType, MatchState, Player } from '../types/cricket';
import { PlayerAvatar } from './PlayerAvatar';

interface WicketModalProps {
  open: boolean;
  state: MatchState;
  onClose: () => void;
  onEditPlayerPhoto?: (teamId: 'teamA' | 'teamB', playerId: string) => void;
  onConfirm: (payload: {
    dismissalType: DismissalType;
    dismissedBatsmanId: string;
    fielderName: string;
    newBatsmanId?: string;
    newBatsmanName?: string;
  }) => void;
}

const DISMISSAL_TYPES: DismissalType[] = [
  'Caught',
  'Bowled',
  'LBW',
  'Run Out',
  'Stumped',
  'Hit Wicket',
];

export function WicketModal({
  open,
  state,
  onClose,
  onEditPlayerPhoto,
  onConfirm,
}: WicketModalProps) {
  const battingTeam = state.teams[state.battingTeamId];
  const striker = battingTeam.players.find((p) => p.id === state.strikerId);
  const nonStriker = battingTeam.players.find((p) => p.id === state.nonStrikerId);
  const availableBatters: Player[] = battingTeam.players.filter(
    (p) => !p.isOut && p.id !== state.strikerId && p.id !== state.nonStrikerId
  );

  const [dismissalType, setDismissalType] = useState<DismissalType>('Caught');
  const [outId, setOutId] = useState<string>(state.strikerId);
  const [fielderName, setFielderName] = useState('');
  const [incomingId, setIncomingId] = useState<string>(availableBatters[0]?.id || '');
  const [quickNewName, setQuickNewName] = useState('');

  useEffect(() => {
    if (open) {
      setOutId(state.strikerId);
      setIncomingId(availableBatters[0]?.id || '');
      setDismissalType('Caught');
      setFielderName('');
      setQuickNewName('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, state.strikerId, state.nonStrikerId, state.battingTeamId]);

  if (!open) return null;

  const needsFielder =
    dismissalType === 'Caught' || dismissalType === 'Run Out' || dismissalType === 'Stumped';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirm({
      dismissalType,
      dismissedBatsmanId: outId || state.strikerId,
      fielderName,
      newBatsmanId: quickNewName.trim() ? undefined : incomingId || undefined,
      newBatsmanName: quickNewName.trim() || undefined,
    });
    setFielderName('');
    setQuickNewName('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-xl bg-[#121826] border border-slate-700 shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 bg-red-700/95 flex items-center justify-between">
          <div>
            <h2 className="font-broadcast text-2xl font-black tracking-wide text-white uppercase leading-none">
              Record Wicket
            </h2>
            <p className="text-xs text-red-100 mt-0.5">
              Select dismissal details and incoming batter (tap photo to change!)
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

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Who is out */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Batter Out
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[striker, nonStriker].filter(Boolean).map((p) => {
                const player = p as Player;
                const active = outId === player.id;
                return (
                  <button
                    key={player.id}
                    type="button"
                    onClick={() => setOutId(player.id)}
                    className={`flex items-center gap-2.5 p-2 rounded-lg border text-left transition-colors ${
                      active
                        ? 'border-red-500 bg-red-500/15 text-white'
                        : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <PlayerAvatar
                      name={player.name}
                      photoUrl={player.photoUrl}
                      primaryColor={battingTeam.primaryColor}
                      secondaryColor={battingTeam.secondaryColor}
                      sizeClass="w-9 h-9 rounded-md"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-bold truncate">{player.name}</div>
                      <div className="text-xs text-slate-400 tabular-nums">
                        {player.runs} ({player.balls}){player.id === state.strikerId ? ' · On Strike' : ''}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dismissal type */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Dismissal Type
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {DISMISSAL_TYPES.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setDismissalType(type)}
                  className={`py-2 px-2 rounded-lg text-xs font-bold border transition-colors ${
                    dismissalType === type
                      ? 'bg-red-600 border-red-400 text-white'
                      : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          {/* Fielder optional */}
          {needsFielder && (
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Fielder Name (optional)
              </label>
              <input
                type="text"
                value={fielderName}
                onChange={(e) => setFielderName(e.target.value)}
                placeholder="e.g., Vince"
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-red-500"
              />
            </div>
          )}

          {/* Incoming Batter */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Next Batter from Squad
            </label>
            {availableBatters.length > 0 ? (
              <div className="grid grid-cols-2 gap-1.5 max-h-40 overflow-y-auto pr-1">
                {availableBatters.map((p) => {
                  const selected = !quickNewName.trim() && incomingId === p.id;
                  return (
                    <div
                      key={p.id}
                      className={`flex items-center gap-2 p-2 rounded-lg border transition-colors ${
                        selected
                          ? 'border-emerald-400 bg-emerald-500/15 text-white'
                          : 'border-slate-800 bg-slate-900/90 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onEditPlayerPhoto?.(state.battingTeamId, p.id)}
                        className="group relative shrink-0 rounded-md overflow-hidden"
                        title="Upload / Edit batter photo"
                      >
                        <PlayerAvatar
                          name={p.name}
                          photoUrl={p.photoUrl}
                          primaryColor={battingTeam.primaryColor}
                          secondaryColor={battingTeam.secondaryColor}
                          sizeClass="w-9 h-9 rounded-md"
                        />
                        {onEditPlayerPhoto && (
                          <span className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                            <Camera className="w-3.5 h-3.5 text-white" />
                          </span>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIncomingId(p.id);
                          setQuickNewName('');
                        }}
                        className="flex-1 min-w-0 text-left"
                      >
                        <div className="text-xs font-bold truncate">{p.name}</div>
                        <div className="text-[11px] text-slate-400">{p.role}</div>
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-400 bg-slate-900/70 p-2.5 rounded-lg border border-slate-800">
                No unused squad members remaining — enter a name below if needed.
              </p>
            )}

            <div className="mt-2.5 flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={quickNewName}
                onChange={(e) => setQuickNewName(e.target.value)}
                placeholder="Or quick-add new batter name..."
                className="flex-1 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-semibold text-slate-300 hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg text-sm font-bold bg-red-600 hover:bg-red-500 text-white transition-colors"
            >
              Confirm Wicket
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
