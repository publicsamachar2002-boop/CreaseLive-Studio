import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  ClipboardList,
  Info,
  Maximize2,
  Mic,
  Mic2,
  MicOff,
  Minimize2,
  Palette,
  Radio,
  Settings,
  SlidersHorizontal,
  Tv,
  Undo2,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  AppTab,
  AspectMode,
  BannerState,
  DismissalType,
  ExtraType,
  GraphicsSettings,
  MatchMeta,
  MatchState,
  Player,
  PlayerRole,
  PointsTableRow,
  SavedTeamPreset,
  StreamOverlayMode,
  Team,
} from './types/cricket';
import { DEFAULT_MATCH_STATE, makePlayer } from './data/defaults';
import {
  applyDelivery,
  deepClone,
  findPlayer,
  getShortName,
  startSecondInningsState,
} from './utils/cricketMath';
import {
  playBroadcastSfx,
  setGroundAmbienceVolume,
  startGroundAmbience,
  stopGroundAmbience,
  type SfxType,
} from './utils/soundFx';
import {
  generateBallCommentary,
  generateFollowUpCommentary,
  speakCommentary,
  stopCommentarySpeech,
  type BallCommentaryEvent,
  type SpeechStatus,
} from './utils/commentary';
import {
  sanitizeText,
  validateAndSanitizeMatchState,
  validateSavedTeamLibrary,
} from './utils/security';
import { BroadcastOverlay } from './components/BroadcastOverlay';
import { ScoringDeck } from './components/ScoringDeck';
import { CommentaryPanel } from './components/CommentaryPanel';
import { MatchInfoCenter } from './components/MatchInfoCenter';
import { PreMatchSetup } from './components/PreMatchSetup';
import { SquadManager } from './components/SquadManager';
import { ScorecardView } from './components/ScorecardView';
import { GraphicsSettingsPanel } from './components/GraphicsSettingsPanel';
import { WicketModal } from './components/WicketModal';
import { BowlerModal } from './components/BowlerModal';
import { PlayerPhotoEditorModal } from './components/PlayerPhotoEditorModal';
import { TeamLibraryModal } from './components/TeamLibraryModal';

const STORAGE_KEY = 'creaslive_studio_match_v1';
const TEAM_LIBRARY_KEY = 'creaslive_team_library_v1';

function loadTeamLibrary(): SavedTeamPreset[] {
  try {
    const raw = localStorage.getItem(TEAM_LIBRARY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return validateSavedTeamLibrary(parsed);
  } catch {
    return [];
  }
}

function loadSavedState(): MatchState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_MATCH_STATE;
    const parsed = JSON.parse(raw);
    const validated = validateAndSanitizeMatchState(parsed, DEFAULT_MATCH_STATE);
    return validated || DEFAULT_MATCH_STATE;
  } catch {
    return DEFAULT_MATCH_STATE;
  }
}

function buildFreshMatchFrom(prev: MatchState): MatchState {
  const next = deepClone(prev);
  (['teamA', 'teamB'] as const).forEach((tid) => {
    next.teams[tid].players = next.teams[tid].players.map((p) => ({
      ...p,
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0,
      isOut: false,
      dismissalText: undefined,
      batted: false,
      ballsBowled: 0,
      runsConceded: 0,
      wickets: 0,
      maidens: 0,
      wides: 0,
      noBalls: 0,
      bowled: false,
    }));
  });

  next.inningsNumber = 1;
  next.targetScore = null;
  next.runs = 0;
  next.wickets = 0;
  next.legalBalls = 0;
  next.partnershipRuns = 0;
  next.partnershipBalls = 0;
  next.fours = 0;
  next.sixes = 0;
  next.extras = { wides: 0, noBalls: 0, byes: 0, legByes: 0 };
  next.currentOverBalls = [];
  next.oversHistory = [];
  next.fallOfWickets = [];
  next.firstInnings = null;
  next.isFreeHit = false;
  next.winnerText = undefined;
  next.matchStatus = 'LIVE';

  const batPlayers = next.teams[next.battingTeamId].players;
  const bowlPlayers = next.teams[next.bowlingTeamId].players;
  if (batPlayers[0]) {
    batPlayers[0].batted = true;
    next.strikerId = batPlayers[0].id;
  }
  if (batPlayers[1]) {
    batPlayers[1].batted = true;
    next.nonStrikerId = batPlayers[1].id;
  }
  const bowler = bowlPlayers.find((p) => p.role === 'BOWL') || bowlPlayers[0];
  if (bowler) {
    bowler.bowled = true;
    next.bowlerId = bowler.id;
  }

  next.banner = {
    text: 'BALL',
    subtext: '',
    tone: 'default',
    showFlash: false,
    flashId: 0,
  };
  next.graphics.streamOverlayMode = 'none';
  return next;
}

function nowStamp(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
}

