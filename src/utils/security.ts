import type { MatchState, Player, Team } from '../types/cricket';

const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB hard cap
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const SAFE_DATA_IMAGE_RE = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function sanitizeText(value: unknown, maxLen = 160): string {
  if (typeof value !== 'string') return '';
  // Remove ASCII control characters (except standard space) to avoid weird rendering or injection
  const cleaned = value.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  return cleaned.slice(0, maxLen);
}

export function isValidHexColor(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  return HEX_COLOR_RE.test(value.trim()) ? value.trim() : fallback;
}

const SAFE_LOCAL_ASSET_RE = /^\/assets\/[A-Za-z0-9._/-]+\.(png|jpg|jpeg|webp)$/;

export function isSafeImageDataUrl(value: unknown): string | undefined {
  if (typeof value !== 'string' || !value) return undefined;
  const trimmed = value.trim();
  if (SAFE_LOCAL_ASSET_RE.test(trimmed) && !trimmed.includes('..')) {
    return trimmed;
  }
  // Only allow safe raster base64 images (blocks SVG scripts, javascript:, html, and external tracking URLs)
  if (trimmed.length > 2_000_000) return undefined;
  return SAFE_DATA_IMAGE_RE.test(trimmed) ? trimmed : undefined;
}

export function validateImageFile(file: File): { ok: true } | { ok: false; reason: string } {
  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type.toLowerCase())) {
    return { ok: false, reason: 'Only JPG, PNG, or WebP images are allowed' };
  }
  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
    return { ok: false, reason: 'Image must be smaller than 10 MB' };
  }
  return { ok: true };
}

export function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function stripForbiddenKeys(obj: unknown): unknown {
  if (Array.isArray(obj)) {
    return obj.slice(0, 200).map(stripForbiddenKeys);
  }
  if (obj && typeof obj === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
      if (FORBIDDEN_KEYS.has(k)) continue;
      clean[k] = stripForbiddenKeys(v);
    }
    return clean;
  }
  return obj;
}

function sanitizePlayer(raw: unknown, fallbackIndex: number): Player {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Partial<Player>;
  const name = sanitizeText(src.name, 48) || `Player ${fallbackIndex + 1}`;
  const validRoles = new Set(['BAT', 'BOWL', 'AR', 'WK']);
  return {
    id: sanitizeText(src.id, 64) || `p-${fallbackIndex}-${Date.now()}`,
    name,
    shortName: sanitizeText(src.shortName, 16) || name.toUpperCase().slice(0, 14),
    role: typeof src.role === 'string' && validRoles.has(src.role) ? src.role : 'BAT',
    photoUrl: isSafeImageDataUrl(src.photoUrl),
    jerseyColor: src.jerseyColor ? isValidHexColor(src.jerseyColor, '#056d8c') : undefined,
    jerseyNumber:
      typeof src.jerseyNumber === 'number' && Number.isFinite(src.jerseyNumber)
        ? clampNumber(src.jerseyNumber, 0, 999, 0)
        : undefined,
    battingStyle: src.battingStyle ? sanitizeText(src.battingStyle, 40) : undefined,
    bowlingStyle: src.bowlingStyle ? sanitizeText(src.bowlingStyle, 40) : undefined,
    countryOrCity: src.countryOrCity ? sanitizeText(src.countryOrCity, 40) : undefined,
    isCaptain: Boolean(src.isCaptain),
    isWicketKeeper: Boolean(src.isWicketKeeper),
    runs: clampNumber(src.runs, 0, 999, 0),
    balls: clampNumber(src.balls, 0, 999, 0),
    fours: clampNumber(src.fours, 0, 200, 0),
    sixes: clampNumber(src.sixes, 0, 200, 0),
    isOut: Boolean(src.isOut),
    dismissalText: src.dismissalText ? sanitizeText(src.dismissalText, 80) : undefined,
    batted: Boolean(src.batted),
    ballsBowled: clampNumber(src.ballsBowled, 0, 600, 0),
    runsConceded: clampNumber(src.runsConceded, 0, 999, 0),
    wickets: clampNumber(src.wickets, 0, 10, 0),
    maidens: clampNumber(src.maidens, 0, 50, 0),
    wides: clampNumber(src.wides, 0, 200, 0),
    noBalls: clampNumber(src.noBalls, 0, 200, 0),
    bowled: Boolean(src.bowled),
  };
}

