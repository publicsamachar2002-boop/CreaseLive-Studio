// Free, unlimited, zero-API-key live cricket commentary engine
// - Inside Android/iOS APK: uses official @capacitor-community/text-to-speech (Capacitor 6)
//   with automatic Hindi voice detection + Romanized Hinglish fallback so it is never silent.
// - In Web Browser: uses built-in Web Speech API (window.speechSynthesis).
// - Non-Stop Continuous mode keeps speaking live context-aware analysis until next ball or Stop.

import { Capacitor } from '@capacitor/core';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import type { CommentaryLang, ExtraType, MatchState } from '../types/cricket';
import {
  ballsToOvers,
  calcCRR,
  calcEcon,
  calcRRR,
  calcSR,
  findPlayer,
} from './cricketMath';
import {
  calcWinProbability,
  getCurrentPhaseLabel,
  getProjectedScores,
} from './matchAnalytics';
import {
  decimalToHindiWords,
  localizeTextToHindiSpeech,
  numberToHindiWords,
  oversToHindiWords,
  phaseToHindiLabel,
} from './hindiNumbers';

export type SpeechStatus = 'idle' | 'speaking' | 'done' | 'error' | 'unsupported';

export interface BallCommentaryEvent {
  runsBat: number;
  extraType: ExtraType;
  isWicket?: boolean;
  wicketText?: string;
  strikerName?: string;
  bowlerName?: string;
}

// Module-level references prevent Chrome/Safari GC bug from killing speech mid-sentence
let activeUtterance: SpeechSynthesisUtterance | null = null;
let pendingSpeakTimer: ReturnType<typeof setTimeout> | null = null;
let nextLineTimer: ReturnType<typeof setTimeout> | null = null;
let watchdogTimer: ReturnType<typeof setInterval> | null = null;
let activeSessionId = 0;
let lastSpeechActivityMs = 0;
let lastPickedLine = '';

function pickUnique(arr: string[]): string {
  if (arr.length === 0) return '';
  if (arr.length === 1) {
    lastPickedLine = arr[0];
    return arr[0];
  }
  const filtered = arr.filter((line) => line !== lastPickedLine);
  const pool = filtered.length > 0 ? filtered : arr;
  const chosen = pool[Math.floor(Math.random() * pool.length)];
  lastPickedLine = chosen;
  return chosen;
}

function clearAllTimers() {
  if (pendingSpeakTimer) {
    clearTimeout(pendingSpeakTimer);
    pendingSpeakTimer = null;
  }
  if (nextLineTimer) {
    clearTimeout(nextLineTimer);
    nextLineTimer = null;
  }
  if (watchdogTimer) {
    clearInterval(watchdogTimer);
    watchdogTimer = null;
  }
}

export interface NativeVoiceItem {
  index: number;
  name: string;
  lang: string;
  localService: boolean;
}

let cachedNativeHindiSupported: boolean | null = null;
let cachedNativeLanguages: string[] = [];
let cachedNativeVoices: NativeVoiceItem[] = [];

export function isNativeTtsAvailable(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function isBrowserSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}

export function isSpeechSupported(): boolean {
  return isNativeTtsAvailable() || isBrowserSpeechSupported();
}

export async function listNativeTtsVoices(): Promise<NativeVoiceItem[]> {
  if (!isNativeTtsAvailable()) return [];
  try {
    const res = await TextToSpeech.getSupportedVoices();
    const raw = Array.isArray(res?.voices) ? res.voices : [];
    const items: NativeVoiceItem[] = raw.map((v, idx) => ({
      index: idx,
      name: String(v?.name || `Voice ${idx + 1}`),
      lang: String(v?.lang || ''),
      localService: Boolean(v?.localService),
    }));
    items.sort((a, b) => {
      const rank = (v: NativeVoiceItem) => {
        const l = v.lang.toLowerCase();
        if (l.startsWith('hi-in')) return 0;
        if (l.startsWith('hi')) return 1;
        if (l.startsWith('en-in')) return 2;
        if (l.startsWith('en-gb')) return 3;
        if (l.startsWith('en-us')) return 4;
        if (l.startsWith('en')) return 5;
        return 6;
      };
      const dr = rank(a) - rank(b);
      if (dr !== 0) return dr;
      return (a.localService ? 0 : 1) - (b.localService ? 0 : 1);
    });
    cachedNativeVoices = items;
    if (items.some((v) => v.lang.toLowerCase().startsWith('hi'))) {
      cachedNativeHindiSupported = true;
    }
    return items;
  } catch {
    return [];
  }
}

export async function listNativeTtsLanguages(): Promise<string[]> {
  if (!isNativeTtsAvailable()) return [];
  try {
    const res = await TextToSpeech.getSupportedLanguages();
    if (Array.isArray(res?.languages) && res.languages.length > 0) {
      cachedNativeLanguages = res.languages.map((l) => String(l));
      if (cachedNativeLanguages.some((l) => l.toLowerCase().startsWith('hi'))) {
        cachedNativeHindiSupported = true;
      }
      return cachedNativeLanguages;
    }
  } catch {
    // ignore if TTS engine is still initializing
  }
  return cachedNativeLanguages;
}

export async function checkNativeHindiSupport(forceRefresh = false): Promise<boolean | null> {
  if (!isNativeTtsAvailable()) return null;
  if (!forceRefresh && cachedNativeHindiSupported !== null) {
    return cachedNativeHindiSupported;
  }
  try {
    const r = await TextToSpeech.isLanguageSupported({ lang: 'hi-IN' });
    if (r?.supported) {
      cachedNativeHindiSupported = true;
      return true;
    }
    const r2 = await TextToSpeech.isLanguageSupported({ lang: 'hi' });
    if (r2?.supported) {
      cachedNativeHindiSupported = true;
      return true;
    }
    const langs = await listNativeTtsLanguages();
    if (langs.length > 0) {
      const found = langs.some((l) => l.toLowerCase().startsWith('hi'));
      cachedNativeHindiSupported = found;
      return found;
    }
  } catch {
    // engine may still be initializing — do NOT cache false
  }
  return null;
}

