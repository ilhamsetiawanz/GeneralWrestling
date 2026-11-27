import React from 'react';
import {
  Award,
  Calendar,
  ChevronRight,
  FastForward,
  Inbox,
  Play,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { GameState, NavTab, Wrestler } from '../types/game';
import { predictSlotRating } from '../engine/simulationEngine';
import { diffDays, formatIndoDate, formatShortDate, getNextScheduledEvent } from '../engine/calendarUtils';
import { formatCurrency } from '../engine/wrestlerUtils';
import { PixelSpriteCanvas } from '../components/PixelSpriteCanvas';

interface DashboardViewProps {
  state: GameState;
  onNavigate: (tab: NavTab) => void;
  onMarkRead: (msgId: string) => void;
  onOpenWrestler: (w: Wrestler, mode?: 'profile' | 'talk') => void;
  onRunShow: (eventId?: string) => void;
  onAdvancePrepDay: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  state,
  onNavigate,
  onMarkRead,
  onOpenWrestler,
  onRunShow,
  onAdvancePrepDay,
}) => {
  const champion = state.championId
    ? state.roster.find((w) => w.id === state.championId)
    : undefined;
  const nextEvent = getNextScheduledEvent(state.schedule, state.currentDate);
  const daysToShow = nextEvent ? diffDays(state.currentDate, nextEvent.date) : null;
  const ppv = nextEvent?.type === 'PPV';
  const showTitle = nextEvent?.name ?? `${state.promotionShort} Show`;
  const unreadCount = state.inbox.filter((m) => !m.read).length;

  const avgPredicted =
    state.bookingCard.length > 0
      ? (
          state.bookingCard.reduce(
            (acc, s) => acc + predictSlotRating(s, state.roster, state.storylines, state.facilities.productionLevel),
            0
          ) / state.bookingCard.length
        ).toFixed(2)
      : '0.00';

  const weeklyWages = state.roster.reduce((acc, w) => acc + w.contract.weeklyWage, 0);

  return (
    <div className="space-y-4">
      {/* Top KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>Kas Promosi</span>
            <Wallet className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="mt-1 font-mono-num text-base sm:text-lg font-extrabold text-emerald-400">
            {formatCurrency(state.cash)}
          </div>
          <div className="text-[10px] text-slate-500">Gaji Roster: {formatCurrency(weeklyWages)}/mg</div>
        </div>

        <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>Basis Penggemar</span>
            <Users className="w-3.5 h-3.5 text-sky-400" />
          </div>
          <div className="mt-1 font-mono-num text-base sm:text-lg font-extrabold text-sky-300">
            {state.fans.toLocaleString('id-ID')}
          </div>
          <div className="text-[10px] text-slate-500 truncate">
            {state.tvDealPerWeek > 0 ? `TV Deal: ${formatCurrency(state.tvDealPerWeek)}/mg` : 'Belum Ada TV Deal'}
          </div>
        </div>

        <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>Prestige Promosi</span>
            <TrendingUp className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <div className="mt-1 font-mono-num text-base sm:text-lg font-extrabold text-amber-300">
            {state.prestige} / 100
          </div>
          <div className="text-[10px] text-slate-500">
            {state.storylines.filter((s) => s.active).length} Alur Cerita Aktif
          </div>
        </div>

        <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>Kalender</span>
            <Calendar className="w-3.5 h-3.5 text-rose-400" />
          </div>
          <div className="mt-1 font-mono-num text-sm sm:text-base font-extrabold text-white truncate">
            {formatShortDate(state.currentDate)} · Mg {state.week}
          </div>
          <div className="text-[10px] text-amber-300 font-semibold truncate">
            {daysToShow === 0
              ? `HARI INI: ${nextEvent?.type}!`
              : daysToShow !== null
                ? `${daysToShow} hari menuju ${nextEvent?.type}`
                : 'Belum ada jadwal'}
          </div>
        </div>
      </div>

      {/* Main Grid: Next Show + Champion Spotlight */}
      <div className="grid lg:grid-cols-3 gap-4">
        {/* Next Show Card */}
        <div
          className={`lg:col-span-2 min-w-0 p-4 rounded-2xl border ${
            ppv
              ? 'border-amber-500/60 bg-gradient-to-br from-amber-950/30 via-slate-900 to-slate-950'
              : 'border-slate-800 bg-slate-900'
          } flex flex-col justify-between gap-3`}
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                <Sparkles className="w-3 h-3" />{' '}
                {nextEvent
                  ? `${nextEvent.type.toUpperCase()} · ${formatIndoDate(nextEvent.date)}`
                  : 'BELUM ADA JADWAL ACARA'}
              </span>
              <h2 className="mt-1.5 font-pixel text-xs sm:text-sm text-white">{showTitle}</h2>
              <p className="text-xs text-slate-400 mt-1">
                {state.bookingCard.length} Segmen Terjadwal · Estimasi{' '}
                <strong className="text-amber-300 font-mono-num">{avgPredicted}★</strong>
                {daysToShow !== null && daysToShow > 0 && (
                  <span className="text-sky-300 font-semibold"> · {daysToShow} hari persiapan lagi</span>
                )}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={onAdvancePrepDay}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1 px-3 py-2.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 font-bold text-xs border border-sky-500/40 min-h-[44px]"
              >
                <FastForward className="w-3.5 h-3.5" /> +1 Hari Latihan
              </button>
              <button
                type="button"
                onClick={() => onNavigate('booking')}
                className="flex-1 sm:flex-initial px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-700 min-h-[44px]"
              >
                Jadwal & Card
              </button>
              <button
                type="button"
                onClick={() => onRunShow(nextEvent?.id)}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs min-h-[44px]"
              >
                <Play className="w-4 h-4 fill-slate-950" />{' '}
                {daysToShow && daysToShow > 0 ? 'Lompat & Mulai' : 'Mulai Show'}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            {state.bookingCard.map((slot) => {
              const names = slot.participantIds
                .map((id) => state.roster.find((w) => w.id === id)?.name ?? '?')
                .join(' vs ');
              return (
                <div
                  key={slot.id}
                  className="px-3 py-2 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-1.5 min-w-0 flex-1">
                    <span className="text-[10px] font-bold text-amber-400 shrink-0">
                      {slot.isMainEvent ? 'MAIN' : `#${slot.slotIndex + 1}`}
                    </span>
                    <span className="font-semibold text-slate-100 truncate block">{names || 'Belum dipilih'}</span>
                  </div>
                  <span className="text-[11px] text-slate-400 shrink-0 max-w-[42%] truncate">{slot.matchType}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Champion Card (or Vacant Belt notice when starting from zero) */}
        {champion ? (
          <div
            onClick={() => onOpenWrestler(champion, 'profile')}
            className="cursor-pointer min-w-0 p-4 rounded-2xl border border-amber-500/50 bg-gradient-to-b from-amber-950/30 via-slate-900 to-slate-950 flex flex-col items-center text-center justify-between"
          >
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-300 uppercase tracking-wider">
              <Award className="w-4 h-4" /> Juara Dunia {state.promotionShort}
            </div>
            <div className="my-2 p-2 rounded-2xl bg-slate-950/70 border border-amber-500/30">
              <PixelSpriteCanvas dna={champion.sprite} state="taunt" isChampion size={96} fps={5} />
            </div>
            <div>
              <h3 className="font-bold text-base text-white">{champion.name}</h3>
              <p className="text-xs text-amber-300/90">"{champion.nickname}"</p>
              <p className="text-[11px] text-slate-400 mt-1 font-mono-num">
                Pop {champion.popularity} · Mom {champion.momentum} · {champion.wins}M-{champion.losses}K
              </p>
            </div>
          </div>
        ) : (
          <div className="min-w-0 p-4 rounded-2xl border border-amber-500/40 bg-slate-900 flex flex-col items-center text-center justify-between gap-3">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-300 uppercase tracking-wider">
              <Award className="w-4 h-4" /> Sabuk Juara {state.promotionShort}
            </div>
            <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 text-xs text-slate-300">
              <div className="font-pixel text-xs text-amber-400 mb-1.5">KOSONG (VACANT)</div>
              <p>Belum ada Juara Dunia pertama! Jadwalkan Title Match di Booking untuk menobatkan juara perdana.</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('booking')}
              className="w-full py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs min-h-[40px]"
            >
              Atur Laga Perebutan Gelar
            </button>
          </div>
        )}
      </div>

      {/* Warta Kanvas (Dirtsheet Rumors & Media) */}
      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400" /> Warta Kanvas (Dirtsheet & Rumor)
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('league')}
            className="text-[11px] font-bold text-sky-300 hover:underline shrink-0 whitespace-nowrap"
          >
            Liga & Sabuk →
          </button>
        </div>
        <div className="grid sm:grid-cols-2 gap-2">
          {state.dirtsheet.slice(0, 4).map((item) => (
            <div key={item.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1">
              <div className="flex items-center gap-1.5 text-[10px]">
                <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold uppercase">
                  {item.tag}
                </span>
                <span className="text-slate-500">Minggu {item.week}</span>
              </div>
              <div className="font-bold text-slate-100">{item.headline}</div>
              <p className="text-[11px] text-slate-400 leading-snug">{item.summary}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Promoter Inbox */}
      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Inbox className="w-4 h-4 text-sky-400" /> Kotak Masuk Promotor
            {unreadCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-sky-500 text-slate-950 font-extrabold text-[10px]">
                {unreadCount} Baru
              </span>
            )}
          </h3>
        </div>

        <div className="space-y-2">
          {state.inbox.slice(0, 6).map((msg) => (
            <div
              key={msg.id}
              onClick={() => onMarkRead(msg.id)}
              className={`p-3 rounded-xl border transition-colors ${
                msg.read
                  ? 'bg-slate-950/50 border-slate-800/80'
                  : 'bg-slate-800/60 border-sky-500/40'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                    <span className="px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 font-bold uppercase">
                      {msg.category}
                    </span>
                    <span className="text-slate-400">Minggu {msg.week} · {msg.sender}</span>
                  </div>
                  <div className="text-xs sm:text-sm font-bold text-white">{msg.title}</div>
                  <p className="text-xs text-slate-300 leading-relaxed">{msg.body}</p>
                </div>
                {(msg.actionTab || msg.actionWrestlerId) && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onMarkRead(msg.id);
                      if (msg.actionWrestlerId) {
                        const target = state.roster.find((w) => w.id === msg.actionWrestlerId);
                        if (target) {
                          onOpenWrestler(target, 'talk');
                          return;
                        }
                      }
                      if (msg.actionTab) onNavigate(msg.actionTab);
                    }}
                    className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 text-[11px] font-bold border border-sky-500/40 min-h-[34px]"
                  >
                    Tindak <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
