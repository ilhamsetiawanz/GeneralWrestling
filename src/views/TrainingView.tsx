import React from 'react';
import { Dumbbell, HeartPulse, ArrowUpCircle, CalendarClock, FastForward, CheckCircle2 } from 'lucide-react';
import {
  FacilitiesState,
  GameState,
  TrainingFocus,
  TrainingIntensity,
} from '../types/game';
import { calculateOverall, formatCurrency } from '../engine/wrestlerUtils';
import { diffDays, formatIndoDate, getNextScheduledEvent } from '../engine/calendarUtils';
import { PixelSpriteCanvas } from '../components/PixelSpriteCanvas';

interface TrainingViewProps {
  state: GameState;
  onUpdateTraining: (wrestlerId: string, focus: TrainingFocus, intensity: TrainingIntensity) => void;
  onRestTired: () => void;
  onUpgradeFacility: (key: keyof FacilitiesState) => void;
  onAdvancePrepDay: () => void;
}

const FOCUSES: { value: TrainingFocus; label: string }[] = [
  { value: 'balanced', label: 'Seimbang' },
  { value: 'brawl', label: 'Brawl & Power' },
  { value: 'technical', label: 'Teknik Mat' },
  { value: 'aerial', label: 'Aerial / Akrobat' },
  { value: 'mic', label: 'Mic & Kharisma' },
  { value: 'conditioning', label: 'Kardio / Stamina' },
  { value: 'rest', label: 'Istirahat / Rehab' },
];

const INTENSITIES: { value: TrainingIntensity; label: string }[] = [
  { value: 'light', label: 'Ringan' },
  { value: 'normal', label: 'Normal' },
  { value: 'intense', label: 'Intensif' },
];

const FACILITY_META: { key: keyof FacilitiesState; name: string; desc: string }[] = [
  { key: 'trainingCenterLevel', name: 'Performance Center', desc: 'Mempercepat pertumbuhan atribut latihan harian' },
  { key: 'medicalBayLevel', name: 'Klinik Medis', desc: 'Mempercepat pemulihan kondisi & kurangi risiko cedera' },
  { key: 'productionLevel', name: 'Produksi Arena & TV', desc: 'Menaikkan rating show melalui tata cahaya & kamera' },
  { key: 'scoutingNetworkLevel', name: 'Jaringan Scouting', desc: 'Mempercepat riset bakat harian di wilayah aktif' },
];

export const TrainingView: React.FC<TrainingViewProps> = ({
  state,
  onUpdateTraining,
  onRestTired,
  onUpgradeFacility,
  onAdvancePrepDay,
}) => {
  const nextEvent = getNextScheduledEvent(state.schedule, state.currentDate);
  const daysLeft = nextEvent ? diffDays(state.currentDate, nextEvent.date) : null;

  return (
    <div className="space-y-4">
      {/* Preparation Days & Daily Training Session Banner */}
      <div className="p-4 rounded-2xl bg-gradient-to-br from-sky-950/35 via-slate-900 to-slate-950 border border-sky-500/40 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-sky-300">
              <CalendarClock className="w-3.5 h-3.5" /> WAKTU PERSIAPAN HARIAN · {formatIndoDate(state.currentDate)}
            </span>
            <h2 className="text-sm sm:text-base font-bold text-white mt-0.5">
              {daysLeft === 0 && nextEvent
                ? `Hari Pertandingan: ${nextEvent.name} (${nextEvent.type})`
                : nextEvent
                  ? `${daysLeft} Hari Persiapan Menuju ${nextEvent.name}`
                  : 'Masa Persiapan Bebas (Belum Ada Jadwal)'}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Latihan & pemulihan berlangsung per hari tanpa langsung memaksa pindah minggu atau menjalankan show.
            </p>
          </div>
          <button
            type="button"
            onClick={onAdvancePrepDay}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-xs min-h-[44px] shrink-0"
          >
            <FastForward className="w-4 h-4" /> Jalankan Latihan (+1 Hari)
          </button>
        </div>

        {state.trainingLogToday && state.trainingLogToday.length > 0 && (
          <div className="p-2.5 rounded-xl bg-slate-950/80 border border-emerald-500/30 flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 font-bold text-emerald-300">
              <CheckCircle2 className="w-3.5 h-3.5" /> Hasil Sesi Terakhir:
            </span>
            {state.trainingLogToday.map((item, idx) => (
              <span key={idx} className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-200 font-semibold text-[11px]">
                {item}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Facilities Upgrade Section */}
      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
              <Dumbbell className="w-4 h-4 text-emerald-400" /> Fasilitas & Pusat Latihan
            </h2>
            <p className="text-xs text-slate-400">Tingkatkan infrastruktur promosi untuk mendongkrak performa roster.</p>
          </div>
          <button
            type="button"
            onClick={onRestTired}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-sky-300 text-xs font-bold min-h-[38px]"
          >
            <HeartPulse className="w-3.5 h-3.5" /> Istirahatkan Kondisi &lt;70%
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {FACILITY_META.map((fac) => {
            const lvl = state.facilities[fac.key];
            const cost = lvl * 8000;
            const maxed = lvl >= 5;
            const canAfford = state.cash >= cost && !maxed;
            return (
              <div key={fac.key} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex flex-col justify-between gap-2">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">{fac.name}</span>
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono-num text-[10px] font-bold">
                      Lv.{lvl}/5
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">{fac.desc}</p>
                </div>
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => onUpgradeFacility(fac.key)}
                  className="inline-flex items-center justify-center gap-1 py-2 px-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-extrabold text-[11px] min-h-[36px]"
                >
                  <ArrowUpCircle className="w-3.5 h-3.5" />
                  {maxed ? 'Level Maksimal' : `Upgrade (${formatCurrency(cost)})`}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Individual Wrestler Training Schedule */}
      <div className="space-y-2.5">
        {state.roster.map((w) => {
          const ovr = calculateOverall(w.attributes);
          return (
            <div
              key={w.id}
              className="p-3 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <div className="p-1 rounded-xl bg-slate-950 border border-slate-800 shrink-0">
                  <PixelSpriteCanvas dna={w.sprite} state={w.injuredWeeks > 0 ? 'hit' : 'idle'} isChampion={w.isChampion} size={48} fps={4} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-white">{w.name}</span>
                    <span className="font-mono-num text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">
                      OVR {ovr} / POT {w.potential}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Kondisi: <strong className={w.condition < 65 ? 'text-rose-400' : 'text-emerald-400'}>{w.condition}%</strong>
                    {w.injuredWeeks > 0 && <span className="ml-2 text-rose-400 font-bold">· Cedera ({w.injuredWeeks}mg)</span>}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:w-auto w-full text-xs">
                <select
                  value={w.trainingFocus}
                  onChange={(e) => onUpdateTraining(w.id, e.target.value as TrainingFocus, w.trainingIntensity)}
                  className="px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 min-h-[40px]"
                >
                  {FOCUSES.map((f) => (
                    <option key={f.value} value={f.value}>{f.label}</option>
                  ))}
                </select>
                <select
                  value={w.trainingIntensity}
                  onChange={(e) => onUpdateTraining(w.id, w.trainingFocus, e.target.value as TrainingIntensity)}
                  className="px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 min-h-[40px]"
                >
                  {INTENSITIES.map((i) => (
                    <option key={i.value} value={i.value}>{i.label}</option>
                  ))}
                </select>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
