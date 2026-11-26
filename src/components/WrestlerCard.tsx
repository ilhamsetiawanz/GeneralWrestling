import React, { useState } from 'react';
import { Award, MessageSquare, FileSignature, HeartPulse, Flame } from 'lucide-react';
import { Wrestler, PixelAnimationState } from '../types/game';
import { calculateOverall, formatCurrency } from '../engine/wrestlerUtils';
import { PixelSpriteCanvas } from './PixelSpriteCanvas';

interface WrestlerCardProps {
  wrestler: Wrestler;
  onSelect: (w: Wrestler) => void;
  onTalk?: (w: Wrestler) => void;
  onNegotiate?: (w: Wrestler) => void;
}

export const WrestlerCard: React.FC<WrestlerCardProps> = ({
  wrestler,
  onSelect,
  onTalk,
  onNegotiate,
}) => {
  const [animState, setAnimState] = useState<PixelAnimationState>('idle');
  const [showBack, setShowBack] = useState(false);

  const ovr = calculateOverall(wrestler.attributes);

  const alignmentColors = {
    Face: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
    Heel: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
    Tweener: 'bg-violet-500/20 text-violet-300 border-violet-500/40',
  };

  const cardBorder = wrestler.isChampion
    ? 'border-amber-400/80 bg-gradient-to-b from-amber-950/40 via-slate-900 to-slate-950'
    : 'border-slate-700/80 bg-gradient-to-b from-slate-800/80 via-slate-900 to-slate-950';

  const triggerTaunt = () => {
    setAnimState('taunt');
    window.setTimeout(() => setAnimState('idle'), 1400);
  };

  return (
    <div
      className={`relative rounded-xl border ${cardBorder} pixel-card-glow overflow-hidden transition-transform active:scale-[0.99] flex flex-col`}
      onMouseEnter={() => setAnimState('taunt')}
      onMouseLeave={() => setAnimState('idle')}
    >
      {/* Top Card Header */}
      <div className="flex items-center justify-between gap-1 px-2.5 pt-2.5 pb-1.5 border-b border-slate-800/80">
        <div className="flex items-center gap-1 min-w-0">
          <span className="font-mono-num text-xs font-extrabold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 shrink-0">
            {ovr}
          </span>
          <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded border shrink-0 ${alignmentColors[wrestler.alignment]}`}>
            {wrestler.alignment}
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {wrestler.isChampion && (
            <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-400 text-slate-950" title="Juara Dunia">
              <Award className="w-3 h-3" />
              <span className="hidden sm:inline">JUARA</span>
            </span>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowBack((prev) => !prev);
            }}
            className="text-[10px] font-semibold px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 min-h-[28px]"
          >
            {showBack ? 'Sprite' : 'Stats'}
          </button>
        </div>
      </div>

      {/* Center Stage: Pixel Sprite OR Stat Back */}
      {!showBack ? (
        <div
          onClick={() => {
            triggerTaunt();
            onSelect(wrestler);
          }}
          className="cursor-pointer relative flex flex-col items-center justify-center py-3 px-2 bg-[radial-gradient(circle_at_50%_40%,rgba(56,189,248,0.14),transparent_70%)]"
        >
          {/* Pixel Ring Spotlight Floor */}
          <div className="absolute bottom-3 w-24 h-3 rounded-full bg-slate-950/70 blur-[1px]" />
          <PixelSpriteCanvas
            dna={wrestler.sprite}
            state={wrestler.injuredWeeks > 0 ? 'hit' : animState}
            isChampion={wrestler.isChampion}
            size={96}
            fps={animState === 'taunt' ? 7 : 4}
          />
          {wrestler.injuredWeeks > 0 && (
            <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-red-500/20 text-red-300 border border-red-500/40">
              <HeartPulse className="w-3 h-3" /> CEDERA {wrestler.injuredWeeks}M
            </span>
          )}
        </div>
      ) : (
        <div
          onClick={() => onSelect(wrestler)}
          className="cursor-pointer p-3 grid grid-cols-2 gap-1.5 text-xs bg-slate-950/60 min-h-[120px]"
        >
          {[
            ['Brawl', wrestler.attributes.brawl],
            ['Teknik', wrestler.attributes.technical],
            ['Aerial', wrestler.attributes.aerial],
            ['Stamina', wrestler.attributes.stamina],
            ['Mic', wrestler.attributes.mic],
            ['Star', wrestler.attributes.starPower],
          ].map(([label, val]) => (
            <div key={String(label)} className="flex items-center justify-between bg-slate-900/90 px-2 py-1 rounded border border-slate-800">
              <span className="text-slate-400 text-[11px]">{label}</span>
              <span className="font-mono-num font-bold text-slate-100">{val}</span>
            </div>
          ))}
        </div>
      )}

      {/* Nameplate & Status */}
      <div className="px-3 pb-2.5 pt-1 flex-1 flex flex-col justify-between">
        <div onClick={() => onSelect(wrestler)} className="cursor-pointer">
          <h3 className="font-bold text-sm text-white leading-tight truncate">{wrestler.name}</h3>
          <p className="text-[11px] text-amber-300/90 truncate">{wrestler.style} · {wrestler.contract.role}</p>
        </div>

        {/* Condition & Morale Bars */}
        <div className="mt-2 space-y-1.5">
          <div className="flex items-center justify-between text-[10px]">
            <span className="text-slate-400">Kondisi {wrestler.condition}%</span>
            <span className="text-slate-400">Moral {wrestler.morale}%</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
              <div
                className={`h-full ${wrestler.condition > 70 ? 'bg-emerald-400' : wrestler.condition > 45 ? 'bg-amber-400' : 'bg-rose-500'}`}
                style={{ width: `${wrestler.condition}%` }}
              />
            </div>
            <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
              <div
                className={`h-full ${wrestler.morale > 70 ? 'bg-sky-400' : wrestler.morale > 45 ? 'bg-amber-400' : 'bg-rose-500'}`}
                style={{ width: `${wrestler.morale}%` }}
              />
            </div>
          </div>
        </div>

        <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400 border-t border-slate-800/80 pt-2">
          <span className="font-mono-num">{formatCurrency(wrestler.contract.weeklyWage)}/mg · {wrestler.contract.weeksRemaining}mg</span>
          <span className="inline-flex items-center gap-0.5 text-orange-300 font-semibold">
            <Flame className="w-3 h-3" /> {wrestler.momentum}
          </span>
        </div>

        {/* Touch-friendly Quick Actions */}
        {(onTalk || onNegotiate) && (
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            {onTalk && (
              <button
                type="button"
                onClick={() => onTalk(wrestler)}
                className="inline-flex items-center justify-center gap-1 py-2 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-sky-300 border border-slate-700 min-h-[36px]"
              >
                <MessageSquare className="w-3.5 h-3.5" /> Diskusi
              </button>
            )}
            {onNegotiate && (
              <button
                type="button"
                onClick={() => onNegotiate(wrestler)}
                className="inline-flex items-center justify-center gap-1 py-2 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-amber-300 border border-slate-700 min-h-[36px]"
              >
                <FileSignature className="w-3.5 h-3.5" /> Kontrak
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
