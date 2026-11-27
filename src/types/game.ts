export type Alignment = 'Face' | 'Heel' | 'Tweener';

export type WrestlingStyle =
  | 'Striker'
  | 'High-Flyer'
  | 'Powerhouse'
  | 'Technician'
  | 'Showman'
  | 'Brawler';

export type CardRole = 'Main Eventer' | 'Upper Midcard' | 'Midcard' | 'Opener';

export type BodyBuild = 'cruiser' | 'athletic' | 'heavy' | 'giant';

export type HeadgearStyle =
  | 'spiky'
  | 'mohawk'
  | 'long'
  | 'bald_beard'
  | 'lucha_mask'
  | 'oni_mask'
  | 'phantom_mask'
  | 'bandana_mask'
  | 'cyber_helmet'
  | 'mullet'
  | 'visor'
  | 'ponytail'
  | 'crown_fade'
  | 'afro'
  | 'undercut'
  | 'twin_braids'
  | 'demon_mask'
  | 'wolf_hood'
  | 'gold_crown'
  | 'cowboy_hat'
  | 'samurai_kabuto'
  | 'dreadlocks';

export type AttireStyle =
  | 'trunks'
  | 'tights'
  | 'singlet'
  | 'street'
  | 'armor_vest'
  | 'kimono'
  | 'lucha_suit'
  | 'suit'
  | 'leather_jacket'
  | 'cyber_suit'
  | 'tribal';

export type PixelAnimationState =
  | 'idle'
  | 'taunt'
  | 'attack'
  | 'hit'
  | 'victory'
  | 'move_aerial'
  | 'move_slam'
  | 'move_submission'
  | 'downed'
  | 'grapple'
  | 'pinning'
  | 'entrance';

export type MoveCategory = 'Strike' | 'Grapple' | 'Aerial' | 'Submission';

export type MoveAnimType = 'strike_combo' | 'power_slam' | 'aerial_leap' | 'submission_hold';

export interface CustomMove {
  name: string;
  category: MoveCategory;
  animType: MoveAnimType;
  power: number; // 1-100
}

export type LogoShape = 'shield' | 'star' | 'belt' | 'crown' | 'bolt' | 'mask' | 'custom';

export interface PromotionLogo {
  shape: LogoShape;
  primary: string;
  secondary: string;
  accent: string;
  /** Optional 8x8 custom pixel grid (hex strings or empty string for transparent) */
  customPixels?: string[][];
}

export type StartingTier = 'backyard' | 'indie' | 'established';

export type VenueTier = 'backyard' | 'indie_hall' | 'tv_studio' | 'arena_ppv';

export type ScheduledEventType = 'Weekly Show' | 'House Show' | 'PPV';

export interface ScheduledEvent {
  id: string;
  date: string; // ISO YYYY-MM-DD
  type: ScheduledEventType;
  name: string;
  completed: boolean;
  reportId?: string;
}

export interface TVDealOption {
  id: string;
  name: string;
  weeklyPay: number;
  minPrestige: number;
  minFans: number;
  venueTier: VenueTier;
  description: string;
}

export interface PixelSpriteDNA {
  skin: string;
  hair: string;
  primary: string;
  secondary: string;
  accent: string;
  bootColor: string;
  build: BodyBuild;
  headgear: HeadgearStyle;
  attire: AttireStyle;
  hasCape?: boolean;
  hasFacePaint?: boolean;
  hasScars?: boolean;
  hasSunglasses?: boolean;
  hasShoulderPads?: boolean;
  hasGloves?: boolean;
  hasAura?: boolean;
  hasBeard?: boolean;
}

export interface WrestlerAttributes {
  brawl: number;      // 1-99
  technical: number;  // 1-99
  aerial: number;     // 1-99
  stamina: number;    // 1-99
  mic: number;        // 1-99
  psychology: number; // 1-99
  starPower: number;  // 1-99
}

export type WrestlerTrait =
  | 'Locker Room Leader'
  | 'Crowd Darling'
  | 'Egois'
  | 'Workhorse'
  | 'Spot Monkey'
  | 'Promo God'
  | 'Rentan Cedera'
  | 'Loyal';