function sanitizeTeam(raw: unknown, id: 'teamA' | 'teamB', fallback: Team): Team {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Partial<Team>;
  const playersRaw = Array.isArray(src.players) ? src.players.slice(0, 25) : [];
  const players =
    playersRaw.length >= 2
      ? playersRaw.map((p, idx) => sanitizePlayer(p, idx))
      : fallback.players;

  return {
    id,
    name: sanitizeText(src.name, 40) || fallback.name,
    shortCode: (sanitizeText(src.shortCode, 4) || fallback.shortCode).toUpperCase(),
    primaryColor: isValidHexColor(src.primaryColor, fallback.primaryColor),
    secondaryColor: isValidHexColor(src.secondaryColor, fallback.secondaryColor),
    textColor: isValidHexColor(src.textColor, fallback.textColor),
    logoUrl: isSafeImageDataUrl(src.logoUrl),
    players,
  };
}

export function validateAndSanitizeMatchState(
  rawInput: unknown,
  fallback: MatchState
): MatchState | null {
  try {
    const cleanRoot = stripForbiddenKeys(rawInput);
    if (!cleanRoot || typeof cleanRoot !== 'object') return null;
    const src = cleanRoot as Partial<MatchState>;
    if (!src.teams || typeof src.teams !== 'object') return null;

    const teams = {
      teamA: sanitizeTeam(src.teams.teamA, 'teamA', fallback.teams.teamA),
      teamB: sanitizeTeam(src.teams.teamB, 'teamB', fallback.teams.teamB),
    };

    const g = (src.graphics && typeof src.graphics === 'object'
      ? src.graphics
      : {}) as Partial<MatchState['graphics']>;

    const validAspects = new Set(['1:1', '9:16', '16:9']);
    const validFontScales = new Set(['normal', 'large', 'xlarge']);
    const validThemes = new Set(['daylight', 'night', 'sunset', 'royal']);
    const validPipPos = new Set(['top-right', 'center-right', 'top-left', 'bottom-right']);
    const validPipSize = new Set(['sm', 'md', 'lg']);
    const validOverlay = new Set(['none', 'scorecard', 'summary', 'equation']);
    const validLangs = new Set(['hinglish', 'hindi', 'english']);

    const pc = (src.pinnedComment && typeof src.pinnedComment === 'object'
      ? src.pinnedComment
      : {}) as Partial<MatchState['pinnedComment']>;

    const savedComments = Array.isArray(src.savedComments)
      ? src.savedComments.slice(0, 20).map((c, idx) => ({
          id: sanitizeText(c?.id, 40) || `c-${idx}`,
          handle: sanitizeText(c?.handle, 40) || '@VIEWER',
          message: sanitizeText(c?.message, 220),
          isSuperChat: Boolean(c?.isSuperChat),
          amount: c?.amount ? sanitizeText(c.amount, 20) : undefined,
        }))
      : fallback.savedComments;

    const battingTeamId = src.battingTeamId === 'teamB' ? 'teamB' : 'teamA';
    const bowlingTeamId = battingTeamId === 'teamA' ? 'teamB' : 'teamA';

    return {
      ...fallback,
      id: sanitizeText(src.id, 64) || fallback.id,
      title: sanitizeText(src.title, 120) || fallback.title,
      seriesName: sanitizeText(src.seriesName, 60) || fallback.seriesName,
      venue: sanitizeText(src.venue, 80) || fallback.venue,
      totalOvers: clampNumber(src.totalOvers, 1, 90, fallback.totalOvers),
      tossText: sanitizeText(src.tossText, 140) || fallback.tossText,
      channelHandle: sanitizeText(src.channelHandle, 40) || fallback.channelHandle,
      channelName: sanitizeText(src.channelName, 50) || fallback.channelName,
      channelLogoUrl: isSafeImageDataUrl(src.channelLogoUrl) || fallback.channelLogoUrl,
      inningsNumber: src.inningsNumber === 1 ? 1 : 2,
      battingTeamId,
      bowlingTeamId,
      targetScore:
        typeof src.targetScore === 'number' && Number.isFinite(src.targetScore) && src.targetScore > 0
          ? clampNumber(src.targetScore, 1, 2000, 1)
          : null,
      runs: clampNumber(src.runs, 0, 2000, fallback.runs),
      wickets: clampNumber(src.wickets, 0, 10, fallback.wickets),
      legalBalls: clampNumber(src.legalBalls, 0, 600, fallback.legalBalls),
      strikerId: sanitizeText(src.strikerId, 64) || teams[battingTeamId].players[0]?.id || '',
      nonStrikerId: sanitizeText(src.nonStrikerId, 64) || teams[battingTeamId].players[1]?.id || '',
      bowlerId: sanitizeText(src.bowlerId, 64) || teams[bowlingTeamId].players[0]?.id || '',
      partnershipRuns: clampNumber(src.partnershipRuns, 0, 1000, 0),
      partnershipBalls: clampNumber(src.partnershipBalls, 0, 600, 0),
      fours: clampNumber(src.fours, 0, 300, 0),
      sixes: clampNumber(src.sixes, 0, 300, 0),
      extras: {
        wides: clampNumber(src.extras?.wides, 0, 300, 0),
        noBalls: clampNumber(src.extras?.noBalls, 0, 300, 0),
        byes: clampNumber(src.extras?.byes, 0, 300, 0),
        legByes: clampNumber(src.extras?.legByes, 0, 300, 0),
      },
      currentOverBalls: Array.isArray(src.currentOverBalls)
        ? src.currentOverBalls.slice(0, 30)
        : [],
      oversHistory: Array.isArray(src.oversHistory)
        ? src.oversHistory.slice(0, 90)
        : [],
      fallOfWickets: Array.isArray(src.fallOfWickets)
        ? src.fallOfWickets.slice(0, 15)
        : [],
      firstInnings: src.firstInnings ?? null,
      teams,
      meta: (() => {
        const m = (src.meta && typeof src.meta === 'object' ? src.meta : {}) as Partial<
          MatchState['meta']
        >;
        const validFormats = new Set(['T10', 'T20', 'ODI', 'TEST', 'CUSTOM']);
        return {
          matchNumber: sanitizeText(m.matchNumber, 40) || fallback.meta.matchNumber,
          matchFormat:
            typeof m.matchFormat === 'string' && validFormats.has(m.matchFormat)
              ? m.matchFormat
              : fallback.meta.matchFormat,
          powerplayOvers: clampNumber(m.powerplayOvers, 0, 20, fallback.meta.powerplayOvers),
          pitchReport: sanitizeText(m.pitchReport, 220) || fallback.meta.pitchReport,
          weather: sanitizeText(m.weather, 120) || fallback.meta.weather,
          avgFirstInningsScore: clampNumber(
            m.avgFirstInningsScore,
            20,
            600,
            fallback.meta.avgFirstInningsScore
          ),
          umpire1: sanitizeText(m.umpire1, 50) || fallback.meta.umpire1,
          umpire2: sanitizeText(m.umpire2, 50) || fallback.meta.umpire2,
          thirdUmpire: sanitizeText(m.thirdUmpire, 50) || fallback.meta.thirdUmpire,
          matchReferee: sanitizeText(m.matchReferee, 50) || fallback.meta.matchReferee,
          drsReviewsBat: clampNumber(m.drsReviewsBat, 0, 5, fallback.meta.drsReviewsBat),
          drsReviewsBowl: clampNumber(m.drsReviewsBowl, 0, 5, fallback.meta.drsReviewsBowl),
          winProbOverride:
            typeof m.winProbOverride === 'number' && Number.isFinite(m.winProbOverride)
              ? clampNumber(m.winProbOverride, 0, 100, 50)
              : null,
          breakingHeadline: sanitizeText(m.breakingHeadline, 140),
          h2hTotal: clampNumber(m.h2hTotal, 0, 999, fallback.meta.h2hTotal),
          h2hTeamAWins: clampNumber(m.h2hTeamAWins, 0, 999, fallback.meta.h2hTeamAWins),
          h2hTeamBWins: clampNumber(m.h2hTeamBWins, 0, 999, fallback.meta.h2hTeamBWins),
          h2hNoResult: clampNumber(m.h2hNoResult, 0, 999, fallback.meta.h2hNoResult),
        };
      })(),
      pointsTable: Array.isArray(src.pointsTable)
        ? src.pointsTable.slice(0, 16).map((row, idx) => ({
            id: sanitizeText(row?.id, 40) || `pt-${idx}`,
            teamName: sanitizeText(row?.teamName, 40) || `Team ${idx + 1}`,
            shortCode: (sanitizeText(row?.shortCode, 4) || 'TM').toUpperCase(),
            played: clampNumber(row?.played, 0, 100, 0),
            won: clampNumber(row?.won, 0, 100, 0),
            lost: clampNumber(row?.lost, 0, 100, 0),
            tiedOrNr: clampNumber(row?.tiedOrNr, 0, 100, 0),
            points: clampNumber(row?.points, 0, 200, 0),
            nrr: sanitizeText(row?.nrr, 12) || '0.000',
          }))
        : fallback.pointsTable,
      pinnedComment: {
        id: sanitizeText(pc.id, 40) || fallback.pinnedComment.id,
        handle: sanitizeText(pc.handle, 40) || fallback.pinnedComment.handle,
        message: sanitizeText(pc.message, 220),
        isSuperChat: Boolean(pc.isSuperChat),
        amount: pc.amount ? sanitizeText(pc.amount, 20) : undefined,
        visible: typeof pc.visible === 'boolean' ? pc.visible : true,
      },
      savedComments,
      banner: {
        ...fallback.banner,
        text: sanitizeText(src.banner?.text, 24) || 'BALL',
        subtext: src.banner?.subtext ? sanitizeText(src.banner.subtext, 48) : '',
        showFlash: false,
      },
      graphics: {
        ...fallback.graphics,
        aspectMode:
          typeof g.aspectMode === 'string' && validAspects.has(g.aspectMode)
            ? g.aspectMode
            : fallback.graphics.aspectMode,
        overlayFontScale:
          typeof g.overlayFontScale === 'string' && validFontScales.has(g.overlayFontScale)
            ? g.overlayFontScale
            : fallback.graphics.overlayFontScale,
        broadcastSetId:
          typeof g.broadcastSetId === 'string' && /^[a-z0-9-]{2,40}$/.test(g.broadcastSetId)
            ? g.broadcastSetId
            : fallback.graphics.broadcastSetId,
        stadiumTheme:
          typeof g.stadiumTheme === 'string' && validThemes.has(g.stadiumTheme)
            ? g.stadiumTheme
            : fallback.graphics.stadiumTheme,
        bgPresetId:
          typeof g.bgPresetId === 'string' && /^[a-z0-9-]{2,40}$/.test(g.bgPresetId)
            ? g.bgPresetId
            : fallback.graphics.bgPresetId,
        animationsEnabled:
          typeof g.animationsEnabled === 'boolean' ? g.animationsEnabled : true,
        autoMatchBgColors:
          typeof g.autoMatchBgColors === 'boolean' ? g.autoMatchBgColors : true,
        flagSpinStyle:
          g.flagSpinStyle === 'coin' || g.flagSpinStyle === 'ring' || g.flagSpinStyle === 'rotate'
            ? g.flagSpinStyle
            : fallback.graphics.flagSpinStyle,
        flagSize:
          g.flagSize === 'md' || g.flagSize === 'lg' || g.flagSize === 'xl'
            ? g.flagSize
            : fallback.graphics.flagSize,
        colorTheme: (() => {
          const ct = (g.colorTheme && typeof g.colorTheme === 'object'
            ? g.colorTheme
            : {}) as Partial<MatchState['graphics']['colorTheme']>;
          const fb = fallback.graphics.colorTheme;
          return {
            scoreTextColor: isValidHexColor(ct.scoreTextColor, fb.scoreTextColor),
            accentTextColor: isValidHexColor(ct.accentTextColor, fb.accentTextColor),
            barBgColor: isValidHexColor(ct.barBgColor, fb.barBgColor),
            eqBgStart: isValidHexColor(ct.eqBgStart, fb.eqBgStart),
            eqBgEnd: isValidHexColor(ct.eqBgEnd, fb.eqBgEnd),
            tickerBgColor: isValidHexColor(ct.tickerBgColor, fb.tickerBgColor),
            tickerTextColor: isValidHexColor(ct.tickerTextColor, fb.tickerTextColor),
            cardFooterBg: isValidHexColor(ct.cardFooterBg, fb.cardFooterBg),
            borderColor: isValidHexColor(ct.borderColor, fb.borderColor),
            useCustomBoxColors: Boolean(ct.useCustomBoxColors),
            batBoxBg: isValidHexColor(ct.batBoxBg, fb.batBoxBg),
            bowlBoxBg: isValidHexColor(ct.bowlBoxBg, fb.bowlBoxBg),
          };
        })(),
        customBgUrl: isSafeImageDataUrl(g.customBgUrl),
        showClock: typeof g.showClock === 'boolean' ? g.showClock : fallback.graphics.showClock,
        showSubscribe: typeof g.showSubscribe === 'boolean' ? g.showSubscribe : fallback.graphics.showSubscribe,
        showTicker: typeof g.showTicker === 'boolean' ? g.showTicker : fallback.graphics.showTicker,
        showOversStrip: typeof g.showOversStrip === 'boolean' ? g.showOversStrip : fallback.graphics.showOversStrip,
        showPlayerPhotos: typeof g.showPlayerPhotos === 'boolean' ? g.showPlayerPhotos : fallback.graphics.showPlayerPhotos,
        showCamPiP: typeof g.showCamPiP === 'boolean' ? g.showCamPiP : fallback.graphics.showCamPiP,
        pipPosition:
          typeof g.pipPosition === 'string' && validPipPos.has(g.pipPosition)
            ? g.pipPosition
            : fallback.graphics.pipPosition,
        pipSize:
          typeof g.pipSize === 'string' && validPipSize.has(g.pipSize)
            ? g.pipSize
            : fallback.graphics.pipSize,
        pipMirrored: typeof g.pipMirrored === 'boolean' ? g.pipMirrored : fallback.graphics.pipMirrored,
        pipBorderColor: isValidHexColor(g.pipBorderColor, fallback.graphics.pipBorderColor),
        pipLabel: sanitizeText(g.pipLabel, 32) || fallback.graphics.pipLabel,
        streamOverlayMode:
          typeof g.streamOverlayMode === 'string' && validOverlay.has(g.streamOverlayMode)
            ? g.streamOverlayMode
            : 'none',
        soundEnabled: typeof g.soundEnabled === 'boolean' ? g.soundEnabled : fallback.graphics.soundEnabled,
        ambienceEnabled: typeof g.ambienceEnabled === 'boolean' ? g.ambienceEnabled : false,
        ambienceVolume: clampNumber(g.ambienceVolume, 0.05, 1, 0.35),
        tickerCustomMessage:
          sanitizeText(g.tickerCustomMessage, 220) || fallback.graphics.tickerCustomMessage,
        showPinnedComment:
          typeof g.showPinnedComment === 'boolean' ? g.showPinnedComment : true,
        compactTopBar: Boolean(g.compactTopBar),
        commentaryEnabled:
          typeof g.commentaryEnabled === 'boolean' ? g.commentaryEnabled : true,
        commentaryContinuous:
          typeof g.commentaryContinuous === 'boolean' ? g.commentaryContinuous : true,
        commentaryLang:
          typeof g.commentaryLang === 'string' && validLangs.has(g.commentaryLang)
            ? g.commentaryLang
            : 'hinglish',
        commentaryRate: clampNumber(g.commentaryRate, 0.7, 1.5, 1.08),
        commentaryPitch: clampNumber(g.commentaryPitch, 0.7, 1.4, 1.02),
        commentaryVoiceURI: sanitizeText(g.commentaryVoiceURI, 120),
      },
      isFreeHit: Boolean(src.isFreeHit),
      matchStatus: sanitizeText(src.matchStatus, 32) || 'LIVE',
      winnerText: src.winnerText ? sanitizeText(src.winnerText, 80) : undefined,
    };
  } catch {
    return null;
  }
}

