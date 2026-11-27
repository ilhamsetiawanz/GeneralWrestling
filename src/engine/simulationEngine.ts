import {
  BookedSlot,
  DirtsheetItem,
  Faction,
  GameState,
  InboxMessage,
  MatchFinish,
  MatchNarrativeStep,
  MoveAnimType,
  PixelAnimationState,
  PressQuestion,
  ScheduledEvent,
  ScheduledEventType,
  ShowReport,
  SimulatedSlotResult,
  Storyline,
  TournamentMatch,
  TournamentState,
  Wrestler,
  WrestlerAttributes,
} from '../types/game';
import {
  calculateOverall,
  generateRandomProspect,
  getInRingScore,
  getPromoScore,
} from './wrestlerUtils';
import { SPONSOR_CATALOG, TV_DEAL_CATALOG } from '../data/initialData';
import {
  addDays,
  diffDays,
  getDefaultEventName,
  getNextScheduledEvent,
  INITIAL_GAME_DATE,
} from './calendarUtils';

export interface MatchOutcomeOverride {
  winnerSide: 'A' | 'B' | 'Draw';
  finish?: MatchFinish;
  rating?: number;
  narrative?: MatchNarrativeStep[];
}

export function getPairKey(idA: string, idB: string): string {
  return [idA, idB].sort().join('|');
}

export function createTournament(
  name: string,
  size: 4 | 8,
  participantIds: string[],
  prizeTitleId?: string
): TournamentState {
  const seeds = participantIds.slice(0, size);
  const matches: TournamentMatch[] = [];
  const firstRoundMatches = size / 2;

  for (let i = 0; i < firstRoundMatches; i++) {
    matches.push({
      id: `tm-r1-${i}`,
      round: 1,
      participantAId: seeds[i * 2] ?? null,
      participantBId: seeds[i * 2 + 1] ?? null,
      winnerId: null,
    });
  }

  if (size === 8) {
    for (let i = 0; i < 2; i++) {
      matches.push({ id: `tm-r2-${i}`, round: 2, participantAId: null, participantBId: null, winnerId: null });
    }
    matches.push({ id: 'tm-r3-0', round: 3, participantAId: null, participantBId: null, winnerId: null });
  } else {
    matches.push({ id: 'tm-r2-0', round: 2, participantAId: null, participantBId: null, winnerId: null });
  }

  return {
    id: `tourn-${Date.now()}`,
    name,
    size,
    prizeTitleId,
    currentRound: 1,
    matches,
    winnerId: null,
    active: true,
  };
}

export function advanceTournamentMatch(
  tournament: TournamentState,
  matchId: string,
  winnerId: string,
  rating: number
): TournamentState {
  const next = structuredClone(tournament) as TournamentState;
  const matchIdx = next.matches.findIndex((m) => m.id === matchId);
  if (matchIdx === -1) return next;

  const currentMatch = next.matches[matchIdx];
  currentMatch.winnerId = winnerId;
  currentMatch.rating = rating;

  const maxRound = next.size === 8 ? 3 : 2;
  if (currentMatch.round === maxRound) {
    next.winnerId = winnerId;
    next.active = false;
    return next;
  }

  const sameRoundMatches = next.matches.filter((m) => m.round === currentMatch.round);
  const posInRound = sameRoundMatches.findIndex((m) => m.id === matchId);
  const nextRoundMatches = next.matches.filter((m) => m.round === currentMatch.round + 1);
  const targetNextMatch = nextRoundMatches[Math.floor(posInRound / 2)];
  if (targetNextMatch) {
    if (posInRound % 2 === 0) targetNextMatch.participantAId = winnerId;
    else targetNextMatch.participantBId = winnerId;
  }

  if (sameRoundMatches.every((m) => m.winnerId !== null)) {
    next.currentRound += 1;
  }
  return next;
}

export function isPPVWeek(week: number): boolean {
  return week % 4 === 0;
}

export function getShowTitle(week: number, promotionShort: string): string {
  if (isPPVWeek(week)) {
    const ppvNames = ['TAKHTA NUSANTARA', 'GELORA BINTANG', 'BADAI KANVAS', 'MALAM JUARA'];
    return `${promotionShort} PPV: ${ppvNames[(Math.floor(week / 4) - 1) % ppvNames.length]}`;
  }
  return `${promotionShort} Weekly Show #${week}`;
}

export function predictSlotRating(
  slot: BookedSlot,
  roster: Wrestler[],
  storylines: Storyline[],
  productionLevel: number,
  tagChemistry?: Record<string, number>,
  factions?: Faction[]
): number {
  const participants = slot.participantIds
    .map((id) => roster.find((w) => w.id === id))
    .filter((w): w is Wrestler => Boolean(w));

  if (participants.length < 2) return 1.5;

  const isPromo = slot.matchType === 'Promo / Segmen Cerita';
  const skillAvg =
    participants.reduce((acc, w) => acc + (isPromo ? getPromoScore(w.attributes) : getInRingScore(w.attributes)), 0) /
    participants.length;
  const starAvg =
    participants.reduce((acc, w) => acc + w.popularity * 0.5 + w.attributes.starPower * 0.5, 0) /
    participants.length;
  const conditionFactor =
    participants.reduce((acc, w) => acc + w.condition, 0) / participants.length / 100;

  let rating = 1.4 + (skillAvg / 100) * 1.8 + (starAvg / 100) * 1.1;
  rating *= 0.8 + conditionFactor * 0.25;

  // Alignment contrast bonus (Face vs Heel)
  const hasFace = participants.some((w) => w.alignment === 'Face');
  const hasHeel = participants.some((w) => w.alignment === 'Heel');
  if (hasFace && hasHeel) rating += 0.25;

  // Match type & intensity
  if (slot.matchType === 'Steel Cage') rating += 0.3;
  if (slot.matchType === 'Ladder Match') rating += 0.35;
  if (slot.matchType === 'No DQ / Hardcore') rating += 0.2;
  if (slot.matchType === 'Title Match' || slot.titleOnTheLine) rating += 0.3;
  if (slot.intensity === 'All-Out') rating += 0.25;
  if (slot.intensity === 'Safe') rating -= 0.15;
  if (slot.isMainEvent) rating += 0.15;
  if (slot.forbiddenDoorGuestName) rating += 0.35;

  // Tag team chemistry & faction synergy
  if (slot.matchType === 'Tag Team 2v2' && participants.length >= 4 && tagChemistry) {
    const chemA = tagChemistry[getPairKey(participants[0].id, participants[1].id)] ?? 0;
    const chemB = tagChemistry[getPairKey(participants[2].id, participants[3].id)] ?? 0;
    rating += ((chemA + chemB) / 200) * 0.45;
  }
  if (factions && factions.length > 0 && participants.length >= 2) {
    const facA = factions.find((f) => f.active && f.memberIds.includes(participants[0].id));
    const facB = factions.find((f) => f.active && f.memberIds.includes(participants[1].id));
    if (facA && facB && facA.id !== facB.id) rating += 0.2; // Faction rivalry heat!
  }

  // Storyline heat bonus
  if (slot.storylineId) {
    const story = storylines.find((s) => s.id === slot.storylineId && s.active);
    if (story) {
      rating += (story.heat / 100) * 0.55;
    }
  }

  // Production bonus
  rating += (productionLevel - 1) * 0.08;

  return Math.min(5.0, Math.max(1.0, Number(rating.toFixed(2))));
}