export type ContractClause = 'Creative Control' | 'Main Event Guarantee' | 'Light Schedule' | 'Merch Cut';

export interface WrestlerContract {
  weeklyWage: number;
  weeksRemaining: number;
  role: CardRole;
  clauses: ContractClause[];
  signedWeek: number;
}

export type TrainingFocus =
  | 'balanced'
  | 'brawl'
  | 'technical'
  | 'aerial'
  | 'mic'
  | 'conditioning'
  | 'rest';

export type TrainingIntensity = 'light' | 'normal' | 'intense';

export type PromiseType = 'title_shot' | 'main_event' | 'win_streak' | 'push';

export interface WrestlerPromise {
  id: string;
  type: PromiseType;
  description: string;
  deadlineWeek: number;
  fulfilled: boolean;
}

export interface Wrestler {
  id: string;
  name: string;
  nickname: string;
  origin: string;
  nationality?: string;
  age: number;
  style: WrestlingStyle;
  alignment: Alignment;
  gimmick: string;
  finisher: string;
  customMove?: CustomMove;
  catchphrase: string;
  attributes: WrestlerAttributes;
  potential: number;
  condition: number;   // 0-100
  morale: number;      // 0-100
  momentum: number;    // 0-100
  popularity: number;  // 0-100
  injuredWeeks: number;
  wins: number;
  losses: number;
  draws: number;
  titleReigns: number;
  isChampion: boolean;
  traits: WrestlerTrait[];
  sprite: PixelSpriteDNA;
  contract: WrestlerContract;
  trainingFocus: TrainingFocus;
  trainingIntensity: TrainingIntensity;
  promises: WrestlerPromise[];
  lastMatchRating?: number;
}

export type ScoutingRegion = 'Indonesia' | 'Jepang' | 'Meksiko' | 'Amerika' | 'Eropa';

export interface ScoutProspect {
  id: string;
  name: string;
  nickname: string;
  origin: string;
  region: ScoutingRegion;
  age: number;
  style: WrestlingStyle;
  alignment: Alignment;
  gimmick: string;
  finisher: string;
  customMove?: CustomMove;
  catchphrase: string;
  attributes: WrestlerAttributes;
  potential: number;
  popularity: number;
  traits: WrestlerTrait[];
  sprite: PixelSpriteDNA;
  desiredWage: number;
  desiredRole: CardRole;
  desiredWeeks: number;
  desiredClauses: ContractClause[];
  scoutProgress: number; // 0-100
  shortlisted: boolean;
}

export type MatchType =
  | 'Singles 1v1'
  | 'Tag Team 2v2'
  | 'No DQ / Hardcore'
  | 'Steel Cage'
  | 'Ladder Match'
  | 'Title Match'
  | 'Promo / Segmen Cerita';

export type MatchFinish =
  | 'Clean Pinfall'
  | 'Submission'
  | 'Interference / Curang'
  | 'DQ / Chaos'
  | 'Time Limit Draw'
  | 'Promo Confrontation';

export type MatchIntensity = 'Safe' | 'Normal' | 'All-Out';

export interface BookedSlot {
  id: string;
  slotIndex: number;
  isMainEvent: boolean;
  matchType: MatchType;
  participantIds: string[]; // 2 for 1v1/promo, 4 for 2v2
  winnerSide: 'A' | 'B' | 'Draw'; // Side A = idx 0 (or 0,1), Side B = idx 1 (or 2,3)
  finish: MatchFinish;
  intensity: MatchIntensity;
  storylineId?: string;
  titleOnTheLine: boolean;
  targetTitleId?: string;
  forbiddenDoorGuestName?: string;
  playMode?: 'sim' | 'play';
  playerSide?: 'A' | 'B';
}

export interface MatchNarrativeStep {
  phaseLabel: string;
  text: string;
  animA: PixelAnimationState;
  animB: PixelAnimationState;
  refState?: 'stand' | 'count1' | 'count2' | 'count3' | 'signal';
  effectText?: string;
  moveBanner?: string;
  shake?: boolean;
}

