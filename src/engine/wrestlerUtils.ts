import {
  Alignment,
  BodyBuild,
  CardRole,
  HeadgearStyle,
  AttireStyle,
  PixelSpriteDNA,
  ScoutProspect,
  Wrestler,
  WrestlerAttributes,
  WrestlingStyle,
  ScoutingRegion,
  WrestlerTrait,
} from '../types/game';

export function calculateOverall(attrs: WrestlerAttributes): number {
  const weighted =
    attrs.brawl * 0.16 +
    attrs.technical * 0.16 +
    attrs.aerial * 0.12 +
    attrs.stamina * 0.14 +
    attrs.mic * 0.14 +
    attrs.psychology * 0.15 +
    attrs.starPower * 0.13;
  return Math.round(weighted);
}

export function getInRingScore(attrs: WrestlerAttributes): number {
  return Math.round(
    attrs.brawl * 0.25 +
      attrs.technical * 0.27 +
      attrs.aerial * 0.18 +
      attrs.stamina * 0.15 +
      attrs.psychology * 0.15
  );
}

export function getPromoScore(attrs: WrestlerAttributes): number {
  return Math.round(attrs.mic * 0.55 + attrs.starPower * 0.3 + attrs.psychology * 0.15);
}

export function getEstimatedMarketWage(ovr: number, popularity: number, role: CardRole): number {
  const roleMult: Record<CardRole, number> = {
    'Main Eventer': 1.35,
    'Upper Midcard': 1.15,
    Midcard: 1.0,
    Opener: 0.85,
  };
  const base = 400 + Math.max(0, ovr - 55) * 45 + popularity * 10;
  return Math.round((base * roleMult[role]) / 50) * 50;
}

export function formatCurrency(amount: number): string {
  const sign = amount < 0 ? '-' : '';
  return `${sign}$${Math.abs(Math.round(amount)).toLocaleString('en-US')}`;
}

export function getFuzzyStatDisplay(trueVal: number, scoutProgress: number): string {
  if (scoutProgress >= 90) return `${trueVal}`;
  const uncertainty = Math.max(2, Math.round(((100 - scoutProgress) / 100) * 16));
  const low = Math.max(30, trueVal - uncertainty);
  const high = Math.min(99, trueVal + uncertainty);
  return `${low}–${high}`;
}

const REGION_POOLS: Record<ScoutingRegion, { names: string[]; origins: string[]; styles: WrestlingStyle[] }> = {
  Indonesia: {
    names: ['Bintang Pratama', 'Harimau Putih', 'Bayu Samudra', 'Guntur Jaya', 'Aryo Seta'],
    origins: ['Semarang, Indonesia', 'Bali, Indonesia', 'Makassar, Indonesia', 'Palembang, Indonesia'],
    styles: ['High-Flyer', 'Brawler', 'Technician'],
  },
  Jepang: {
    names: ['Hiroshi Kage', 'Ryoma Hayabusa', 'Daichi Fujin', 'Kenji Storm'],
    origins: ['Tokyo, Jepang', 'Sapporo, Jepang', 'Nagoya, Jepang'],
    styles: ['Striker', 'Technician', 'High-Flyer'],
  },
  Meksiko: {
    names: ['Furia Dorada', 'Águila Nocturna', 'Toro Bravo', 'Fantasma Rojo'],
    origins: ['Mexico City, Meksiko', 'Tijuana, Meksiko', 'Puebla, Meksiko'],
    styles: ['High-Flyer', 'Technician'],
  },
  Amerika: {
    names: ['Colt Maverick', 'Brock Steel', 'Ace Sterling', 'Derrick Hammer'],
    origins: ['Chicago, Amerika', 'Orlando, Amerika', 'Los Angeles, Amerika'],
    styles: ['Powerhouse', 'Showman', 'Brawler'],
  },
  Eropa: {
    names: ['Viktor Volkov', 'Liam O’Connor', 'Matteo Rossi', 'Soren Frost'],
    origins: ['Manchester, Inggris', 'Dublin, Irlandia', 'Stockholm, Swedia'],
    styles: ['Technician', 'Striker', 'Powerhouse'],
  },
};