export function validateSavedTeamLibrary(rawInput: unknown): Array<{
  id: string;
  name: string;
  shortCode: string;
  primaryColor: string;
  secondaryColor: string;
  textColor: string;
  logoUrl?: string;
  players: Array<{
    name: string;
    role: 'BAT' | 'BOWL' | 'AR' | 'WK';
    battingStyle?: string;
    bowlingStyle?: string;
    jerseyNumber?: number;
    isCaptain?: boolean;
    isWicketKeeper?: boolean;
  }>;
}> {
  if (!Array.isArray(rawInput)) return [];
  const validRoles = new Set(['BAT', 'BOWL', 'AR', 'WK']);
  const out = [];
  for (const entry of rawInput.slice(0, 50)) {
    const clean = stripForbiddenKeys(entry) as Record<string, unknown> | null;
    if (!clean || typeof clean !== 'object') continue;
    const name = sanitizeText(clean.name, 40);
    if (!name) continue;
    const shortCode = (sanitizeText(clean.shortCode, 4) || name.slice(0, 3)).toUpperCase();
    const rawPlayers = Array.isArray(clean.players) ? clean.players.slice(0, 25) : [];
    const players = rawPlayers
      .map((pl) => {
        const pObj = (pl && typeof pl === 'object' ? pl : {}) as Record<string, unknown>;
        const pName = sanitizeText(pObj.name, 48);
        if (!pName) return null;
        return {
          name: pName,
          role: (typeof pObj.role === 'string' && validRoles.has(pObj.role)
            ? pObj.role
            : 'BAT') as 'BAT' | 'BOWL' | 'AR' | 'WK',
          battingStyle: pObj.battingStyle ? sanitizeText(pObj.battingStyle, 40) : undefined,
          bowlingStyle: pObj.bowlingStyle ? sanitizeText(pObj.bowlingStyle, 40) : undefined,
          jerseyNumber:
            typeof pObj.jerseyNumber === 'number' && Number.isFinite(pObj.jerseyNumber)
              ? clampNumber(pObj.jerseyNumber, 0, 999, 0)
              : undefined,
          isCaptain: Boolean(pObj.isCaptain),
          isWicketKeeper: Boolean(pObj.isWicketKeeper),
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    out.push({
      id: sanitizeText(clean.id, 64) || `custom-${Date.now()}-${out.length}`,
      name,
      shortCode,
      primaryColor: isValidHexColor(clean.primaryColor, '#056d8c'),
      secondaryColor: isValidHexColor(clean.secondaryColor, '#06b6d4'),
      textColor: isValidHexColor(clean.textColor, '#ffffff'),
      logoUrl: isSafeImageDataUrl(clean.logoUrl),
      players,
    });
  }
  return out;
}