function mapMoveToAnimState(animType?: MoveAnimType): PixelAnimationState {
  if (animType === 'aerial_leap') return 'move_aerial';
  if (animType === 'power_slam') return 'move_slam';
  if (animType === 'submission_hold') return 'move_submission';
  return 'attack';
}

export function buildSlotNarrative(
  slot: BookedSlot,
  sideA: Wrestler[],
  sideB: Wrestler[],
  winnerSide: 'A' | 'B' | 'Draw',
  finish: MatchFinish,
  rating: number
): MatchNarrativeStep[] {
  const aLead = sideA[0];
  const bLead = sideB[0];
  if (!aLead || !bLead) return [];

  if (slot.matchType === 'Promo / Segmen Cerita') {
    return [
      {
        phaseLabel: 'Masuk Arena',
        text: `${aLead.name} melangkah ke tengah ring sambil menggenggam mikrofon. Penonton langsung riuh!`,
        animA: 'entrance',
        animB: 'idle',
      },
      {
        phaseLabel: 'Promo Pembuka',
        text: `${aLead.name} berteriak lantang: "${aLead.catchphrase}" — menantang siapa saja yang berani maju!`,
        animA: 'taunt',
        animB: 'idle',
      },
      {
        phaseLabel: 'Konfrontasi',
        text: `MUSIK BERDENTUM! ${bLead.name} muncul memotong promo! Keduanya saling berhadapan hidung bertemu hidung di tengah kanvas.`,
        animA: 'grapple',
        animB: 'taunt',
        effectText: 'TEGANG!',
      },
      {
        phaseLabel: 'Klimaks Segmen',
        text:
          rating >= 3.8
            ? `${bLead.name} mendorong mikrofon dan melayangkan ancaman keras! Penonton bergemuruh menanti duel mereka!`
            : `Adu argumen berakhir panas saat staf keamanan melerai ${aLead.name} dan ${bLead.name}.`,
        animA: winnerSide === 'A' ? 'victory' : 'taunt',
        animB: winnerSide === 'B' ? 'victory' : 'taunt',
      },
    ];
  }

  const winner = winnerSide === 'A' ? aLead : winnerSide === 'B' ? bLead : null;
  const loser = winnerSide === 'A' ? bLead : winnerSide === 'B' ? aLead : null;
  const isAWinner = winnerSide === 'A';
  const isDraw = winnerSide === 'Draw';

  const stipLine =
    slot.matchType === 'Steel Cage'
      ? `Pintu kerangkeng baja dikunci rapat! Tak ada jalan kabur bagi ${aLead.name} maupun ${bLead.name}!`
      : slot.matchType === 'Ladder Match'
        ? `Tangga besi berdiri menjulang di sudut ring—sabuk kejuaraan berkilau di atas sana!`
        : slot.matchType === 'No DQ / Hardcore'
          ? `Laga tanpa aturan! Kursi besi dan meja kayu sudah menanti di sisi ring.`
          : slot.matchType === 'Tag Team 2v2'
            ? `Laga Tag Team! Rekan di apron siap menerima tag panas kapan saja.`
            : `Bel berbunyi nyaring! ${aLead.name} dan ${bLead.name} saling mengunci tatapan sebelum bentrok di tengah ring.`;

  const winAnim = mapMoveToAnimState(winner?.customMove?.animType);
  const winMoveName = winner?.customMove?.name || winner?.finisher || 'Finisher Pamungkas';

  const steps: MatchNarrativeStep[] = [
    {
      phaseLabel: '1 · Pembukaan & Lockup',
      text: stipLine,
      animA: 'grapple',
      animB: 'grapple',
      refState: 'stand',
    },
    {
      phaseLabel: '2 · Jual Beli Serangan',
      text: `${aLead.name} membuka keunggulan dengan rangkaian serangan ${aLead.style}, namun ${bLead.name} membalas cepat dengan bantingan keras ke kanvas!`,
      animA: 'attack',
      animB: 'hit',
      refState: 'stand',
      effectText: 'BAM!',
    },
    {
      phaseLabel: '3 · Near Fall 2.9!',
      text: `${bLead.name} menggempur sudut ring lalu mencoba menutup laga lebih cepat! Wasit menepuk mat: 1... 2... NYARIS 3! ${aLead.name} mengangkat bahu di detik terakhir!`,
      animA: 'downed',
      animB: 'pinning',
      refState: 'count2',
      effectText: '2.9!',
    },
    {
      phaseLabel: '4 · Kebangkitan & Momentum',
      text:
        slot.intensity === 'All-Out'
          ? `TEMPO GILA! Kedua petarung bertukar pukulan di tengah sorakan berdiri penonton! Tidak ada yang mau tumbang malam ini!`
          : `Penonton mulai bersorak ritmis! ${winner ? winner.name : aLead.name} menangkap celah serangan balik dan membalikkan momentum!`,
      animA: isAWinner ? 'taunt' : 'hit',
      animB: isAWinner ? 'hit' : 'taunt',
      refState: 'stand',
      shake: true,
    },
  ];

  if (finish === 'Interference / Curang' && winner && loser) {
    steps.push({
      phaseLabel: '5 · Gangguan Luar Ring!',
      text: `KACAU! Perhatian wasit teralihkan ke sisi apron! ${winner.name} memanfaatkan momen kotor untuk menjatuhkan ${loser.name} dengan ${winMoveName}!`,
      animA: isAWinner ? winAnim : 'hit',
      animB: isAWinner ? 'hit' : winAnim,
      refState: 'stand',
      effectText: 'CURANG!',
      moveBanner: winMoveName,
      shake: true,
    });
  } else if (finish === 'DQ / Chaos') {
    steps.push({
      phaseLabel: '5 · Kekacauan Total!',
      text: `Kedua petarung membabi buta menghajar satu sama lain hingga mengabaikan hitungan wasit! Kursi melayang di atas ring!`,
      animA: 'attack',
      animB: 'attack',
      refState: 'signal',
      effectText: 'CHAOS!',
      shake: true,
    });
  } else if (finish === 'Time Limit Draw') {
    steps.push({
      phaseLabel: '5 · Detik-Detik Terakhir',
      text: `${aLead.name} dan ${bLead.name} saling beradu jurus penutup secara bersamaan! Keduanya ambruk ke kanvas kelelahan!`,
      animA: 'downed',
      animB: 'downed',
      refState: 'stand',
      effectText: 'DRAW!',
      shake: true,
    });
  } else if (winner && loser) {
    steps.push({
      phaseLabel: '5 · Jurus Finisher!',
      text: `INI DIA! ${winner.name} mengunci posisi dan menghantamkan ${winMoveName} TELAK tepat di jantung pertahanan ${loser.name}!`,
      animA: isAWinner ? winAnim : 'hit',
      animB: isAWinner ? 'hit' : winAnim,
      refState: 'stand',
      effectText: 'CRUSH!',
      moveBanner: winMoveName,
      shake: true,
    });
  }

  if (isDraw) {
    steps.push({
      phaseLabel: '6 · Hasil Resmi',
      text: `BEL BERBUNYI! Wasit menyatakan pertandingan berakhir imbang (${finish}). Penonton memberi tepuk tangan atas duel keras ${rating.toFixed(1)}★!`,
      animA: 'taunt',
      animB: 'taunt',
      refState: 'signal',
      effectText: 'SERI!',
    });
  } else if (winner && loser) {
    const isSub = finish === 'Submission';
    steps.push({
      phaseLabel: isSub ? '6 · Kuncian Menyerah!' : '6 · Hitungan 1-2-3!',
      text: isSub
        ? `${loser.name} tak kuasa menahan sakit dan MENYERAH (TAP OUT)! Wasit menghentikan laga! ${winner.name} menang (${rating.toFixed(1)}★)!`
        : `${winner.name} mengunci bahu ${loser.name}! Wasit menghitung: 1... 2... 3!! ${winner.name} meraih kemenangan gemilang (${rating.toFixed(1)}★)!`,
      animA: isAWinner ? 'victory' : 'downed',
      animB: isAWinner ? 'downed' : 'victory',
      refState: isSub ? 'signal' : 'count3',
      effectText: isSub ? 'TAP!' : '3!!',
    });
  }

  return steps;
}

