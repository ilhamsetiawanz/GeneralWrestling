import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  Play,
  Star,
  Award,
  Flame,
  ArrowUp,
  ArrowDown,
  Gamepad2,
  Zap,
  CalendarDays,
  CalendarPlus,
  FastForward,
} from 'lucide-react';
import {
  BookedSlot,
  GameState,
  MatchFinish,
  MatchIntensity,
  MatchType,
  ScheduledEvent,
  ScheduledEventType,
} from '../types/game';
import { predictSlotRating } from '../engine/simulationEngine';
import {
  addDays,
  diffDays,
  formatIndoDate,
  getDefaultEventName,
  getNextScheduledEvent,
  getUpcomingEvents,
} from '../engine/calendarUtils';
import { PixelSpriteCanvas } from '../components/PixelSpriteCanvas';

interface BookingViewProps {
  state: GameState;
  onUpdateCard: (card: BookedSlot[]) => void;
  onRunShow: (eventId?: string) => void;
  onAddEvent: (ev: ScheduledEvent) => void;
  onUpdateEventDate: (eventId: string, newDate: string, newType?: ScheduledEventType, newName?: string) => void;
  onDeleteEvent: (eventId: string) => void;
  onAdvancePrepDay: () => void;
}

const MATCH_TYPES: MatchType[] = [
  'Singles 1v1',
  'Tag Team 2v2',
  'No DQ / Hardcore',
  'Steel Cage',
  'Ladder Match',
  'Title Match',
  'Promo / Segmen Cerita',
];

const FINISHES: MatchFinish[] = [
  'Clean Pinfall',
  'Submission',
  'Interference / Curang',
  'DQ / Chaos',
  'Time Limit Draw',
  'Promo Confrontation',
];

const INTENSITIES: MatchIntensity[] = ['Safe', 'Normal', 'All-Out'];

const EVENT_TYPES: { id: ScheduledEventType; label: string; desc: string }[] = [
  { id: 'Weekly Show', label: 'Weekly Show (TV/Utama)', desc: 'Acara rutin mingguan, pemasukan TV & penentu rating promosi.' },
  { id: 'House Show', label: 'House Show (Tur Lokal)', desc: 'Tanpa TV, biaya ringan, bagus untuk chemistry, momentum & kas tiket.' },
  { id: 'PPV', label: 'PPV (Premium Event)', desc: 'Acara puncak berbayar: penonton membludak & lonjakan fans besar!' },
];

function getPositionBadge(idx: number, total: number, isMainEvent: boolean): string {
  if (isMainEvent) return '★ MAIN EVENT';
  if (idx === 0) return 'Pembuka (Opener)';
  if (idx === total - 1) return 'Penutup Card';
  if (idx === total - 2 && total >= 3) return 'Co-Main';
  return 'Midcard';
}