export interface SimulatedSlotResult {
  slotId: string;
  matchType: MatchType;
  isMainEvent: boolean;
  sideANames: string[];
  sideBNames: string[];
  sideAIds: string[];
  sideBIds: string[];
  winnerSide: 'A' | 'B' | 'Draw';
  finish: MatchFinish;
  rating: number; // 0.5 - 5.0
  crowdHeat: number; // 0 - 100
  storylineHeatGain: number;
  titleChanged: boolean;
  newChampionId?: string;
  winnerMove?: CustomMove;
  injuryOccurredId?: string;
  highlights: string[];
  narrative?: MatchNarrativeStep[];
  summary: string;
}

export interface ShowReport {
  id: string;
  week: number;
  date?: string;
  eventType?: ScheduledEventType;
  showName: string;
  isPPV: boolean;
  overallRating: number;
  attendance: number;
  tvViewers: number;
  ticketRevenue: number;
  tvRevenue: number;
  merchRevenue: number;
  wagesPaid: number;
  netProfit: number;
  fanChange: number;
  prestigeChange: number;
  results: SimulatedSlotResult[];
}

export type StorylineTone =
  | 'Perebutan Gelar'
  | 'Pengkhianatan'
  | 'Rivalitas Kehormatan'
  | 'Perang Kubu'
  | 'Underdog Bangkit';

export type StorylinePhase = 'Setup' | 'Eskalasi' | 'Klimaks' | 'Siap Blow-off' | 'Selesai';

export type WeeklyBeatType =
  | 'Promo Adu Mulut'
  | 'Serangan Backstage'
  | 'Kontrak Tandatangan'
  | 'Pengkhianatan / Turn'
  | 'Pertandingan Pemanasan'
  | 'Klimaks Blow-Off';

export interface Storyline {
  id: string;
  title: string;
  tone: StorylineTone;
  leadId: string;
  rivalId: string;
  heat: number; // 0-100
  weeksActive: number;
  phase: StorylinePhase;
  plannedBeat: WeeklyBeatType;
  active: boolean;
  history: string[];
}

export interface InboxMessage {
  id: string;
  week: number;
  sender: string;
  senderWrestlerId?: string;
  category: 'Kontrak' | 'Backstage' | 'Scouting' | 'Keuangan' | 'Direksi' | 'Show';
  title: string;
  body: string;
  read: boolean;
  actionTab?: NavTab;
  actionWrestlerId?: string;
}

export interface DialogueNodeChoice {
  text: string;
  to: string;
  if?: string;
  set?: Record<string, string | number | boolean>;
  effect?: {
    moraleDelta?: number;
    momentumDelta?: number;
    alignmentChange?: Alignment;
    promise?: { type: PromiseType; description: string; weeks: number };
    pushWarn?: boolean;
  };
}

export interface DialogueNode {
  speaker: string;
  mood: PixelAnimationState;
  line: string;
  set?: Record<string, string | number | boolean>;
  choices?: DialogueNodeChoice[];
  next?: string;
  end?: boolean;
}

export interface DialogueGraph {
  id: string;
  title: string;
  start: string;
  vars: Record<string, string | number | boolean>;
  nodes: Record<string, DialogueNode>;
}

export interface ContractOffer {
  weeklyWage: number;
  signingBonus: number;
  weeks: number;
  role: CardRole;
  clauses: ContractClause[];
}

export interface NegotiationSession {
  targetType: 'roster' | 'prospect';
  targetId: string;
  targetName: string;
  patience: number; // 0-100
  round: number;
  status: 'active' | 'accepted' | 'walked_away';
  feedback: string;
  currentOffer: ContractOffer;
  minimumAcceptableWage: number;
  desiredRole: CardRole;
  desiredClauses: ContractClause[];
}

export interface FacilitiesState {
  trainingCenterLevel: number; // 1-5
  medicalBayLevel: number;     // 1-5
  productionLevel: number;     // 1-5
  scoutingNetworkLevel: number; // 1-5
}

export interface PromoterProfile {
  name: string;
  nationality: string;
  backgroundStyle: WrestlingStyle;
  age: number;
  bio: string;
  sprite: PixelSpriteDNA;
}

export interface TitleReignRecord {
  holderIds: string[];
  holderNames: string[];
  wonWeek: number;
  lostWeek?: number;
  defenses: number;
}

