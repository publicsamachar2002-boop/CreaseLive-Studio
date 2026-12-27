export type PlayerRole = 'BAT' | 'BOWL' | 'AR' | 'WK';
export type MatchFormat = 'T10' | 'T20' | 'ODI' | 'TEST' | 'CUSTOM';

export interface Player {
  id: string;
  name: string;
  shortName: string; // e.g., "M BRYANT"
  role: PlayerRole;
  photoUrl?: string; // compressed data URL or empty
  jerseyColor?: string;
  jerseyNumber?: number;
  battingStyle?: string; // e.g., "Right-hand bat"
  bowlingStyle?: string; // e.g., "Right-arm fast"
  countryOrCity?: string; // e.g., "Brisbane, AUS"
  isCaptain?: boolean;
  isWicketKeeper?: boolean;
  // Batting stats (current match innings)
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  isOut: boolean;
  dismissalText?: string;
  batted: boolean;
  // Bowling stats (current match innings)
  ballsBowled: number;
  runsConceded: number;
  wickets: number;
  maidens: number;
  wides: number;
  noBalls: number;
  bowled: boolean;
}

export interface MatchMeta {
  matchNumber: string; // e.g., "Match 14"
  matchFormat: MatchFormat;
  powerplayOvers: number; // e.g., 6 for T20, 10 for ODI
  pitchReport: string;
  weather: string;
  avgFirstInningsScore: number;
  umpire1: string;
  umpire2: string;
  thirdUmpire: string;
  matchReferee: string;
  drsReviewsBat: number;
  drsReviewsBowl: number;
  winProbOverride: number | null; // null = auto calculated
  breakingHeadline: string;
  h2hTotal: number;
  h2hTeamAWins: number;
  h2hTeamBWins: number;
  h2hNoResult: number;
}

export interface PointsTableRow {
  id: string;
  teamName: string;
  shortCode: string;
  played: number;
  won: number;
  lost: number;
  tiedOrNr: number;
  points: number;
  nrr: string;
}

export interface Team {
  id: 'teamA' | 'teamB';
  name: string;
  shortCode: string; // e.g., "BRH", "SYS"
  primaryColor: string;
  secondaryColor: string;
  textColor: string;
  logoUrl?: string;
  players: Player[];
}

export interface SavedTeamPreset {
  id: string;
  name: string;
  shortCode: string;
  primaryColor: string;
  secondaryColor: string;
  textColor: string;
  logoUrl?: string;
  players: Array<{
    name: string;
    role: PlayerRole;
    battingStyle?: string;
    bowlingStyle?: string;
    jerseyNumber?: number;
    isCaptain?: boolean;
    isWicketKeeper?: boolean;
  }>;
}

export type ExtraType = 'none' | 'wide' | 'noball' | 'legbye' | 'bye';

export type DismissalType =
  | 'Bowled'
  | 'Caught'
  | 'LBW'
  | 'Run Out'
  | 'Stumped'
  | 'Hit Wicket';

export interface BallEvent {
  id: string;
  overNumber: number; // 1-indexed
  ballLabel: string; // "0", "1", "4", "6", "W", "WD", "NB", "LB1", etc.
  runsTotal: number;
  runsBat: number;
  extraType: ExtraType;
  isLegal: boolean;
  isWicket: boolean;
  isFour: boolean;
  isSix: boolean;
  batsmanId: string;
  bowlerId: string;
  wicketText?: string;
}

export interface OverSummary {
  overNumber: number; // 1-indexed
  balls: BallEvent[];
  runs: number;
  wickets: number;
  bowlerId: string;
}

export interface FallOfWicket {
  wicketNumber: number;
  score: number;
  over: string;
  batsmanName: string;
  runs: number;
  balls: number;
  dismissalText: string;
}

export interface InningsSummary {
  battingTeamId: 'teamA' | 'teamB';
  bowlingTeamId: 'teamA' | 'teamB';
  runs: number;
  wickets: number;
  balls: number;
  fours: number;
  sixes: number;
  extras: {
    wides: number;
    noBalls: number;
    byes: number;
    legByes: number;
  };
  oversHistory: OverSummary[];
  fallOfWickets: FallOfWicket[];
  playersSnapshot?: {
    batting: Player[];
    bowling: Player[];
  };
}