const STAT_LABELS: Record<keyof WrestlerAttributes, string> = {
  brawl: 'Brawl',
  technical: 'Teknik',
  aerial: 'Aerial',
  stamina: 'Stamina',
  mic: 'Mic',
  psychology: 'Psikologi',
  starPower: 'Star Power',
};

function processWeekRollover(next: GameState, newInbox: InboxMessage[], rng: () => number) {
  next.week += 1;
  if (next.week > 48) {
    const woty = [...next.roster].sort((a, b) => b.wins * 3 + b.popularity - (a.wins * 3 + a.popularity))[0];
    const foty = [...next.storylines].sort((a, b) => b.heat - a.heat)[0];
    next.seasonAwards.unshift({
      season: next.season,
      wrestlerOfYearName: woty?.name ?? 'Belum Ada',
      matchOfYearSummary: next.bestMatchThisSeason?.summary ?? `${next.promotionShort} Musim ${next.season}`,
      matchOfYearRating: next.bestMatchThisSeason?.rating ?? 3.5,
      feudOfYearTitle: foty?.title ?? 'Rivalitas Pembuka',
    });
    next.bestMatchThisSeason = null;
    next.week = 1;
    next.season += 1;
  }

  // Weekly injury recovery, contract tick, promise deadlines
  for (const w of next.roster) {
    if (w.injuredWeeks > 0) {
      w.injuredWeeks = Math.max(0, w.injuredWeeks - 1);
      w.condition = Math.min(100, w.condition + 10 + next.facilities.medicalBayLevel * 2);
    }

    w.contract.weeksRemaining = Math.max(0, w.contract.weeksRemaining - 1);
    if (w.contract.weeksRemaining === 4) {
      newInbox.push({
        id: `msg-exp-${next.week}-${w.id}`,
        week: next.week,
        sender: 'Departemen Kontrak',
        senderWrestlerId: w.id,
        category: 'Kontrak',
        title: `Kontrak ${w.name} Segera Habis!`,
        body: `Kontrak ${w.name} tinggal 4 minggu lagi. Segera negosiasi perpanjangan sebelum promotor saingan membajaknya.`,
        read: false,
        actionTab: 'roster',
        actionWrestlerId: w.id,
      });
    } else if (w.contract.weeksRemaining === 0) {
      w.contract.weeksRemaining = 2;
      w.morale = Math.max(10, w.morale - 12);
      newInbox.push({
        id: `msg-exp0-${next.week}-${w.id}`,
        week: next.week,
        sender: w.name,
        senderWrestlerId: w.id,
        category: 'Kontrak',
        title: `URGENT: Kontrak ${w.name} Jatuh Tempo`,
        body: `Saya tampil dengan perpanjangan darurat 2 minggu, tapi moral saya turun. Saya butuh kontrak baru sekarang juga!`,
        read: false,
        actionTab: 'roster',
        actionWrestlerId: w.id,
      });
    }

    for (const p of w.promises) {
      if (!p.fulfilled && next.week >= p.deadlineWeek) {
        p.fulfilled = true;
        w.morale = Math.max(10, w.morale - 16);
        newInbox.push({
          id: `msg-prom-${next.week}-${w.id}-${p.id}`,
          week: next.week,
          sender: w.name,
          senderWrestlerId: w.id,
          category: 'Backstage',
          title: `Janji Dilanggar: ${w.name} Kecewa`,
          body: `Bos, batas waktu janji "${p.description}" sudah lewat dan tidak terealisasi. Kepercayaan saya menurun.`,
          read: false,
          actionTab: 'roster',
          actionWrestlerId: w.id,
        });
      }
    }

    // Poaching rumor
    if (w.contract.weeksRemaining <= 4 && w.popularity >= 65 && !next.poachedAlerts[w.id] && rng() < 0.35) {
      const rival = next.rivalPromotions[Math.floor(rng() * next.rivalPromotions.length)];
      if (rival) {
        const rivalBid = Math.round(w.contract.weeklyWage * 1.22);
        next.poachedAlerts[w.id] = rivalBid;
        next.dirtsheet.unshift({
          id: `ds-poach-${next.week}-${w.id}`,
          week: next.week,
          tag: 'Bursa',
          headline: `Rumor Bursa: ${rival.short} Incar ${w.name}!`,
          summary: `${rival.name} dilaporkan siap menawar $${rivalBid}/minggu untuk membajak ${w.name} saat kontraknya habis.`,
        });
      }
    }
  }

  for (const s of next.storylines) {
    if (!s.active) continue;
    s.weeksActive += 1;
    if (s.weeksActive >= 3 && s.phase === 'Setup') s.phase = 'Eskalasi';
    if (s.weeksActive >= 5 && s.phase === 'Eskalasi') s.phase = 'Klimaks';
  }

  // Keep rival promotions simulated weekly
  for (const rival of next.rivalPromotions) {
    const rRating = Number((2.6 + (rival.prestige / 100) * 1.4 + (rng() - 0.5) * 0.6).toFixed(2));
    rival.lastShowRating = Math.min(5.0, Math.max(1.8, rRating));
    rival.fans = Math.max(1000, rival.fans + Math.round((rival.lastShowRating - 2.6) * 450));
    if (rival.lastShowRating >= 3.8 && rng() < 0.35) {
      rival.prestige = Math.min(99, rival.prestige + 1);
    }
  }
}