export const BookingView: React.FC<BookingViewProps> = ({
  state,
  onUpdateCard,
  onRunShow,
  onAddEvent,
  onUpdateEventDate,
  onDeleteEvent,
  onAdvancePrepDay,
}) => {
  const healthyRoster = state.roster.filter((w) => w.injuredWeeks === 0);
  const upcomingEvents = getUpcomingEvents(state.schedule, state.currentDate);
  const nextEvent = getNextScheduledEvent(state.schedule, state.currentDate);
  const daysToNext = nextEvent ? diffDays(state.currentDate, nextEvent.date) : null;
  const ppv = nextEvent?.type === 'PPV';

  // Schedule Creator State
  const [showScheduler, setShowScheduler] = useState(false);
  const [newEvType, setNewEvType] = useState<ScheduledEventType>('House Show');
  const [newEvDate, setNewEvDate] = useState(addDays(state.currentDate, 2));
  const [newEvName, setNewEvName] = useState(
    getDefaultEventName('House Show', state.promotionShort, state.schedule.filter((e) => e.type === 'House Show').length + 1)
  );

  const handleEvTypeChange = (t: ScheduledEventType) => {
    setNewEvType(t);
    const count = state.schedule.filter((e) => e.type === t).length + 1;
    setNewEvName(getDefaultEventName(t, state.promotionShort, count));
  };

  const handleCreateEventSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEvDate) return;
    onAddEvent({
      id: `ev-${Date.now()}`,
      date: newEvDate,
      type: newEvType,
      name: newEvName.trim() || getDefaultEventName(newEvType, state.promotionShort, 1),
      completed: false,
    });
    setShowScheduler(false);
  };

  const handleAddSlot = () => {
    if (state.bookingCard.length >= 5) return;
    const p1 = healthyRoster[0]?.id ?? '';
    const p2 = healthyRoster[1]?.id ?? '';
    const newSlot: BookedSlot = {
      id: `slot-${Date.now()}`,
      slotIndex: state.bookingCard.length,
      isMainEvent: false,
      matchType: 'Singles 1v1',
      participantIds: [p1, p2].filter(Boolean),
      winnerSide: 'A',
      finish: 'Clean Pinfall',
      intensity: 'Normal',
      titleOnTheLine: false,
      playMode: 'sim',
      playerSide: 'A',
    };
    onUpdateCard([...state.bookingCard, newSlot]);
  };

  const handleRemoveSlot = (id: string) => {
    const remaining = state.bookingCard
      .filter((s) => s.id !== id)
      .map((s, idx) => ({ ...s, slotIndex: idx }));
    onUpdateCard(remaining);
  };

  const moveSlotToIndex = (fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= state.bookingCard.length || fromIdx === toIdx) return;
    const copy = [...state.bookingCard];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    const reindexed = copy.map((s, idx) => ({ ...s, slotIndex: idx }));
    onUpdateCard(reindexed);
  };

  const updateSlot = (id: string, patch: Partial<BookedSlot>) => {
    const next = state.bookingCard.map((slot) => {
      if (slot.id !== id) {
        if (patch.isMainEvent) return { ...slot, isMainEvent: false };
        return slot;
      }
      return { ...slot, ...patch };
    });
    onUpdateCard(next);
  };

  const setParticipant = (slot: BookedSlot, idx: number, wrestlerId: string) => {
    const count = slot.matchType === 'Tag Team 2v2' ? 4 : 2;
    const copy = [...slot.participantIds];
    while (copy.length < count) copy.push(healthyRoster[0]?.id ?? '');
    copy[idx] = wrestlerId;
    const sliced = copy.slice(0, count);
    const hasChamp = sliced.some((id) => id === state.championId);
    updateSlot(slot.id, {
      participantIds: sliced,
      titleOnTheLine: hasChamp ? slot.titleOnTheLine : false,
    });
  };

  const overallEst =
    state.bookingCard.length > 0
      ? (
          state.bookingCard.reduce(
            (acc, s) =>
              acc +
              predictSlotRating(
                s,
                state.roster,
                state.storylines,
                state.facilities.productionLevel,
                state.tagChemistry,
                state.factions
              ),
            0
          ) / state.bookingCard.length
        ).toFixed(2)
      : '0.00';

  const canRunShow = state.bookingCard.some((s) => s.participantIds.length >= 2);

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
            {formatIndoDate(state.currentDate)} ·{' '}
            {nextEvent
              ? `${nextEvent.type.toUpperCase()} (${daysToNext === 0 ? 'HARI INI' : `${daysToNext} hari lagi`})`
              : 'TANPA JADWAL'}
          </span>
          <h2 className="font-pixel text-xs sm:text-sm text-white mt-0.5">
            {nextEvent?.name ?? `${state.promotionShort} Show #${state.week}`}
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Estimasi Kualitas Card: <strong className="text-amber-300 font-mono-num">{overallEst}★</strong> ·{' '}
            {ppv ? 'Event Akbar PPV!' : nextEvent?.type === 'House Show' ? 'Tur Lokal House Show' : 'Show Reguler'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onAdvancePrepDay}
            className="inline-flex items-center gap-1 px-3 py-2.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 text-xs font-bold text-sky-200 border border-sky-500/40 min-h-[44px]"
          >
            <FastForward className="w-3.5 h-3.5" /> +1 Hari Persiapan
          </button>
          <button
            type="button"
            disabled={state.bookingCard.length >= 5}
            onClick={handleAddSlot}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-bold text-slate-200 border border-slate-700 min-h-[44px]"
          >
            <Plus className="w-4 h-4" /> Tambah Segmen
          </button>
          <button
            type="button"
            disabled={!canRunShow}
            onClick={() => onRunShow(nextEvent?.id)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-xs font-extrabold text-slate-950 min-h-[44px]"
          >
            <Play className="w-4 h-4 fill-slate-950" />{' '}
            {daysToNext && daysToNext > 0 ? 'Lompat & Mulai Show' : 'Jalankan Show'}
          </button>
        </div>
      </div>

      {/* Kalender & Penjadwalan Acara (Weekly Show / House Show / PPV) */}
      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-sky-400" /> Kalender Jadwal Gulat (Weekly, House Show & PPV)
            </h3>
            <p className="text-[11px] text-slate-400">
              Atur tanggal acara gulat Anda sendiri atau tambahkan jadwal House Show & PPV baru.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowScheduler((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs min-h-[38px]"
          >
            <CalendarPlus className="w-4 h-4" /> {showScheduler ? 'Tutup Form' : 'Jadwalkan Acara Baru'}
          </button>
        </div>

        {showScheduler && (
          <form
            onSubmit={handleCreateEventSubmit}
            className="p-3 rounded-xl bg-slate-950 border border-amber-500/40 space-y-2.5"
          >
            <div className="grid sm:grid-cols-3 gap-2">
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Jenis Pertunjukan</label>
                <select
                  value={newEvType}
                  onChange={(e) => handleEvTypeChange(e.target.value as ScheduledEventType)}
                  className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-800 text-white min-h-[38px]"
                >
                  {EVENT_TYPES.map((t) => (
                    <option key={t.id} value={t.id}>{t.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Tanggal Acara</label>
                <input
                  type="date"
                  required
                  min={state.currentDate}
                  value={newEvDate}
                  onChange={(e) => setNewEvDate(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-800 text-white min-h-[38px]"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Nama Acara</label>
                <input
                  type="text"
                  value={newEvName}
                  onChange={(e) => setNewEvName(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-800 text-white min-h-[38px]"
                />
              </div>
            </div>
            <p className="text-[11px] text-slate-400">
              {EVENT_TYPES.find((t) => t.id === newEvType)?.desc}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs min-h-[38px]"
              >
                Simpan ke Kalender
              </button>
            </div>
          </form>
        )}

        <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
          {upcomingEvents.length === 0 ? (
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-slate-400 text-center">
              Belum ada jadwal acara mendatang. Klik "Jadwalkan Acara Baru" untuk menentukan tanggal show!
            </div>
          ) : (
            upcomingEvents.map((ev) => {
              const days = diffDays(state.currentDate, ev.date);
              const badgeColor =
                ev.type === 'PPV'
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                  : ev.type === 'House Show'
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : 'bg-sky-500/20 text-sky-300 border-sky-500/40';
              return (
                <div
                  key={ev.id}
                  className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold border ${badgeColor}`}>
                        {ev.type}
                      </span>
                      <span className="font-mono-num text-[11px] font-bold text-slate-200">
                        {formatIndoDate(ev.date)}
                      </span>
                      <span className="text-[10px] text-amber-300 font-semibold">
                        ({days === 0 ? 'HARI INI' : `${days} hari lagi`})
                      </span>
                    </div>
                    <div className="font-bold text-white truncate">{ev.name}</div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <input
                      type="date"
                      min={state.currentDate}
                      value={ev.date}
                      onChange={(e) => e.target.value && onUpdateEventDate(ev.id, e.target.value)}
                      className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-slate-200 min-h-[34px]"
                      aria-label={`Ubah tanggal ${ev.name}`}
                    />
                    <button
                      type="button"
                      disabled={!canRunShow}
                      onClick={() => onRunShow(ev.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 font-bold text-[11px] min-h-[34px]"
                    >
                      Mulai
                    </button>
                    {upcomingEvents.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteEvent(ev.id)}
                        className="p-1.5 rounded-lg bg-slate-900 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 border border-slate-800"
                        aria-label={`Hapus ${ev.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Slots */}
      <div className="space-y-3">
        {state.bookingCard.map((slot, idx) => {
          const needed = slot.matchType === 'Tag Team 2v2' ? 4 : 2;
          const est = predictSlotRating(
            slot,
            state.roster,
            state.storylines,
            state.facilities.productionLevel,
            state.tagChemistry,
            state.factions
          );
          const allChampIds = new Set(state.championships.flatMap((c) => c.holderIds));
          const hasChamp = slot.participantIds.some((id) => allChampIds.has(id));
          const hasVacantTitle = state.championships.some((c) => c.holderIds.length === 0);
          const p0 = state.roster.find((w) => w.id === slot.participantIds[0]);
          const p1 = state.roster.find((w) => w.id === slot.participantIds[needed === 4 ? 2 : 1]);
          const isPromo = slot.matchType === 'Promo / Segmen Cerita';
          const isPlayMode = !isPromo && slot.playMode === 'play';
          const matchingTitles = state.championships.filter((c) =>
            slot.matchType === 'Tag Team 2v2' ? c.tier === 'Tag' : c.tier !== 'Tag'
          );

          return (
            <div
              key={slot.id}
              className={`p-3.5 sm:p-4 rounded-2xl border space-y-3 ${
                slot.isMainEvent
                  ? 'border-amber-500/60 bg-gradient-to-br from-amber-950/20 via-slate-900 to-slate-950'
                  : 'border-slate-800 bg-slate-900'
              }`}
            >
              {/* Slot Top Row: Position Ordering + Main Event + Rating */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <div className="inline-flex items-center gap-1 bg-slate-950 border border-slate-800 rounded-lg p-0.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveSlotToIndex(idx, idx - 1)}
                      className="p-1.5 rounded-md hover:bg-slate-800 disabled:opacity-30 text-slate-300"
                      title="Naikkan Posisi Segmen"
                      aria-label="Naikkan Posisi Segmen"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <select
                      value={idx}
                      onChange={(e) => moveSlotToIndex(idx, Number(e.target.value))}
                      className="bg-transparent text-xs font-extrabold text-white px-1 py-1 focus:outline-none"
                      aria-label="Pilih Posisi Segmen"
                    >
                      {state.bookingCard.map((_, pos) => (
                        <option key={pos} value={pos} className="bg-slate-900 text-white">
                          Posisi #{pos + 1}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={idx === state.bookingCard.length - 1}
                      onClick={() => moveSlotToIndex(idx, idx + 1)}
                      className="p-1.5 rounded-md hover:bg-slate-800 disabled:opacity-30 text-slate-300"
                      title="Turunkan Posisi Segmen"
                      aria-label="Turunkan Posisi Segmen"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <span className="px-2 py-1 rounded bg-slate-800/80 text-[10px] font-bold text-sky-300">
                    {getPositionBadge(idx, state.bookingCard.length, slot.isMainEvent)}
                  </span>

                  <button
                    type="button"
                    onClick={() => updateSlot(slot.id, { isMainEvent: !slot.isMainEvent })}
                    className={`px-2 py-1 rounded text-[11px] font-bold border ${
                      slot.isMainEvent
                        ? 'bg-amber-400 text-slate-950 border-amber-300'
                        : 'bg-slate-950 text-slate-400 border-slate-700'
                    }`}
                  >
                    {slot.isMainEvent ? '★ MAIN EVENT' : 'Jadikan Main Event'}
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 font-mono-num text-xs font-extrabold text-amber-400">
                    <Star className="w-3.5 h-3.5 fill-amber-400" /> Est {est.toFixed(1)}
                  </span>
                  {state.bookingCard.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveSlot(slot.id)}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300"
                      aria-label="Hapus Segmen"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Matchup Visual Preview */}
              {p0 && p1 && (
                <div className="flex items-center justify-center gap-4 py-2 rounded-xl bg-slate-950/70 border border-slate-800/80">
                  <div className="flex flex-col items-center">
                    <PixelSpriteCanvas dna={p0.sprite} state="idle" isChampion={p0.isChampion} size={56} fps={4} />
                    <span className="text-[10px] font-bold text-sky-300 mt-1">{p0.name}</span>
                  </div>
                  <span className="font-pixel text-xs text-amber-400">VS</span>
                  <div className="flex flex-col items-center">
                    <PixelSpriteCanvas dna={p1.sprite} state="idle" isChampion={p1.isChampion} size={56} flipX fps={4} />
                    <span className="text-[10px] font-bold text-rose-300 mt-1">{p1.name}</span>
                  </div>
                </div>
              )}

              {/* Play vs Sim Toggle Bar */}
              {!isPromo && (
                <div className="p-2.5 rounded-xl bg-slate-950/90 border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateSlot(slot.id, { playMode: 'sim' })}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-bold text-[11px] border min-h-[34px] ${
                        !isPlayMode
                          ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                          : 'bg-slate-900 border-slate-800 text-slate-400'
                      }`}
                    >
                      <Zap className="w-3.5 h-3.5" /> Simulasi Otomatis
                    </button>
                    <button
                      type="button"
                      onClick={() => updateSlot(slot.id, { playMode: 'play', playerSide: slot.playerSide ?? 'A' })}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-bold text-[11px] border min-h-[34px] ${
                        isPlayMode
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                          : 'bg-slate-900 border-slate-800 text-slate-400'
                      }`}
                    >
                      <Gamepad2 className="w-3.5 h-3.5" /> Mainkan Sendiri
                    </button>
                  </div>

                  {isPlayMode && (
                    <div className="flex items-center gap-1.5 text-[11px]">
                      <span className="text-slate-400">Kontrol:</span>
                      <button
                        type="button"
                        onClick={() => updateSlot(slot.id, { playerSide: 'A' })}
                        className={`px-2 py-1 rounded font-bold border ${
                          (slot.playerSide ?? 'A') === 'A'
                            ? 'bg-sky-500 text-slate-950 border-sky-400'
                            : 'bg-slate-900 text-slate-300 border-slate-700'
                        }`}
                      >
                        Sisi A
                      </button>
                      <button
                        type="button"
                        onClick={() => updateSlot(slot.id, { playerSide: 'B' })}
                        className={`px-2 py-1 rounded font-bold border ${
                          slot.playerSide === 'B'
                            ? 'bg-rose-500 text-white border-rose-400'
                            : 'bg-slate-900 text-slate-300 border-slate-700'
                        }`}
                      >
                        Sisi B
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Controls Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Tipe Segmen</label>
                  <select
                    value={slot.matchType}
                    onChange={(e) => {
                      const mt = e.target.value as MatchType;
                      updateSlot(slot.id, {
                        matchType: mt,
                        finish: mt === 'Promo / Segmen Cerita' ? 'Promo Confrontation' : slot.finish,
                        playMode: mt === 'Promo / Segmen Cerita' ? 'sim' : slot.playMode,
                        titleOnTheLine: mt === 'Title Match' && (hasChamp || state.championId === null) ? true : slot.titleOnTheLine,
                      });
                    }}
                    className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 min-h-[38px]"
                  >
                    {MATCH_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">
                    {isPlayMode ? 'Skenario Awal (Bisa Berubah)' : 'Pemenang (Script)'}
                  </label>
                  <select
                    value={slot.winnerSide}
                    onChange={(e) => updateSlot(slot.id, { winnerSide: e.target.value as BookedSlot['winnerSide'] })}
                    className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 min-h-[38px]"
                  >
                    <option value="A">Sisi A Menang</option>
                    <option value="B">Sisi B Menang</option>
                    <option value="Draw">Seri / Tanpa Pemenang</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Akhir Pertandingan</label>
                  <select
                    value={slot.finish}
                    onChange={(e) => updateSlot(slot.id, { finish: e.target.value as MatchFinish })}
                    className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 min-h-[38px]"
                  >
                    {FINISHES.map((f) => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Intensitas</label>
                  <select
                    value={slot.intensity}
                    onChange={(e) => updateSlot(slot.id, { intensity: e.target.value as MatchIntensity })}
                    className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 min-h-[38px]"
                  >
                    {INTENSITIES.map((i) => (
                      <option key={i} value={i}>{i}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Participant Selectors */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {Array.from({ length: needed }).map((_, pIdx) => {
                  const sideLabel =
                    needed === 4 ? (pIdx < 2 ? `Sisi A #${pIdx + 1}` : `Sisi B #${pIdx - 1}`) : pIdx === 0 ? 'Pegulat Sisi A' : 'Pegulat Sisi B';
                  return (
                    <div key={pIdx}>
                      <label className="block text-[10px] text-slate-400 mb-1">{sideLabel}</label>
                      <select
                        value={slot.participantIds[pIdx] ?? ''}
                        onChange={(e) => setParticipant(slot, pIdx, e.target.value)}
                        className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 min-h-[38px]"
                      >
                        <option value="">-- Pilih Pegulat --</option>
                        {healthyRoster.map((w) => (
                          <option key={w.id} value={w.id}>
                            {w.name} ({w.alignment} · Kond {w.condition}%)
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                })}
              </div>

              {/* Storyline link & Title toggle */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-800/70 text-xs">
                <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                  <Flame className="w-4 h-4 text-orange-400 shrink-0" />
                  <select
                    value={slot.storylineId ?? ''}
                    onChange={(e) => updateSlot(slot.id, { storylineId: e.target.value || undefined })}
                    className="w-full sm:w-auto px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 text-xs min-h-[36px]"
                  >
                    <option value="">Tanpa Alur Cerita</option>
                    {state.storylines
                      .filter((s) => s.active)
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          Alur: {s.title} (Heat {s.heat})
                        </option>
                      ))}
                  </select>
                </div>

                {(hasChamp || hasVacantTitle) && !isPromo && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateSlot(slot.id, { titleOnTheLine: !slot.titleOnTheLine })}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border min-h-[36px] ${
                        slot.titleOnTheLine
                          ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                          : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      <Award className="w-3.5 h-3.5" />
                      {slot.titleOnTheLine ? 'Laga Gelar Aktif!' : 'Pertaruhkan Sabuk'}
                    </button>
                    {(slot.titleOnTheLine || slot.matchType === 'Title Match') && (
                      <select
                        value={slot.targetTitleId ?? matchingTitles[0]?.id ?? 'title-world'}
                        onChange={(e) => updateSlot(slot.id, { targetTitleId: e.target.value, titleOnTheLine: true })}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-amber-500/40 text-amber-200 text-xs min-h-[36px]"
                      >
                        {matchingTitles.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} {c.holderIds.length === 0 ? '(Kosong)' : ''}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