export interface Championship {
  id: string;
  name: string;
  tier: 'World' | 'Midcard' | 'Tag';
  holderIds: string[]; // empty when vacant, 1 for singles, 2 for tag
  reignStartWeek: number;
  defenses: number;
  history: TitleReignRecord[];
}

export interface TournamentMatch {
  id: string;
  round: number; // 1 = QF/SF, 2 = SF/Final, etc.
  participantAId: string | null;
  participantBId: string | null;
  winnerId: string | null;
  rating?: number;
}

export interface TournamentState {
  id: string;
  name: string;
  size: 4 | 8;
  prizeTitleId?: string;
  currentRound: number;
  matches: TournamentMatch[];
  winnerId: string | null;
  active: boolean;
}

export interface Faction {
  id: string;
  name: string;
  alignment: Alignment;
  leaderId: string;
  memberIds: string[];
  heat: number;
  active: boolean;
}

export interface RivalPromotion {
  id: string;
  name: string;
  short: string;
  region: string;
  prestige: number;
  fans: number;
  lastShowRating: number;
  championName: string;
  championStyle: WrestlingStyle;
  championOvr: number;
  championSprite: PixelSpriteDNA;
}

export interface SponsorDeal {
  id: string;
  name: string;
  weeklyPay: number;
  bonusRatingTarget: number;
  bonusPay: number;
  minPrestige: number;
  color: string;
  description: string;
}

export type TicketPriceMode = 'Murah' | 'Standar' | 'Premium';

export interface DirtsheetItem {
  id: string;
  week: number;
  tag: 'Rumor' | 'Rating' | 'Bursa' | 'Keuangan';
  headline: string;
  summary: string;
}

export interface PressQuestion {
  id: string;
  reporter: string;
  question: string;
  options: {
    label: string;
    prestigeDelta: number;
    moraleDelta: number;
    fanDelta: number;
    heatBoost: number;
    replyQuote: string;
  }[];
}

export interface HallOfFameEntry {
  id: string;
  wrestlerName: string;
  nickname: string;
  inductedWeek: number;
  inductedSeason: number;
  accolades: string;
  sprite: PixelSpriteDNA;
}

export interface SeasonAwardRecord {
  season: number;
  wrestlerOfYearName: string;
  matchOfYearSummary: string;
  matchOfYearRating: number;
  feudOfYearTitle: string;
}

export type NavTab =
  | 'dashboard'
  | 'roster'
  | 'booking'
  | 'storylines'
  | 'creator'
  | 'league'
  | 'training'
  | 'scouting'
  | 'finances'
  | 'settings';

export interface GameState {
  version: number;
  startingTier: StartingTier;
  promotionName: string;
  promotionShort: string;
  logo: PromotionLogo;
  promoterName: string;
  promoterProfile: PromoterProfile;
  week: number;
  season: number;
  currentDate: string; // YYYY-MM-DD
  schedule: ScheduledEvent[];
  trainingLogToday?: string[];
  cash: number;
  fans: number;
  prestige: number; // 1-100
  tvDealId: string;
  tvDealName: string;
  tvDealPerWeek: number;
  venueTier: VenueTier;
  championId: string | null;
  championships: Championship[];
  activeTournament: TournamentState | null;
  factions: Faction[];
  tagChemistry: Record<string, number>;
  rivalPromotions: RivalPromotion[];
  activeSponsorId: string | null;
  ticketPriceMode: TicketPriceMode;
  merchSalesByWrestler: Record<string, number>;
  dirtsheet: DirtsheetItem[];
  pendingPress: PressQuestion[] | null;
  hallOfFame: HallOfFameEntry[];
  seasonAwards: SeasonAwardRecord[];
  bestMatchThisSeason: { summary: string; rating: number; week: number } | null;
  poachedAlerts: Record<string, number>; // wrestlerId -> competing wage offer
  soundEnabled: boolean;
  roster: Wrestler[];
  prospects: ScoutProspect[];
  activeScoutRegion: ScoutingRegion | null;
  storylines: Storyline[];
  bookingCard: BookedSlot[];
  showHistory: ShowReport[];
  inbox: InboxMessage[];
  facilities: FacilitiesState;
  lastSavedAt: string;
}
