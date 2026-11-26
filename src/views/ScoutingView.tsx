import React from 'react';
import { Binoculars, Compass, FileSignature, Star, Sparkles } from 'lucide-react';
import { GameState, ScoutProspect, ScoutingRegion } from '../types/game';
import { formatCurrency, getFuzzyStatDisplay } from '../engine/wrestlerUtils';
import { PixelSpriteCanvas } from '../components/PixelSpriteCanvas';

interface ScoutingViewProps {
  state: GameState;
  onSelectRegion: (region: ScoutingRegion) => void;
  onQuickScout: (prospectId: string) => void;
  onToggleShortlist: (prospectId: string) => void;
  onDiscoverNew: (region: ScoutingRegion) => void;
  onNegotiateProspect: (prospect: ScoutProspect) => void;
}

const REGIONS: ScoutingRegion[] = ['Indonesia', 'Jepang', 'Meksiko', 'Amerika', 'Eropa'];

export const ScoutingView: React.FC<ScoutingViewProps> = ({
  state,
  onSelectRegion,
  onQuickScout,
  onToggleShortlist,
  onDiscoverNew,
  onNegotiateProspect,
}) => {
  return (
    <div className="space-y-4">
      {/* Region Selector */}
      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
              <Binoculars className="w-4 h-4 text-sky-400" /> Jaringan Scouting Bakat
            </h2>
            <p className="text-xs text-slate-400">
              Pilih wilayah fokus mingguan untuk mengungkap atribut asli & tuntutan kontrak calon pegulat.
            </p>
          </div>
          {state.activeScoutRegion && (
            <button
              type="button"
              disabled={state.cash < 1500}
              onClick={() => onDiscoverNew(state.activeScoutRegion!)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-extrabold text-xs min-h-[40px]"
            >
              <Compass className="w-4 h-4" /> Cari Bakat di {state.activeScoutRegion} ($1,500)
            </button>
          )}
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {REGIONS.map((region) => {
            const active = state.activeScoutRegion === region;
            return (
              <button
                key={region}
                type="button"
                onClick={() => onSelectRegion(region)}
                className={`px-3 py-2 rounded-xl text-xs font-bold border shrink-0 min-h-[38px] ${
                  active
                    ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                {active ? '● ' : ''}
                {region}
              </button>
            );
          })}
        </div>
      </div>

      {/* Prospect Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {state.prospects.map((p) => (
          <div key={p.id} className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="p-1.5 rounded-xl bg-slate-950 border border-slate-800 shrink-0">
                    <PixelSpriteCanvas dna={p.sprite} state="idle" size={64} fps={4} />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-slate-800 text-sky-300">
                      {p.region} · {p.style}
                    </span>
                    <h3 className="font-bold text-sm text-white mt-1">{p.name}</h3>
                    <p className="text-[11px] text-slate-400">{p.age} thn · {p.alignment}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleShortlist(p.id)}
                  className={`p-2 rounded-lg border min-h-[36px] ${
                    p.shortlisted
                      ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                      : 'bg-slate-950 border-slate-800 text-slate-500'
                  }`}
                  aria-label="Shortlist"
                >
                  <Star className={`w-4 h-4 ${p.shortlisted ? 'fill-amber-400' : ''}`} />
                </button>
              </div>

              {/* Scout Progress */}
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-slate-400">Pengetahuan Scout</span>
                  <span className="font-mono-num font-bold text-sky-300">{p.scoutProgress}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div className="h-full bg-sky-400" style={{ width: `${p.scoutProgress}%` }} />
                </div>
              </div>

              {/* Fuzzy / Exact Stats */}
              <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                {[
                  ['BWL', p.attributes.brawl],
                  ['TEC', p.attributes.technical],
                  ['AER', p.attributes.aerial],
                  ['MIC', p.attributes.mic],
                  ['STR', p.attributes.starPower],
                  ['POT', p.potential],
                ].map(([lbl, val]) => (
                  <div key={String(lbl)} className="px-2 py-1 rounded bg-slate-950 border border-slate-800 flex justify-between">
                    <span className="text-slate-500">{lbl}</span>
                    <span className="font-mono-num font-bold text-slate-200">
                      {getFuzzyStatDisplay(Number(val), p.scoutProgress)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="text-[11px] text-slate-400">
                Estimasi Gaji:{' '}
                <strong className="text-emerald-400 font-mono-num">
                  {p.scoutProgress >= 60 ? `${formatCurrency(p.desiredWage)}/mg` : 'Perlu riset lebih lanjut'}
                </strong>
                {p.scoutProgress >= 85 && p.traits.length > 0 && (
                  <span className="block text-amber-300 mt-0.5">Sifat: {p.traits.join(', ')}</span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                disabled={p.scoutProgress >= 100 || state.cash < 800}
                onClick={() => onQuickScout(p.id)}
                className="inline-flex items-center justify-center gap-1 py-2 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-bold text-sky-300 border border-slate-700 min-h-[40px]"
              >
                <Sparkles className="w-3.5 h-3.5" /> {p.scoutProgress >= 100 ? '100%' : 'Riset ($800)'}
              </button>
              <button
                type="button"
                onClick={() => onNegotiateProspect(p)}
                className="inline-flex items-center justify-center gap-1 py-2 px-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-xs font-extrabold text-slate-950 min-h-[40px]"
              >
                <FileSignature className="w-3.5 h-3.5" /> Rekrut
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