/**
 * Advances preparation calendar by `days` days without forcing a show.
 * Runs daily training, condition recovery, scouting progress, and advances week only when crossing a 7-day boundary.
 */
export function advancePreparationDays(
  state: GameState,
  days = 1,
  rng: () => number = Math.random
): { nextState: GameState; summaryLines: string[]; weekCrossed: boolean } {
  const next = structuredClone(state) as GameState;
  const newInbox: InboxMessage[] = [];
  const summaryLines: string[] = [];
  let weekCrossed = false;

  const baseDate = INITIAL_GAME_DATE;

  for (let d = 0; d < days; d++) {
    const prevDate = next.currentDate || INITIAL_GAME_DATE;
    const nextDate = addDays(prevDate, 1);
    next.currentDate = nextDate;

    // 1. Daily Wrestler Training & Recovery
    const facilityMult = 1 + (next.facilities.trainingCenterLevel - 1) * 0.22;
    const medBonus = next.facilities.medicalBayLevel;

    for (const w of next.roster) {
      if (w.injuredWeeks > 0) {
        w.condition = Math.min(100, w.condition + 4 + medBonus);
        continue;
      }

      if (w.trainingFocus === 'rest') {
        w.condition = Math.min(100, w.condition + 7 + medBonus);
        continue;
      }

      const ovr = calculateOverall(w.attributes);
      const roomToGrow = Math.max(0, w.potential - ovr);
      const intensityMult = w.trainingIntensity === 'intense' ? 1.55 : w.trainingIntensity === 'normal' ? 1.0 : 0.6;
      const condImpact = w.trainingIntensity === 'intense' ? -2 : w.trainingIntensity === 'normal' ? -1 : 2;
      w.condition = Math.min(100, Math.max(25, w.condition + condImpact));

      if (roomToGrow > 0) {
        const threshold = Math.min(0.42, 0.11 * intensityMult * facilityMult);
        if (rng() < threshold) {
          const statMap: Record<string, (keyof WrestlerAttributes)[]> = {
            balanced: ['brawl', 'technical', 'aerial', 'psychology'],
            brawl: ['brawl', 'stamina'],
            technical: ['technical', 'psychology'],
            aerial: ['aerial', 'stamina'],
            mic: ['mic', 'starPower'],
            conditioning: ['stamina'],
          };
          const keys = statMap[w.trainingFocus] || ['brawl'];
          const chosenKey = keys[Math.floor(rng() * keys.length)];
          if (w.attributes[chosenKey] < 99) {
            w.attributes[chosenKey] = Math.min(99, w.attributes[chosenKey] + 1);
            summaryLines.push(`${w.name} (+1 ${STAT_LABELS[chosenKey]})`);
          }
        }
      }
    }

    // 2. Daily Scouting Progress
    if (next.activeScoutRegion) {
      const dailyScout = 6 + (next.facilities.scoutingNetworkLevel - 1) * 3;
      for (const p of next.prospects) {
        if (p.region === next.activeScoutRegion && p.scoutProgress < 100) {
          const prevProg = p.scoutProgress;
          p.scoutProgress = Math.min(100, p.scoutProgress + dailyScout);
          if (prevProg < 100 && p.scoutProgress >= 100) {
            newInbox.push({
              id: `msg-scout-${next.currentDate}-${p.id}`,
              week: next.week,
              sender: 'Kepala Pemandu Bakat',
              category: 'Scouting',
              title: `Laporan Lengkap: ${p.name}`,
              body: `Riset ${p.name} (${p.region}) mencapai 100%! Semua atribut dan tuntutan kontraknya kini terlihat jelas.`,
              read: false,
              actionTab: 'scouting',
            });
            summaryLines.push(`Scout selesai: ${p.name} 100%`);
          }
        }
      }
      if (next.prospects.length < 14 && rng() < 0.08) {
        const existingIds = new Set(next.prospects.map((p) => p.id));
        const fresh = generateRandomProspect(next.activeScoutRegion, existingIds);
        next.prospects.push(fresh);
        newInbox.push({
          id: `msg-new-scout-${next.currentDate}-${fresh.id}`,
          week: next.week,
          sender: 'Pemandu Bakat Regional',
          category: 'Scouting',
          title: `Bakat Baru Ditemukan di ${next.activeScoutRegion}!`,
          body: `Kami menemukan pegulat potensial bernama ${fresh.name} (${fresh.style}). Cek daftar Scouting.`,
          read: false,
          actionTab: 'scouting',
        });
      }
    }

    // 3. Check 7-day calendar week boundary
    const prevWeekIdx = Math.floor(Math.max(0, diffDays(baseDate, prevDate)) / 7);
    const nextWeekIdx = Math.floor(Math.max(0, diffDays(baseDate, nextDate)) / 7);
    if (nextWeekIdx > prevWeekIdx) {
      weekCrossed = true;
      processWeekRollover(next, newInbox, rng);
    }
  }

  next.trainingLogToday = summaryLines.slice(0, 8);
  next.inbox = [...newInbox, ...next.inbox].slice(0, 30);
  next.dirtsheet = next.dirtsheet.slice(0, 20);
  next.lastSavedAt = new Date().toISOString();

  return { nextState: next, summaryLines, weekCrossed };
}

