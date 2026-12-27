import { useEffect, useState } from 'react';
import { Mic2, Play, Radio, Square, Volume2, VolumeX } from 'lucide-react';
import type { CommentaryLang, GraphicsSettings } from '../types/cricket';
import {
  getAndroidTtsStatus,
  getQuickCommentaryLines,
  installAndroidHindiVoiceData,
  isAndroidNativeTtsAvailable,
  isBrowserSpeechSupported,
  isNativeTtsAvailable,
  isSpeechSupported,
  listAndroidNativeVoices,
  listSpeechVoices,
  openAndroidTtsSettings,
  stopCommentarySpeech,
  subscribeAndroidTtsReady,
  type AndroidTtsStatus,
  type NativeVoiceItem,
  type SpeechStatus,
} from '../utils/commentary';
import { sanitizeText } from '../utils/security';

interface CommentaryPanelProps {
  graphics: GraphicsSettings;
  recentLines: Array<{ id: string; text: string; time: string }>;
  speechStatus: SpeechStatus;
  speechMessage: string;
  onUpdateGraphics: (patch: Partial<GraphicsSettings>) => void;
  onToggleCommentary: () => void;
  onToggleContinuous: () => void;
  onSpeakLine: (text: string) => void;
  onStop?: () => void;
  onTestVoice: () => void;
}

