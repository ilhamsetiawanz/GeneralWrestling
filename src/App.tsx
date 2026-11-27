import React, { useEffect, useState } from 'react';
import {
  Binoculars,
  CalendarPlus,
  Dumbbell,
  Flame,
  Globe2,
  LayoutDashboard,
  Menu,
  Play,
  Settings,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  Wallet,
  X,
} from 'lucide-react';
import {
  BookedSlot,
  FacilitiesState,
  Faction,
  GameState,
  NavTab,
  NegotiationSession,
  PromoterProfile,
  PromotionLogo,
  ScheduledEvent,
  ScheduledEventType,
  ScoutProspect,
  ScoutingRegion,
  ShowReport,
  SponsorDeal,
  StartingTier,
  Storyline,
  TicketPriceMode,
  TVDealOption,
  TrainingFocus,
  TrainingIntensity,
  WeeklyBeatType,
  Wrestler,
} from './types/game';
import { createInitialGameState, SPONSOR_CATALOG } from './data/initialData';
import { loadGameState, saveGameState, clearSavedGame } from './engine/saveSystem';
import {
  advancePreparationDays,
  advanceTournamentMatch,
  createTournament,
  MatchOutcomeOverride,
  runShowAndAdvanceWeek,
} from './engine/simulationEngine';
import { formatIndoDate, formatShortDate, getNextScheduledEvent, diffDays } from './engine/calendarUtils';
import { soundEngine } from './engine/soundEngine';
import {
  startNegotiationForProspect,
  startNegotiationForRoster,
} from './engine/contractEngine';
import {
  calculateOverall,
  convertProspectToWrestler,
  formatCurrency,
  generateRandomProspect,
} from './engine/wrestlerUtils';
import { StartScreen } from './views/StartScreen';
import { DashboardView } from './views/DashboardView';
import { RosterView } from './views/RosterView';
import { BookingView } from './views/BookingView';
import { StorylinesView } from './views/StorylinesView';
import { CharacterCreatorView } from './views/CharacterCreatorView';
import { LeagueView } from './views/LeagueView';
import { TrainingView } from './views/TrainingView';
import { ScoutingView } from './views/ScoutingView';
import { FinancesAndSettingsView } from './views/FinancesAndSettingsView';
import { PromotionLogoCanvas } from './components/PromotionLogoCanvas';
import { WrestlerDetailModal } from './components/WrestlerDetailModal';
import { ContractNegotiationModal } from './components/ContractNegotiationModal';
import { MatchArenaModal } from './components/MatchArenaModal';
import { PressConferenceModal } from './components/PressConferenceModal';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Beranda', icon: LayoutDashboard },
  { id: 'roster', label: 'Pegulat', icon: Users },
  { id: 'booking', label: 'Booking', icon: CalendarPlus },
  { id: 'storylines', label: 'Cerita', icon: Flame },
  { id: 'league', label: 'Liga & Gelar', icon: Globe2 },
  { id: 'creator', label: 'Buat Karakter', icon: UserPlus },
  { id: 'training', label: 'Latihan', icon: Dumbbell },
  { id: 'scouting', label: 'Scouting', icon: Binoculars },
  { id: 'finances', label: 'Keuangan', icon: Wallet },
  { id: 'settings', label: 'Simpan', icon: Settings },
];