export default function App() {
  const [match, setMatch] = useState<MatchState>(loadSavedState);
  const matchRef = useRef<MatchState>(match);
  useEffect(() => {
    matchRef.current = match;
  }, [match]);

  const [undoStack, setUndoStack] = useState<MatchState[]>([]);
  const [activeTab, setActiveTab] = useState<AppTab>('studio');
  const [goLiveMode, setGoLiveMode] = useState(false);
  const [showLiveKeypad, setShowLiveKeypad] = useState(false);
  const [wicketOpen, setWicketOpen] = useState(false);
  const [bowlerModalOpen, setBowlerModalOpen] = useState(false);
  const [photoEditTarget, setPhotoEditTarget] = useState<{
    teamId: 'teamA' | 'teamB';
    playerId: string;
  } | null>(null);
  const [logoEditTeamId, setLogoEditTeamId] = useState<'teamA' | 'teamB' | null>(null);
  const [savedTeams, setSavedTeams] = useState<SavedTeamPreset[]>(loadTeamLibrary);
  const [teamLibOpen, setTeamLibOpen] = useState(false);
  const [teamLibTarget, setTeamLibTarget] = useState<'teamA' | 'teamB'>('teamA');
  const [teamLibInitialTab, setTeamLibInitialTab] = useState<'create' | 'saved'>('create');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(TEAM_LIBRARY_KEY, JSON.stringify(savedTeams));
    } catch {
      // ignore storage quota errors
    }
  }, [savedTeams]);

  // Live commentary state
  const [commentaryFeed, setCommentaryFeed] = useState<
    Array<{ id: string; text: string; time: string }>
  >([]);
  const [commentarySubtitle, setCommentarySubtitle] = useState<string | null>(null);
  const [speechStatus, setSpeechStatus] = useState<SpeechStatus>('idle');
  const [speechMessage, setSpeechMessage] = useState<string>('');
  const subtitleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastBallEventRef = useRef<BallCommentaryEvent | null>(null);
  const followUpBeatRef = useRef<number>(0);

  // Camera & Mic state
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [micActive, setMicActive] = useState(true);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [cameraError, setCameraError] = useState<string | null>(null);

  const liveStageRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2400);
  }, []);

  // Persist match state locally
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(match));
    } catch {
      // Storage quota full
    }
  }, [match]);

  // Continuous Cricket Ground Ambience audio sync
  useEffect(() => {
    if (match.graphics.ambienceEnabled) {
      startGroundAmbience(match.graphics.ambienceVolume);
    } else {
      stopGroundAmbience();
    }
  }, [match.graphics.ambienceEnabled, match.graphics.ambienceVolume]);

  useEffect(() => {
    if (match.graphics.ambienceEnabled) {
      setGroundAmbienceVolume(match.graphics.ambienceVolume);
    }
  }, [match.graphics.ambienceVolume, match.graphics.ambienceEnabled]);

  // Clean up audio & timers only on true component unmount
  useEffect(() => {
    return () => {
      stopGroundAmbience();
      stopCommentarySpeech();
      if (subtitleTimerRef.current) clearTimeout(subtitleTimerRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Stop previous camera tracks when stream changes or unmounts
  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [stream]);

  // Fullscreen listener
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Must always be invoked SYNCHRONOUSLY inside user click/keydown gesture
  // so Chrome/Android WebView never blocks speechSynthesis autoplay!
  const announceCommentary = useCallback(
    (
      text: string,
      opts?: MatchState['graphics'],
      meta?: {
        continuous?: boolean;
        ballEvent?: BallCommentaryEvent | null;
        fallbackText?: string;
      }
    ) => {
      const cleaned = sanitizeText(text, 280);
      if (!cleaned) return;
      const g = opts || matchRef.current.graphics;

      if (meta && 'ballEvent' in meta) {
        lastBallEventRef.current = meta.ballEvent ?? null;
        followUpBeatRef.current = 0;
      }

      const shouldLoop =
        meta?.continuous !== undefined
          ? meta.continuous
          : Boolean(g.commentaryContinuous && g.commentaryEnabled);

      const pushLine = (line: string) => {
        const safeLine = sanitizeText(line, 280);
        if (!safeLine) return;
        setCommentaryFeed((prev) => {
          if (prev[0]?.text === safeLine) return prev;
          return [
            { id: `cm-${Date.now()}-${Math.random()}`, text: safeLine, time: nowStamp() },
            ...prev,
          ].slice(0, 10);
        });
        setCommentarySubtitle(safeLine);
        if (subtitleTimerRef.current) clearTimeout(subtitleTimerRef.current);
        subtitleTimerRef.current = setTimeout(
          () => {
            setCommentarySubtitle(null);
          },
          shouldLoop ? 22000 : 6500
        );
      };

      pushLine(cleaned);

      speakCommentary(cleaned, {
        lang: g.commentaryLang,
        rate: g.commentaryRate,
        pitch: g.commentaryPitch,
        voiceURI: g.commentaryVoiceURI,
        fallbackText: meta?.fallbackText,
        continuous: shouldLoop,
        getVoiceConfig: () => {
          const cur = matchRef.current.graphics;
          return {
            lang: cur.commentaryLang,
            rate: cur.commentaryRate,
            pitch: cur.commentaryPitch,
            voiceURI: cur.commentaryVoiceURI,
          };
        },
        getNextLineWithFallback: () => {
          const cur = matchRef.current;
          if (!cur.graphics.commentaryEnabled || !cur.graphics.commentaryContinuous) {
            return null;
          }
          followUpBeatRef.current += 1;
          const primary = generateFollowUpCommentary(
            cur,
            lastBallEventRef.current,
            followUpBeatRef.current
          );
          const fallback =
            cur.graphics.commentaryLang === 'hindi'
              ? generateFollowUpCommentary(
                  cur,
                  lastBallEventRef.current,
                  followUpBeatRef.current,
                  'hinglish'
                )
              : undefined;
          return { text: primary, fallbackText: fallback };
        },
        onLineStart: (spoken) => {
          pushLine(spoken);
        },
        onStatus: (status, msg) => {
          setSpeechStatus(status);
          setSpeechMessage(msg || '');
        },
      });
    },
    []
  );

  const handleTestVoice = useCallback(() => {
    const g = matchRef.current.graphics;
    const sample =
      g.commentaryLang === 'hindi'
        ? 'नमस्कार दोस्तों! लाइव क्रिकेट कमेंट्री बिल्कुल तैयार है।'
        : g.commentaryLang === 'english'
        ? 'Hello everyone! Live cricket commentary is ready and working.'
        : 'Namaskar doston! Live cricket commentary bilkul ready hai!';
    announceCommentary(sample, g, {
      continuous: false,
      fallbackText: 'Namaskar doston! Live cricket commentary bilkul ready hai!',
    });
  }, [announceCommentary]);

  const stopCamera = useCallback(() => {
    setStream((prev) => {
      if (prev) prev.getTracks().forEach((t) => t.stop());
      return null;
    });
    setCameraActive(false);
  }, []);

  const startCamera = useCallback(
    async (mode: 'user' | 'environment' = facingMode) => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError('Camera API unavailable in this browser');
        showToast('Camera is not supported in this browser');
        return;
      }
      try {
        setCameraError(null);
        if (stream) stream.getTracks().forEach((t) => t.stop());
        const media = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: mode, width: { ideal: 640 }, height: { ideal: 480 } },
          audio: true,
        });
        media.getAudioTracks().forEach((t) => {
          t.enabled = micActive;
        });
        setStream(media);
        setCameraActive(true);
        setFacingMode(mode);
        setMatch((prev) => ({
          ...prev,
          graphics: { ...prev.graphics, showCamPiP: true },
        }));
        showToast('Camera started');
      } catch {
        setCameraError('Camera permission denied');
        setCameraActive(false);
        showToast('Allow camera permission in browser settings');
      }
    },
    [facingMode, micActive, showToast, stream]
  );

  const toggleCamera = useCallback(() => {
    if (cameraActive) {
      stopCamera();
      showToast('Camera stopped');
    } else {
      startCamera(facingMode);
    }
  }, [cameraActive, facingMode, showToast, startCamera, stopCamera]);

  const toggleMic = useCallback(() => {
    setMicActive((prev) => {
      const nextVal = !prev;
      if (stream) {
        stream.getAudioTracks().forEach((t) => {
          t.enabled = nextVal;
        });
      }
      return nextVal;
    });
  }, [stream]);

  const flipCamera = useCallback(() => {
    const nextMode = facingMode === 'user' ? 'environment' : 'user';
    if (cameraActive) {
      startCamera(nextMode);
    } else {
      setFacingMode(nextMode);
    }
  }, [cameraActive, facingMode, startCamera]);

  const pushUndo = useCallback((snapshot: MatchState) => {
    setUndoStack((prev) => [...prev.slice(-29), deepClone(snapshot)]);
  }, []);

  // Synchronous scoring + synchronous SFX + synchronous speechCommentary inside click gesture!
  const handleScore = useCallback(
    (runsBat: number, extraType: ExtraType) => {
      const prev = matchRef.current;
      const batTeamBefore = prev.teams[prev.battingTeamId];
      const bowlTeamBefore = prev.teams[prev.bowlingTeamId];
      const strikerName = findPlayer(batTeamBefore.players, prev.strikerId)?.name;
      const bowlerName = findPlayer(bowlTeamBefore.players, prev.bowlerId)?.name;

      const next = applyDelivery(prev, { runsBat, extraType });
      matchRef.current = next;
      pushUndo(prev);
      setMatch(next);

      if (runsBat === 4 && extraType !== 'bye' && extraType !== 'legbye') {
        playBroadcastSfx('four', prev.graphics.soundEnabled);
      } else if (runsBat === 6 && extraType !== 'bye' && extraType !== 'legbye') {
        playBroadcastSfx('six', prev.graphics.soundEnabled);
      } else {
        playBroadcastSfx('ball', prev.graphics.soundEnabled);
      }

      if (prev.graphics.commentaryEnabled) {
        const ballEvent: BallCommentaryEvent = {
          runsBat,
          extraType,
          strikerName,
          bowlerName,
        };
        const line = generateBallCommentary(next, ballEvent);
        const fallback =
          next.graphics.commentaryLang === 'hindi'
            ? generateBallCommentary(next, ballEvent, 'hinglish')
            : undefined;
        announceCommentary(line, next.graphics, {
          continuous: next.graphics.commentaryContinuous,
          ballEvent,
          fallbackText: fallback,
        });
      }
    },
    [announceCommentary, pushUndo]
  );

  const handleWicketConfirm = useCallback(
    (payload: {
      dismissalType: DismissalType;
      dismissedBatsmanId: string;
      fielderName: string;
      newBatsmanId?: string;
      newBatsmanName?: string;
    }) => {
      const prev = matchRef.current;
      const working = deepClone(prev);
      const outName = findPlayer(
        working.teams[working.battingTeamId].players,
        payload.dismissedBatsmanId
      )?.name;
      const bowlerName = findPlayer(
        working.teams[working.bowlingTeamId].players,
        working.bowlerId
      )?.name;

      let newBatsmanId = payload.newBatsmanId;
      const cleanNewName = payload.newBatsmanName
        ? sanitizeText(payload.newBatsmanName, 40)
        : '';
      if (cleanNewName) {
        const newId = `p-${Date.now()}`;
        const created = makePlayer(
          newId,
          cleanNewName,
          getShortName(cleanNewName),
          'BAT',
          { batted: true }
        );
        working.teams[working.battingTeamId].players.push(created);
        newBatsmanId = newId;
      }

      const next = applyDelivery(working, {
        runsBat: 0,
        extraType: 'none',
        isWicket: true,
        dismissalType: payload.dismissalType,
        dismissedBatsmanId: payload.dismissedBatsmanId,
        fielderName: sanitizeText(payload.fielderName, 32),
        newBatsmanId,
      });

      matchRef.current = next;
      pushUndo(prev);
      setMatch(next);
      playBroadcastSfx('wicket', prev.graphics.soundEnabled);

      if (prev.graphics.commentaryEnabled) {
        const ballEvent: BallCommentaryEvent = {
          runsBat: 0,
          extraType: 'none',
          isWicket: true,
          strikerName: outName,
          bowlerName,
        };
        const line = generateBallCommentary(next, ballEvent);
        const fallback =
          next.graphics.commentaryLang === 'hindi'
            ? generateBallCommentary(next, ballEvent, 'hinglish')
            : undefined;
        announceCommentary(line, next.graphics, {
          continuous: next.graphics.commentaryContinuous,
          ballEvent,
          fallbackText: fallback,
        });
      }

      showToast('Wicket recorded');
    },
    [announceCommentary, pushUndo, showToast]
  );

  const handleUndo = useCallback(() => {
    setUndoStack((stack) => {
      if (stack.length === 0) return stack;
      const previous = stack[stack.length - 1];
      matchRef.current = previous;
      setMatch(previous);
      showToast('Last ball undone');
      return stack.slice(0, -1);
    });
  }, [showToast]);

  const handleSwapStrike = useCallback(() => {
    setMatch((prev) => ({
      ...prev,
      strikerId: prev.nonStrikerId,
      nonStrikerId: prev.strikerId,
    }));
  }, []);

  const handleTriggerBanner = useCallback(
    (text: string, tone: BannerState['tone'], flash = false, subtext?: string) => {
      const safeText = sanitizeText(text, 24).toUpperCase() || 'BALL';
      const safeSub = subtext ? sanitizeText(subtext, 48) : undefined;
      setMatch((prev) => ({
        ...prev,
        banner: {
          text: safeText,
          tone,
          subtext: safeSub,
          showFlash: flash,
          flashId: flash ? (prev.banner.flashId || 0) + 1 : prev.banner.flashId,
        },
      }));
      if (safeText === 'APPEAL') {
        playBroadcastSfx('appeal', matchRef.current.graphics.soundEnabled);
      }
    },
    []
  );

  const handlePlaySfx = useCallback((sfx: SfxType) => {
    playBroadcastSfx(sfx, true);
  }, []);

  const handleToggleAmbience = useCallback(() => {
    const prev = matchRef.current;
    const nextEnabled = !prev.graphics.ambienceEnabled;
    if (nextEnabled) {
      startGroundAmbience(prev.graphics.ambienceVolume);
      showToast('Cricket ground crowd sound ON');
    } else {
      stopGroundAmbience();
      showToast('Crowd sound muted');
    }
    setMatch({
      ...prev,
      graphics: { ...prev.graphics, ambienceEnabled: nextEnabled },
    });
  }, [showToast]);

  const handleToggleCommentary = useCallback(() => {
    const prev = matchRef.current;
    const nextEnabled = !prev.graphics.commentaryEnabled;
    const next: MatchState = {
      ...prev,
      graphics: { ...prev.graphics, commentaryEnabled: nextEnabled },
    };
    matchRef.current = next;
    setMatch(next);
    if (nextEnabled) {
      announceCommentary(
        next.graphics.commentaryLang === 'hindi'
          ? 'लाइव कमेंट्री चालू हो गई है!'
          : next.graphics.commentaryLang === 'english'
          ? 'Live commentary enabled!'
          : 'Live commentary chalu ho gayi hai!',
        next.graphics,
        {
          continuous: next.graphics.commentaryContinuous,
          fallbackText: 'Live commentary chalu ho gayi hai!',
        }
      );
      showToast('Live commentary ON');
    } else {
      stopCommentarySpeech();
      setSpeechStatus('idle');
      setSpeechMessage('');
      showToast('Live commentary OFF');
    }
  }, [announceCommentary, showToast]);

  const handleToggleContinuous = useCallback(() => {
    const prev = matchRef.current;
    const nextContinuous = !prev.graphics.commentaryContinuous;
    const next: MatchState = {
      ...prev,
      graphics: {
        ...prev.graphics,
        commentaryContinuous: nextContinuous,
        commentaryEnabled: nextContinuous ? true : prev.graphics.commentaryEnabled,
      },
    };
    matchRef.current = next;
    setMatch(next);
    if (nextContinuous) {
      followUpBeatRef.current = 0;
      const line = generateFollowUpCommentary(next, lastBallEventRef.current, 1);
      const fallback =
        next.graphics.commentaryLang === 'hindi'
          ? generateFollowUpCommentary(next, lastBallEventRef.current, 1, 'hinglish')
          : undefined;
      announceCommentary(line, next.graphics, { continuous: true, fallbackText: fallback });
      showToast('Non-Stop commentary ON');
    } else {
      stopCommentarySpeech();
      setSpeechStatus('idle');
      setSpeechMessage('');
      showToast('Non-Stop commentary OFF (single line per ball)');
    }
  }, [announceCommentary, showToast]);

  const handleSetAspectMode = useCallback((mode: AspectMode) => {
    setMatch((prev) => ({
      ...prev,
      graphics: { ...prev.graphics, aspectMode: mode },
    }));
  }, []);

  const handleStartSecondInnings = useCallback(() => {
    const prev = matchRef.current;
    const next = startSecondInningsState(prev);
    matchRef.current = next;
    pushUndo(prev);
    setMatch(next);
    showToast('2nd Innings started with target locked');
    if (prev.graphics.commentaryEnabled) {
      const msg =
        next.graphics.commentaryLang === 'hindi'
          ? `दूसरी पारी शुरू! जीत के लिए लक्ष्य है ${next.targetScore} रन।`
          : next.graphics.commentaryLang === 'english'
          ? `Second innings begins! The target is ${next.targetScore} runs.`
          : `Doosri paari shuru! Jeet ke liye target hai ${next.targetScore} run!`;
      announceCommentary(msg, next.graphics, {
        continuous: next.graphics.commentaryContinuous,
        ballEvent: null,
        fallbackText: `Doosri paari shuru! Jeet ke liye target hai ${next.targetScore} run!`,
      });
    }
  }, [announceCommentary, pushUndo, showToast]);

  const handleUpdateMatch = useCallback((patch: Partial<MatchState>) => {
    setMatch((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleUpdateTeam = useCallback((teamId: 'teamA' | 'teamB', patch: Partial<Team>) => {
    setMatch((prev) => ({
      ...prev,
      teams: {
        ...prev.teams,
        [teamId]: { ...prev.teams[teamId], ...patch },
      },
    }));
  }, []);

  const handleUpdateGraphics = useCallback((patch: Partial<GraphicsSettings>) => {
    const next: MatchState = {
      ...matchRef.current,
      graphics: { ...matchRef.current.graphics, ...patch },
    };
    matchRef.current = next;
    setMatch(next);
  }, []);

  const handleUpdateMeta = useCallback((patch: Partial<MatchMeta>) => {
    const prev = matchRef.current;
    const next: MatchState = {
      ...prev,
      meta: { ...prev.meta, ...patch },
    };
    matchRef.current = next;
    setMatch(next);
  }, []);

  const handleUpdatePointsTable = useCallback((rows: PointsTableRow[]) => {
    const prev = matchRef.current;
    const next: MatchState = {
      ...prev,
      pointsTable: rows,
    };
    matchRef.current = next;
    setMatch(next);
  }, []);

  const handlePushHeadlineToStream = useCallback(
    (headline: string) => {
      const clean = sanitizeText(headline, 140);
      if (!clean) {
        showToast('Enter a headline first');
        return;
      }
      const prev = matchRef.current;
      const next: MatchState = {
        ...prev,
        meta: { ...prev.meta, breakingHeadline: clean },
        banner: {
          text: 'UPDATE',
          subtext: clean.slice(0, 48),
          tone: 'break',
          showFlash: true,
          flashId: (prev.banner.flashId || 0) + 1,
        },
      };
      matchRef.current = next;
      setMatch(next);
      showToast('Breaking update pushed to live ticker & banner');
    },
    [showToast]
  );

  const handleUpdatePlayer = useCallback(
    (teamId: 'teamA' | 'teamB', playerId: string, patch: Partial<Player>) => {
      setMatch((prev) => ({
        ...prev,
        teams: {
          ...prev.teams,
          [teamId]: {
            ...prev.teams[teamId],
            players: prev.teams[teamId].players.map((p) =>
              p.id === playerId ? { ...p, ...patch } : p
            ),
          },
        },
      }));
    },
    []
  );

  const handleAddPlayer = useCallback(
    (teamId: 'teamA' | 'teamB', name: string, role: PlayerRole) => {
      const cleanName = sanitizeText(name, 48);
      if (!cleanName) return;
      const created = makePlayer(
        `p-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        cleanName,
        getShortName(cleanName),
        role
      );
      setMatch((prev) => ({
        ...prev,
        teams: {
          ...prev.teams,
          [teamId]: {
            ...prev.teams[teamId],
            players: [...prev.teams[teamId].players, created],
          },
        },
      }));
      showToast(`Added ${cleanName}`);
    },
    [showToast]
  );

  const handleBulkAddPlayers = useCallback(
    (teamId: 'teamA' | 'teamB', names: string[]) => {
      const cleaned = names
        .map((n) => sanitizeText(n, 48))
        .filter(Boolean)
        .slice(0, 22);
      if (cleaned.length === 0) return;
      const baseTs = Date.now();
      const added = cleaned.map((name, idx) =>
        makePlayer(
          `p-${baseTs}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
          name,
          getShortName(name),
          idx === 0 || idx === 1 || idx === 2 || idx === 3
            ? 'BAT'
            : idx === 4
            ? 'WK'
            : idx <= 6
            ? 'AR'
            : 'BOWL',
          { isWicketKeeper: idx === 4 }
        )
      );
      setMatch((prev) => ({
        ...prev,
        teams: {
          ...prev.teams,
          [teamId]: {
            ...prev.teams[teamId],
            players: [...prev.teams[teamId].players, ...added].slice(0, 25),
          },
        },
      }));
      showToast(`Added ${added.length} players!`);
    },
    [showToast]
  );

  const openTeamLibrary = useCallback(
    (teamId: 'teamA' | 'teamB', initialTab: 'create' | 'saved' = 'create') => {
      setTeamLibTarget(teamId);
      setTeamLibInitialTab(initialTab);
      setTeamLibOpen(true);
    },
    []
  );

  const openTeamLogoEditor = useCallback((teamId: 'teamA' | 'teamB') => {
    setLogoEditTeamId(teamId);
  }, []);

  const handleSaveTeamToLibrary = useCallback(
    (teamId: 'teamA' | 'teamB') => {
      const t = matchRef.current.teams[teamId];
      const preset: SavedTeamPreset = {
        id: `custom-${Date.now()}`,
        name: sanitizeText(t.name, 40) || t.shortCode,
        shortCode: (sanitizeText(t.shortCode, 4) || 'TM').toUpperCase(),
        primaryColor: t.primaryColor,
        secondaryColor: t.secondaryColor,
        textColor: t.textColor,
        logoUrl: t.logoUrl,
        players: t.players.map((p) => ({
          name: p.name,
          role: p.role,
          battingStyle: p.battingStyle,
          bowlingStyle: p.bowlingStyle,
          jerseyNumber: p.jerseyNumber,
          isCaptain: p.isCaptain,
          isWicketKeeper: p.isWicketKeeper,
        })),
      };
      setSavedTeams((prev) => [preset, ...prev].slice(0, 40));
      showToast(`Saved "${preset.name}" to My Teams`);
    },
    [showToast]
  );

  const handleSaveCustomTeam = useCallback(
    (preset: SavedTeamPreset) => {
      setSavedTeams((prev) => [preset, ...prev].slice(0, 40));
      showToast(`Saved "${preset.name}" to My Teams`);
    },
    [showToast]
  );

  const handleDeleteCustomTeam = useCallback(
    (id: string) => {
      setSavedTeams((prev) => prev.filter((t) => t.id !== id));
      showToast('Removed team from library');
    },
    [showToast]
  );

  const handleApplyPresetToSlot = useCallback(
    (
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
    ) => {
      setMatch((prev) => {
        const next = deepClone(prev);
        const existingTeam = next.teams[slot];
        existingTeam.name = sanitizeText(preset.name, 40) || existingTeam.name;
        existingTeam.shortCode = (sanitizeText(preset.shortCode, 4) || existingTeam.shortCode).toUpperCase();
        existingTeam.primaryColor = preset.primaryColor;
        existingTeam.secondaryColor = preset.secondaryColor;
        existingTeam.textColor = preset.textColor;
        existingTeam.logoUrl = preset.logoUrl;

        if (replaceSquad && preset.players && preset.players.length >= 2) {
          const ts = Date.now();
          const newPlayers = preset.players.map((pl, idx) =>
            makePlayer(
              `p-${slot}-${ts}-${idx}`,
              sanitizeText(pl.name, 48),
              getShortName(pl.name),
              pl.role,
              {
                battingStyle: pl.battingStyle,
                bowlingStyle: pl.bowlingStyle,
                jerseyNumber: pl.jerseyNumber,
                isCaptain: pl.isCaptain,
                isWicketKeeper: pl.isWicketKeeper,
                batted: next.battingTeamId === slot && (idx === 0 || idx === 1),
                bowled: next.bowlingTeamId === slot && idx === 0,
              }
            )
          );
          existingTeam.players = newPlayers;
          if (next.battingTeamId === slot) {
            next.strikerId = newPlayers[0].id;
            next.nonStrikerId = newPlayers[1].id;
          } else {
            const bowl = newPlayers.find((p) => p.role === 'BOWL') || newPlayers[0];
            next.bowlerId = bowl.id;
          }
        }
        matchRef.current = next;
        return next;
      });
      showToast(`Applied ${preset.name} to ${slot === 'teamA' ? 'Team A' : 'Team B'}`);
    },
    [showToast]
  );

  const handleAddAndSetBowler = useCallback(
    (name: string) => {
      const cleanName = sanitizeText(name, 48);
      if (!cleanName) return;
      const newId = `p-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
      const created = makePlayer(newId, cleanName, getShortName(cleanName), 'BOWL', {
        bowled: true,
      });
      setMatch((prev) => ({
        ...prev,
        bowlerId: newId,
        teams: {
          ...prev.teams,
          [prev.bowlingTeamId]: {
            ...prev.teams[prev.bowlingTeamId],
            players: [...prev.teams[prev.bowlingTeamId].players, created],
          },
        },
      }));
      showToast(`New bowler ${cleanName} added`);
    },
    [showToast]
  );

  const handleDeletePlayer = useCallback(
    (teamId: 'teamA' | 'teamB', playerId: string) => {
      setMatch((prev) => {
        const players = prev.teams[teamId].players;
        if (players.length <= 2) {
          showToast('Keep at least 2 players in a squad');
          return prev;
        }
        return {
          ...prev,
          teams: {
            ...prev.teams,
            [teamId]: {
              ...prev.teams[teamId],
              players: players.filter((p) => p.id !== playerId),
            },
          },
        };
      });
    },
    [showToast]
  );

  const handleAssignRoleOnStream = useCallback(
    (slot: 'striker' | 'nonStriker' | 'bowler', playerId: string) => {
      setMatch((prev) => {
        if (slot === 'striker') {
          return {
            ...prev,
            strikerId: playerId,
            nonStrikerId: prev.nonStrikerId === playerId ? prev.strikerId : prev.nonStrikerId,
          };
        }
        if (slot === 'nonStriker') {
          return {
            ...prev,
            nonStrikerId: playerId,
            strikerId: prev.strikerId === playerId ? prev.nonStrikerId : prev.strikerId,
          };
        }
        return { ...prev, bowlerId: playerId };
      });
      showToast('Updated on-screen player');
    },
    [showToast]
  );

  const handlePinComment = useCallback(
    (handle: string, message: string, isSuperChat: boolean, amount: string) => {
      const cleanHandle = sanitizeText(handle, 40) || '@VIEWER';
      const cleanMessage = sanitizeText(message, 220);
      const cleanAmount = sanitizeText(amount, 20);
      if (!cleanMessage) return;

      setMatch((prev) => {
        const id = `c-${Date.now()}`;
        const formattedHandle = cleanHandle.startsWith('@')
          ? cleanHandle.toUpperCase()
          : `@${cleanHandle.toUpperCase()}`;
        const exists = prev.savedComments.some(
          (c) => c.handle === formattedHandle && c.message === cleanMessage
        );
        return {
          ...prev,
          pinnedComment: {
            id,
            handle: formattedHandle,
            message: cleanMessage,
            isSuperChat,
            amount: cleanAmount,
            visible: true,
          },
          savedComments: exists
            ? prev.savedComments
            : [{ id, handle: formattedHandle, message: cleanMessage, isSuperChat, amount: cleanAmount }, ...prev.savedComments].slice(0, 12),
          graphics: { ...prev.graphics, showPinnedComment: true },
        };
      });
      showToast('Comment pinned on live screen');
    },
    [showToast]
  );

  const handleExportJson = useCallback(() => {
    const blob = new Blob([JSON.stringify(match, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${match.teams.teamA.shortCode}_vs_${match.teams.teamB.shortCode}_preset.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Match preset saved');
  }, [match, showToast]);

  const handleImportJson = useCallback(
    (jsonText: string) => {
      try {
        if (jsonText.length > 5_000_000) {
          showToast('Preset file is too large');
          return;
        }
        const parsed = JSON.parse(jsonText);
        const validated = validateAndSanitizeMatchState(parsed, DEFAULT_MATCH_STATE);
        if (!validated) {
          showToast('Invalid or unsafe preset file');
          return;
        }
        matchRef.current = validated;
        setMatch(validated);
        setUndoStack([]);
        showToast('Match preset verified & loaded');
      } catch {
        showToast('Could not read JSON file');
      }
    },
    [showToast]
  );

  const handleWipeLocalData = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(TEAM_LIBRARY_KEY);
    } catch {
      // ignore
    }
    stopCamera();
    stopGroundAmbience();
    stopCommentarySpeech();
    matchRef.current = DEFAULT_MATCH_STATE;
    setMatch(DEFAULT_MATCH_STATE);
    setSavedTeams([]);
    setUndoStack([]);
    setCommentaryFeed([]);
    setCommentarySubtitle(null);
    setSpeechStatus('idle');
    setSpeechMessage('');
    showToast('All saved local data wiped');
  }, [showToast, stopCamera]);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      liveStageRef.current?.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  // Keyboard shortcuts during live scoring
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!goLiveMode && activeTab !== 'studio') return;
      if (wicketOpen || bowlerModalOpen || photoEditTarget) return;

      if (e.key >= '0' && e.key <= '6') {
        const r = Number(e.key);
        if (r !== 5) {
          e.preventDefault();
          handleScore(r, 'none');
        }
      } else if (e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        setWicketOpen(true);
      } else if (e.key === 'u' || e.key === 'U') {
        e.preventDefault();
        handleUndo();
      } else if (e.key === 'Escape' && goLiveMode) {
        setGoLiveMode(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, bowlerModalOpen, goLiveMode, handleScore, handleUndo, photoEditTarget, wicketOpen]);

  const setStreamOverlay = (mode: StreamOverlayMode) => {
    handleUpdateGraphics({ streamOverlayMode: mode });
  };

  const openPhotoEditor = useCallback((teamId: 'teamA' | 'teamB', playerId: string) => {
    setPhotoEditTarget({ teamId, playerId });
  }, []);

  const cycleAspectMode = () => {
    const curr = match.graphics.aspectMode;
    const next: AspectMode = curr === '1:1' ? '9:16' : curr === '9:16' ? '16:9' : '1:1';
    handleSetAspectMode(next);
  };

  const editingPlayer = photoEditTarget
    ? match.teams[photoEditTarget.teamId].players.find((p) => p.id === photoEditTarget.playerId)
    : undefined;

  const aspectMode = match.graphics.aspectMode;
  const isVertical = aspectMode === '9:16';
  const isSquare = aspectMode === '1:1';

  // === FULLSCREEN CLEAN GO LIVE VIEW (1:1 / 9:16 / 16:9) ===
  if (goLiveMode) {
    return (
      <div
        ref={liveStageRef}
        className="fixed inset-0 z-50 bg-black flex items-center justify-center overflow-hidden group"
      >
        <div
          className={
            isSquare
              ? 'w-full max-w-[min(100vw,100vh)] max-h-screen aspect-square shadow-2xl'
              : isVertical
              ? 'h-full w-auto max-w-full aspect-[9/16] shadow-2xl'
              : 'w-full max-w-[calc(100vh*16/9)] max-h-screen aspect-video shadow-2xl'
          }
        >
          <BroadcastOverlay
            state={match}
            stream={stream}
            cameraActive={cameraActive}
            micActive={micActive}
            cameraError={cameraError}
            commentarySubtitle={commentarySubtitle}
            onStartCamera={() => startCamera(facingMode)}
            onToggleMic={toggleMic}
            onFlipCamera={flipCamera}
            interactiveControls={false}
          />
        </div>

        {/* Minimal floating broadcast toolbar */}
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-50 flex flex-wrap items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/80 backdrop-blur border border-white/15 opacity-25 hover:opacity-100 focus-within:opacity-100 transition-opacity max-w-[96vw]">
          <button
            type="button"
            onClick={cycleAspectMode}
            className="px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-800 text-amber-300 whitespace-nowrap"
          >
            {aspectMode}
          </button>
          <button
            type="button"
            onClick={toggleCamera}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap ${
              cameraActive ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'
            }`}
          >
            {cameraActive ? <CameraOff className="w-3.5 h-3.5" /> : <Camera className="w-3.5 h-3.5" />}
            {cameraActive ? 'Cam' : 'Start'}
          </button>
          <button
            type="button"
            onClick={toggleMic}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold bg-slate-800 text-white whitespace-nowrap"
          >
            {micActive ? <Mic className="w-3.5 h-3.5 text-emerald-400" /> : <MicOff className="w-3.5 h-3.5 text-red-400" />}
          </button>
          <button
            type="button"
            onClick={handleToggleCommentary}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold whitespace-nowrap ${
              match.graphics.commentaryEnabled ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-300'
            }`}
            title="Toggle Live Voice Commentary"
          >
            <Mic2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleToggleAmbience}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold whitespace-nowrap ${
              match.graphics.ambienceEnabled ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300'
            }`}
            title="Toggle Ground Crowd Sound"
          >
            {match.graphics.ambienceEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => setShowLiveKeypad((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap ${
              showLiveKeypad ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-white'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Pad
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold bg-slate-800 text-white whitespace-nowrap"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => {
              if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
              setGoLiveMode(false);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-white text-slate-950 whitespace-nowrap"
          >
            <X className="w-3.5 h-3.5" />
            Exit
          </button>
        </div>

        {/* Floating Quick Score Keypad */}
        {showLiveKeypad && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-50 flex flex-wrap items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-950/92 backdrop-blur border border-white/20 shadow-2xl max-w-[96vw]">
            {[0, 1, 2, 3, 4, 6].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => handleScore(r, 'none')}
                className={`w-10 h-10 rounded-lg font-broadcast text-xl font-black transition-transform active:scale-95 ${
                  r === 6
                    ? 'bg-amber-400 text-slate-950'
                    : r === 4
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-800 text-white hover:bg-slate-700'
                }`}
              >
                {r}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setWicketOpen(true)}
              className="px-3 h-10 rounded-lg bg-red-600 text-white font-broadcast text-xl font-black"
            >
              W
            </button>
            <button
              type="button"
              onClick={() => handleScore(0, 'wide')}
              className="px-2.5 h-10 rounded-lg bg-orange-600 text-white text-xs font-bold"
            >
              WD
            </button>
            <button
              type="button"
              onClick={() => handleScore(0, 'noball')}
              className="px-2.5 h-10 rounded-lg bg-orange-600 text-white text-xs font-bold"
            >
              NB
            </button>
            <button
              type="button"
              onClick={() => setBowlerModalOpen(true)}
              className="px-2.5 h-10 rounded-lg bg-fuchsia-700 text-white text-xs font-bold"
            >
              Bowler
            </button>
            <button
              type="button"
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              className="w-10 h-10 rounded-lg bg-slate-800 disabled:opacity-40 text-white flex items-center justify-center"
              aria-label="Undo"
            >
              <Undo2 className="w-4 h-4" />
            </button>
          </div>
        )}

        <WicketModal
          open={wicketOpen}
          state={match}
          onClose={() => setWicketOpen(false)}
          onEditPlayerPhoto={openPhotoEditor}
          onConfirm={handleWicketConfirm}
        />

        <BowlerModal
          open={bowlerModalOpen}
          state={match}
          onClose={() => setBowlerModalOpen(false)}
          onSelectBowler={(id) => handleAssignRoleOnStream('bowler', id)}
          onAddNewBowler={handleAddAndSetBowler}
          onEditPlayerPhoto={openPhotoEditor}
        />

        <PlayerPhotoEditorModal
          open={Boolean(photoEditTarget && editingPlayer)}
          playerName={editingPlayer?.name || ''}
          currentPhotoUrl={editingPlayer?.photoUrl}
          primaryColor={
            photoEditTarget ? match.teams[photoEditTarget.teamId].primaryColor : '#0f172a'
          }
          onClose={() => setPhotoEditTarget(null)}
          onSave={(url) => {
            if (photoEditTarget) {
              handleUpdatePlayer(photoEditTarget.teamId, photoEditTarget.playerId, {
                photoUrl: url,
              });
              showToast(url ? 'Player photo updated!' : 'Player photo removed');
            }
          }}
        />

        {toast && (
          <div className="fixed bottom-16 right-5 z-50 px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold text-white shadow-xl">
            {toast}
          </div>
        )}
      </div>
    );
  }

  const navItems: Array<{ id: AppTab; label: string; icon: React.ReactNode }> = [
    { id: 'studio', label: 'Studio', icon: <Tv className="w-5 h-5" /> },
    { id: 'squads', label: 'Teams', icon: <Users className="w-5 h-5" /> },
    { id: 'info', label: 'Info', icon: <Info className="w-5 h-5" /> },
    { id: 'scorecard', label: 'Card', icon: <ClipboardList className="w-5 h-5" /> },
    { id: 'setup', label: 'Setup', icon: <Settings className="w-5 h-5" /> },
    { id: 'graphics', label: 'Graphics', icon: <Palette className="w-5 h-5" /> },
  ];

  return (
    <div className="min-h-screen bg-[#0b0f17] text-slate-100 flex flex-col">
      {/* Ultra-Slim Top Bar — keeps maximum screen space for video */}
      <header className="sticky top-0 z-40 h-9 px-2.5 sm:px-4 bg-[#0b0f17]/98 backdrop-blur border-b border-slate-800/80 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('studio')}
          className="flex items-center gap-1.5 shrink-0"
        >
          {match.channelLogoUrl && (
            <img
              src={match.channelLogoUrl}
              alt={match.channelName}
              className="h-5 w-5 rounded object-cover border border-amber-400/40"
            />
          )}
          <span className="font-broadcast text-base font-black tracking-tight text-white whitespace-nowrap leading-none">
            CreaseLive
          </span>
        </button>

        <button
          type="button"
          onClick={() => setGoLiveMode(true)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-red-600 hover:bg-red-500 text-white text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors leading-none"
        >
          <Radio className="w-3 h-3" />
          Go Live {aspectMode}
        </button>
      </header>

      {/* Main Content Container (padded at bottom for fixed category bars) */}
      <main className={`flex-1 w-full ${activeTab === 'studio' ? 'pb-36' : 'pb-24'}`}>
        {activeTab === 'studio' && (
          <div className="flex flex-col">
            {/* STICKY PINNED STAGE — hugged tightly under slim header */}
            <div className="sticky top-9 z-30 bg-[#0b0f17] border-b border-slate-800/80 pt-0.5 pb-1 px-0 sm:px-4 shadow-[0_10px_24px_rgba(0,0,0,0.65)]">
              <div className="max-w-[1320px] mx-auto flex flex-col items-center gap-1">
                <div
                  className={`rounded-none sm:rounded-lg overflow-hidden border-y sm:border border-slate-700/80 shadow-2xl bg-black w-full ${
                    isSquare
                      ? 'max-w-[min(600px,65vh)]'
                      : isVertical
                      ? 'max-w-[min(330px,50vh)]'
                      : 'max-w-[min(940px,calc(54vh*16/9))]'
                  }`}
                >
                  <BroadcastOverlay
                    state={match}
                    stream={stream}
                    cameraActive={cameraActive}
                    micActive={micActive}
                    cameraError={cameraError}
                    commentarySubtitle={commentarySubtitle}
                    onStartCamera={() => startCamera(facingMode)}
                    onToggleMic={toggleMic}
                    onFlipCamera={flipCamera}
                    onEditPlayerPhoto={openPhotoEditor}
                    onEditTeamLogo={openTeamLogoEditor}
                    interactiveControls={true}
                  />
                </div>
                {isSquare && (
                  <div className="flex flex-wrap items-center justify-center gap-1 text-[10px] font-bold">
                    <span className="text-slate-400 mr-0.5">Text Size:</span>
                    {(
                      [
                        { id: 'normal', label: 'Normal' },
                        { id: 'large', label: 'Large' },
                        { id: 'xlarge', label: 'XL' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleUpdateGraphics({ overlayFontScale: opt.id })}
                        className={`px-2 py-[1px] rounded border transition-colors ${
                          match.graphics.overlayFontScale === opt.id
                            ? 'bg-sky-500 text-slate-950 border-sky-300'
                            : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* SCROLLABLE EDITING, SCORING & COMMENTARY TOOLS BELOW */}
            <div className="w-full max-w-[1320px] mx-auto px-4 sm:px-6 py-5 space-y-4">
              <ScoringDeck
                state={match}
                canUndo={undoStack.length > 0}
                cameraActive={cameraActive}
                micActive={micActive}
                commentarySlot={
                  <CommentaryPanel
                    graphics={match.graphics}
                    recentLines={commentaryFeed}
                    speechStatus={speechStatus}
                    speechMessage={speechMessage}
                    onUpdateGraphics={handleUpdateGraphics}
                    onToggleCommentary={handleToggleCommentary}
                    onToggleContinuous={handleToggleContinuous}
                    onSpeakLine={(text) => announceCommentary(text)}
                    onStop={() => {
                      stopCommentarySpeech();
                      if (subtitleTimerRef.current) clearTimeout(subtitleTimerRef.current);
                      setCommentarySubtitle(null);
                      setSpeechStatus('idle');
                      setSpeechMessage('');
                    }}
                    onTestVoice={handleTestVoice}
                  />
                }
                onScore={handleScore}
                onOpenWicket={() => setWicketOpen(true)}
                onOpenBowlerModal={() => setBowlerModalOpen(true)}
                onEditPlayerPhoto={openPhotoEditor}
                onEditTeamLogo={openTeamLogoEditor}
                onOpenTeamLibrary={openTeamLibrary}
                onGoToSquads={() => setActiveTab('squads')}
                onUndo={handleUndo}
                onSwapStrike={handleSwapStrike}
                onChangeStriker={(id) => handleAssignRoleOnStream('striker', id)}
                onChangeNonStriker={(id) => handleAssignRoleOnStream('nonStriker', id)}
                onChangeBowler={(id) => handleAssignRoleOnStream('bowler', id)}
                onTriggerBanner={handleTriggerBanner}
                onPlaySfx={handlePlaySfx}
                onToggleSound={() =>
                  handleUpdateGraphics({ soundEnabled: !match.graphics.soundEnabled })
                }
                onToggleAmbience={handleToggleAmbience}
                onAmbienceVolume={(vol) => handleUpdateGraphics({ ambienceVolume: vol })}
                onSetAspectMode={handleSetAspectMode}
                onSetFontScale={(scale) => handleUpdateGraphics({ overlayFontScale: scale })}
                onUpdateGraphics={handleUpdateGraphics}
                onToggleCamera={toggleCamera}
                onToggleMic={toggleMic}
                onStartSecondInnings={handleStartSecondInnings}
                onSetStreamOverlay={setStreamOverlay}
                onPinComment={handlePinComment}
                onTogglePinnedComment={(visible) =>
                  setMatch((prev) => ({
                    ...prev,
                    pinnedComment: { ...prev.pinnedComment, visible },
                  }))
                }
                onDeleteSavedComment={(id) =>
                  setMatch((prev) => ({
                    ...prev,
                    savedComments: prev.savedComments.filter((c) => c.id !== id),
                  }))
                }
              />
            </div>
          </div>
        )}

        {activeTab !== 'studio' && (
          <div className="w-full max-w-[1320px] mx-auto px-4 sm:px-6 py-5 space-y-5">
            {activeTab === 'info' && (
              <MatchInfoCenter
                state={match}
                onUpdateMeta={handleUpdateMeta}
                onUpdatePointsTable={handleUpdatePointsTable}
                onUpdatePlayer={handleUpdatePlayer}
                onEditPlayerPhoto={openPhotoEditor}
                onPushHeadlineToStream={handlePushHeadlineToStream}
                onShowOnStream={setStreamOverlay}
              />
            )}

            {activeTab === 'setup' && (
              <PreMatchSetup
                state={match}
                onUpdateMatch={handleUpdateMatch}
                onUpdateTeam={handleUpdateTeam}
                onEditTeamLogo={openTeamLogoEditor}
                onOpenTeamLibrary={openTeamLibrary}
                onExportJson={handleExportJson}
                onImportJson={handleImportJson}
                onResetFreshMatch={() => {
                  const fresh = buildFreshMatchFrom(matchRef.current);
                  matchRef.current = fresh;
                  setMatch(fresh);
                  setUndoStack([]);
                  showToast('Reset to 0/0 — ready for first ball!');
                }}
                onLoadDemoMatch={() => {
                  matchRef.current = DEFAULT_MATCH_STATE;
                  setMatch(DEFAULT_MATCH_STATE);
                  setUndoStack([]);
                  showToast('Restored demo match');
                }}
                onWipeLocalData={handleWipeLocalData}
              />
            )}

            {activeTab === 'squads' && (
              <SquadManager
                state={match}
                onUpdateTeam={handleUpdateTeam}
                onUpdatePlayer={handleUpdatePlayer}
                onAddPlayer={handleAddPlayer}
                onBulkAddPlayers={handleBulkAddPlayers}
                onDeletePlayer={handleDeletePlayer}
                onAssignRoleOnStream={handleAssignRoleOnStream}
                onEditPlayerPhoto={openPhotoEditor}
                onEditTeamLogo={openTeamLogoEditor}
                onOpenTeamLibrary={openTeamLibrary}
                onSaveTeamToLibrary={handleSaveTeamToLibrary}
              />
            )}

            {activeTab === 'scorecard' && (
              <ScorecardView state={match} onShowOnStream={setStreamOverlay} />
            )}

            {activeTab === 'graphics' && (
              <GraphicsSettingsPanel
                graphics={match.graphics}
                onUpdate={handleUpdateGraphics}
              />
            )}
          </div>
        )}
      </main>

      <WicketModal
        open={wicketOpen}
        state={match}
        onClose={() => setWicketOpen(false)}
        onEditPlayerPhoto={openPhotoEditor}
        onConfirm={handleWicketConfirm}
      />

      <BowlerModal
        open={bowlerModalOpen}
        state={match}
        onClose={() => setBowlerModalOpen(false)}
        onSelectBowler={(id) => handleAssignRoleOnStream('bowler', id)}
        onAddNewBowler={handleAddAndSetBowler}
        onEditPlayerPhoto={openPhotoEditor}
      />

      <PlayerPhotoEditorModal
        open={Boolean(photoEditTarget && editingPlayer)}
        playerName={editingPlayer?.name || ''}
        currentPhotoUrl={editingPlayer?.photoUrl}
        primaryColor={
          photoEditTarget ? match.teams[photoEditTarget.teamId].primaryColor : '#0f172a'
        }
        onClose={() => setPhotoEditTarget(null)}
        onSave={(url) => {
          if (photoEditTarget) {
            handleUpdatePlayer(photoEditTarget.teamId, photoEditTarget.playerId, {
              photoUrl: url,
            });
            showToast(url ? 'Player photo updated!' : 'Player photo removed');
          }
        }}
      />

      <PlayerPhotoEditorModal
        open={Boolean(logoEditTeamId)}
        title="Edit Team Flag / Logo"
        saveLabel="Save Logo"
        playerName={logoEditTeamId ? match.teams[logoEditTeamId].name : ''}
        currentPhotoUrl={logoEditTeamId ? match.teams[logoEditTeamId].logoUrl : undefined}
        primaryColor={logoEditTeamId ? match.teams[logoEditTeamId].primaryColor : '#0f172a'}
        onClose={() => setLogoEditTeamId(null)}
        onSave={(url) => {
          if (logoEditTeamId) {
            handleUpdateTeam(logoEditTeamId, { logoUrl: url });
            showToast(url ? 'Team flag / logo updated!' : 'Team flag / logo removed');
          }
        }}
      />

      <TeamLibraryModal
        open={teamLibOpen}
        initialTab={teamLibInitialTab}
        targetTeamId={teamLibTarget}
        savedTeams={savedTeams}
        onClose={() => setTeamLibOpen(false)}
        onApplyPresetToSlot={handleApplyPresetToSlot}
        onSaveCustomTeam={handleSaveCustomTeam}
        onDeleteCustomTeam={handleDeleteCustomTeam}
      />

      {/* FIXED BOTTOM MAIN APP CATEGORIES */}
      <nav
        aria-label="App Categories"
        className="fixed bottom-0 inset-x-0 z-40 h-[64px] bg-[#0b0f17]/98 backdrop-blur-lg border-t border-slate-800 px-1 pt-1.5 pb-[max(0.35rem,env(safe-area-inset-bottom))] shadow-[0_-10px_30px_rgba(0,0,0,0.65)]"
      >
        <div className="grid grid-cols-6 gap-1 max-w-[960px] mx-auto h-full">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors ${
                  active
                    ? 'bg-amber-400/15 text-amber-300 font-black'
                    : 'text-slate-400 hover:text-white font-semibold'
                }`}
              >
                <span className={active ? 'text-amber-300' : 'text-slate-400'}>
                  {item.icon}
                </span>
                <span className="text-[11px] leading-none tracking-tight whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {toast && (
        <div
          className={`fixed right-4 z-50 px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold text-white shadow-2xl ${
            activeTab === 'studio' ? 'bottom-32' : 'bottom-20'
          }`}
        >
          {toast}
        </div>
      )}
    </div>
  );
}