export function CommentaryPanel({
  graphics,
  recentLines,
  speechStatus,
  speechMessage,
  onUpdateGraphics,
  onToggleCommentary,
  onToggleContinuous,
  onSpeakLine,
  onStop,
  onTestVoice,
}: CommentaryPanelProps) {
  const [customLine, setCustomLine] = useState('');
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [nativeVoices, setNativeVoices] = useState<NativeVoiceItem[]>([]);
  const [nativeStatus, setNativeStatus] = useState<AndroidTtsStatus | null>(null);
  const [hasAndroidBridge, setHasAndroidBridge] = useState<boolean>(() =>
    isAndroidNativeTtsAvailable()
  );
  const supported = isSpeechSupported() || hasAndroidBridge;
  const isNative = isNativeTtsAvailable() || hasAndroidBridge;
  const browserSpeech = isBrowserSpeechSupported();

  useEffect(() => {
    const syncNative = () => {
      const present = isAndroidNativeTtsAvailable();
      setHasAndroidBridge(present);
      if (present) {
        setNativeStatus(getAndroidTtsStatus());
        setNativeVoices(listAndroidNativeVoices());
      }
    };
    syncNative();
    const unsub = subscribeAndroidTtsReady((status) => {
      setHasAndroidBridge(true);
      setNativeStatus(status);
      setNativeVoices(listAndroidNativeVoices());
    });
    const t1 = setTimeout(syncNative, 400);
    const t2 = setTimeout(syncNative, 1400);
    const t3 = setTimeout(syncNative, 3000);
    return () => {
      unsub();
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, []);

  useEffect(() => {
    if (!browserSpeech || hasAndroidBridge) return;
    const load = () => setVoices(listSpeechVoices());
    load();
    const t1 = setTimeout(load, 250);
    const t2 = setTimeout(load, 900);
    window.speechSynthesis?.addEventListener?.('voiceschanged', load);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      window.speechSynthesis?.removeEventListener?.('voiceschanged', load);
    };
  }, [browserSpeech, hasAndroidBridge]);

  const quickLines = getQuickCommentaryLines(graphics.commentaryLang);

  const handleSpeakCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = sanitizeText(customLine, 240);
    if (!cleaned) return;
    onSpeakLine(cleaned);
    setCustomLine('');
  };

  return (
    <div className="bg-[#121826] border border-slate-800 rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Mic2 className="w-4 h-4 text-amber-300" />
          <div>
            <h3 className="text-sm font-bold text-white leading-tight">
              Live Voice Commentary (Unlimited · No API Limit)
            </h3>
            <p className="text-[11px] text-slate-400">
              {hasAndroidBridge
                ? nativeStatus?.ready
                  ? nativeStatus.volume === 0
                    ? 'Media Volume 0 hai — Volume UP dabayein!'
                    : nativeStatus.hasHindi
                    ? `Android Hindi Voice Ready · ${nativeVoices.length} voices · Media Vol ${nativeStatus.volume}/${nativeStatus.maxVolume}`
                    : 'English voice ready (Hinglish fallback ON) — Hindi pack download karein!'
                  : 'Android voice engine ready ho raha hai...'
                : isNative
                ? 'Native Android Voice Ready · Non-Stop mode bolta rahega (100% Free & Offline)!'
                : voices.length > 0
                ? `${voices.length} device voices ready · Non-Stop mode bolta rahega jab tak agli ball na aaye!`
                : 'Uses built-in browser voice — tap Test Voice to unlock audio.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onTestVoice}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold whitespace-nowrap shrink-0"
          >
            <Play className="w-3 h-3 fill-current" />
            Test Voice
          </button>
          <button
            type="button"
            onClick={() => (onStop ? onStop() : stopCommentarySpeech())}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 whitespace-nowrap shrink-0"
            title="Stop speaking"
          >
            <Square className="w-3 h-3 fill-current" />
            Stop
          </button>
          <button
            type="button"
            onClick={onToggleContinuous}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 border ${
              graphics.commentaryContinuous
                ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 border-amber-200'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
            }`}
            title="Keep speaking continuously until the next ball is bowled"
          >
            <Radio className={`w-3.5 h-3.5 ${graphics.commentaryContinuous && speechStatus === 'speaking' ? 'animate-pulse' : ''}`} />
            {graphics.commentaryContinuous ? 'Non-Stop ON' : 'Non-Stop OFF'}
          </button>
          <button
            type="button"
            onClick={onToggleCommentary}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
              graphics.commentaryEnabled
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
            }`}
          >
            {graphics.commentaryEnabled ? (
              <Volume2 className="w-3.5 h-3.5" />
            ) : (
              <VolumeX className="w-3.5 h-3.5" />
            )}
            {graphics.commentaryEnabled ? 'Auto ON' : 'Auto OFF'}
          </button>
        </div>
      </div>

      {/* Real-time speech feedback banner when speaking or on error */}
      {(speechStatus === 'error' || speechStatus === 'unsupported' || speechStatus === 'speaking') && (
        <div
          className={`px-3 py-2 rounded-lg border text-xs font-semibold ${
            speechStatus === 'speaking'
              ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
              : 'bg-amber-500/15 border-amber-400/40 text-amber-200'
          }`}
        >
          {speechMessage}
        </div>
      )}

      {/* Native APK voice diagnostics & 1-tap phone TTS controls */}
      {hasAndroidBridge && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-900/90 border border-slate-700/80 text-[11px]">
          <span className="text-slate-200 font-medium">
            {nativeStatus?.volume === 0
              ? 'Volume band hai! Phone ka Media Volume badhayein.'
              : nativeStatus?.ready && !nativeStatus.hasHindi
              ? 'Hindi voice data nahi mila — abhi Hinglish fallback chal raha hai.'
              : 'Awaz nahi aa rahi? Google Speech & Hindi voice check karein.'}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={installAndroidHindiVoiceData}
              className="px-2.5 py-1 rounded-md bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold whitespace-nowrap"
            >
              Download Hindi Voice
            </button>
            <button
              type="button"
              onClick={openAndroidTtsSettings}
              className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-600 font-semibold whitespace-nowrap"
            >
              Voice Settings
            </button>
          </div>
        </div>
      )}

      {!supported && (
        <div className="p-2.5 rounded-lg bg-amber-500/15 border border-amber-400/40 text-xs text-amber-200">
          This browser does not support voice speech. Open in Chrome or Edge for free live audio commentary. On-screen live subtitles still appear during scoring.
        </div>
      )}

      {/* Language + Voice + Speed */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
        <div className="sm:col-span-4">
          <label className="block text-[11px] text-slate-400 mb-1">Language</label>
          <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-900 border border-slate-800">
            {(
              [
                { id: 'hindi', label: 'हिंदी' },
                { id: 'hinglish', label: 'Hinglish' },
                { id: 'english', label: 'English' },
              ] as Array<{ id: CommentaryLang; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateGraphics({ commentaryLang: opt.id })}
                className={`py-1 rounded text-[11px] font-bold transition-colors ${
                  graphics.commentaryLang === opt.id
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="sm:col-span-4">
          <label className="block text-[11px] text-slate-400 mb-1">Device Voice</label>
          <select
            value={graphics.commentaryVoiceURI}
            onChange={(e) => onUpdateGraphics({ commentaryVoiceURI: e.target.value })}
            className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
          >
            <option value="">Auto Best Voice</option>
            {hasAndroidBridge
              ? nativeVoices.map((v, idx) => (
                  <option key={`${v.name}__${v.lang}__${idx}`} value={v.name}>
                    {v.lang.toLowerCase().startsWith('hi') ? 'HI · ' : ''}
                    {v.name} ({v.lang}){v.localService ? '' : ' [Online]'}
                  </option>
                ))
              : voices.map((v, idx) => (
                  <option key={`${v.voiceURI || v.name}__${v.lang}__${idx}`} value={v.voiceURI}>
                    {v.name} ({v.lang})
                  </option>
                ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <label className="block text-[11px] text-slate-400 mb-1">
            Speed ({graphics.commentaryRate.toFixed(2)}x)
          </label>
          <input
            type="range"
            min={0.75}
            max={1.45}
            step={0.05}
            value={graphics.commentaryRate}
            onChange={(e) => onUpdateGraphics({ commentaryRate: Number(e.target.value) })}
            className="w-full accent-amber-400"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-[11px] text-slate-400 mb-1">
            Pitch ({graphics.commentaryPitch.toFixed(2)})
          </label>
          <input
            type="range"
            min={0.75}
            max={1.35}
            step={0.05}
            value={graphics.commentaryPitch}
            onChange={(e) => onUpdateGraphics({ commentaryPitch: Number(e.target.value) })}
            className="w-full accent-sky-400"
          />
        </div>
      </div>

      {/* Custom line speak */}
      <form onSubmit={handleSpeakCustom} className="flex items-center gap-2">
        <input
          type="text"
          maxLength={240}
          value={customLine}
          onChange={(e) => setCustomLine(e.target.value)}
          placeholder="Type any commentary line to speak live right now..."
          className="flex-1 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold whitespace-nowrap shrink-0"
        >
          <Play className="w-3 h-3 fill-current" />
          Speak Live
        </button>
      </form>

      {/* One-tap quick commentary chips */}
      <div className="flex flex-wrap gap-1.5">
        {quickLines.map((line) => (
          <button
            key={line}
            type="button"
            onClick={() => onSpeakLine(line)}
            className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] text-slate-200 transition-colors"
          >
            {line}
          </button>
        ))}
      </div>

      {/* Recent commentary feed */}
      {recentLines.length > 0 && (
        <div className="pt-2 border-t border-slate-800 space-y-1 max-h-32 overflow-y-auto pr-1">
          {recentLines.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-900/80 text-xs"
            >
              <span className="text-slate-200 leading-snug">
                <span className="text-[10px] font-mono text-slate-500 mr-2">{item.time}</span>
                {item.text}
              </span>
              <button
                type="button"
                onClick={() => onSpeakLine(item.text)}
                className="text-amber-300 hover:text-amber-200 shrink-0"
                title="Replay line"
              >
                <Play className="w-3 h-3 fill-current" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