async function resolveNativeLanguage(preferred: CommentaryLang): Promise<{
  langTag: string;
  isHindi: boolean;
}> {
  const candidates =
    preferred === 'english'
      ? ['en-IN', 'en-GB', 'en-US', 'en']
      : ['hi-IN', 'hi', 'en-IN', 'en-GB', 'en-US', 'en'];

  for (const tag of candidates) {
    try {
      const res = await TextToSpeech.isLanguageSupported({ lang: tag });
      if (res?.supported) {
        return { langTag: tag, isHindi: tag.toLowerCase().startsWith('hi') };
      }
    } catch {
      // engine not ready yet — fall through to getSupportedLanguages
    }
  }

  const langs = await listNativeTtsLanguages();
  if (langs.length > 0) {
    if (preferred !== 'english') {
      const hi = langs.find((l) => l.toLowerCase().startsWith('hi'));
      if (hi) return { langTag: hi, isHindi: true };
    }
    const enIn = langs.find((l) => l.toLowerCase().startsWith('en-in'));
    if (enIn) return { langTag: enIn, isHindi: false };
    const en = langs.find((l) => l.toLowerCase().startsWith('en'));
    if (en) return { langTag: en, isHindi: false };
    return { langTag: langs[0], isHindi: langs[0].toLowerCase().startsWith('hi') };
  }

  return {
    langTag: preferred === 'english' ? 'en-US' : 'hi-IN',
    isHindi: preferred !== 'english',
  };
}

export async function openNativeTtsInstall(): Promise<void> {
  if (!isNativeTtsAvailable()) return;
  try {
    await TextToSpeech.openInstall();
    // Refresh cached Hindi support when user returns
    cachedNativeHindiSupported = null;
  } catch {
    // ignore on unsupported devices
  }
}

export function listSpeechVoices(): SpeechSynthesisVoice[] {
  if (!isBrowserSpeechSupported()) return [];
  try {
    const raw = window.speechSynthesis.getVoices() || [];
    const byUri = new Map<string, SpeechSynthesisVoice>();
    for (const v of raw) {
      const id = v.voiceURI || `${v.name}::${v.lang}`;
      const existing = byUri.get(id);
      if (!existing || (!existing.localService && v.localService)) {
        byUri.set(id, v);
      }
    }
    return Array.from(byUri.values());
  } catch {
    return [];
  }
}

export function stopCommentarySpeech() {
  activeSessionId += 1;
  clearAllTimers();
  if (isNativeTtsAvailable()) {
    TextToSpeech.stop().catch(() => {});
  }
  if (isBrowserSpeechSupported()) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
  activeUtterance = null;
}

function selectBestVoice(
  voices: SpeechSynthesisVoice[],
  lang: CommentaryLang,
  voiceURI?: string
): SpeechSynthesisVoice | undefined {
  if (!voices.length) return undefined;

  if (voiceURI) {
    const exact = voices.find((v) => v.voiceURI === voiceURI);
    if (exact) return exact;
  }

  const lower = (v: SpeechSynthesisVoice) => (v.lang || '').toLowerCase();

  if (lang === 'hindi') {
    return (
      voices.find((v) => lower(v).startsWith('hi-in')) ||
      voices.find((v) => lower(v).startsWith('hi')) ||
      voices.find((v) => lower(v).startsWith('en-in')) ||
      voices.find((v) => lower(v).startsWith('en-')) ||
      voices[0]
    );
  }

  if (lang === 'hinglish') {
    // Prefer Hindi voice first so numbers like 24, 25 are pronounced in Hindi instead of English
    return (
      voices.find((v) => lower(v).startsWith('hi-in')) ||
      voices.find((v) => lower(v).startsWith('hi')) ||
      voices.find((v) => lower(v).startsWith('en-in')) ||
      voices.find((v) => lower(v).startsWith('en-gb')) ||
      voices.find((v) => lower(v).startsWith('en-')) ||
      voices[0]
    );
  }

  return (
    voices.find((v) => lower(v).startsWith('en-in')) ||
    voices.find((v) => lower(v).startsWith('en-gb')) ||
    voices.find((v) => lower(v).startsWith('en-us')) ||
    voices.find((v) => lower(v).startsWith('en-')) ||
    voices[0]
  );
}

export interface SpeakOptions {
  lang: CommentaryLang;
  rate?: number;
  pitch?: number;
  voiceURI?: string;
  // Romanized Hinglish fallback when a phone lacks Hindi (hi-IN) TTS voice pack
  fallbackText?: string;
  // When provided, keeps speaking follow-up lines continuously until stopCommentarySpeech()
  // or a new speakCommentary() call interrupts this session.
  continuous?: boolean;
  getNextLine?: () => string;
  getNextLineWithFallback?: () => { text: string; fallbackText?: string } | null;
  getVoiceConfig?: () => {
    lang: CommentaryLang;
    rate?: number;
    pitch?: number;
    voiceURI?: string;
  };
  onLineStart?: (text: string) => void;
  onStatus?: (status: SpeechStatus, message?: string) => void;
}

function hasDevanagari(text: string): boolean {
  return /[\u0900-\u097F]/.test(text);
}