export function runShowAndAdvanceWeek(
  state: GameState,
  rng: () => number = Math.random,
  overrides?: Record<string, MatchOutcomeOverride>,
  targetEventId?: string
): { nextState: GameState; report: ShowReport } {
  let working = structuredClone(state) as GameState;

  const upcomingTarget: ScheduledEvent | undefined = targetEventId
    ? working.schedule.find((e) => e.id === targetEventId && !e.completed)
    : working.schedule.find((e) => !e.completed && e.date === working.currentDate) ??
      getNextScheduledEvent(working.schedule, working.currentDate);

  // If the show is on a future date, simulate preparation days up to the scheduled event date!
  if (upcomingTarget) {
    const gap = diffDays(working.currentDate, upcomingTarget.date);
    if (gap > 0) {
      working = advancePreparationDays(working, gap, rng).nextState;
    }
  }

  const next = working;
  const eventType: ScheduledEventType =
    upcomingTarget?.type ?? (isPPVWeek(next.week) ? 'PPV' : 'Weekly Show');
  const ppv = eventType === 'PPV';
  const isHouseShow = eventType === 'House Show';
  const showName = upcomingTarget?.name ?? getShowTitle(next.week, next.promotionShort);
  const newInbox: InboxMessage[] = [];

  const results: SimulatedSlotResult[] = [];
  const usedWrestlerIds = new Set<string>();

  for (const slot of next.bookingCard) {
    const participants = slot.participantIds
      .map((id) => next.roster.find((w) => w.id === id))
      .filter((w): w is Wrestler => Boolean(w));

    if (participants.length < 2) continue;

    const isTag = slot.matchType === 'Tag Team 2v2' && participants.length >= 4;
    const sideA = isTag ? participants.slice(0, 2) : [participants[0]];
    const sideB = isTag ? participants.slice(2, 4) : [participants[1]];

    sideA.concat(sideB).forEach((w) => usedWrestlerIds.add(w.id));

    const slotOverride = overrides?.[slot.id];

    const predicted = predictSlotRating(
      slot,
      next.roster,
      next.storylines,
      next.facilities.productionLevel,
      next.tagChemistry,
      next.factions
    );
    const variance = (rng() - 0.45) * 0.5;
    const rating = slotOverride?.rating !== undefined
      ? Math.min(5.0, Math.max(1.0, Number(slotOverride.rating.toFixed(2))))
      : Math.min(5.0, Math.max(1.0, Number((predicted + variance).toFixed(2))));

    // Finish adjustment for Creative Control if booked to lose (unless player played it manually)
    let actualWinner = slotOverride ? slotOverride.winnerSide : slot.winnerSide;
    const actualFinish = slotOverride?.finish ?? slot.finish;
    const losingSide = actualWinner === 'A' ? sideB : actualWinner === 'B' ? sideA : [];
    if (!slotOverride) {
      for (const loser of losingSide) {
        if (loser.contract.clauses.includes('Creative Control') && loser.morale < 65 && rng() < 0.45) {
          newInbox.push({
            id: `msg-cc-${state.week}-${loser.id}`,
            week: state.week,
            sender: loser.name,
            senderWrestlerId: loser.id,
            category: 'Backstage',
            title: `${loser.name} Memakai Hak Creative Control!`,
            body: `${loser.name} menolak kalah bersih malam ini dan memaksa hasil berakhir tanpa pemenang/curang demi menjaga reputasinya.`,
            read: false,
            actionTab: 'roster',
            actionWrestlerId: loser.id,
          });
          actualWinner = 'Draw';
        }
      }
    }

    // Apply Match Outcomes to Wrestlers
    const isPromo = slot.matchType === 'Promo / Segmen Cerita';
    const fatigueCost = isPromo ? 2 : slot.intensity === 'All-Out' ? 14 : slot.intensity === 'Normal' ? 9 : 5;
    let injuryOccurredId: string | undefined;

    for (const w of sideA.concat(sideB)) {
      w.condition = Math.max(15, w.condition - fatigueCost);
      w.lastMatchRating = rating;

      // Popularity & Momentum shifts
      const popGain = rating >= 3.8 ? 2 : rating >= 3.0 ? 1 : -1;
      w.popularity = Math.min(99, Math.max(20, w.popularity + popGain));

      if (!isPromo) {
        const inA = sideA.some((s) => s.id === w.id);
        const won = (actualWinner === 'A' && inA) || (actualWinner === 'B' && !inA);
        const lost = (actualWinner === 'A' && !inA) || (actualWinner === 'B' && inA);

        if (won) {
          w.wins += 1;
          w.momentum = Math.min(99, w.momentum + 5);
          w.morale = Math.min(99, w.morale + 3);
        } else if (lost) {
          w.losses += 1;
          w.momentum = Math.max(15, w.momentum - 3);
          const egoPenalty = w.traits.includes('Egois') ? 5 : 2;
          w.morale = Math.max(15, w.morale - egoPenalty);
        } else {
          w.draws += 1;
        }

        // Injury roll on All-Out / Hardcore
        const injuryChance =
          (slot.intensity === 'All-Out' ? 0.06 : 0.015) +
          (slot.matchType === 'No DQ / Hardcore' || slot.matchType === 'Steel Cage' ? 0.03 : 0) +
          (w.traits.includes('Rentan Cedera') ? 0.04 : 0) -
          (next.facilities.medicalBayLevel - 1) * 0.015;

        if (!injuryOccurredId && w.condition < 70 && rng() < Math.max(0.01, injuryChance)) {
          w.injuredWeeks = 2 + Math.floor(rng() * 3);
          injuryOccurredId = w.id;
          newInbox.push({
            id: `msg-inj-${state.week}-${w.id}`,
            week: state.week,
            sender: 'Tim Medis Arena',
            senderWrestlerId: w.id,
            category: 'Backstage',
            title: `Cedera: ${w.name}`,
            body: `${w.name} mengalami cedera otot saat laga ${slot.matchType} dan diperkirakan absen ${w.injuredWeeks} minggu.`,
            read: false,
            actionTab: 'roster',
            actionWrestlerId: w.id,
          });
        }
      }

      // Check active promises
      for (const p of w.promises) {
        if (!p.fulfilled) {
          if (p.type === 'main_event' && slot.isMainEvent) {
            p.fulfilled = true;
            w.morale = Math.min(99, w.morale + 10);
          }
          if (p.type === 'title_shot' && slot.titleOnTheLine) {
            p.fulfilled = true;
            w.morale = Math.min(99, w.morale + 12);
          }
        }
      }
    }

    // Tag Team Chemistry update
    if (isTag && sideA.length === 2 && sideB.length === 2) {
      const kA = getPairKey(sideA[0].id, sideA[1].id);
      const kB = getPairKey(sideB[0].id, sideB[1].id);
      next.tagChemistry[kA] = Math.min(100, (next.tagChemistry[kA] ?? 15) + 8);
      next.tagChemistry[kB] = Math.min(100, (next.tagChemistry[kB] ?? 15) + 8);
    }

    // Backstage politics: Egois wrestler loses cleanly to much lower popularity opponent
    if (actualWinner !== 'Draw' && !isPromo && slot.finish === 'Clean Pinfall') {
      const winSide = actualWinner === 'A' ? sideA : sideB;
      const loseSide = actualWinner === 'A' ? sideB : sideA;
      const winPop = winSide[0]?.popularity ?? 50;
      for (const l of loseSide) {
        if (l.traits.includes('Egois') && l.popularity - winPop >= 12) {
          l.morale = Math.max(10, l.morale - 6);
          newInbox.push({
            id: `msg-pol-${state.week}-${l.id}`,
            week: state.week,
            sender: l.name,
            senderWrestlerId: l.id,
            category: 'Backstage',
            title: `Politik Ruang Ganti: ${l.name} Merasa Dirugikan`,
            body: `Bos, kenapa saya harus kalah bersih dari ${winSide[0]?.name} yang popularitasnya masih di bawah saya? Tolong jaga reputasi saya!`,
            read: false,
            actionTab: 'roster',
            actionWrestlerId: l.id,
          });
        }
      }
    }

    // Championship Title Change across Multiple Belts
    let titleChanged = false;
    let newChampionId: string | undefined;
    if ((slot.titleOnTheLine || slot.matchType === 'Title Match') && !isPromo && actualWinner !== 'Draw') {
      const defaultTitleId = isTag ? 'title-tag' : 'title-world';
      const titleId = slot.targetTitleId ?? defaultTitleId;
      const title =
        next.championships.find((c) => c.id === titleId) ??
        next.championships.find((c) => c.tier === (isTag ? 'Tag' : 'World'));

      const winnerGroup = actualWinner === 'A' ? sideA : sideB;
      const winnerIds = isTag ? winnerGroup.map((w) => w.id) : [winnerGroup[0].id];

      if (title) {
        const sameHolders =
          title.holderIds.length === winnerIds.length &&
          winnerIds.every((id) => title.holderIds.includes(id));

        if (!sameHolders) {
          // Close old reign
          const lastReign = title.history[0];
          if (lastReign && !lastReign.lostWeek) {
            lastReign.lostWeek = state.week;
            lastReign.defenses = title.defenses;
          }
          title.holderIds = winnerIds;
          title.reignStartWeek = state.week;
          title.defenses = 0;
          title.history.unshift({
            holderIds: winnerIds,
            holderNames: winnerGroup.slice(0, winnerIds.length).map((w) => w.name),
            wonWeek: state.week,
            defenses: 0,
          });

          for (const w of winnerGroup.slice(0, winnerIds.length)) {
            w.titleReigns += 1;
            w.momentum = Math.min(99, w.momentum + 10);
          }
          if (title.tier === 'World') {
            next.championId = winnerIds[0];
          }
          titleChanged = true;
          newChampionId = winnerIds[0];
        } else {
          title.defenses += 1;
          if (title.history[0]) title.history[0].defenses = title.defenses;
        }

        // Sync isChampion flags across all titles
        const allChampIds = new Set(next.championships.flatMap((c) => c.holderIds));
        for (const w of next.roster) {
          w.isChampion = allChampIds.has(w.id);
        }
      }
    }

    // Storyline heat update
    let storylineHeatGain = 0;
    if (slot.storylineId) {
      const story = next.storylines.find((s) => s.id === slot.storylineId && s.active);
      if (story) {
        storylineHeatGain = Math.round(rating * 3 + (slot.isMainEvent ? 4 : 2));
        story.heat = Math.min(100, story.heat + storylineHeatGain);
        story.history.unshift(
          `Minggu ${state.week}: ${sideA.map((x) => x.name).join(' & ')} vs ${sideB
            .map((x) => x.name)
            .join(' & ')} (${rating.toFixed(1)}★)`
        );
        if (story.heat >= 85 && story.phase !== 'Klimaks') {
          story.phase = 'Siap Blow-off';
        }
      }
    }

    const crowdHeat = Math.min(100, Math.round(rating * 18 + (ppv ? 10 : 0)));
    const winnerLead = actualWinner === 'A' ? sideA[0] : actualWinner === 'B' ? sideB[0] : undefined;
    const winnerMove = winnerLead?.customMove ?? (winnerLead ? {
      name: winnerLead.finisher,
      category: winnerLead.style === 'High-Flyer' ? 'Aerial' : winnerLead.style === 'Technician' ? 'Submission' : winnerLead.style === 'Powerhouse' ? 'Grapple' : 'Strike',
      animType: winnerLead.style === 'High-Flyer' ? 'aerial_leap' : winnerLead.style === 'Technician' ? 'submission_hold' : winnerLead.style === 'Powerhouse' ? 'power_slam' : 'strike_combo',
      power: 80,
    } : undefined);

    const narrative =
      slotOverride?.narrative && slotOverride.narrative.length > 0
        ? slotOverride.narrative
        : buildSlotNarrative(slot, sideA, sideB, actualWinner, actualFinish, rating);

    results.push({
      slotId: slot.id,
      matchType: slot.matchType,
      isMainEvent: slot.isMainEvent,
      sideANames: sideA.map((w) => w.name),
      sideBNames: sideB.map((w) => w.name),
      sideAIds: sideA.map((w) => w.id),
      sideBIds: sideB.map((w) => w.id),
      winnerSide: actualWinner,
      finish: actualFinish,
      rating,
      crowdHeat,
      storylineHeatGain,
      titleChanged,
      newChampionId,
      winnerMove,
      injuryOccurredId,
      highlights: narrative.map((s) => s.text),
      narrative,
      summary: `${sideA.map((w) => w.name).join(' & ')} vs ${sideB
        .map((w) => w.name)
        .join(' & ')} — Rating ${rating.toFixed(1)}★`,
    });
  }

  // Overall show rating
  const overallRating =
    results.length > 0
      ? Number(
          (
            results.reduce((acc, r) => acc + r.rating * (r.isMainEvent ? 1.5 : 1), 0) /
            results.reduce((acc, r) => acc + (r.isMainEvent ? 1.5 : 1), 0)
          ).toFixed(2)
        )
      : 1.5;

  // Economics calculation scaled fairly from Backyard Zero -> TV Network + House Show / Weekly / PPV
  const isBackyard = next.venueTier === 'backyard';
  const ticketModeAttMult = next.ticketPriceMode === 'Murah' ? 1.22 : next.ticketPriceMode === 'Premium' ? 0.84 : 1.0;
  const ticketModePriceMult = next.ticketPriceMode === 'Murah' ? 0.75 : next.ticketPriceMode === 'Premium' ? 1.35 : 1.0;

  const attendance = Math.round(
    Math.max(
      40,
      next.fans *
        (ppv ? 0.44 : isHouseShow ? 0.24 : isBackyard ? 0.35 : 0.16) *
        (0.75 + overallRating / 8) *
        ticketModeAttMult
    )
  );
  const ticketPrice = Math.round((isBackyard ? (ppv ? 18 : 12) : ppv ? 38 : isHouseShow ? 16 : 20) * ticketModePriceMult);
  const ticketRevenue = attendance * ticketPrice;
  const tvViewers =
    !isHouseShow && next.tvDealPerWeek > 0
      ? Math.round(next.fans * (ppv ? 3.5 : 2.1) * (0.8 + overallRating / 6))
      : 0;
  const tvRevenue =
    !isHouseShow && next.tvDealPerWeek > 0
      ? Math.round(next.tvDealPerWeek * (ppv ? 1.8 : 1.0) + (overallRating >= 3.5 ? 2000 : 0))
      : 0;

  let merchRevenue = 0;
  for (const w of next.roster) {
    if (usedWrestlerIds.has(w.id)) {
      const sale = Math.round(w.popularity * (isBackyard ? 12 : isHouseShow ? 22 : 28) * (w.isChampion ? 1.25 : 1));
      merchRevenue += sale;
      next.merchSalesByWrestler[w.id] = (next.merchSalesByWrestler[w.id] ?? 0) + sale;
    }
  }

  const activeSponsor = SPONSOR_CATALOG.find((s) => s.id === next.activeSponsorId);
  const sponsorRevenue =
    !isHouseShow && activeSponsor
      ? activeSponsor.weeklyPay + (overallRating >= activeSponsor.bonusRatingTarget ? activeSponsor.bonusPay : 0)
      : 0;

  const fullWages = next.roster.reduce((acc, w) => acc + w.contract.weeklyWage, 0);
  const wagesPaid = isHouseShow ? Math.round(fullWages * 0.25) : fullWages;
  const upkeepPerLevel = isBackyard ? 180 : 650;
  const facilityUpkeep = isHouseShow
    ? 0
    : (next.facilities.trainingCenterLevel +
        next.facilities.medicalBayLevel +
        next.facilities.productionLevel +
        next.facilities.scoutingNetworkLevel) *
      upkeepPerLevel;
  const netProfit = ticketRevenue + tvRevenue + merchRevenue + sponsorRevenue - wagesPaid - facilityUpkeep;

  next.cash += netProfit;
  const cheapTicketFanBonus = next.ticketPriceMode === 'Murah' ? 1.15 : next.ticketPriceMode === 'Premium' ? 0.9 : 1.0;
  const fanGainMult = isBackyard ? 180 : ppv ? 950 : isHouseShow ? 240 : 420;
  const fanChange = Math.round((overallRating - (isHouseShow ? 1.8 : 2.1)) * fanGainMult * cheapTicketFanBonus);
  next.fans = Math.max(100, next.fans + fanChange);

  const prevPrestige = next.prestige;
  const prestigeChange = isHouseShow
    ? overallRating >= 3.3
      ? 1
      : 0
    : overallRating >= 3.2
      ? 3
      : overallRating >= 2.5
        ? 2
        : overallRating < 1.9
          ? -1
          : 1;
  next.prestige = Math.min(100, Math.max(1, next.prestige + prestigeChange));

  // Check if a new TV Deal tier just unlocked
  for (const deal of TV_DEAL_CATALOG) {
    if (
      deal.weeklyPay > next.tvDealPerWeek &&
      prevPrestige < deal.minPrestige &&
      next.prestige >= deal.minPrestige
    ) {
      newInbox.push({
        id: `msg-tv-unlock-${state.week}-${deal.id}`,
        week: state.week,
        sender: 'Agen Hak Siar',
        category: 'Keuangan',
        title: `Tawaran Baru Terbuka: ${deal.name}!`,
        body: `Prestige ${next.promotionShort} menembus ${next.prestige}! Kunjungi menu Keuangan untuk menandatangani kontrak ${deal.name} (${deal.weeklyPay.toLocaleString('en-US')}/minggu).`,
        read: false,
        actionTab: 'finances',
      });
    }
  }

  // Post-Show recovery & morale adjustment for unused stars (non-house shows)
  for (const w of next.roster) {
    if (!usedWrestlerIds.has(w.id)) {
      w.condition = Math.min(100, w.condition + 6 + next.facilities.medicalBayLevel);
      if (!isHouseShow && w.contract.role === 'Main Eventer' && !w.contract.clauses.includes('Light Schedule')) {
        w.morale = Math.max(10, w.morale - 3);
      }
    } else if (isHouseShow) {
      w.momentum = Math.min(99, w.momentum + 2);
    }
  }

  const newDirtsheet: DirtsheetItem[] = [];

  // Track Best Match of Season & Dirtsheet Highlights
  const topMatch = [...results].sort((a, b) => b.rating - a.rating)[0];
  if (topMatch) {
    if (!next.bestMatchThisSeason || topMatch.rating > next.bestMatchThisSeason.rating) {
      next.bestMatchThisSeason = {
        summary: topMatch.summary,
        rating: topMatch.rating,
        week: next.week,
      };
    }
    newDirtsheet.unshift({
      id: `ds-show-${next.week}-${Date.now()}`,
      week: next.week,
      tag: 'Rating',
      headline: `${showName} Cetak ${overallRating.toFixed(2)}★ (Laga Terbaik ${topMatch.rating.toFixed(1)}★)`,
      summary: `Laga ${topMatch.sideANames.join(' & ')} vs ${topMatch.sideBNames.join(' & ')} jadi sorotan utama.`,
    });
  }

  // Post-Match / Post-Show Press Conference trigger (Weekly Shows & PPVs)
  if (results.length > 0 && !isHouseShow) {
    const mainOrTop = results.find((r) => r.isMainEvent) ?? results[results.length - 1];
    const leadStory = next.storylines.find((s) => s.active);
    const winnerLabel =
      mainOrTop.winnerSide === 'A'
        ? mainOrTop.sideANames.join(' & ')
        : mainOrTop.winnerSide === 'B'
          ? mainOrTop.sideBNames.join(' & ')
          : 'Kedua kubu';

    const matchQuestionText = mainOrTop.titleChanged
      ? `Selamat atas ${showName}! ${winnerLabel} baru saja merebut Sabuk Juara (${mainOrTop.rating.toFixed(1)}★). Bagaimana rencana Anda untuk sang juara baru?`
      : mainOrTop.winnerSide === 'Draw'
        ? `Laga utama ${mainOrTop.sideANames.join(' & ')} vs ${mainOrTop.sideBNames.join(' & ')} berakhir imbang (${mainOrTop.finish}). Apakah akan ada tanding ulang?`
        : `Usai kemenangan ${winnerLabel} di laga ${mainOrTop.sideANames.join(' & ')} vs ${mainOrTop.sideBNames.join(' & ')} (${mainOrTop.rating.toFixed(1)}★), apa langkah ${next.promotionShort} berikutnya?`;

    const press: PressQuestion[] = [
      {
        id: `pq-match-${state.week}`,
        reporter: 'Rizal — Warta Kanvas',
        question: matchQuestionText,
        options: [
          {
            label: '"Ini baru permulaan! Kami siap menantang standar lebih tinggi pekan depan!"',
            prestigeDelta: 2,
            moraleDelta: 1,
            fanDelta: ppv ? 350 : 180,
            heatBoost: 6,
            replyQuote: 'Komentar percaya diri Anda memanaskan antusiasme fans dan media!',
          },
          {
            label: '"Salute untuk penampilan luar biasa para pegulat di atas kanvas malam ini."',
            prestigeDelta: 1,
            moraleDelta: 5,
            fanDelta: ppv ? 180 : 90,
            heatBoost: 2,
            replyQuote: 'Moral seluruh pegulat di ruang ganti ikut meningkat mendengar pujian Anda.',
          },
        ],
      },
    ];

    if (leadStory || ppv) {
      press.push({
        id: `pq-story-${state.week}`,
        reporter: 'Sinta — Gulat Weekly',
        question: leadStory
          ? `Bagaimana kelanjutan rivalitas panas "${leadStory.title}" setelah hasil malam ini?`
          : `Dengan rating keseluruhan ${overallRating.toFixed(1)}★ di ${showName}, apa pesan Anda bagi promosi rival?`,
        options: [
          {
            label: leadStory
              ? '"Belum selesai! Pekan depan tensinya akan jauh lebih brutal."'
              : '"Kami akan terus naik peringkat dan melampaui promosi mana pun!"',
            prestigeDelta: ppv ? 2 : 1,
            moraleDelta: 2,
            fanDelta: ppv ? 240 : 120,
            heatBoost: leadStory ? 10 : 0,
            replyQuote: leadStory
              ? `Heat alur cerita "${leadStory.title}" melonjak +10!`
              : 'Pernyataan tajam Anda langsung menjadi headline media gulat!',
          },
          {
            label: '"Biarkan persaingan berlanjut secara sportif demi menghibur penonton."',
            prestigeDelta: 1,
            moraleDelta: 4,
            fanDelta: 100,
            heatBoost: 4,
            replyQuote: 'Pendekatan profesional yang diapresiasi jurnalis dan pegulat.',
          },
        ],
      });
    }
    next.pendingPress = press;
  }

  next.dirtsheet = [...newDirtsheet, ...next.dirtsheet].slice(0, 20);

  const report: ShowReport = {
    id: `show-${next.week}-${next.currentDate}`,
    week: next.week,
    date: next.currentDate,
    eventType,
    showName,
    isPPV: ppv,
    overallRating,
    attendance,
    tvViewers,
    ticketRevenue,
    tvRevenue,
    merchRevenue,
    wagesPaid,
    netProfit,
    fanChange,
    prestigeChange,
    results,
  };

  if (upcomingTarget) {
    upcomingTarget.completed = true;
    upcomingTarget.reportId = report.id;
  }

  // Auto-keep at least 1 future Weekly Show on calendar if schedule runs dry
  const remainingFuture = next.schedule.filter((e) => !e.completed && diffDays(next.currentDate, e.date) > 0);
  if (remainingFuture.length === 0) {
    const nextWeekDate = addDays(next.currentDate, 7);
    const nextShowNum = next.schedule.filter((e) => e.type === 'Weekly Show').length + 1;
    next.schedule.push({
      id: `ev-auto-${Date.now()}`,
      date: nextWeekDate,
      type: 'Weekly Show',
      name: getDefaultEventName('Weekly Show', next.promotionShort, nextShowNum),
      completed: false,
    });
  }

  newInbox.unshift({
    id: `msg-show-${next.week}-${Date.now()}`,
    week: next.week,
    sender: 'Laporan Acara',
    category: 'Show',
    title: `${showName} (${eventType}) Selesai — ${overallRating.toFixed(1)}★`,
    body: `Penonton: ${attendance.toLocaleString('id-ID')} | Laba Bersih: ${netProfit >= 0 ? '+' : '-'}$${Math.abs(netProfit).toLocaleString('en-US')} | Fans: ${fanChange >= 0 ? '+' : ''}${fanChange}.`,
    read: false,
    actionTab: 'finances',
  });

  next.showHistory = [report, ...next.showHistory].slice(0, 20);
  next.inbox = [...newInbox, ...next.inbox].slice(0, 30);

  // Advance by 1 day (morning after the show), preserving remaining prep days in the week!
  const afterShow = advancePreparationDays(next, 1, rng).nextState;

  // Clean injured wrestlers from default booking card next show
  const injuredSet = new Set(afterShow.roster.filter((w) => w.injuredWeeks > 0).map((w) => w.id));
  afterShow.bookingCard = afterShow.bookingCard.map((slot) => ({
    ...slot,
    participantIds: slot.participantIds.filter((id) => !injuredSet.has(id)),
    titleOnTheLine: false,
  }));

  afterShow.lastSavedAt = new Date().toISOString();
  return { nextState: afterShow, report };
}
