import React, { useState } from 'react';
import { Flame, Plus, Sparkles, CheckCircle2 } from 'lucide-react';
import {
  GameState,
  Storyline,
  StorylineTone,
  WeeklyBeatType,
} from '../types/game';
import { PixelSpriteCanvas } from '../components/PixelSpriteCanvas';

interface StorylinesViewProps {
  state: GameState;
  onCreateStoryline: (story: Storyline) => void;
  onTriggerBeat: (storyId: string, beat: WeeklyBeatType) => void;
  onBlowoffStoryline: (storyId: string) => void;
}

const TONES: StorylineTone[] = [
  'Perebutan Gelar',
  'Pengkhianatan',
  'Rivalitas Kehormatan',
  'Perang Kubu',
  'Underdog Bangkit',
];

const BEATS: WeeklyBeatType[] = [
  'Promo Adu Mulut',
  'Serangan Backstage',
  'Kontrak Tandatangan',
  'Pengkhianatan / Turn',
  'Pertandingan Pemanasan',
  'Klimaks Blow-Off',
];

export const StorylinesView: React.FC<StorylinesViewProps> = ({
  state,
  onCreateStoryline,
  onTriggerBeat,
  onBlowoffStoryline,
}) => {
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState('');
  const [tone, setTone] = useState<StorylineTone>('Perebutan Gelar');
  const [leadId, setLeadId] = useState(state.roster[0]?.id ?? '');
  const [rivalId, setRivalId] = useState(state.roster[1]?.id ?? '');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadId || !rivalId || leadId === rivalId) return;
    const lead = state.roster.find((w) => w.id === leadId);
    const rival = state.roster.find((w) => w.id === rivalId);
    const story: Storyline = {
      id: `st-${Date.now()}`,
      title: title.trim() || `${lead?.name ?? 'A'} vs ${rival?.name ?? 'B'}`,
      tone,
      leadId,
      rivalId,
      heat: 40,
      weeksActive: 1,
      phase: 'Setup',
      plannedBeat: 'Promo Adu Mulut',
      active: true,
      history: [`Minggu ${state.week}: Alur cerita "${tone}" resmi dibuka oleh promotor.`],
    };
    onCreateStoryline(story);
    setTitle('');
    setCreating(false);
  };

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
            <Flame className="w-4 h-4 text-orange-400" /> Sutradara Alur Cerita & Rivalitas
          </h2>
          <p className="text-xs text-slate-400">
            Tentukan alur drama, plot twist mingguan, dan panaskan Heat sebelum pertandingan puncak!
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreating((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs min-h-[42px]"
        >
          <Plus className="w-4 h-4" /> Buat Alur Cerita
        </button>
      </div>

      {creating && (
        <form onSubmit={handleCreate} className="p-4 rounded-2xl bg-slate-900 border border-amber-500/50 space-y-3 text-xs">
          <div className="font-bold text-amber-300">Rancang Rivalitas Baru</div>
          <div className="grid sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Judul Alur Cerita</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Pengkhianatan di Puncak Takhta"
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white min-h-[40px]"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Tema Cerita</label>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value as StorylineTone)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white min-h-[40px]"
              >
                {TONES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Protagonis / Lead</label>
              <select
                value={leadId}
                onChange={(e) => setLeadId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white min-h-[40px]"
              >
                {state.roster.map((w) => (
                  <option key={w.id} value={w.id}>{w.name} ({w.alignment})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Rival / Antagonis</label>
              <select
                value={rivalId}
                onChange={(e) => setRivalId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white min-h-[40px]"
              >
                {state.roster.map((w) => (
                  <option key={w.id} value={w.id}>{w.name} ({w.alignment})</option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-extrabold"
            >
              Luncurkan Cerita
            </button>
          </div>
        </form>
      )}

      {/* Storylines List */}
      <div className="grid lg:grid-cols-2 gap-3">
        {state.storylines.map((story) => {
          const lead = state.roster.find((w) => w.id === story.leadId);
          const rival = state.roster.find((w) => w.id === story.rivalId);

          return (
            <div
              key={story.id}
              className={`p-4 rounded-2xl border space-y-3 ${
                story.active
                  ? 'border-slate-700 bg-slate-900'
                  : 'border-slate-800/60 bg-slate-950/60 opacity-70'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap gap-1.5 text-[10px]">
                    <span className="px-2 py-0.5 rounded bg-orange-500/20 text-orange-300 font-bold border border-orange-500/40">
                      {story.tone}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-semibold">
                      Fase: {story.phase} · {story.weeksActive} Minggu
                    </span>
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-white mt-1">{story.title}</h3>
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-slate-400">Heat</div>
                  <div className="font-mono-num text-base font-extrabold text-orange-400">{story.heat}/100</div>
                </div>
              </div>

              {/* Face-off Pixel Art */}
              {lead && rival && (
                <div className="flex items-center justify-around py-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="flex flex-col items-center">
                    <PixelSpriteCanvas dna={lead.sprite} state="taunt" isChampion={lead.isChampion} size={64} fps={5} />
                    <span className="text-[11px] font-bold text-sky-300 mt-1">{lead.name}</span>
                  </div>
                  <span className="font-pixel text-[10px] text-orange-400">FEUD</span>
                  <div className="flex flex-col items-center">
                    <PixelSpriteCanvas dna={rival.sprite} state="taunt" isChampion={rival.isChampion} size={64} flipX fps={5} />
                    <span className="text-[11px] font-bold text-rose-300 mt-1">{rival.name}</span>
                  </div>
                </div>
              )}

              {/* Heat Bar */}
              <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 to-rose-500 transition-all"
                  style={{ width: `${story.heat}%` }}
                />
              </div>

              {/* Story Beat Action */}
              {story.active && (
                <div className="space-y-2 pt-1">
                  <div className="text-[11px] font-semibold text-slate-400">
                    Eksekusi Babak Cerita Minggu Ini ($500 produksi):
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {BEATS.slice(0, 4).map((beat) => (
                      <button
                        key={beat}
                        type="button"
                        onClick={() => onTriggerBeat(story.id, beat)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-semibold text-slate-200 min-h-[34px]"
                      >
                        <Sparkles className="w-3 h-3 inline mr-1 text-amber-400" />
                        {beat}
                      </button>
                    ))}
                  </div>
                  {story.heat >= 75 && (
                    <button
                      type="button"
                      onClick={() => onBlowoffStoryline(story.id)}
                      className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400 text-emerald-300 text-xs font-extrabold min-h-[40px]"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Akhiri Cerita (Klimaks Blow-Off & Bonus Prestige!)
                    </button>
                  )}
                </div>
              )}

              {/* Log */}
              <div className="space-y-1 text-[11px] text-slate-400 max-h-24 overflow-y-auto border-t border-slate-800 pt-2">
                {story.history.slice(0, 3).map((line, i) => (
                  <div key={i}>• {line}</div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