export function speakCommentary(text: string, options: SpeakOptions) {
  const initialLine = text.trim();
  if (!initialLine) return;

  // Start a new session — cancels any previous continuous loop cleanly
  activeSessionId += 1;
  const sessionId = activeSessionId;
  clearAllTimers();

  const isContinuous = Boolean(
    options.continuous && (options.getNextLineWithFallback || options.getNextLine)
  );

  const getNextPayload = (): { text: string; fallbackText?: string } | null => {
    if (options.getNextLineWithFallback) {
      const p = options.getNextLineWithFallback();
      if (p && p.text.trim()) return { text: p.text.trim(), fallbackText: p.fallbackText?.trim() };
      return null;
    }
    const line = (options.getNextLine?.() || '').trim();
    return line ? { text: line } : null;
  };

  // === NATIVE CAPACITOR 6 APK TTS ENGINE (Official @capacitor-community/text-to-speech) ===
  if (isNativeTtsAvailable()) {
    let consecutiveNativeErrors = 0;

    const scheduleNativeNext = (delayMs: number) => {
      if (sessionId !== activeSessionId || !isContinuous) return;
      if (nextLineTimer) {
        clearTimeout(nextLineTimer);
        nextLineTimer = null;
      }
      nextLineTimer = setTimeout(() => {
        nextLineTimer = null;
        if (sessionId !== activeSessionId) return;
        const payload = getNextPayload();
        if (!payload) {
          scheduleNativeNext(600);
          return;
        }
        void speakNativeLine(payload.text, payload.fallbackText, 0, false);
      }, delayMs);
    };

    const speakNativeLine = async (
      lineText: string,
      fallbackText: string | undefined,
      initRetries: number,
      forceNonHindi: boolean
    ) => {
      if (sessionId !== activeSessionId) return;
      const cfg = options.getVoiceConfig?.() || options;

      const resolved = forceNonHindi
        ? await resolveNativeLanguage('english')
        : await resolveNativeLanguage(cfg.lang);
      if (sessionId !== activeSessionId) return;

      const langTag = resolved.langTag;
      const useHindi = resolved.isHindi && !forceNonHindi;

      if (!useHindi && cfg.lang !== 'english') {
        cachedNativeHindiSupported = false;
      } else if (useHindi) {
        cachedNativeHindiSupported = true;
      }

      const spokenText =
        cfg.lang === 'hindi' && !useHindi
          ? fallbackText && fallbackText.trim()
            ? fallbackText.trim()
            : hasDevanagari(lineText)
            ? 'Live cricket commentary update.'
            : lineText
          : cfg.lang === 'hindi' || (cfg.lang === 'hinglish' && useHindi)
          ? localizeTextToHindiSpeech(lineText)
          : lineText;

      // Only pass explicit numeric voice index if the user manually picked one matching this language
      let selectedVoiceIdx: number | undefined;
      if (cfg.voiceURI && /^\d+$/.test(cfg.voiceURI)) {
        const idx = Number(cfg.voiceURI);
        const match = cachedNativeVoices.find((v) => v.index === idx);
        if (match && match.lang.toLowerCase().startsWith(langTag.slice(0, 2).toLowerCase())) {
          selectedVoiceIdx = idx;
        }
      }

      options.onLineStart?.(lineText);
      options.onStatus?.(
        'speaking',
        !useHindi && cfg.lang === 'hindi'
          ? `Hinglish voice (${langTag}) — pure Hindi ke liye "Install Hindi Voice" dabayein.`
          : isContinuous
          ? `Live Commentary ON (${langTag})...`
          : `Speaking live (${langTag})...`
      );

      try {
        await TextToSpeech.speak({
          text: spokenText,
          lang: langTag,
          rate: Math.min(1.6, Math.max(0.7, cfg.rate ?? 1.0)),
          pitch: Math.min(1.5, Math.max(0.7, cfg.pitch ?? 1.0)),
          volume: 1.0,
          ...(selectedVoiceIdx !== undefined ? { voice: selectedVoiceIdx } : {}),
          queueStrategy: 0,
        });

        if (sessionId !== activeSessionId) return;
        consecutiveNativeErrors = 0;
        if (isContinuous) {
          scheduleNativeNext(180);
        } else {
          options.onStatus?.('done', 'Ready');
        }
      } catch (err) {
        if (sessionId !== activeSessionId) return;
        const rawMsg =
          err instanceof Error
            ? err.message
            : typeof err === 'string'
            ? err
            : '';
        const lowerMsg = rawMsg.toLowerCase();

        // Retry cleanly if Android TextToSpeech engine is still initializing on first app open
        if (lowerMsg.includes('not yet initialized') && initRetries < 3) {
          options.onStatus?.('speaking', 'Android voice engine start ho raha hai...');
          nextLineTimer = setTimeout(() => {
            nextLineTimer = null;
            if (sessionId === activeSessionId) {
              void speakNativeLine(lineText, fallbackText, initRetries + 1, forceNonHindi);
            }
          }, 650);
          return;
        }

        // If Hindi failed on this phone, retry automatically using English/Hinglish voice
        if (useHindi && !forceNonHindi && cfg.lang !== 'english') {
          cachedNativeHindiSupported = false;
          await speakNativeLine(lineText, fallbackText, initRetries, true);
          return;
        }

        consecutiveNativeErrors += 1;
        options.onStatus?.(
          'error',
          `Voice error${rawMsg ? ` (${rawMsg})` : ''} — Media Volume ON karein ya "Install Hindi Voice" button dabayein.`
        );
        if (isContinuous && consecutiveNativeErrors < 3) {
          scheduleNativeNext(1400);
        }
      }
    };

    void speakNativeLine(initialLine, options.fallbackText, 0, false);
    return;
  }

  if (!isBrowserSpeechSupported()) {
    options.onLineStart?.(initialLine);
    options.onStatus?.(
      'unsupported',
      'Is browser mein voice speech support nahi hai — Chrome ya Edge use karein.'
    );
    return;
  }

  const synth = window.speechSynthesis;
  let consecutiveErrors = 0;

  const scheduleNextLine = (delayMs: number) => {
    if (sessionId !== activeSessionId || !isContinuous || !options.getNextLine) return;
    if (nextLineTimer) {
      clearTimeout(nextLineTimer);
      nextLineTimer = null;
    }
      nextLineTimer = setTimeout(() => {
        nextLineTimer = null;
        if (sessionId !== activeSessionId) return;
        const payload = getNextPayload();
        if (!payload) {
          scheduleNextLine(600);
          return;
        }
        fireLine(payload.text, true);
      }, delayMs);
  };

  const fireLine = (lineText: string, allowRetryWithDefault: boolean) => {
    if (sessionId !== activeSessionId) return;
    const cfg = options.getVoiceConfig?.() || options;

    try {
      // Chrome/Android often stays paused after tab switches or idle time
      if (synth.paused) {
        synth.resume();
      }

      const voices = listSpeechVoices();
      const chosen = allowRetryWithDefault
        ? selectBestVoice(voices, cfg.lang, cfg.voiceURI)
        : undefined;

      const resolvedLang = chosen
        ? chosen.lang
        : cfg.lang === 'hindi'
        ? 'hi-IN'
        : cfg.lang === 'hinglish'
        ? 'hi-IN'
        : 'en-US';

      // Convert every digit/decimal/score into pure Hindi words so TTS never says "twenty-five"
      const useHindiNumbers =
        cfg.lang === 'hindi' ||
        (cfg.lang === 'hinglish' && resolvedLang.toLowerCase().startsWith('hi'));
      const spokenText = useHindiNumbers ? localizeTextToHindiSpeech(lineText) : lineText;

      const utter = new SpeechSynthesisUtterance(spokenText);
      utter.rate = Math.min(1.5, Math.max(0.7, cfg.rate ?? 1.05));
      utter.pitch = Math.min(1.4, Math.max(0.7, cfg.pitch ?? 1.0));
      utter.volume = 1;

      if (chosen) {
        utter.voice = chosen;
        utter.lang = chosen.lang;
      } else {
        utter.lang = resolvedLang;
      }

      utter.onstart = () => {
        if (sessionId !== activeSessionId) return;
        consecutiveErrors = 0;
        lastSpeechActivityMs = Date.now();
        options.onLineStart?.(lineText);
        options.onStatus?.(
          'speaking',
          isContinuous ? 'Non-stop live commentary ON...' : 'Speaking live...'
        );
      };

      utter.onboundary = () => {
        if (sessionId === activeSessionId) {
          lastSpeechActivityMs = Date.now();
        }
      };

      utter.onend = () => {
        if (sessionId !== activeSessionId) return;
        if (activeUtterance === utter) activeUtterance = null;
        lastSpeechActivityMs = Date.now();

        if (isContinuous) {
          // Tiny energetic broadcast breath (~260ms) before continuing — never dead silence!
          scheduleNextLine(260);
        } else {
          options.onStatus?.('done', 'Ready');
        }
      };

      utter.onerror = (ev) => {
        if (sessionId !== activeSessionId) return;
        const errCode = ev?.error || 'unknown';
        // 'canceled' / 'interrupted' happens normally when next ball is tapped quickly
        if (errCode === 'canceled' || errCode === 'interrupted') {
          return;
        }
        if (allowRetryWithDefault) {
          try {
            synth.cancel();
          } catch {
            // ignore
          }
          fireLine(lineText, false);
          return;
        }
        activeUtterance = null;
        consecutiveErrors += 1;
        const msg =
          errCode === 'not-allowed'
            ? 'Browser ne audio block kiya hai — "Test Voice" button dabakar unlock karein.'
            : errCode === 'voice-unavailable'
            ? 'Selected voice phone mein installed nahi hai — Auto Best Voice chunein.'
            : `Voice error (${errCode}) — device volume check karein.`;
        options.onStatus?.('error', msg);

        // If browser blocked autoplay or repeated errors, stop watchdog to avoid spinning
        if (errCode === 'not-allowed' || consecutiveErrors >= 3) {
          clearAllTimers();
          return;
        }
        if (isContinuous) {
          scheduleNextLine(1200);
        }
      };

      activeUtterance = utter;
      lastSpeechActivityMs = Date.now();
      options.onLineStart?.(lineText);
      options.onStatus?.(
        'speaking',
        isContinuous ? 'Non-stop live commentary ON...' : 'Speaking live...'
      );
      synth.speak(utter);

      // Extra kick for Chromium bug where queued speech stays paused
      if (synth.paused) {
        synth.resume();
      }
    } catch {
      activeUtterance = null;
      options.onStatus?.('error', 'Audio engine start nahi ho paya — Chrome mein open karein.');
      if (isContinuous && consecutiveErrors < 2) {
        consecutiveErrors += 1;
        scheduleNextLine(1500);
      }
    }
  };

  // Chromium/Android Watchdog: keeps speech alive if synth gets stuck paused or drops onend
  if (isContinuous) {
    watchdogTimer = setInterval(() => {
      if (sessionId !== activeSessionId) {
        clearAllTimers();
        return;
      }
      try {
        if (synth.paused) {
          synth.resume();
          lastSpeechActivityMs = Date.now();
          return;
        }
        const idleMs = Date.now() - lastSpeechActivityMs;
        if (!synth.speaking && !synth.pending && !nextLineTimer && !pendingSpeakTimer && idleMs > 1800) {
          const payload = getNextPayload();
          if (payload) {
            fireLine(payload.text, true);
          }
        }
        // Guard against frozen Chrome TTSutterance hanging forever (> 26s without boundary/end)
        if (synth.speaking && idleMs > 26000) {
          synth.cancel();
          activeUtterance = null;
          lastSpeechActivityMs = Date.now();
          scheduleNextLine(200);
        }
      } catch {
        // ignore transient watchdog errors
      }
    }, 1000);
  }

  // CRITICAL: Only call cancel() if something is actually speaking/pending,
  // and wait 1 short tick after cancel() so Chromium doesn't drop the new utterance.
  // When idle, call speak() SYNCHRONOUSLY inside the user click gesture!
  try {
    if (synth.speaking || synth.pending) {
      synth.cancel();
      pendingSpeakTimer = setTimeout(() => {
        pendingSpeakTimer = null;
        fireLine(initialLine, true);
      }, 60);
    } else {
      fireLine(initialLine, true);
    }
  } catch {
    fireLine(initialLine, true);
  }
}