export interface PinnedComment {
  id: string;
  handle: string;
  message: string;
  isSuperChat?: boolean;
  amount?: string;
  visible: boolean;
}

export interface BannerState {
  text: string;
  subtext?: string;
  tone: 'default' | 'four' | 'six' | 'wicket' | 'extra' | 'break';
  showFlash: boolean;
  flashId: number;
}

export type StadiumTheme = 'daylight' | 'night' | 'sunset' | 'royal';
export type AspectMode = '1:1' | '9:16' | '16:9';
export type CommentaryLang = 'hinglish' | 'hindi' | 'english';

export type PipPosition = 'top-right' | 'center-right' | 'top-left' | 'bottom-right';
export type PipSize = 'sm' | 'md' | 'lg';
export type StreamOverlayMode = 'none' | 'scorecard' | 'summary' | 'equation';

export type OverlayFontScale = 'normal' | 'large' | 'xlarge';
export type FlagSpinStyle = 'rotate' | 'coin' | 'ring';
export type FlagSize = 'md' | 'lg' | 'xl';

export interface BroadcastColorTheme {
  scoreTextColor: string;
  accentTextColor: string;
  barBgColor: string;
  eqBgStart: string;
  eqBgEnd: string;
  tickerBgColor: string;
  tickerTextColor: string;
  cardFooterBg: string;
  borderColor: string;
  useCustomBoxColors: boolean;
  batBoxBg: string;
  bowlBoxBg: string;
}

export interface GraphicsSettings {
  aspectMode: AspectMode;
  overlayFontScale: OverlayFontScale;
  broadcastSetId: string;
  stadiumTheme: StadiumTheme;
  bgPresetId: string;
  animationsEnabled: boolean;
  autoMatchBgColors: boolean;
  colorTheme: BroadcastColorTheme;
  flagSpinStyle: FlagSpinStyle;
  flagSize: FlagSize;
  customBgUrl?: string;
  showClock: boolean;
  showSubscribe: boolean;
  showTicker: boolean;
  showOversStrip: boolean;
  showPlayerPhotos: boolean;
  showCamPiP: boolean;
  pipPosition: PipPosition;
  pipSize: PipSize;
  pipMirrored: boolean;
  pipBorderColor: string;
  pipLabel: string;
  streamOverlayMode: StreamOverlayMode;
  soundEnabled: boolean;
  ambienceEnabled: boolean;
  ambienceVolume: number; // 0 to 1
  commentaryEnabled: boolean;
  commentaryContinuous: boolean;
  commentaryLang: CommentaryLang;
  commentaryRate: number;
  commentaryPitch: number;
  commentaryVoiceURI: string;
  tickerCustomMessage: string;
  showPinnedComment: boolean;
  compactTopBar: boolean;
}

export interface MatchState {
  id: string;
  title: string;
  seriesName: string;
  venue: string;
  totalOvers: number;
  tossText: string;
  channelHandle: string;
  channelName: string;
  channelLogoUrl?: string;
  inningsNumber: 1 | 2;
  battingTeamId: 'teamA' | 'teamB';
  bowlingTeamId: 'teamA' | 'teamB';
  targetScore: number | null; // set in 2nd innings (or manually overridden)
  runs: number;
  wickets: number;
  legalBalls: number; // total legal balls bowled in current innings
  strikerId: string;
  nonStrikerId: string;
  bowlerId: string;
  partnershipRuns: number;
  partnershipBalls: number;
  fours: number;
  sixes: number;
  extras: {
    wides: number;
    noBalls: number;
    byes: number;
    legByes: number;
  };
  currentOverBalls: BallEvent[];
  oversHistory: OverSummary[];
  fallOfWickets: FallOfWicket[];
  firstInnings: InningsSummary | null;
  teams: {
    teamA: Team;
    teamB: Team;
  };
  meta: MatchMeta;
  pointsTable: PointsTableRow[];
  pinnedComment: PinnedComment;
  savedComments: Array<{ id: string; handle: string; message: string; isSuperChat?: boolean; amount?: string }>;
  banner: BannerState;
  graphics: GraphicsSettings;
  isFreeHit: boolean;
  matchStatus: string; // e.g., "LIVE" | "INNINGS BREAK" | "RESULT"
  winnerText?: string;
}

export type AppTab = 'studio' | 'info' | 'setup' | 'squads' | 'scorecard' | 'graphics';
