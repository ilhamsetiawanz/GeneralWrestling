import { GameState } from '../types/game';
import { createInitialGameState, SAVE_VERSION } from '../data/initialData';
import { createDefaultSchedule, INITIAL_GAME_DATE } from './calendarUtils';

const SAVE_KEY = 'gulat_manager_26_save_v1';
const BACKUP_KEY = 'gulat_manager_26_save_v1_bak';

export function saveGameState(state: GameState): { ok: boolean; error?: string } {
  try {
    const existing = localStorage.getItem(SAVE_KEY);
    if (existing) {
      localStorage.setItem(BACKUP_KEY, existing);
    }
    const payload: GameState = {
      ...state,
      version: SAVE_VERSION,
      lastSavedAt: new Date().toISOString(),
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Gagal menyimpan' };
  }
}

export function migrateGameState(raw: unknown): GameState | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Partial<GameState>;
  const v = Number(data.version ?? 1);
  if (v > SAVE_VERSION) {
    return null; // Refuse newer incompatible save
  }
  if (!data.roster || !Array.isArray(data.roster) || typeof data.week !== 'number') {
    return null;
  }

  // Merge defaults safely for additive fields (v1/v2 -> v3 migration)
  const base = createInitialGameState(data.promotionName, data.promoterName, undefined, {
    startingTier: data.startingTier ?? 'established',
  });
  const migratedPromoter = data.promoterProfile
    ? {
        ...base.promoterProfile,
        ...data.promoterProfile,
        sprite: {
          ...base.promoterProfile.sprite,
          ...(data.promoterProfile.sprite ?? {}),
        },
      }
    : base.promoterProfile;

  return {
    ...base,
    ...data,
    version: SAVE_VERSION,
    startingTier: data.startingTier ?? 'established',
    currentDate: data.currentDate ?? INITIAL_GAME_DATE,
    schedule:
      Array.isArray(data.schedule) && data.schedule.length > 0
        ? data.schedule
        : createDefaultSchedule(data.currentDate ?? INITIAL_GAME_DATE, base.promotionShort),
    trainingLogToday: data.trainingLogToday ?? [],
    logo: data.logo ?? base.logo,
    tvDealId: data.tvDealId ?? (data.tvDealPerWeek === 0 ? 'tv-none' : 'tv-cable'),
    tvDealName: data.tvDealName ?? (data.tvDealPerWeek === 0 ? 'Belakang Ring (Tanpa TV Deal)' : 'Jaringan TV Kabel Nasional'),
    venueTier: data.venueTier ?? (data.tvDealPerWeek === 0 ? 'backyard' : 'tv_studio'),
    championships: data.championships ?? base.championships,
    activeTournament: data.activeTournament ?? null,
    factions: data.factions ?? base.factions,
    tagChemistry: data.tagChemistry ?? base.tagChemistry,
    rivalPromotions: data.rivalPromotions ?? base.rivalPromotions,
    activeSponsorId: data.activeSponsorId ?? base.activeSponsorId,
    ticketPriceMode: data.ticketPriceMode ?? 'Standar',
    merchSalesByWrestler: data.merchSalesByWrestler ?? {},
    dirtsheet: data.dirtsheet ?? base.dirtsheet,
    pendingPress: data.pendingPress ?? null,
    hallOfFame: data.hallOfFame ?? [],
    seasonAwards: data.seasonAwards ?? [],
    bestMatchThisSeason: data.bestMatchThisSeason ?? null,
    poachedAlerts: data.poachedAlerts ?? {},
    soundEnabled: data.soundEnabled ?? true,
    promoterName: migratedPromoter.name,
    promoterProfile: migratedPromoter,
    facilities: {
      ...base.facilities,
      ...(data.facilities ?? {}),
    },
  };
}

export function loadGameState(): GameState | null {
  for (const key of [SAVE_KEY, BACKUP_KEY]) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      const migrated = migrateGameState(parsed);
      if (migrated) return migrated;
    } catch {
      // Fall through to backup
    }
  }
  return null;
}

export function clearSavedGame() {
  localStorage.removeItem(SAVE_KEY);
  localStorage.removeItem(BACKUP_KEY);
}