export function generateBallCommentary(
  stateAfter: MatchState,
  event: BallCommentaryEvent,
  overrideLang?: CommentaryLang
): string {
  const lang = overrideLang || stateAfter.graphics.commentaryLang;
  const batTeam = stateAfter.teams[stateAfter.battingTeamId];
  const bowlTeam = stateAfter.teams[stateAfter.bowlingTeamId];
  const batter =
    event.strikerName || findPlayer(batTeam.players, stateAfter.strikerId)?.name || 'Batter';
  const bowler =
    event.bowlerName || findPlayer(bowlTeam.players, stateAfter.bowlerId)?.name || 'Bowler';
  const need =
    stateAfter.inningsNumber === 2 && stateAfter.targetScore
      ? stateAfter.targetScore - stateAfter.runs
      : null;
  const ballsLeft = Math.max(0, stateAfter.totalOvers * 6 - stateAfter.legalBalls);

  const chaseNoteHinglish =
    need !== null && need > 0 && ballsLeft > 0
      ? ` Ab jeet ke liye ${ballsLeft} ball mein ${need} run chahiye.`
      : need !== null && need <= 0
      ? ` Aur ${batTeam.name} ne match jeet liya!`
      : '';

  const chaseNoteHindi =
    need !== null && need > 0 && ballsLeft > 0
      ? ` अब जीत के लिए ${numberToHindiWords(ballsLeft)} गेंदों में ${numberToHindiWords(need)} रन चाहिए।`
      : need !== null && need <= 0
      ? ` और ${batTeam.name} ने यह मुकाबला जीत लिया है!`
      : '';

  const chaseNoteEnglish =
    need !== null && need > 0 && ballsLeft > 0
      ? ` ${batTeam.shortCode} need ${need} runs from ${ballsLeft} balls.`
      : need !== null && need <= 0
      ? ` And ${batTeam.name} win the match!`
      : '';

  if (event.isWicket) {
    if (lang === 'hindi') {
      return (
        pickUnique([
          `बड़ा विकेट! ${bowler} ने कमाल कर दिया, ${batter} आउट हो गए।`,
          `आउट! शानदार गेंदबाजी ${bowler} की, स्कोर ${numberToHindiWords(stateAfter.runs)} रन पर ${numberToHindiWords(stateAfter.wickets)} विकेट।`,
          `ये गई विकेट! ${batter} को पवेलियन लौटना होगा!`,
        ]) + chaseNoteHindi
      );
    }
    if (lang === 'english') {
      return (
        pickUnique([
          `Huge wicket! ${bowler} strikes and ${batter} has to walk back!`,
          `OUT! What a breakthrough by ${bowler}! Score is ${stateAfter.runs} for ${stateAfter.wickets}.`,
          `Timber! ${batter} departs and the crowd erupts!`,
        ]) + chaseNoteEnglish
      );
    }
    return (
      pickUnique([
        `Bada wicket! ${bowler} ne kamaal kar diya, ${batter} out ho gaye!`,
        `OUT! Shandar ball ${bowler} ki, score hua ${stateAfter.runs} par ${stateAfter.wickets} wicket.`,
        `Ye gayi wicket! ${batter} ko wapas jana hoga!`,
      ]) + chaseNoteHinglish
    );
  }

  if (event.extraType === 'wide') {
    if (lang === 'hindi')
      return `वाइड गेंद ${bowler} की, एक अतिरिक्त रन जुड़ा। स्कोर ${numberToHindiWords(stateAfter.runs)} रन पर ${numberToHindiWords(stateAfter.wickets)} विकेट।`;
    if (lang === 'english')
      return `Wide ball from ${bowler}, extra run added. Score moves to ${stateAfter.runs} for ${stateAfter.wickets}.`;
    return `Wide ball ${bowler} ki, ek extra run mila. Score ${stateAfter.runs} par ${stateAfter.wickets}.`;
  }

  if (event.extraType === 'noball') {
    if (lang === 'hindi')
      return `नो बॉल! अगली गेंद फ्री हिट होगी, बल्लेबाज के पास बड़ा मौका!`;
    if (lang === 'english')
      return `No ball! Next delivery is a Free Hit, big chance for the batter!`;
    return `No ball! Agli ball Free Hit hogi, batter ke paas bada mauka hai!`;
  }

  if (event.extraType === 'bye' || event.extraType === 'legbye') {
    if (lang === 'hindi')
      return `बाय का अतिरिक्त रन मिला, स्कोर हुआ ${numberToHindiWords(stateAfter.runs)} रन।`;
    if (lang === 'english') return `Extras run taken. Score moves to ${stateAfter.runs}.`;
    return `Extra run mila, score hua ${stateAfter.runs} par ${stateAfter.wickets}.`;
  }

  if (event.runsBat === 6) {
    if (lang === 'hindi') {
      return (
        pickUnique([
          `शानदार छक्का! ${batter} ने गेंद को स्टेडियम के बाहर भेज दिया!`,
          `हवा में और बाउंड्री के पार! छह रन! जबरदस्त शॉट ${batter} का!`,
          `बड़ा छक्का! ${bowler} के ऊपर से शानदार प्रहार!`,
        ]) + chaseNoteHindi
      );
    }
    if (lang === 'english') {
      return (
        pickUnique([
          `Massive six! ${batter} launches it way into the stands!`,
          `Gone! Six runs! Pure timing from ${batter} off ${bowler}!`,
          `Maximum! What a clean strike by ${batter}!`,
        ]) + chaseNoteEnglish
      );
    }
    return (
      pickUnique([
        `Shandar chhakka! ${batter} ne ball stadium ke bahar bhej di!`,
        `Hawa mein aur boundary ke paar! Six runs! Zabardast shot ${batter} ka!`,
        `Bada maximum! ${bowler} ki ball par kamaal ka six!`,
      ]) + chaseNoteHinglish
    );
  }

  if (event.runsBat === 4) {
    if (lang === 'hindi') {
      return (
        pickUnique([
          `खूबसूरत चौका! ${batter} ने गैप ढूंढकर गेंद बाउंड्री के बाहर भेज दी!`,
          `चार रन! बेहतरीन टाइमिंग, ${bowler} की गेंद पर शानदार शॉट।`,
          `चौका! स्कोर बढ़कर हुआ ${numberToHindiWords(stateAfter.runs)} रन पर ${numberToHindiWords(stateAfter.wickets)} विकेट।`,
        ]) + chaseNoteHindi
      );
    }
    if (lang === 'english') {
      return (
        pickUnique([
          `Four runs! ${batter} finds the gap beautifully!`,
          `Cracking shot to the boundary! Four more for ${batter}.`,
          `Superb placement off ${bowler}, races away for four!`,
        ]) + chaseNoteEnglish
      );
    }
    return (
      pickUnique([
        `Khoobsurat chauka! ${batter} ne gap dhoondh kar four maar diya!`,
        `Four runs! Behtareen timing, ${bowler} par shandar boundary!`,
        `Chauka! Score badhkar hua ${stateAfter.runs} par ${stateAfter.wickets}.`,
      ]) + chaseNoteHinglish
    );
  }

  if (event.runsBat === 0) {
    if (lang === 'hindi') {
      return pickUnique([
        `डॉट बॉल, बढ़िया गेंदबाजी ${bowler} की।`,
        `कोई रन नहीं, ${batter} ने संभलकर खेला।`,
      ]);
    }
    if (lang === 'english') {
      return pickUnique([
        `Dot ball, tight line from ${bowler}.`,
        `No run there, good fielding pressure.`,
      ]);
    }
    return pickUnique([
      `Dot ball, badhiya bowling ${bowler} ki.`,
      `Koi run nahi, tight ball ${bowler} ki.`,
    ]);
  }

  if (lang === 'hindi') {
    return `${numberToHindiWords(event.runsBat)} रन, ${batter} ने स्ट्राइक घुमाई। स्कोर हुआ ${numberToHindiWords(stateAfter.runs)} रन पर ${numberToHindiWords(stateAfter.wickets)} विकेट।${chaseNoteHindi}`;
  }
  if (lang === 'english') {
    return `${event.runsBat} run${event.runsBat > 1 ? 's' : ''} taken, score moves to ${stateAfter.runs} for ${stateAfter.wickets}.${chaseNoteEnglish}`;
  }
  return `${event.runsBat} run, ${batter} ne strike ghumayi. Score ${stateAfter.runs} par ${stateAfter.wickets}.${chaseNoteHinglish}`;
}

