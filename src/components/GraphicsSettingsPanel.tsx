import type { GraphicsSettings, PipPosition, PipSize } from '../types/cricket';
import { BackgroundGallery } from './BackgroundGallery';
import { BroadcastSetGallery } from './BroadcastSetGallery';

interface GraphicsSettingsPanelProps {
  graphics: GraphicsSettings;
  onUpdate: (patch: Partial<GraphicsSettings>) => void;
}

export function GraphicsSettingsPanel({ graphics, onUpdate }: GraphicsSettingsPanelProps) {

  const toggles: Array<{ key: keyof GraphicsSettings; label: string; desc: string }> = [
    { key: 'animationsEnabled', label: 'Live Score Animations & FX', desc: 'Moving shine, bouncing score, spinning ball & animated backgrounds' },
    { key: 'showClock', label: 'Live Date & Clock', desc: 'Shows real-time clock card' },
    { key: 'showSubscribe', label: 'Subscribe Button', desc: 'Red animated SUBSCRIBE badge on overs bar' },
    { key: 'showOversStrip', label: 'Recent Overs Strip', desc: 'Ball-by-ball colored tiles for current over' },
    { key: 'showTicker', label: 'Bottom Ticker Bar', desc: 'Scrolling innings summary, 4s/6s & fall of wickets' },
    { key: 'showPlayerPhotos', label: 'Player Photos', desc: 'Show uploaded portraits inside player cards' },
    { key: 'showCamPiP', label: 'Creator Camera PiP', desc: 'Show your webcam box on the broadcast screen' },
    { key: 'showPinnedComment', label: 'Pinned Chat Bubble', desc: 'Allow viewer comment / Super Chat overlay' },
    { key: 'soundEnabled', label: 'Stadium Sound Effects', desc: 'Bat crack, Four roar, Six horn & Wicket rattle' },
    { key: 'ambienceEnabled', label: 'Ground Crowd Ambience', desc: 'Continuous subtle cricket stadium crowd sound' },
    { key: 'commentaryEnabled', label: 'Auto Live Commentary', desc: 'Free unlimited voice commentary on every ball' },
    { key: 'commentaryContinuous', label: 'Non-Stop Continuous Commentary', desc: 'Keep speaking live analysis & reactions until the next ball is bowled' },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-white">Broadcast Graphics & Layout</h1>
        <p className="text-sm text-slate-400">
          Switch between 1:1 Square, 9:16 TikTok / Shorts, and 16:9 YouTube landscape, and customize your ground graphics.
        </p>
      </div>

      {/* Screen Aspect Mode */}
      <div className="bg-[#121826] border border-slate-800 rounded-xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-white">Live Screen Size</h3>
          <p className="text-xs text-slate-400">
            1:1 stays pinned at top when scrolling down through editing &amp; commentary tools.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onUpdate({ aspectMode: '1:1' })}
            className={`px-4 py-2 rounded-lg text-xs font-bold border transition-colors ${
              graphics.aspectMode === '1:1'
                ? 'bg-amber-400 text-slate-950 border-amber-300'
                : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
            }`}
          >
            1:1 Square
          </button>
          <button
            type="button"
            onClick={() => onUpdate({ aspectMode: '9:16' })}
            className={`px-4 py-2 rounded-lg text-xs font-bold border transition-colors ${
              graphics.aspectMode === '9:16'
                ? 'bg-amber-400 text-slate-950 border-amber-300'
                : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
            }`}
          >
            9:16 TikTok / Shorts
          </button>
          <button
            type="button"
            onClick={() => onUpdate({ aspectMode: '16:9' })}
            className={`px-4 py-2 rounded-lg text-xs font-bold border transition-colors ${
              graphics.aspectMode === '16:9'
                ? 'bg-amber-400 text-slate-950 border-amber-300'
                : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
            }`}
          >
            16:9 YouTube
          </button>
        </div>
      </div>

      {/* Live Screen Font Size */}
      <div className="bg-[#121826] border border-slate-800 rounded-xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-white">Live Screen Font Size</h3>
          <p className="text-xs text-slate-400">
            Increase score, team name, ticker, and player card text size for mobile viewing.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'normal', label: 'Normal' },
              { id: 'large', label: 'Large' },
              { id: 'xlarge', label: 'Extra Large' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onUpdate({ overlayFontScale: opt.id })}
              className={`px-4 py-2 rounded-lg text-xs font-bold border transition-colors ${
                graphics.overlayFontScale === opt.id
                  ? 'bg-sky-500 text-slate-950 border-sky-300'
                  : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* 60 Unique Complete Broadcast Match Sets + Big Circular Flag Controls */}
      <BroadcastSetGallery
        selectedSetId={graphics.broadcastSetId}
        flagSize={graphics.flagSize}
        flagSpinStyle={graphics.flagSpinStyle}
        animationsEnabled={graphics.animationsEnabled}
        onSelectSet={(set) =>
          onUpdate({
            broadcastSetId: set.id,
            bgPresetId: set.bgPresetId,
            customBgUrl: undefined,
            autoMatchBgColors: false,
            colorTheme: set.colorTheme,
            flagSpinStyle: set.flagSpinStyle,
          })
        }
        onSetFlagSize={(flagSize) => onUpdate({ flagSize })}
        onSetFlagSpinStyle={(flagSpinStyle) => onUpdate({ flagSpinStyle })}
      />

      {/* 64 Curated Live Backgrounds + Full Colors & Circular Flag Spin */}
      <BackgroundGallery
        selectedBgId={graphics.bgPresetId}
        customBgUrl={graphics.customBgUrl}
        animationsEnabled={graphics.animationsEnabled}
        autoMatchBgColors={graphics.autoMatchBgColors}
        colorTheme={graphics.colorTheme}
        flagSpinStyle={graphics.flagSpinStyle}
        onSelectPreset={(bgPresetId) => onUpdate({ bgPresetId, customBgUrl: undefined })}
        onUploadCustomBg={(customBgUrl) => onUpdate({ customBgUrl })}
        onToggleAnimations={() =>
          onUpdate({ animationsEnabled: !graphics.animationsEnabled })
        }
        onToggleAutoMatchColors={() =>
          onUpdate({ autoMatchBgColors: !graphics.autoMatchBgColors })
        }
        onUpdateColorTheme={(patch) =>
          onUpdate({ colorTheme: { ...graphics.colorTheme, ...patch } })
        }
        onSetFlagSpinStyle={(flagSpinStyle) => onUpdate({ flagSpinStyle })}
      />

      {/* Camera PiP Customization + Widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 bg-[#121826] border border-slate-800 rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-white">Camera Frame (PiP) Settings</h3>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Corner Position</label>
              <select
                value={graphics.pipPosition}
                onChange={(e) => onUpdate({ pipPosition: e.target.value as PipPosition })}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white"
              >
                <option value="top-right">Top Right (Default)</option>
                <option value="center-right">Center Right</option>
                <option value="bottom-right">Lower Right</option>
                <option value="top-left">Top Left (Replaces Clock)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Frame Size</label>
              <select
                value={graphics.pipSize}
                onChange={(e) => onUpdate({ pipSize: e.target.value as PipSize })}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white"
              >
                <option value="sm">Small (Compact)</option>
                <option value="md">Medium (Broadcast)</option>
                <option value="lg">Large (Host Focus)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Camera Caption</label>
              <input
                type="text"
                value={graphics.pipLabel}
                onChange={(e) => onUpdate({ pipLabel: e.target.value })}
                placeholder="LIVE COMMENTARY"
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Border Color</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={graphics.pipBorderColor}
                  onChange={(e) => onUpdate({ pipBorderColor: e.target.value })}
                  className="w-10 h-9 rounded bg-transparent cursor-pointer"
                />
                {['#facc15', '#ffffff', '#ef4444', '#22c55e', '#38bdf8'].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => onUpdate({ pipBorderColor: c })}
                    className="w-6 h-6 rounded-full border border-white/40"
                    style={{ backgroundColor: c }}
                    aria-label={`Set border ${c}`}
                  />
                ))}
              </div>
            </div>
          </div>

          <label className="flex items-center justify-between p-3 rounded-lg bg-slate-900 border border-slate-800 cursor-pointer">
            <div>
              <div className="text-xs font-bold text-white">Mirror Selfie Camera</div>
              <div className="text-[11px] text-slate-400">Flip webcam horizontally</div>
            </div>
            <input
              type="checkbox"
              checked={graphics.pipMirrored}
              onChange={(e) => onUpdate({ pipMirrored: e.target.checked })}
              className="w-4 h-4 accent-amber-400"
            />
          </label>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Custom Scrolling Ticker Message</label>
            <input
              type="text"
              value={graphics.tickerCustomMessage}
              onChange={(e) => onUpdate({ tickerCustomMessage: e.target.value })}
              placeholder="Like & Subscribe for live updates!"
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white"
            />
          </div>
        </div>

        {/* Overlay Elements Visibility */}
        <div className="lg:col-span-6 bg-[#121826] border border-slate-800 rounded-xl p-5 space-y-2.5">
          <h3 className="text-sm font-bold text-white mb-2">On-Screen Elements</h3>
          {toggles.map((item) => {
            const checked = Boolean(graphics[item.key]);
            return (
              <label
                key={item.key}
                className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 cursor-pointer transition-colors"
              >
                <div>
                  <div className="text-xs font-bold text-white">{item.label}</div>
                  <div className="text-[11px] text-slate-400">{item.desc}</div>
                </div>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => onUpdate({ [item.key]: e.target.checked } as Partial<GraphicsSettings>)}
                  className="w-4 h-4 accent-amber-400 shrink-0"
                />
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
}
