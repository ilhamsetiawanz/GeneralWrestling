import React, { useEffect, useRef, useState } from 'react';
import { FastForward, Play, Star, Trophy, CheckCircle2, Coins, Users, Zap } from 'lucide-react';
import {
  MoveAnimType,
  PixelAnimationState,
  PromotionLogo,
  ShowReport,
  VenueTier,
  Wrestler,
} from '../types/game';
import { drawMatchArenaFrame } from '../engine/pixelRenderer';
import { soundEngine } from '../engine/soundEngine';
import { formatCurrency } from '../engine/wrestlerUtils';

interface MatchArenaModalProps {
  report: ShowReport;
  roster: Wrestler[];
  venueTier: VenueTier;
  logo: PromotionLogo;
  sponsorColor?: string;
  onClose: () => void;
}

function mapMoveToPixelState(anim?: MoveAnimType): PixelAnimationState {
  if (anim === 'aerial_leap') return 'move_aerial';
  if (anim === 'power_slam') return 'move_slam';
  if (anim === 'submission_hold') return 'move_submission';
  return 'attack';
}

export const MatchArenaModal: React.FC<MatchArenaModalProps> = ({
  report,
  roster,
  venueTier,
  logo,
  sponsorColor,
  onClose,
}) => {
  const [slotIndex, setSlotIndex] = useState(0);
  const [phase, setPhase] = useState<number>(0); // 0=intro, 1=clash, 2=finisher move, 3=finish
  const [finishedAll, setFinishedAll] = useState(report.results.length === 0);
  const [speed, setSpeed] = useState<1 | 2>(1);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const currentResult = report.results[slotIndex];

  const leftWrestler = currentResult
    ? roster.find((w) => w.id === currentResult.sideAIds[0]) ?? roster[0]
    : roster[0];
  const rightWrestler = currentResult
    ? roster.find((w) => w.id === currentResult.sideBIds[0]) ?? roster[1] ?? roster[0]
    : roster[1] ?? roster[0];

  // Sound FX triggers per match phase
  useEffect(() => {
    if (finishedAll || !currentResult) return;
    if (phase === 0) soundEngine.playBell();
    else if (phase === 1) soundEngine.playStrike();
    else if (phase === 2) {
      const anim = currentResult.winnerMove?.animType;
      if (anim === 'aerial_leap') soundEngine.playAerial();
      else if (anim === 'power_slam') soundEngine.playSlam();
      else soundEngine.playStrike();
    } else if (phase === 3) {
      soundEngine.playVictoryFanfare();
    }
  }, [phase, slotIndex, finishedAll, currentResult]);

  useEffect(() => {
    if (finishedAll || !currentResult) return;

    const duration = speed === 2 ? 750 : 1400;
    const timer = window.setTimeout(() => {
      if (phase < 3) {
        setPhase((p) => p + 1);
      } else if (slotIndex < report.results.length - 1) {
        setSlotIndex((i) => i + 1);
        setPhase(0);
      } else {
        setFinishedAll(true);
      }
    }, duration);

    return () => window.clearTimeout(timer);
  }, [phase, slotIndex, finishedAll, speed, report.results.length, currentResult]);

  // Sound FX triggers per match phase
  useEffect(() => {
    if (finishedAll || !currentResult) return;
    if (phase === 0) soundEngine.playBell();
    else if (phase === 1) soundEngine.playStrike();
    else if (phase === 2) {
      const anim = currentResult.winnerMove?.animType;
      if (anim === 'aerial_leap') soundEngine.playAerial();
      else if (anim === 'power_slam') soundEngine.playSlam();
      else soundEngine.playStrike();
    } else if (phase === 3) {
      soundEngine.playVictoryFanfare();
    }
  }, [phase, slotIndex, finishedAll, currentResult]);

  useEffect(() => {
    if (finishedAll || !currentResult || !leftWrestler || !rightWrestler) return;

    let frame = 0;
    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      let leftState: PixelAnimationState = 'idle';
      let rightState: PixelAnimationState = 'idle';

      if (phase === 0) {
        leftState = 'taunt';
        rightState = 'taunt';
      } else if (phase === 1) {
        leftState = 'attack';
        rightState = 'hit';
      } else if (phase === 2) {
        const moveAnim = mapMoveToPixelState(currentResult.winnerMove?.animType);
        if (currentResult.winnerSide === 'A') {
          leftState = moveAnim;
          rightState = 'hit';
        } else if (currentResult.winnerSide === 'B') {
          leftState = 'hit';
          rightState = moveAnim;
        } else {
          leftState = 'hit';
          rightState = 'attack';
        }
      } else if (phase === 3) {
        if (currentResult.winnerSide === 'A') {
          leftState = 'victory';
          rightState = 'hit';
        } else if (currentResult.winnerSide === 'B') {
          leftState = 'hit';
          rightState = 'victory';
        } else {
          leftState = 'taunt';
          rightState = 'taunt';
        }
      }

      drawMatchArenaFrame(
        ctx,
        canvas.width,
        canvas.height,
        frame,
        leftWrestler.sprite,
        rightWrestler.sprite,
        leftState,
        rightState,
        leftWrestler.isChampion,
        rightWrestler.isChampion,
        currentResult.crowdHeat,
        report.isPPV,
        venueTier,
        logo,
        currentResult.matchType,
        sponsorColor
      );
    };

    draw();
    const interval = window.setInterval(() => {
      frame += 1;
      draw();
    }, 180);

    return () => window.clearInterval(interval);
  }, [phase, finishedAll, currentResult, leftWrestler, rightWrestler, report.isPPV, venueTier, logo, sponsorColor]);

  const highlightText =
    currentResult && currentResult.highlights.length > 0
      ? currentResult.highlights[Math.min(phase, currentResult.highlights.length - 1)]
      : '';

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-3">
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-700 rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[92dvh]">
        <div className="px-4 py-3 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-2">
          <div>
            <span className="text-[10px] uppercase tracking-wider font-bold text-amber-400">
              {venueTier === 'backyard'
                ? 'BELAKANG RING · TANPA KAMERA TV'
                : report.isPPV
                  ? 'PREMIUM LIVE EVENT'
                  : `WEEKLY SHOW · MINGGU ${report.week}`}
            </span>
            <h2 className="font-pixel text-xs sm:text-sm text-white mt-0.5">{report.showName}</h2>
          </div>
          {!finishedAll && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSpeed((s) => (s === 1 ? 2 : 1))}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-sky-300 border border-slate-700"
              >
                {speed}x
              </button>
              <button
                type="button"
                onClick={() => setFinishedAll(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-xs font-bold text-amber-300 border border-amber-500/40"
              >
                <FastForward className="w-3.5 h-3.5" /> Skip
              </button>
            </div>
          )}
        </div>

        <div className="p-4 overflow-y-auto space-y-4">
          {!finishedAll && currentResult ? (
            <>
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="font-semibold text-slate-200">
                  Segmen {slotIndex + 1} / {report.results.length} · {currentResult.matchType}
                </span>
                {currentResult.isMainEvent && (
                  <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold text-[10px] border border-amber-500/40">
                    MAIN EVENT
                  </span>
                )}
              </div>

              {/* Pixel-Art Ring Canvas */}
              <div className="relative rounded-xl overflow-hidden border-2 border-slate-700 bg-slate-950">
                <canvas
                  ref={canvasRef}
                  width={384}
                  height={208}
                  className="w-full h-auto pixelated block"
                />
                <div className="absolute top-2 left-2 right-2 flex items-center justify-between pointer-events-none gap-2">
                  <span className="px-2 py-0.5 rounded bg-slate-950/85 text-[11px] font-bold text-sky-300 border border-slate-700 truncate">
                    {currentResult.sideANames.join(' & ')}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-950/85 text-[11px] font-bold text-rose-300 border border-slate-700 truncate">
                    {currentResult.sideBNames.join(' & ')}
                  </span>
                </div>

                {phase === 2 && currentResult.winnerMove && currentResult.matchType !== 'Promo / Segmen Cerita' && (
                  <div className="absolute bottom-2 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-amber-400 text-slate-950 font-pixel text-[9px] flex items-center gap-1 shadow-lg whitespace-nowrap">
                    <Zap className="w-3 h-3 fill-slate-950" /> {currentResult.winnerMove.name.toUpperCase()}!
                  </div>
                )}
              </div>

              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 min-h-[72px] flex flex-col justify-center">
                <p className="text-xs sm:text-sm text-slate-100 font-medium leading-relaxed">
                  {highlightText}
                </p>
                {phase === 3 && (
                  <div className="mt-2 pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-emerald-400">
                      {currentResult.winnerSide === 'Draw'
                        ? 'Hasil: Seri / Tanpa Pemenang'
                        : `Pemenang: ${
                            currentResult.winnerSide === 'A'
                              ? currentResult.sideANames.join(' & ')
                              : currentResult.sideBNames.join(' & ')
                          } (${currentResult.finish})`}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono-num text-sm font-extrabold text-amber-400">
                      <Star className="w-4 h-4 fill-amber-400" /> {currentResult.rating.toFixed(2)}★
                    </span>
                  </div>
                )}
              </div>

              {currentResult.titleChanged && phase === 3 && (
                <div className="p-3 rounded-xl bg-amber-500/20 border border-amber-400 text-amber-200 text-xs font-bold flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber-300 shrink-0" />
                  JUARA BARU! Sabuk Kejuaraan resmi berpindah tangan malam ini!
                </div>
              )}
            </>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[11px] text-slate-400">Rating Show</div>
                  <div className="mt-1 text-lg font-extrabold font-mono-num text-amber-400 flex items-center gap-1">
                    <Star className="w-4 h-4 fill-amber-400" /> {report.overallRating.toFixed(2)}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[11px] text-slate-400">Penonton</div>
                  <div className="mt-1 text-lg font-extrabold font-mono-num text-sky-300 flex items-center gap-1">
                    <Users className="w-4 h-4" /> {report.attendance.toLocaleString('id-ID')}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[11px] text-slate-400">Laba Bersih</div>
                  <div
                    className={`mt-1 text-lg font-extrabold font-mono-num flex items-center gap-1 ${
                      report.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    <Coins className="w-4 h-4" /> {formatCurrency(report.netProfit)}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[11px] text-slate-400">Perubahan Fans</div>
                  <div
                    className={`mt-1 text-lg font-extrabold font-mono-num ${
                      report.fanChange >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {report.fanChange >= 0 ? '+' : ''}
                    {report.fanChange.toLocaleString('id-ID')}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Hasil Pertandingan</h3>
                {report.results.map((r) => (
                  <div
                    key={r.slotId}
                    className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="font-bold text-slate-100">
                        {r.sideANames.join(' & ')} vs {r.sideBNames.join(' & ')}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {r.matchType} · {r.finish}
                        {r.titleChanged ? ' · JUARA BARU!' : ''}
                      </div>
                    </div>
                    <span className="font-mono-num font-extrabold text-amber-400 shrink-0">
                      {r.rating.toFixed(1)}★
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="px-4 py-3 bg-slate-950 border-t border-slate-800 flex justify-end">
          {finishedAll ? (
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm min-h-[44px]"
            >
              <CheckCircle2 className="w-4 h-4" /> Lanjut ke Minggu Berikutnya
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (phase < 3) setPhase(3);
                else if (slotIndex < report.results.length - 1) {
                  setSlotIndex((i) => i + 1);
                  setPhase(0);
                } else {
                  setFinishedAll(true);
                }
              }}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs min-h-[40px]"
            >
              <Play className="w-3.5 h-3.5" /> Percepat Segmen
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