/**
 * Generates endless, varied, match-aware follow-up commentary lines
 * so the commentator keeps talking enthusiastically about the LAST ball,
 * live stats, chase equation, momentum, and next-ball suspense until
 * the next delivery is bowled!
 */
export function generateFollowUpCommentary(
  state: MatchState,
  lastEvent: BallCommentaryEvent | null,
  beatIndex: number,
  overrideLang?: CommentaryLang
): string {
  const lang = overrideLang || state.graphics.commentaryLang;
  const batTeam = state.teams[state.battingTeamId];
  const bowlTeam = state.teams[state.bowlingTeamId];
  const striker = findPlayer(batTeam.players, state.strikerId);
  const nonStriker = findPlayer(batTeam.players, state.nonStrikerId);
  const bowler = findPlayer(bowlTeam.players, state.bowlerId);

  const eventBatter = lastEvent?.strikerName || striker?.name || 'Batter';
  const eventBowler = lastEvent?.bowlerName || bowler?.name || 'Bowler';
  const crr = calcCRR(state.runs, state.legalBalls);
  const rrr = calcRRR(state.targetScore, state.runs, state.legalBalls, state.totalOvers);
  const oversStr = ballsToOvers(state.legalBalls);
  const ballsLeft = Math.max(0, state.totalOvers * 6 - state.legalBalls);
  const need =
    state.inningsNumber === 2 && state.targetScore
      ? state.targetScore - state.runs
      : null;
  const winProb = calcWinProbability(state);
  const phase = getCurrentPhaseLabel(state);
  const proj = getProjectedScores(state)[0]?.score ?? state.runs;
  const strikerSR = calcSR(striker?.runs ?? 0, striker?.balls ?? 0);
  const bowlerEcon = calcEcon(bowler?.runsConceded ?? 0, bowler?.ballsBowled ?? 0);
  const overNum = Math.floor(state.legalBalls / 6) + 1;
  const isOverEnd = state.legalBalls > 0 && state.legalBalls % 6 === 0 && state.currentOverBalls.length === 0;
  const lastFow = state.fallOfWickets[state.fallOfWickets.length - 1];

  const isSix = lastEvent?.runsBat === 6 && !lastEvent?.isWicket && lastEvent?.extraType !== 'bye' && lastEvent?.extraType !== 'legbye';
  const isFour = lastEvent?.runsBat === 4 && !lastEvent?.isWicket && lastEvent?.extraType !== 'bye' && lastEvent?.extraType !== 'legbye';
  const isWicket = Boolean(lastEvent?.isWicket);
  const isNoBall = lastEvent?.extraType === 'noball' || state.isFreeHit;
  const isWide = lastEvent?.extraType === 'wide';

  // Phase-specific reaction lines right after the big moment (first few beats)
  const eventLines: string[] = [];

  if (lang === 'hindi') {
    const hiOvers = oversToHindiWords(state.legalBalls);
    const hiPhase = phaseToHindiLabel(phase);
    const hiLastFow = lastFow
      ? `${numberToHindiWords(lastFow.score)} रन पर`
      : '';

    if (isSix) {
      eventLines.push(
        `दर्शकों में जबरदस्त जोश है! ${eventBatter} के उस शानदार छक्के की गूंज पूरे स्टेडियम में सुनाई दे रही है!`,
        `क्या लाजवाब टाइमिंग थी! गेंद सीधे दर्शकों के बीच जा गिरी और ${eventBowler} अब गहरे दबाव में नजर आ रहे हैं।`,
        `अब कप्तान और ${eventBowler} को फील्डिंग पर फिर से चर्चा करनी होगी क्योंकि ${eventBatter} पूरी लय में हैं।`,
        `बल्ले की आवाज से ही पता चल गया था कि गेंद सीमा रेखा के पार जाने वाली है! पूरा मैदान खड़ा होकर तालियां बजा रहा है।`,
        `इस पारी में अब तक कुल ${numberToHindiWords(state.sixes)} छक्के और ${numberToHindiWords(state.fours)} चौके लग चुके हैं, कमाल की आक्रामक बल्लेबाजी!`
      );
    } else if (isFour) {
      eventLines.push(
        `क्षेत्ररक्षक बस गेंद को देखता रह गया! ${eventBatter} ने बिल्कुल सही जगह पर शॉट खेला था।`,
        `इन चार रनों से बल्लेबाज का आत्मविश्वास और बढ़ा है, ${eventBowler} को अपनी लाइन और लंबाई ठीक करनी होगी।`,
        `बेहतरीन फुटवर्क और कलात्मक बल्लेबाजी! ${eventBatter} आज पूरे रंग में नजर आ रहे हैं।`,
        `इस पारी में अब तक कुल ${numberToHindiWords(state.fours)} चौके और ${numberToHindiWords(state.sixes)} छक्के लग चुके हैं।`
      );
    } else if (isWicket) {
      eventLines.push(
        `विकेट गिरने के बाद ${bowlTeam.name} के खिलाड़ियों में गजब का जोश है! मुकाबले का रुख बदल सकता है।`,
        `${eventBowler} की शानदार रणनीति काम कर गई, ${eventBatter} को वापस पवेलियन जाना पड़ा।`,
        `अब नए बल्लेबाज पर बड़ा दबाव होगा, पहली कुछ गेंदें संभलकर खेलना बहुत जरूरी है।`,
        lastFow
          ? `पिछला विकेट ${lastFow.batsmanName} का ${hiLastFow} गिरा था, जो गेंदबाजी टीम के लिए बड़ी कामयाबी रही।`
          : `गेंदबाजी टीम को सही समय पर ये बड़ा झटका मिला है।`
      );
    } else if (isNoBall) {
      eventLines.push(
        `नो बॉल के बाद अब फ्री हिट का सुनहरा मौका है! बल्लेबाज बड़ा शॉट खेलने को तैयार होंगे।`,
        `${eventBowler} को अपनी क्रीज का ध्यान रखना होगा, फ्री हिट पर हर कोई बड़े छक्के का इंतजार कर रहा है!`
      );
    } else if (isWide) {
      eventLines.push(
        `अतिरिक्त रन इस समय बहुत भारी पड़ते हैं, ${eventBowler} को अब स्टंप्स की सीध में गेंद डालनी होगी।`
      );
    }

    const analysisLines = [
      `ताजा स्कोर की बात करें तो ${batTeam.name} का स्कोर है ${numberToHindiWords(state.runs)} रन पर ${numberToHindiWords(state.wickets)} विकेट, ${hiOvers} के बाद।`,
      `क्रीज पर ${striker?.name || 'बल्लेबाज'} ${numberToHindiWords(striker?.runs ?? 0)} रन बनाकर खेल रहे हैं ${numberToHindiWords(striker?.balls ?? 0)} गेंदों में, स्ट्राइक रेट ${decimalToHindiWords(strikerSR)} है।`,
      `दूसरे छोर पर ${nonStriker?.name || 'साथी बल्लेबाज'} ${numberToHindiWords(nonStriker?.runs ?? 0)} रन बनाकर शानदार साथ दे रहे हैं।`,
      `मौजूदा साझेदारी ${numberToHindiWords(state.partnershipRuns)} रनों की हो चुकी है ${numberToHindiWords(state.partnershipBalls)} गेंदों में, जो टीम के लिए बहुत अहम है।`,
      `${bowler?.name || 'गेंदबाज'} के आंकड़े देखें तो ${numberToHindiWords(bowler?.wickets ?? 0)} विकेट लिए हैं ${numberToHindiWords(bowler?.runsConceded ?? 0)} रन देकर, इकोनॉमी ${decimalToHindiWords(bowlerEcon)} की है।`,
      `अभी मुकाबले का ${hiPhase} चल रहा है और वर्तमान रन गति ${decimalToHindiWords(crr)} है।`,
      need !== null && need > 0 && ballsLeft > 0
        ? `जीत के लिए ${batTeam.name} को ${numberToHindiWords(ballsLeft)} गेंदों में ${numberToHindiWords(need)} रनों की जरूरत है, जरूरी रन गति ${decimalToHindiWords(rrr)}।`
        : need !== null && need <= 0
        ? `${batTeam.name} ने यह शानदार मुकाबला जीत लिया है! खिलाड़ियों और प्रशंसकों में जश्न का माहौल है।`
        : `इसी रन गति से अनुमानित स्कोर लगभग ${numberToHindiWords(proj)} रनों के आसपास पहुंच सकता है।`,
      `जीत की संभावना के हिसाब से ${batTeam.name} ${numberToHindiWords(winProb.batPct)} प्रतिशत और ${bowlTeam.name} ${numberToHindiWords(winProb.bowlPct)} प्रतिशत पर है।`,
      isOverEnd
        ? `यह ओवर पूरा हो चुका है! अब नए गेंदबाज को गेंद थमाई जाएगी और अगली रणनीति बनेगी।`
        : `अब ओवर संख्या ${numberToHindiWords(overNum)} की अगली गेंद का इंतजार है, देखते हैं इस बार क्या होता है!`,
      `${state.venue} में शानदार माहौल बना हुआ है, दर्शक हर गेंद पर जबरदस्त समर्थन कर रहे हैं।`,
      `कमेंट में बताएं दोस्तों, आज कौन सी टीम बाजी मारेगी? लाइक और सब्सक्राइब करना न भूलें!`,
      `कप्तान लगातार क्षेत्ररक्षण में बदलाव कर रहे हैं, अब देखना होगा कि बल्लेबाज क्या जवाब देते हैं।`,
      `अगली गेंद बहुत निर्णायक हो सकती है, बल्लेबाज क्रीज में पूरी तरह तैयार खड़े हैं।`,
    ];

    if (beatIndex <= 2 && eventLines.length > 0) return pickUnique(eventLines);
    return pickUnique([...(beatIndex % 3 === 0 ? eventLines : []), ...analysisLines]);
  }

  if (lang === 'english') {
    if (isSix) {
      eventLines.push(
        `The crowd is going absolutely wild! That towering six from ${eventBatter} has electrified the stadium!`,
        `What pure timing and power! ${eventBowler} looks stunned as the ball disappears into the stands.`,
        `The skipper has to rethink the field immediately because ${eventBatter} is seeing the ball like a football right now!`,
        `That came right off the sweet spot of the bat! Everyone in the ground is on their feet applauding that strike.`,
        `That brings the innings tally to ${state.sixes} sixes and ${state.fours} fours — sensational hitting!`
      );
    } else if (isFour) {
      eventLines.push(
        `No chance for the fielder there! ${eventBatter} picked the gap with surgical precision.`,
        `That boundary shifts the pressure right back onto ${eventBowler}, who needs to tighten his length.`,
        `Lovely balance and crisp execution from ${eventBatter}, looking super confident out in the middle.`,
        `The batting side now has ${state.fours} fours and ${state.sixes} sixes in this innings.`
      );
    } else if (isWicket) {
      eventLines.push(
        `Massive celebration in the ${bowlTeam.name} camp! That wicket could truly turn this game around.`,
        `Brilliant bowling plan from ${eventBowler} to send ${eventBatter} walking back to the dugout.`,
        `Big moment for the incoming batter now — soaking up the pressure early will be crucial.`,
        lastFow
          ? `That wicket fell at ${lastFow.score} in over ${lastFow.over}, a timely breakthrough for the bowlers.`
          : `The bowling unit has found the opening they desperately wanted.`
      );
    } else if (isNoBall) {
      eventLines.push(
        `Free Hit coming up! You can feel the tension rising as the batter lines up for a massive swing!`,
        `${eventBowler} really cannot afford to overstep at this stage of the contest.`
      );
    } else if (isWide) {
      eventLines.push(
        `Expensive extra right there. ${eventBowler} needs to recalibrate and attack the stumps.`
      );
    }

    const analysisLines = [
      `Scoreboard update: ${batTeam.name} are ${state.runs} for ${state.wickets} after ${oversStr} overs.`,
      `${striker?.name || 'The striker'} is batting on ${striker?.runs ?? 0} off ${striker?.balls ?? 0} balls at a strike rate of ${strikerSR}.`,
      `At the other end, ${nonStriker?.name || 'the partner'} has ${nonStriker?.runs ?? 0} runs and keeps rotating the strike.`,
      `This partnership is worth ${state.partnershipRuns} runs from ${state.partnershipBalls} deliveries.`,
      `${bowler?.name || 'The bowler'} has figures of ${bowler?.wickets ?? 0} for ${bowler?.runsConceded ?? 0}, going at ${bowlerEcon} per over.`,
      `We are in the ${phase} with the current run rate sitting at ${crr}.`,
      need !== null && need > 0 && ballsLeft > 0
        ? `${batTeam.shortCode} need ${need} runs from ${ballsLeft} balls, required rate is ${rrr}.`
        : need !== null && need <= 0
        ? `${batTeam.name} have sealed a fantastic victory! Huge cheers around the ground!`
        : `At this current rate, the projected total sits around ${proj}.`,
      `Win predictor currently gives ${batTeam.shortCode} ${winProb.batPct} percent and ${bowlTeam.shortCode} ${winProb.bowlPct} percent.`,
      isOverEnd
        ? `That is the end of the over! Time for the fielding captain to bring on the next bowler.`
        : `Waiting on the next delivery of over ${overNum}. The bowler is walking back to the mark.`,
      `Electric atmosphere here at ${state.venue}. Every single run is drawing a huge roar!`,
      `Drop your match prediction in the live chat, and do not forget to like and subscribe!`,
      `Fielders are being shifted around the circle as the tension builds before the next ball.`,
      `Crucial delivery coming up — the batter takes guard and eyes the gaps.`,
    ];

    if (beatIndex <= 2 && eventLines.length > 0) return pickUnique(eventLines);
    return pickUnique([...(beatIndex % 3 === 0 ? eventLines : []), ...analysisLines]);
  }

  // Default: Energetic Hinglish broadcast commentary
  if (isSix) {
    eventLines.push(
      `Kya shandar mahol ban gaya hai ground mein! ${eventBatter} ke us chhakke se poora stadium jhoom utha hai!`,
      `Kamaal ki timing aur power thi! Ball seedhe darshakon ke beech gayi aur ${eventBowler} ab kaafi pressure mein hain.`,
      `Ab captain ko field set karni hogi kyunki ${eventBatter} aaj full form mein nazar aa rahe hain!`,
      `Bat se lagte hi pata chal gaya tha ki ye ball boundary ke bahar jayegi! Public khadi hokar taaliyan baja rahi hai!`,
      `Ab tak is paari mein kul ${state.sixes} chhakke aur ${state.fours} chauke lag chuke hain, zabardast hitting!`
    );
  } else if (isFour) {
    eventLines.push(
      `Fielder bas dekhta reh gaya! ${eventBatter} ne bilkul sahi gap dhoondh kar chauka nikala hai.`,
      `Is four se batter ka confidence aur badh gaya hai, ab ${eventBowler} ko line length sudharni hogi.`,
      `Zabardast footwork aur timing! ${eventBatter} aaj achhe touch mein dikh rahe hain.`,
      `Is innings mein ab tak ${state.fours} chauke aur ${state.sixes} chhakke lag chuke hain!`
    );
  } else if (isWicket) {
    eventLines.push(
      `Wicket ke baad ${bowlTeam.name} ki team mein zabardast josh hai! Match kabhi bhi palat sakta hai!`,
      `${eventBowler} ki badhiya planing kaam kar gayi aur ${eventBatter} ko wapas jana pada.`,
      `Ab naye batter par bada pressure hoga, shuruat ki kuch balls sambhal kar khelna zaroori hai.`,
      lastFow
        ? `Pichhla wicket ${lastFow.batsmanName} ka ${lastFow.score} ke score par ${lastFow.over} over mein gira tha.`
        : `Bowling team ko bilkul sahi waqt par ye bada breakthrough mila hai.`
    );
  } else if (isNoBall) {
    eventLines.push(
      `No ball ke baad ab Free Hit ka golden chance hai! Darshak bade chhakke ka intezaar kar rahe hain!`,
      `${eventBowler} ko apni line par control rakhna hoga, aisi galti match mein bhari pad sakti hai!`
    );
  } else if (isWide) {
    eventLines.push(
      `Extra run is waqt kaafi bhari padta hai, ${eventBowler} ko stumps ki line pakadni hogi.`
    );
  }

  const analysisLines = [
    `Live score update: ${batTeam.name} ab ${state.runs} par ${state.wickets} wicket hai, ${oversStr} over poore hue hain.`,
    `Crease par ${striker?.name || 'batter'} ${striker?.runs ?? 0} run banakar khel rahe hain ${striker?.balls ?? 0} ball mein, strike rate ${strikerSR} hai.`,
    `Doosre end par ${nonStriker?.name || 'partner'} ${nonStriker?.runs ?? 0} run banakar badhiya saath de rahe hain.`,
    `Abhi tak partnership ${state.partnershipRuns} run ki ho chuki hai ${state.partnershipBalls} balls mein, team ke liye bahut zaroori!`,
    `${bowler?.name || 'bowler'} ke figures dekhein to ${bowler?.wickets ?? 0} wicket aur ${bowler?.runsConceded ?? 0} run, economy ${bowlerEcon} hai.`,
    `Is waqt ${phase} chal raha hai aur current run rate ${crr} ka hai.`,
    need !== null && need > 0 && ballsLeft > 0
      ? `Jeet ke liye ${batTeam.name} ko ${ballsLeft} ball mein ${need} run chahiye, required rate ${rrr} hai!`
      : need !== null && need <= 0
      ? `${batTeam.name} ne ye shandar match jeet liya hai! Poora stadium jashn mana raha hai!`
      : `Is run rate se projected score kareeb ${proj} run tak pahunch sakta hai.`,
    `Win probability ke hisaab se ${batTeam.shortCode} ${winProb.batPct} percent aur ${bowlTeam.shortCode} ${winProb.bowlPct} percent par hai.`,
    isOverEnd
      ? `Ye over khatam ho gaya hai! Ab agle bowler ko bulaya jayega, naye plan ke saath.`
      : `Agli ball ka intezaar hai over number ${overNum} mein, dekhte hain is baar kya hota hai!`,
    `${state.venue} mein zabardast mahol hai, fans har ball par poora support kar rahe hain!`,
    `Comment mein batao doston, aaj kaun si team jeetegi? Like aur subscribe zaroor karein!`,
    `Captain lagatar fielding set kar rahe hain, ab dekhna hai batter ka agla shot kya hoga.`,
    `Bowler apne run-up par taiyaar hain, agli ball bahut important hone wali hai!`,
  ];

  if (beatIndex <= 2 && eventLines.length > 0) return pickUnique(eventLines);
  return pickUnique([...(beatIndex % 3 === 0 ? eventLines : []), ...analysisLines]);
}

export function getQuickCommentaryLines(lang: CommentaryLang): string[] {
  if (lang === 'hindi') {
    return [
      'मैच बहुत रोमांचक मोड़ पर आ गया है!',
      'लाइक और सब्सक्राइब जरूर करें दोस्तों!',
      'कमेंट में बताएं आज कौन सी टीम जीतेगी?',
      'अगली गेंद बहुत महत्वपूर्ण होने वाली है!',
      'जबरदस्त माहौल बना हुआ है मैदान में!',
    ];
  }
  if (lang === 'english') {
    return [
      'This match is heading for a thrilling finish!',
      'Hit like and subscribe for live updates!',
      'Drop your match prediction in the live chat!',
      'Crucial delivery coming up next!',
      'Incredible atmosphere in the stadium right now!',
    ];
  }
  return [
    'Match bahut hi romanchak mod par aa gaya hai!',
    'Like aur subscribe zaroor karein doston!',
    'Comment mein batao aaj kaun jeetega?',
    'Agli ball bahut important hone wali hai!',
    'Shandar mahol bana hua hai ground par!',
  ];
}