export function App() {
  const [savedSnapshot, setSavedSnapshot] = useState<GameState | null>(() => loadGameState());
  const [hasStarted, setHasStarted] = useState<boolean>(false);
  const [state, setState] = useState<GameState>(() => savedSnapshot ?? createInitialGameState());
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [creatorSubTab, setCreatorSubTab] = useState<'wrestler' | 'promoter'>('wrestler');
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);

  const navigateTab = (tab: NavTab) => {
    setActiveTab(tab);
    setMobileMoreOpen(false);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const [selectedWrestler, setSelectedWrestler] = useState<{
    wrestler: Wrestler;
    mode: 'profile' | 'talk';
  } | null>(null);

  const [negotiation, setNegotiation] = useState<{
    session: NegotiationSession;
    sprite: Wrestler['sprite'];
    isChampion?: boolean;
  } | null>(null);

  const [activeShowSession, setActiveShowSession] = useState<{
    preShowState: GameState;
    eventId?: string;
  } | null>(null);
  const [installPromptEvent, setInstallPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);

  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPromptEvent(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallPwa = async () => {
    if (!installPromptEvent) return;
    await installPromptEvent.prompt();
    const res = await installPromptEvent.userChoice;
    if (res.outcome === 'accepted') {
      setInstallPromptEvent(null);
      showToast('Aplikasi Gulat Manager berhasil dipasang!');
    }
  };

  const showToast = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Sync sound engine enabled state
  useEffect(() => {
    soundEngine.enabled = state.soundEnabled;
  }, [state.soundEnabled]);

  // Autosave whenever core state changes during active session
  useEffect(() => {
    if (!hasStarted) return;
    saveGameState(state);
    setSavedSnapshot(state);
  }, [state, hasStarted]);

  const handleContinueSaved = () => {
    if (savedSnapshot) {
      setState(savedSnapshot);
    }
    setHasStarted(true);
    navigateTab('dashboard');
  };

  const handleStartNewCareer = (
    promotionName: string,
    promoterProfile: PromoterProfile,
    options: {
      startingTier: StartingTier;
      logo: PromotionLogo;
      worldTitleName?: string;
      openWrestlerCreator?: boolean;
    }
  ) => {
    const fresh = createInitialGameState(promotionName, promoterProfile.name, promoterProfile, {
      startingTier: options.startingTier,
      logo: options.logo,
      worldTitleName: options.worldTitleName,
    });
    saveGameState(fresh);
    setSavedSnapshot(fresh);
    setState(fresh);
    setHasStarted(true);
    if (options.openWrestlerCreator) {
      setCreatorSubTab('wrestler');
      navigateTab('creator');
    } else {
      navigateTab('dashboard');
    }
  };

  const handleCreateCustomWrestler = (wrestler: Wrestler, registrationFee: number) => {
    setState((prev) => ({
      ...prev,
      cash: prev.cash - registrationFee,
      roster: [wrestler, ...prev.roster],
    }));
    showToast(`${wrestler.name} resmi bergabung ke roster!`);
    navigateTab('roster');
  };

  const handleUpdatePromoterProfile = (profile: PromoterProfile) => {
    setState((prev) => ({
      ...prev,
      promoterName: profile.name,
      promoterProfile: profile,
    }));
    showToast('Profil karakter promotor diperbarui & disimpan!');
  };

  const handleUpdateLogo = (logo: PromotionLogo) => {
    setState((prev) => ({ ...prev, logo }));
    showToast('Logo promosi diperbarui & disimpan!');
  };

  const handleSignTvDeal = (deal: TVDealOption) => {
    setState((prev) => ({
      ...prev,
      tvDealId: deal.id,
      tvDealName: deal.name,
      tvDealPerWeek: deal.weeklyPay,
      venueTier: deal.venueTier,
    }));
    showToast(`Selamat! Kontrak ${deal.name} resmi ditandatangani!`);
  };

  const handleSignSponsor = (sponsor: SponsorDeal) => {
    setState((prev) => ({ ...prev, activeSponsorId: sponsor.id }));
    showToast(`Sponsor ${sponsor.name} kini terpasang di apron ring!`);
  };

  const handleChangeTicketMode = (ticketPriceMode: TicketPriceMode) => {
    setState((prev) => ({ ...prev, ticketPriceMode }));
    showToast(`Harga tiket diubah ke mode ${ticketPriceMode}.`);
  };

  const handleToggleSound = () => {
    setState((prev) => {
      const next = !prev.soundEnabled;
      soundEngine.enabled = next;
      if (next) soundEngine.playClick();
      return { ...prev, soundEnabled: next };
    });
  };

  const handleCreateFaction = (faction: Faction) => {
    setState((prev) => ({ ...prev, factions: [faction, ...prev.factions] }));
    showToast(`Faksi "${faction.name}" resmi dibentuk!`);
  };

  const handleDeleteFaction = (id: string) => {
    setState((prev) => ({ ...prev, factions: prev.factions.filter((f) => f.id !== id) }));
    showToast('Faksi dibubarkan.');
  };

  const handleStartTournament = (name: string, size: 4 | 8, prizeTitleId?: string) => {
    const sorted = [...state.roster]
      .filter((w) => w.injuredWeeks === 0)
      .sort((a, b) => calculateOverall(b.attributes) - calculateOverall(a.attributes));
    if (sorted.length < size) return;
    const t = createTournament(
      name,
      size,
      sorted.slice(0, size).map((w) => w.id),
      prizeTitleId
    );
    setState((prev) => ({ ...prev, activeTournament: t }));
    showToast(`Turnamen "${name}" dimulai!`);
  };

  const handlePlayTournamentMatch = (matchId: string) => {
    if (!state.activeTournament) return;
    const m = state.activeTournament.matches.find((x) => x.id === matchId);
    if (!m || !m.participantAId || !m.participantBId) return;
    const wA = state.roster.find((w) => w.id === m.participantAId);
    const wB = state.roster.find((w) => w.id === m.participantBId);
    if (!wA || !wB) return;

    const scoreA = calculateOverall(wA.attributes) + wA.momentum * 0.2 + Math.random() * 14;
    const scoreB = calculateOverall(wB.attributes) + wB.momentum * 0.2 + Math.random() * 14;
    const winner = scoreA >= scoreB ? wA : wB;
    const loser = winner.id === wA.id ? wB : wA;
    const rating = Number(
      Math.min(5.0, Math.max(2.2, (calculateOverall(wA.attributes) + calculateOverall(wB.attributes)) / 42 + Math.random() * 0.6)).toFixed(2)
    );

    const updatedTourn = advanceTournamentMatch(state.activeTournament, matchId, winner.id, rating);

    setState((prev) => {
      const nextTitles = prev.championships.map((c) => {
        if (!updatedTourn.winnerId || c.id !== updatedTourn.prizeTitleId) return c;
        const lastReign = c.history[0];
        if (lastReign && !lastReign.lostWeek) lastReign.lostWeek = prev.week;
        return {
          ...c,
          holderIds: [winner.id],
          reignStartWeek: prev.week,
          defenses: 0,
          history: [
            { holderIds: [winner.id], holderNames: [winner.name], wonWeek: prev.week, defenses: 0 },
            ...c.history,
          ],
        };
      });

      const allChampIds = new Set(nextTitles.flatMap((c) => c.holderIds));
      return {
        ...prev,
        activeTournament: updatedTourn,
        championId: nextTitles.find((c) => c.tier === 'World')?.holderIds[0] ?? prev.championId,
        championships: nextTitles,
        roster: prev.roster.map((w) => {
          if (w.id === winner.id) {
            return {
              ...w,
              wins: w.wins + 1,
              momentum: Math.min(99, w.momentum + (updatedTourn.winnerId ? 12 : 6)),
              popularity: Math.min(99, w.popularity + (updatedTourn.winnerId ? 5 : 2)),
              isChampion: allChampIds.has(w.id),
              titleReigns: updatedTourn.winnerId && updatedTourn.prizeTitleId ? w.titleReigns + 1 : w.titleReigns,
            };
          }
          if (w.id === loser.id) {
            return { ...w, losses: w.losses + 1, isChampion: allChampIds.has(w.id) };
          }
          return { ...w, isChampion: allChampIds.has(w.id) };
        }),
      };
    });

    soundEngine.playVictoryFanfare();
    showToast(
      updatedTourn.winnerId
        ? `${winner.name} menjuarai ${updatedTourn.name} (${rating.toFixed(1)}★)!`
        : `${winner.name} menang (${rating.toFixed(1)}★) & melaju ke babak berikutnya!`
    );
  };

  const handleInductHallOfFame = (w: Wrestler) => {
    setState((prev) => ({
      ...prev,
      prestige: Math.min(100, prev.prestige + 2),
      hallOfFame: [
        {
          id: `hof-${w.id}-${Date.now()}`,
          wrestlerName: w.name,
          nickname: w.nickname,
          inductedWeek: prev.week,
          inductedSeason: prev.season,
          accolades: `${w.titleReigns}× Juara · ${w.wins} Kemenangan · Gaya ${w.style}`,
          sprite: { ...w.sprite },
        },
        ...prev.hallOfFame,
      ],
    }));
    showToast(`${w.name} resmi dilantik ke Hall of Fame (+2 Prestige)!`);
  };

  const handleForbiddenDoorMatch = (rivalId: string) => {
    const rival = state.rivalPromotions.find((r) => r.id === rivalId);
    const ace = [...state.roster].sort((a, b) => calculateOverall(b.attributes) - calculateOverall(a.attributes))[0];
    if (!rival || !ace || state.cash < 2500) return;

    const dreamRating = Number(
      Math.min(5.0, 3.2 + (calculateOverall(ace.attributes) + rival.championOvr) / 140 + Math.random() * 0.5).toFixed(2)
    );
    const fanGain = Math.round(dreamRating * 260);
    setState((prev) => ({
      ...prev,
      cash: prev.cash - 2500 + Math.round(dreamRating * 900),
      fans: prev.fans + fanGain,
      prestige: Math.min(100, prev.prestige + 3),
      dirtsheet: [
        {
          id: `ds-fd-${Date.now()}`,
          week: prev.week,
          tag: 'Rating' as const,
          headline: `FORBIDDEN DOOR: ${ace.name} vs ${rival.championName} (${dreamRating.toFixed(1)}★)!`,
          summary: `Laga impian lintas promosi melawan juara ${rival.short} memukau penonton (+${fanGain} Fans, +3 Prestige).`,
        },
        ...prev.dirtsheet,
      ].slice(0, 20),
    }));
    soundEngine.playVictoryFanfare();
    showToast(`Forbidden Door ${ace.name} vs ${rival.championName}: ${dreamRating.toFixed(1)}★!`);
  };

  const handleAnswerPress = (eff: {
    prestigeDelta: number;
    moraleDelta: number;
    fanDelta: number;
    heatBoost: number;
  }) => {
    setState((prev) => ({
      ...prev,
      prestige: Math.min(100, Math.max(1, prev.prestige + eff.prestigeDelta)),
      fans: Math.max(100, prev.fans + eff.fanDelta),
      roster: prev.roster.map((w) => ({
        ...w,
        morale: Math.min(99, Math.max(10, w.morale + eff.moraleDelta)),
      })),
      storylines: prev.storylines.map((s, idx) =>
        s.active && idx === 0 ? { ...s, heat: Math.min(100, s.heat + eff.heatBoost) } : s
      ),
    }));
  };

  const handleMarkRead = (msgId: string) => {
    setState((prev) => ({
      ...prev,
      inbox: prev.inbox.map((m) => (m.id === msgId ? { ...m, read: true } : m)),
    }));
  };

  const handleUpdateWrestler = (updated: Wrestler) => {
    setState((prev) => ({
      ...prev,
      roster: prev.roster.map((w) => (w.id === updated.id ? updated : w)),
    }));
    setSelectedWrestler((prev) => (prev && prev.wrestler.id === updated.id ? { ...prev, wrestler: updated } : prev));
  };

  const handleUpdateBookingCard = (card: BookedSlot[]) => {
    setState((prev) => ({ ...prev, bookingCard: card }));
  };

  const handleRunShow = (eventId?: string) => {
    setActiveShowSession({ preShowState: structuredClone(state), eventId });
  };

  const handleFinalizeShow = (overrides: Record<string, MatchOutcomeOverride>): ShowReport => {
    const baseState = activeShowSession?.preShowState ?? state;
    const { nextState, report } = runShowAndAdvanceWeek(
      baseState,
      Math.random,
      overrides,
      activeShowSession?.eventId
    );
    setState(nextState);
    return report;
  };

  const handleAdvancePrepDay = () => {
    const { nextState, summaryLines, weekCrossed } = advancePreparationDays(state, 1);
    setState(nextState);
    const dateLabel = formatIndoDate(nextState.currentDate);
    if (summaryLines.length > 0) {
      showToast(`${dateLabel} · Latihan: ${summaryLines.slice(0, 2).join(', ')}`);
    } else if (weekCrossed) {
      showToast(`${dateLabel} · Memasuki Minggu ${nextState.week}!`);
    } else {
      showToast(`${dateLabel} · Sesi latihan & pemulihan harian selesai.`);
    }
  };

  const handleAddEvent = (ev: ScheduledEvent) => {
    setState((prev) => ({
      ...prev,
      schedule: [...prev.schedule, ev].sort((a, b) => a.date.localeCompare(b.date)),
    }));
    showToast(`Jadwal ${ev.type} "${ev.name}" ditambahkan (${formatShortDate(ev.date)})!`);
  };

  const handleUpdateEventDate = (
    eventId: string,
    newDate: string,
    newType?: ScheduledEventType,
    newName?: string
  ) => {
    setState((prev) => ({
      ...prev,
      schedule: prev.schedule
        .map((e) =>
          e.id === eventId
            ? { ...e, date: newDate, type: newType ?? e.type, name: newName ?? e.name }
            : e
        )
        .sort((a, b) => a.date.localeCompare(b.date)),
    }));
    showToast(`Tanggal acara diubah ke ${formatShortDate(newDate)}.`);
  };

  const handleDeleteEvent = (eventId: string) => {
    setState((prev) => ({
      ...prev,
      schedule: prev.schedule.filter((e) => e.id !== eventId),
    }));
    showToast('Jadwal acara dihapus.');
  };

  const handleRenameChampionship = (titleId: string, newName: string) => {
    setState((prev) => ({
      ...prev,
      championships: prev.championships.map((c) => (c.id === titleId ? { ...c, name: newName } : c)),
    }));
    showToast(`Nama gelar diubah menjadi "${newName}"!`);
  };

  const handleCreateChampionship = (name: string, tier: 'World' | 'Midcard' | 'Tag') => {
    setState((prev) => ({
      ...prev,
      championships: [
        ...prev.championships,
        {
          id: `title-custom-${Date.now()}`,
          name,
          tier,
          holderIds: [],
          reignStartWeek: prev.week,
          defenses: 0,
          history: [],
        },
      ],
    }));
    showToast(`Sabuk baru "${name}" berhasil dibuat!`);
  };

  const handleDeleteChampionship = (titleId: string) => {
    setState((prev) => {
      const nextTitles = prev.championships.filter((c) => c.id !== titleId);
      const allChampIds = new Set(nextTitles.flatMap((c) => c.holderIds));
      return {
        ...prev,
        championships: nextTitles,
        roster: prev.roster.map((w) => ({ ...w, isChampion: allChampIds.has(w.id) })),
      };
    });
    showToast('Sabuk gelar dihapus.');
  };

  const handleCreateStoryline = (story: Storyline) => {
    setState((prev) => ({
      ...prev,
      storylines: [story, ...prev.storylines],
    }));
    showToast(`Alur cerita "${story.title}" dibuat!`);
  };

  const handleTriggerBeat = (storyId: string, beat: WeeklyBeatType) => {
    if (state.cash < 500) {
      showToast('Kas tidak cukup ($500) untuk memproduksi segmen cerita.');
      return;
    }
    setState((prev) => ({
      ...prev,
      cash: prev.cash - 500,
      storylines: prev.storylines.map((s) => {
        if (s.id !== storyId) return s;
        const gain = beat === 'Pengkhianatan / Turn' ? 14 : 9;
        return {
          ...s,
          heat: Math.min(100, s.heat + gain),
          plannedBeat: beat,
          history: [`Minggu ${prev.week}: Segmen "${beat}" menaikkan Heat +${gain}!`, ...s.history],
        };
      }),
    }));
    showToast(`Segmen "${beat}" sukses memanaskan rivalitas!`);
  };

  const handleBlowoffStoryline = (storyId: string) => {
    setState((prev) => {
      const target = prev.storylines.find((s) => s.id === storyId);
      if (!target || !target.active) return prev;
      const fanBonus = Math.round(target.heat * 28);
      return {
        ...prev,
        fans: prev.fans + fanBonus,
        prestige: Math.min(100, prev.prestige + 3),
        storylines: prev.storylines.map((s) =>
          s.id === storyId
            ? {
                ...s,
                active: false,
                phase: 'Selesai',
                history: [`Minggu ${prev.week}: KLIMAKS BLOW-OFF selesai! +${fanBonus} Fans, +3 Prestige!`, ...s.history],
              }
            : s
        ),
      };
    });
    showToast('Rivalitas selesai dengan klimaks epik! (+3 Prestige)');
  };

  const handleUpdateTraining = (wrestlerId: string, focus: TrainingFocus, intensity: TrainingIntensity) => {
    setState((prev) => ({
      ...prev,
      roster: prev.roster.map((w) =>
        w.id === wrestlerId ? { ...w, trainingFocus: focus, trainingIntensity: intensity } : w
      ),
    }));
  };

  const handleRestTired = () => {
    setState((prev) => ({
      ...prev,
      roster: prev.roster.map((w) => (w.condition < 70 ? { ...w, trainingFocus: 'rest' } : w)),
    }));
    showToast('Pegulat dengan kondisi <70% dijadwalkan istirahat.');
  };

  const handleUpgradeFacility = (key: keyof FacilitiesState) => {
    const lvl = state.facilities[key];
    const cost = lvl * 8000;
    if (lvl >= 5 || state.cash < cost) return;
    setState((prev) => ({
      ...prev,
      cash: prev.cash - cost,
      facilities: { ...prev.facilities, [key]: lvl + 1 },
    }));
    showToast('Fasilitas promosi berhasil ditingkatkan!');
  };

  const handleSelectRegion = (region: ScoutingRegion) => {
    setState((prev) => ({ ...prev, activeScoutRegion: region }));
  };

  const handleQuickScout = (prospectId: string) => {
    if (state.cash < 800) return;
    setState((prev) => ({
      ...prev,
      cash: prev.cash - 800,
      prospects: prev.prospects.map((p) =>
        p.id === prospectId ? { ...p, scoutProgress: Math.min(100, p.scoutProgress + 35) } : p
      ),
    }));
  };

  const handleToggleShortlist = (prospectId: string) => {
    setState((prev) => ({
      ...prev,
      prospects: prev.prospects.map((p) =>
        p.id === prospectId ? { ...p, shortlisted: !p.shortlisted } : p
      ),
    }));
  };

  const handleDiscoverNew = (region: ScoutingRegion) => {
    if (state.cash < 1500) return;
    setState((prev) => {
      const ids = new Set(prev.prospects.map((p) => p.id));
      const fresh = generateRandomProspect(region, ids);
      return {
        ...prev,
        cash: prev.cash - 1500,
        prospects: [fresh, ...prev.prospects],
      };
    });
    showToast(`Bakat baru ditemukan di wilayah ${region}!`);
  };

  const handleOpenRosterNegotiation = (w: Wrestler) => {
    setSelectedWrestler(null);
    setNegotiation({
      session: startNegotiationForRoster(w, state.poachedAlerts[w.id]),
      sprite: w.sprite,
      isChampion: w.isChampion,
    });
  };

  const handleOpenProspectNegotiation = (p: ScoutProspect) => {
    setNegotiation({
      session: startNegotiationForProspect(p),
      sprite: p.sprite,
    });
  };

  const handleContractSigned = (session: NegotiationSession) => {
    const offer = session.currentOffer;
    setState((prev) => {
      const nextCash = prev.cash - offer.signingBonus;
      if (session.targetType === 'roster') {
        return {
          ...prev,
          cash: nextCash,
          roster: prev.roster.map((w) =>
            w.id === session.targetId
              ? {
                  ...w,
                  morale: Math.min(99, w.morale + 10),
                  contract: {
                    weeklyWage: offer.weeklyWage,
                    weeksRemaining: offer.weeks,
                    role: offer.role,
                    clauses: offer.clauses,
                    signedWeek: prev.week,
                  },
                }
              : w
          ),
        };
      } else {
        const prospect = prev.prospects.find((p) => p.id === session.targetId);
        if (!prospect) return prev;
        const newWrestler = convertProspectToWrestler(
          prospect,
          offer.weeklyWage,
          offer.weeks,
          offer.role,
          offer.clauses,
          prev.week
        );
        return {
          ...prev,
          cash: nextCash,
          roster: [newWrestler, ...prev.roster],
          prospects: prev.prospects.filter((p) => p.id !== session.targetId),
        };
      }
    });
    setNegotiation(null);
    showToast(`Kontrak ${session.targetName} resmi ditandatangani!`);
  };

  const handleManualSave = () => {
    const res = saveGameState(state);
    showToast(res.ok ? 'Karier berhasil disimpan!' : `Gagal menyimpan: ${res.error}`);
  };

  const handleResetGame = (promoName: string, promoterName: string) => {
    clearSavedGame();
    const fresh = createInitialGameState(promoName, promoterName);
    setState(fresh);
    setActiveTab('dashboard');
    showToast('Karier baru dimulai!');
  };

  const unreadInbox = state.inbox.filter((m) => !m.read).length;
  const nextScheduledEvent = getNextScheduledEvent(state.schedule, state.currentDate);
  const daysUntilNextShow = nextScheduledEvent
    ? diffDays(state.currentDate, nextScheduledEvent.date)
    : null;

  if (!hasStarted) {
    return (
      <StartScreen
        savedGame={savedSnapshot}
        onContinueSaved={handleContinueSaved}
        onStartNewCareer={handleStartNewCareer}
        canInstallPwa={Boolean(installPromptEvent)}
        onInstallPwa={handleInstallPwa}
      />
    );
  }

  return (
    <div className="min-h-[100dvh] bg-[#0b0f19] text-slate-100 flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-60 lg:w-64 shrink-0 bg-slate-950 border-r border-slate-800 flex-col justify-between p-3 sticky top-0 h-[100dvh]">
        <div className="space-y-4">
          <div
            onClick={() => {
              setCreatorSubTab('promoter');
              navigateTab('creator');
            }}
            className="cursor-pointer p-3 rounded-xl bg-gradient-to-br from-amber-500/15 to-slate-900 border border-amber-500/40 flex items-center gap-2.5"
            title="Edit Karakter Promotor & Logo"
          >
            <div className="p-1 rounded-lg bg-slate-950 border border-slate-800 shrink-0">
              <PromotionLogoCanvas logo={state.logo} size={40} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-pixel text-[10px] text-amber-400 leading-relaxed truncate">
                {state.promotionShort} · PROMO
              </div>
              <div className="text-xs font-bold text-white truncate">{state.promotionName}</div>
              <div className="text-[10px] text-slate-400 truncate">
                {state.promoterProfile.name} · {state.promoterProfile.nationality}
              </div>
            </div>
          </div>

          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTab(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition-colors ${
                    active
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </span>
                  {item.id === 'dashboard' && unreadInbox > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-sky-500 text-slate-950 text-[10px] font-extrabold">
                      {unreadInbox}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2">
          <div className="px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-[11px]">
            <div className="text-slate-400 font-semibold">{formatIndoDate(state.currentDate)}</div>
            <div className="text-amber-300 font-bold truncate mt-0.5">
              {nextScheduledEvent
                ? daysUntilNextShow === 0
                  ? `HARI INI: ${nextScheduledEvent.type}`
                  : `${daysUntilNextShow}h → ${nextScheduledEvent.type}`
                : 'Belum ada jadwal'}
            </div>
          </div>
          <button
            type="button"
            onClick={handleAdvancePrepDay}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-500/40 font-bold text-xs"
          >
            +1 Hari Persiapan & Latihan
          </button>
          <button
            type="button"
            onClick={() => handleRunShow(nextScheduledEvent?.id)}
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs shadow-lg shadow-emerald-950/50"
          >
            <Play className="w-4 h-4 fill-slate-950" />{' '}
            {daysUntilNextShow === 0 ? 'Mulai Show Hari Ini' : `Show (${nextScheduledEvent?.type ?? 'Mingguan'})`}
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Mobile/Desktop Status Header */}
        <header className="sticky top-0 z-30 bg-slate-950/90 backdrop-blur-md border-b border-slate-800 px-3 sm:px-5 py-2.5 pt-safe flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="md:hidden p-1 rounded-lg bg-slate-900 border border-slate-800 shrink-0">
              <PromotionLogoCanvas logo={state.logo} size={28} />
            </div>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-extrabold text-white truncate">
                {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
              </div>
              <div className="text-[10px] sm:text-xs text-slate-400 font-mono-num">
                {formatShortDate(state.currentDate)} · Mg{state.week} ·{' '}
                <span className="text-emerald-400 font-bold">{formatCurrency(state.cash)}</span> ·{' '}
                <span className="text-sky-300">{state.fans.toLocaleString('id-ID')} Fans</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleSound}
              className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-amber-300 min-h-[38px] min-w-[38px] flex items-center justify-center"
              title={state.soundEnabled ? 'Matikan Suara 8-Bit' : 'Aktifkan Suara 8-Bit'}
            >
              {state.soundEnabled ? <Volume2 className="w-4 h-4 text-amber-300" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
            </button>
            <button
              type="button"
              onClick={handleAdvancePrepDay}
              className="md:hidden inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-500/40 font-bold text-xs min-h-[38px] shrink-0"
            >
              +1 Hari
            </button>
            <button
              type="button"
              onClick={() => handleRunShow(nextScheduledEvent?.id)}
              className="md:hidden inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs min-h-[38px] shrink-0"
            >
              <Play className="w-3.5 h-3.5 fill-slate-950" /> Show
            </button>
          </div>
        </header>

        {/* Scrollable Page Content */}
        <main className="flex-1 p-3 sm:p-5 pb-24 md:pb-8 max-w-6xl w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardView
              state={state}
              onNavigate={navigateTab}
              onMarkRead={handleMarkRead}
              onOpenWrestler={(w, mode = 'profile') => setSelectedWrestler({ wrestler: w, mode })}
              onRunShow={handleRunShow}
              onAdvancePrepDay={handleAdvancePrepDay}
            />
          )}
          {activeTab === 'roster' && (
            <RosterView
              roster={state.roster}
              factions={state.factions}
              tagChemistry={state.tagChemistry}
              onSelectWrestler={(w, mode = 'profile') => setSelectedWrestler({ wrestler: w, mode })}
              onNegotiateWrestler={handleOpenRosterNegotiation}
              onOpenCreator={() => {
                setCreatorSubTab('wrestler');
                navigateTab('creator');
              }}
              onCreateFaction={handleCreateFaction}
              onDeleteFaction={handleDeleteFaction}
            />
          )}
          {activeTab === 'booking' && (
            <BookingView
              state={state}
              onUpdateCard={handleUpdateBookingCard}
              onRunShow={handleRunShow}
              onAddEvent={handleAddEvent}
              onUpdateEventDate={handleUpdateEventDate}
              onDeleteEvent={handleDeleteEvent}
              onAdvancePrepDay={handleAdvancePrepDay}
            />
          )}
          {activeTab === 'storylines' && (
            <StorylinesView
              state={state}
              onCreateStoryline={handleCreateStoryline}
              onTriggerBeat={handleTriggerBeat}
              onBlowoffStoryline={handleBlowoffStoryline}
            />
          )}
          {activeTab === 'creator' && (
            <CharacterCreatorView
              state={state}
              initialSubTab={creatorSubTab}
              onCreateWrestler={handleCreateCustomWrestler}
              onUpdatePromoter={handleUpdatePromoterProfile}
              onUpdateLogo={handleUpdateLogo}
            />
          )}
          {activeTab === 'league' && (
            <LeagueView
              state={state}
              onStartTournament={handleStartTournament}
              onPlayTournamentMatch={handlePlayTournamentMatch}
              onClearTournament={() => setState((prev) => ({ ...prev, activeTournament: null }))}
              onInductHallOfFame={handleInductHallOfFame}
              onForbiddenDoorMatch={handleForbiddenDoorMatch}
              onRenameChampionship={handleRenameChampionship}
              onCreateChampionship={handleCreateChampionship}
              onDeleteChampionship={handleDeleteChampionship}
            />
          )}
          {activeTab === 'training' && (
            <TrainingView
              state={state}
              onUpdateTraining={handleUpdateTraining}
              onRestTired={handleRestTired}
              onUpgradeFacility={handleUpgradeFacility}
              onAdvancePrepDay={handleAdvancePrepDay}
            />
          )}
          {activeTab === 'scouting' && (
            <ScoutingView
              state={state}
              onSelectRegion={handleSelectRegion}
              onQuickScout={handleQuickScout}
              onToggleShortlist={handleToggleShortlist}
              onDiscoverNew={handleDiscoverNew}
              onNegotiateProspect={handleOpenProspectNegotiation}
            />
          )}
          {(activeTab === 'finances' || activeTab === 'settings') && (
            <FinancesAndSettingsView
              mode={activeTab}
              state={state}
              onManualSave={handleManualSave}
              onResetGame={handleResetGame}
              onBackToStart={() => setHasStarted(false)}
              onSignTvDeal={handleSignTvDeal}
              onSignSponsor={handleSignSponsor}
              onChangeTicketMode={handleChangeTicketMode}
              onToggleSound={handleToggleSound}
              canInstallPwa={Boolean(installPromptEvent)}
              onInstallPwa={handleInstallPwa}
            />
          )}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-slate-950/95 backdrop-blur-md border-t border-slate-800 grid grid-cols-5 pb-safe">
        {(['dashboard', 'roster', 'booking', 'storylines'] as NavTab[]).map((tabId) => {
          const item = NAV_ITEMS.find((n) => n.id === tabId)!;
          const Icon = item.icon;
          const active = activeTab === tabId;
          return (
            <button
              key={tabId}
              type="button"
              onClick={() => navigateTab(tabId)}
              className={`flex flex-col items-center justify-center py-2 min-h-[54px] text-[10px] font-bold ${
                active ? 'text-amber-400' : 'text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5 mb-0.5" />
              {item.label}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMoreOpen((v) => !v)}
          className={`flex flex-col items-center justify-center py-2 min-h-[54px] text-[10px] font-bold ${
            ['league', 'creator', 'training', 'scouting', 'finances', 'settings'].includes(activeTab) || mobileMoreOpen
              ? 'text-sky-400'
              : 'text-slate-400'
          }`}
        >
          <Menu className="w-5 h-5 mb-0.5" />
          Lainnya
        </button>
      </nav>

      {/* Mobile More Drawer */}
      {mobileMoreOpen && (
        <div
          className="md:hidden fixed inset-0 z-40 bg-slate-950/75 flex items-end"
          onClick={() => setMobileMoreOpen(false)}
        >
          <div
            className="w-full bg-slate-900 border-t border-slate-700 rounded-t-2xl p-4 pb-safe space-y-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Menu Manajemen Promotor</span>
              <button
                type="button"
                onClick={() => setMobileMoreOpen(false)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(['league', 'creator', 'training', 'scouting', 'finances', 'settings'] as NavTab[]).map((tabId) => {
                const item = NAV_ITEMS.find((n) => n.id === tabId)!;
                const Icon = item.icon;
                return (
                  <button
                    key={tabId}
                    type="button"
                    onClick={() => {
                      setActiveTab(tabId);
                      setMobileMoreOpen(false);
                    }}
                    className={`flex items-center gap-2 p-3 rounded-xl border text-xs font-bold min-h-[48px] ${
                      activeTab === tabId
                        ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                        : 'bg-slate-950 border-slate-800 text-slate-200'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      {selectedWrestler && (
        <WrestlerDetailModal
          wrestler={selectedWrestler.wrestler}
          initialMode={selectedWrestler.mode}
          currentWeek={state.week}
          dialogueContext={{
            promotionName: state.promotionName,
            tvDealPerWeek: state.tvDealPerWeek,
            prestige: state.prestige,
          }}
          onClose={() => setSelectedWrestler(null)}
          onUpdateWrestler={handleUpdateWrestler}
          onOpenContract={handleOpenRosterNegotiation}
        />
      )}

      {negotiation && (
        <ContractNegotiationModal
          initialSession={negotiation.session}
          sprite={negotiation.sprite}
          isChampion={negotiation.isChampion}
          availableCash={state.cash}
          onClose={() => setNegotiation(null)}
          onSigned={handleContractSigned}
        />
      )}

      {activeShowSession && (
        <MatchArenaModal
          preShowState={activeShowSession.preShowState}
          targetEventId={activeShowSession.eventId}
          sponsorColor={SPONSOR_CATALOG.find((s) => s.id === activeShowSession.preShowState.activeSponsorId)?.color}
          onFinalizeShow={handleFinalizeShow}
          onClose={() => setActiveShowSession(null)}
        />
      )}

      {!activeShowSession && state.pendingPress && state.pendingPress.length > 0 && (
        <PressConferenceModal
          questions={state.pendingPress}
          showName={state.showHistory[0]?.showName}
          isPPV={state.showHistory[0]?.isPPV}
          promoterProfile={state.promoterProfile}
          onAnswer={handleAnswerPress}
          onClose={() => setState((prev) => ({ ...prev, pendingPress: null }))}
        />
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-slate-800 border border-amber-400/60 text-xs font-bold text-amber-200 shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