const SKINS = ['#f6d2bd', '#e8b99a', '#d99b6c', '#b8764b', '#8d5524'];
const PRIMARIES = ['#dc2626', '#2563eb', '#059669', '#7c3aed', '#d97706', '#db2777', '#0f172a'];
const SECONDARIES = ['#f8fafc', '#fde047', '#38bdf8', '#bef264', '#fb7185'];
const HAIRS = ['#0f172a', '#451a03', '#facc15', '#dc2626', '#06b6d4', '#cbd5e1'];
const BUILDS: BodyBuild[] = ['cruiser', 'athletic', 'heavy', 'giant'];
const HEADGEARS: HeadgearStyle[] = [
  'spiky',
  'mohawk',
  'long',
  'bald_beard',
  'lucha_mask',
  'oni_mask',
  'phantom_mask',
  'bandana_mask',
  'cyber_helmet',
  'mullet',
  'visor',
  'ponytail',
  'crown_fade',
  'afro',
  'undercut',
  'twin_braids',
];
const ATTIRES: AttireStyle[] = ['trunks', 'tights', 'singlet', 'street', 'armor_vest'];
const TRAITS: WrestlerTrait[] = ['Locker Room Leader', 'Crowd Darling', 'Egois', 'Workhorse', 'Spot Monkey', 'Promo God', 'Rentan Cedera', 'Loyal'];

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function generateRandomProspect(region: ScoutingRegion, existingIds: Set<string>): ScoutProspect {
  const pool = REGION_POOLS[region];
  const name = pick(pool.names);
  const style = pick(pool.styles);
  const alignment: Alignment = pick(['Face', 'Heel', 'Tweener']);
  const id = `p-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const uniqueId = existingIds.has(id) ? `${id}-x` : id;

  const base = 58 + Math.floor(Math.random() * 20);
  const attributes: WrestlerAttributes = {
    brawl: Math.min(95, base + (style === 'Brawler' || style === 'Powerhouse' || style === 'Striker' ? 14 : 0) + Math.floor(Math.random() * 10)),
    technical: Math.min(95, base + (style === 'Technician' ? 16 : 0) + Math.floor(Math.random() * 10)),
    aerial: Math.min(95, base + (style === 'High-Flyer' ? 18 : -8) + Math.floor(Math.random() * 10)),
    stamina: Math.min(95, 65 + Math.floor(Math.random() * 22)),
    mic: Math.min(95, base + (style === 'Showman' ? 16 : 0) + Math.floor(Math.random() * 12)),
    psychology: Math.min(95, 60 + Math.floor(Math.random() * 22)),
    starPower: Math.min(95, 58 + Math.floor(Math.random() * 24)),
  };

  const ovr = calculateOverall(attributes);
  const popularity = 40 + Math.floor(Math.random() * 35);
  const role: CardRole = ovr >= 80 ? 'Upper Midcard' : ovr >= 72 ? 'Midcard' : 'Opener';

  const sprite: PixelSpriteDNA = {
    skin: pick(SKINS),
    hair: pick(HAIRS),
    primary: pick(PRIMARIES),
    secondary: pick(SECONDARIES),
    accent: pick(SECONDARIES),
    bootColor: '#0f172a',
    build: style === 'Powerhouse' ? 'giant' : style === 'High-Flyer' ? 'cruiser' : pick(BUILDS),
    headgear: region === 'Meksiko' ? 'lucha_mask' : pick(HEADGEARS),
    attire: pick(ATTIRES),
    hasCape: Math.random() < 0.2,
    hasFacePaint: Math.random() < 0.2,
  };

  return {
    id: uniqueId,
    name,
    nickname: `Bintang ${region}`,
    origin: pick(pool.origins),
    region,
    age: 19 + Math.floor(Math.random() * 10),
    style,
    alignment,
    gimmick: `Talenta ${style} asal ${region} yang siap mengguncang divisi`,
    finisher: `${name.split(' ')[0]} Driver`,
    catchphrase: 'Saatnya bersinar di panggung utama!',
    attributes,
    potential: Math.min(97, ovr + 8 + Math.floor(Math.random() * 12)),
    popularity,
    traits: [pick(TRAITS)],
    sprite,
    desiredWage: getEstimatedMarketWage(ovr, popularity, role),
    desiredRole: role,
    desiredWeeks: 24,
    desiredClauses: ovr >= 80 ? ['Merch Cut'] : [],
    scoutProgress: 25,
    shortlisted: false,
  };
}

export function convertProspectToWrestler(
  prospect: ScoutProspect,
  wage: number,
  weeks: number,
  role: CardRole,
  clauses: Wrestler['contract']['clauses'],
  currentWeek: number
): Wrestler {
  return {
    id: `w-${prospect.id}-${currentWeek}`,
    name: prospect.name,
    nickname: prospect.nickname,
    origin: prospect.origin,
    age: prospect.age,
    style: prospect.style,
    alignment: prospect.alignment,
    gimmick: prospect.gimmick,
    finisher: prospect.finisher,
    catchphrase: prospect.catchphrase,
    attributes: { ...prospect.attributes },
    potential: prospect.potential,
    condition: 96,
    morale: 88,
    momentum: 62,
    popularity: prospect.popularity,
    injuredWeeks: 0,
    wins: 0,
    losses: 0,
    draws: 0,
    titleReigns: 0,
    isChampion: false,
    traits: [...prospect.traits],
    sprite: { ...prospect.sprite },
    contract: {
      weeklyWage: wage,
      weeksRemaining: weeks,
      role,
      clauses,
      signedWeek: currentWeek,
    },
    trainingFocus: 'balanced',
    trainingIntensity: 'normal',
    promises: [],
  };
}
