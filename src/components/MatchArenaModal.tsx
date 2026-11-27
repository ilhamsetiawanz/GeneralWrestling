import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Coins,
  FastForward,
  Flame,
  Gamepad2,
  Play,
  Shield,
  Sparkles,
  Star,
  Swords,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import {
  BookedSlot,
  GameState,
  MatchFinish,
  MatchNarrativeStep,
  PixelAnimationState,
  ShowReport,
  Wrestler,
} from '../types/game';
import { drawMatchArenaFrame } from '../engine/pixelRenderer';
import { buildSlotNarrative, MatchOutcomeOverride, predictSlotRating } from '../engine/simulationEngine';
import { soundEngine } from '../engine/soundEngine';
import { formatCurrency } from '../engine/wrestlerUtils';

interface MatchArenaModalProps {
  preShowState: GameState;
  targetEventId?: string;
  sponsorColor?: string;
  onFinalizeShow: (overrides: Record<string, MatchOutcomeOverride>) => ShowReport;
  onClose: () => void;
}

type ArenaMode = 'choose' | 'sim' | 'play';

interface PlayMatchRuntime {
  hpA: number;
  hpB: number;
  stamA: number;
  stamB: number;
  momA: number;
  momB: number;
  crowdRating: number;
  crowdHeat: number;
  animA: PixelAnimationState;
  animB: PixelAnimationState;
  refState: 'stand' | 'count1' | 'count2' | 'count3' | 'signal';
  effectText?: string;
  moveBanner?: string;
  shake?: boolean;
  turnCount: number;
  finished: boolean;
  winnerSide: 'A' | 'B' | 'Draw' | null;
  finish: MatchFinish;
  log: MatchNarrativeStep[];
  busy: boolean;
}

function buildSimPreview(slot: BookedSlot, state: GameState): {
  winnerSide: 'A' | 'B' | 'Draw';
  finish: MatchFinish;
  rating: number;
  crowdHeat: number;
  narrative: MatchNarrativeStep[];
  winnerMoveName?: string;
} {
  const participants = slot.participantIds
    .map((id) => state.roster.find((w) => w.id === id))
    .filter((w): w is Wrestler => Boolean(w));
  const isTag = slot.matchType === 'Tag Team 2v2' && participants.length >= 4;
  const sideA = isTag ? participants.slice(0, 2) : [participants[0]];
  const sideB = isTag ? participants.slice(2, 4) : [participants[1]];
  const predicted = predictSlotRating(
    slot,
    state.roster,
    state.storylines,
    state.facilities.productionLevel,
    state.tagChemistry,
    state.factions
  );
  const rating = Math.min(5.0, Math.max(1.0, Number((predicted + (Math.random() - 0.45) * 0.45).toFixed(2))));
  const narrative = buildSlotNarrative(slot, sideA, sideB, slot.winnerSide, slot.finish, rating);
  const winW = slot.winnerSide === 'A' ? sideA[0] : slot.winnerSide === 'B' ? sideB[0] : undefined;
  return {
    winnerSide: slot.winnerSide,
    finish: slot.finish,
    rating,
    crowdHeat: Math.min(100, Math.round(rating * 18 + (state.week % 4 === 0 ? 10 : 0))),
    narrative,
    winnerMoveName: winW?.customMove?.name || winW?.finisher,
  };
}

export const MatchArenaModal: React.FC<MatchArenaModalProps> = ({
  preShowState,
  targetEventId,
  sponsorColor,
  onFinalizeShow,
  onClose,
}) => {
  const targetEvent = targetEventId
    ? preShowState.schedule.find((e) => e.id === targetEventId)
    : preShowState.schedule.find((e) => !e.completed);
  const validSlots = useMemo(
    () =>
      preShowState.bookingCard.filter((slot) => {
        const count = slot.participantIds.filter((id) => preShowState.roster.some((w) => w.id === id)).length;
        return count >= 2;
      }),
    [preShowState.bookingCard, preShowState.roster]
  );

  const [slotIdx, setSlotIdx] = useState(0);
  const [overrides, setOverrides] = useState<Record<string, MatchOutcomeOverride>>({});
  const [finalReport, setFinalReport] = useState<ShowReport | null>(null);
  const [speed, setSpeed] = useState<1 | 2>(1);

  const currentSlot = validSlots[slotIdx];
  const isPromo = currentSlot?.matchType === 'Promo / Segmen Cerita';

  const [mode, setMode] = useState<ArenaMode>(() => {
    if (!validSlots[0]) return 'sim';
    if (validSlots[0].matchType === 'Promo / Segmen Cerita') return 'sim';
    if (validSlots[0].playMode === 'play') return 'play';
    if (validSlots[0].playMode === 'sim') return 'sim';
    return 'choose';
  });
  const [playerSide, setPlayerSide] = useState<'A' | 'B'>(validSlots[0]?.playerSide ?? 'A');

  // Sim playback state
  const [simStepIdx, setSimStepIdx] = useState(0);
  const [simData, setSimData] = useState<ReturnType<typeof buildSimPreview> | null>(() =>
    validSlots[0] ? buildSimPreview(validSlots[0], preShowState) : null
  );

  // Playable match runtime state
  const [playState, setPlayState] = useState<PlayMatchRuntime | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Resolve current wrestlers
  const participants = currentSlot
    ? currentSlot.participantIds
        .map((id) => preShowState.roster.find((w) => w.id === id))
        .filter((w): w is Wrestler => Boolean(w))
    : [];
  const isTag = currentSlot?.matchType === 'Tag Team 2v2' && participants.length >= 4;
  const sideA = isTag ? participants.slice(0, 2) : participants.slice(0, 1);
  const sideB = isTag ? participants.slice(2, 4) : participants.slice(1, 2);
  const leftW = sideA[0] ?? preShowState.roster[0];
  const rightW = sideB[0] ?? preShowState.roster[1] ?? preShowState.roster[0];

  const initPlayRuntime = (slot: BookedSlot, side: 'A' | 'B') => {
    const startRating = Math.max(2.0, predictSlotRating(slot, preShowState.roster, preShowState.storylines, preShowState.facilities.productionLevel) - 0.9);
    const introStep: MatchNarrativeStep = {
      phaseLabel: 'Bel Pembuka',
      text: `Bel berbunyi! Anda mengendalikan ${side === 'A' ? leftW.name : rightW.name}. Pilih jurus terbaik untuk memukau penonton & meraih kemenangan!`,
      animA: 'taunt',
      animB: 'taunt',
      refState: 'stand',
    };
    soundEngine.playBell();
    setPlayState({
      hpA: 100,
      hpB: 100,
      stamA: 100,
      stamB: 100,
      momA: 25,
      momB: 25,
      crowdRating: Number(startRating.toFixed(2)),
      crowdHeat: 55,
      animA: 'taunt',
      animB: 'taunt',
      refState: 'stand',
      turnCount: 0,
      finished: false,
      winnerSide: null,
      finish: 'Clean Pinfall',
      log: [introStep],
      busy: false,
    });
  };

  // Finalize if no valid slots
  useEffect(() => {
    if (validSlots.length === 0 && !finalReport) {
      setFinalReport(onFinalizeShow({}));
    }
  }, [validSlots.length, finalReport, onFinalizeShow]);

  // Move to next slot or finish entire show
  const completeCurrentSlot = (outcome: MatchOutcomeOverride) => {
    if (!currentSlot) return;
    const nextOverrides = { ...overrides, [currentSlot.id]: outcome };
    setOverrides(nextOverrides);

    if (slotIdx < validSlots.length - 1) {
      const nextIdx = slotIdx + 1;
      const nextSlot = validSlots[nextIdx];
      setSlotIdx(nextIdx);
      setSimStepIdx(0);
      setSimData(buildSimPreview(nextSlot, preShowState));
      setPlayerSide(nextSlot.playerSide ?? 'A');
      if (nextSlot.matchType === 'Promo / Segmen Cerita') {
        setMode('sim');
        setPlayState(null);
      } else if (nextSlot.playMode === 'play') {
        setMode('play');
        initPlayRuntime(nextSlot, nextSlot.playerSide ?? 'A');
      } else if (nextSlot.playMode === 'sim') {
        setMode('sim');
        setPlayState(null);
      } else {
        setMode('choose');
        setPlayState(null);
      }
    } else {
      const report = onFinalizeShow(nextOverrides);
      setFinalReport(report);
    }
  };

  const handleSkipAll = () => {
    const report = onFinalizeShow(overrides);
    setFinalReport(report);
  };

  // Sim Mode auto-advance timer + sound effects
  useEffect(() => {
    if (finalReport || mode !== 'sim' || !simData || !currentSlot) return;

    const step = simData.narrative[simStepIdx];
    if (step) {
      if (simStepIdx === 0) soundEngine.playBell();
      else if (step.animA === 'victory' || step.animB === 'victory') soundEngine.playVictoryFanfare();
      else if (step.animA === 'move_aerial' || step.animB === 'move_aerial') soundEngine.playAerial();
      else if (step.animA === 'move_slam' || step.animB === 'move_slam') soundEngine.playSlam();
      else if (step.shake || step.effectText) soundEngine.playStrike();
    }

    const duration = speed === 2 ? 700 : 1350;
    const t = window.setTimeout(() => {
      if (simStepIdx < simData.narrative.length - 1) {
        setSimStepIdx((i) => i + 1);
      } else {
        completeCurrentSlot({
          winnerSide: simData.winnerSide,
          finish: simData.finish,
          rating: simData.rating,
          narrative: simData.narrative,
        });
      }
    }, duration);

    return () => window.clearTimeout(t);
  }, [finalReport, mode, simStepIdx, simData, speed, slotIdx]);

  // Draw Pixel Ring Canvas continuously
  useEffect(() => {
    if (finalReport || !currentSlot || !leftW || !rightW) return;
    let frame = 0;

    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      let animA: PixelAnimationState = 'idle';
      let animB: PixelAnimationState = 'idle';
      let refState: 'stand' | 'count1' | 'count2' | 'count3' | 'signal' = 'stand';
      let effectText: string | undefined;
      let shake = false;
      let heat = 55;

      if (mode === 'sim' && simData) {
        const step = simData.narrative[simStepIdx];
        if (step) {
          animA = step.animA;
          animB = step.animB;
          refState = step.refState ?? 'stand';
          effectText = step.effectText;
          shake = Boolean(step.shake);
        }
        heat = simData.crowdHeat;
      } else if (mode === 'play' && playState) {
        animA = playState.animA;
        animB = playState.animB;
        refState = playState.refState;
        effectText = playState.effectText;
        shake = Boolean(playState.shake);
        heat = playState.crowdHeat;
      } else if (mode === 'choose') {
        animA = 'taunt';
        animB = 'taunt';
      }

      drawMatchArenaFrame(
        ctx,
        canvas.width,
        canvas.height,
        frame,
        leftW.sprite,
        rightW.sprite,
        animA,
        animB,
        leftW.isChampion,
        rightW.isChampion,
        heat,
        preShowState.week % 4 === 0,
        preShowState.venueTier,
        preShowState.logo,
        currentSlot.matchType,
        sponsorColor,
        {
          refState,
          effectText,
          shake,
          tagLeftDna: isTag ? sideA[1]?.sprite : undefined,
          tagRightDna: isTag ? sideB[1]?.sprite : undefined,
        }
      );
    };

    draw();
    const interval = window.setInterval(() => {
      frame += 1;
      draw();
    }, 170);

    return () => window.clearInterval(interval);
  }, [finalReport, currentSlot, leftW, rightW, mode, simStepIdx, simData, playState, isTag, preShowState, sponsorColor]);

  // Interactive Player Action Handler
  const handlePlayerAction = (
    action: 'strike' | 'grapple' | 'aerial' | 'taunt' | 'counter' | 'finisher' | 'pin'
  ) => {
    if (!playState || playState.finished || playState.busy || !currentSlot) return;

    const pIsA = playerSide === 'A';
    const playerW = pIsA ? leftW : rightW;
    const enemyW = pIsA ? rightW : leftW;
    const pHp = pIsA ? playState.hpA : playState.hpB;
    const eHp = pIsA ? playState.hpB : playState.hpA;
    const pStam = pIsA ? playState.stamA : playState.stamB;
    const eStam = pIsA ? playState.stamB : playState.stamA;
    const pMom = pIsA ? playState.momA : playState.momB;
    const eMom = pIsA ? playState.momB : playState.momA;

    let nextPHp = pHp;
    let nextEHp = eHp;
    let nextPStam = pStam;
    let nextEStam = eStam;
    let nextPMom = pMom;
    let nextEMom = eMom;
    let ratingGain = 0.08;
    let heatGain = 4;
    let animP: PixelAnimationState = 'attack';
    let animE: PixelAnimationState = 'hit';
    let refState: PlayMatchRuntime['refState'] = 'stand';
    let effectText: string | undefined;
    let moveBanner: string | undefined;
    let shake = false;
    let stepText = '';
    let phaseLabel = `Ronde ${playState.turnCount + 1}`;
    let finished = false;
    let winnerSide: 'A' | 'B' | null = null;
    let finish: MatchFinish = 'Clean Pinfall';

    if (action === 'pin') {
      animP = 'pinning';
      animE = 'downed';
      const pinChance = eHp <= 18 ? 0.96 : eHp <= 35 ? 0.72 : eHp <= 50 ? 0.4 : 0.12;
      const success = Math.random() < pinChance;
      if (success) {
        soundEngine.playVictoryFanfare();
        refState = 'count3';
        effectText = '3!!';
        animP = 'victory';
        animE = 'downed';
        finished = true;
        winnerSide = playerSide;
        finish = playerW.style === 'Technician' ? 'Submission' : 'Clean Pinfall';
        ratingGain = 0.28;
        stepText = `${playerW.name} mengunci ${enemyW.name}! Wasit menghitung: 1... 2... 3!! ${playerW.name} MENANG!`;
      } else {
        soundEngine.playStrike();
        refState = 'count2';
        effectText = '2.9!';
        ratingGain = 0.25;
        heatGain = 10;
        nextPMom = Math.max(10, pMom - 10);
        stepText = `${playerW.name} melakukan pinfall! 1... 2... NYARIS 3! ${enemyW.name} mengangkat bahu di detik terakhir!`;
      }
    } else if (action === 'finisher') {
      const fName = playerW.customMove?.name || playerW.finisher;
      const fAnim = playerW.customMove?.animType;
      if (fAnim === 'aerial_leap') {
        soundEngine.playAerial();
        animP = 'move_aerial';
      } else if (fAnim === 'power_slam') {
        soundEngine.playSlam();
        animP = 'move_slam';
      } else if (fAnim === 'submission_hold') {
        soundEngine.playStrike();
        animP = 'move_submission';
      } else {
        soundEngine.playSlam();
        animP = 'attack';
      }
      const dmg = Math.round(26 + (playerW.customMove?.power ?? 80) * 0.18);
      nextEHp = Math.max(4, eHp - dmg);
      nextPMom = 15;
      nextPStam = Math.max(5, pStam - 16);
      ratingGain = 0.35;
      heatGain = 14;
      shake = true;
      effectText = 'FINISHER!';
      moveBanner = fName;
      stepText = `SPEKTAKULER! ${playerW.name} menghantamkan jurus pamungkas ${fName} telak ke ${enemyW.name}! (-${dmg} HP)`;
    } else if (action === 'strike') {
      soundEngine.playStrike();
      const dmg = Math.round(10 + playerW.attributes.brawl * 0.09);
      nextEHp = Math.max(5, eHp - dmg);
      nextPStam = Math.max(5, pStam - 8);
      nextPMom = Math.min(100, pMom + 16);
      animP = 'attack';
      animE = 'hit';
      effectText = 'POW!';
      ratingGain = 0.11;
      stepText = `${playerW.name} menghujani ${enemyW.name} dengan kombo pukulan dan tendangan cepat (-${dmg} HP).`;
    } else if (action === 'grapple') {
      soundEngine.playSlam();
      const dmg = Math.round(14 + playerW.attributes.technical * 0.09);
      nextEHp = Math.max(5, eHp - dmg);
      nextEStam = Math.max(5, eStam - 10);
      nextPStam = Math.max(5, pStam - 13);
      nextPMom = Math.min(100, pMom + 20);
      animP = 'move_slam';
      animE = 'hit';
      shake = true;
      effectText = 'SLAM!';
      ratingGain = 0.15;
      stepText = `${playerW.name} membanting ${enemyW.name} dengan suplex keras ke tengah kanvas! (-${dmg} HP)`;
    } else if (action === 'aerial') {
      soundEngine.playAerial();
      const dmg = Math.round(16 + playerW.attributes.aerial * 0.11);
      nextEHp = Math.max(5, eHp - dmg);
      nextPStam = Math.max(5, pStam - 17);
      nextPMom = Math.min(100, pMom + 22);
      animP = 'move_aerial';
      animE = 'hit';
      effectText = 'FLY!';
      ratingGain = 0.24;
      heatGain = 10;
      stepText = `AKSI UDARA! ${playerW.name} melompat dari tali teratas menerjang ${enemyW.name}! Penonton bersorak riuh! (-${dmg} HP)`;
    } else if (action === 'taunt') {
      soundEngine.playClick();
      nextPStam = Math.min(100, pStam + 10);
      nextPMom = Math.min(100, pMom + 28);
      animP = 'taunt';
      animE = 'idle';
      ratingGain = 0.2;
      heatGain = 9;
      effectText = 'HYPE!';
      stepText = `${playerW.name} memprovokasi arena: "${playerW.catchphrase}" — Momentum melonjak +28%!`;
    } else if (action === 'counter') {
      soundEngine.playClick();
      nextPStam = Math.min(100, pStam + 25);
      nextPMom = Math.min(100, pMom + 10);
      animP = 'grapple';
      animE = 'idle';
      ratingGain = 0.08;
      effectText = 'GUARD!';
      stepText = `${playerW.name} memasang kuda-kuda pertahanan rapat & memulihkan stamina (+25 Stamina).`;
    }

    const updatedStep: MatchNarrativeStep = {
      phaseLabel,
      text: stepText,
      animA: pIsA ? animP : animE,
      animB: pIsA ? animE : animP,
      refState,
      effectText,
      moveBanner,
      shake,
    };

    const nextRating = Number(Math.min(5.0, playState.crowdRating + ratingGain).toFixed(2));
    const nextHeat = Math.min(100, playState.crowdHeat + heatGain);
    const nextLog = [...playState.log, updatedStep];

    if (finished && winnerSide) {
      setPlayState({
        ...playState,
        hpA: pIsA ? nextPHp : nextEHp,
        hpB: pIsA ? nextEHp : nextPHp,
        stamA: pIsA ? nextPStam : nextEStam,
        stamB: pIsA ? nextEStam : nextPStam,
        momA: pIsA ? nextPMom : nextEMom,
        momB: pIsA ? nextEMom : nextPMom,
        crowdRating: nextRating,
        crowdHeat: nextHeat,
        animA: pIsA ? animP : animE,
        animB: pIsA ? animE : animP,
        refState,
        effectText,
        moveBanner,
        shake,
        turnCount: playState.turnCount + 1,
        finished: true,
        winnerSide,
        finish,
        log: nextLog,
        busy: false,
      });
      return;
    }

    // Apply player's move first, then trigger AI counter-turn after 550ms
    setPlayState({
      ...playState,
      hpA: pIsA ? nextPHp : nextEHp,
      hpB: pIsA ? nextEHp : nextPHp,
      stamA: pIsA ? nextPStam : nextEStam,
      stamB: pIsA ? nextEStam : nextPStam,
      momA: pIsA ? nextPMom : nextEMom,
      momB: pIsA ? nextEMom : nextPMom,
      crowdRating: nextRating,
      crowdHeat: nextHeat,
      animA: pIsA ? animP : animE,
      animB: pIsA ? animE : animP,
      refState,
      effectText,
      moveBanner,
      shake,
      turnCount: playState.turnCount + 1,
      log: nextLog,
      busy: true,
    });

    window.setTimeout(() => {
      setPlayState((curr) => {
        if (!curr || curr.finished) return curr;
        // AI Turn
        const guarded = action === 'counter';
        const cPHp = pIsA ? curr.hpA : curr.hpB;
        const cEHp = pIsA ? curr.hpB : curr.hpA;
        const cPStam = pIsA ? curr.stamA : curr.stamB;
        const cEStam = pIsA ? curr.stamB : curr.stamA;
        const cEMom = pIsA ? curr.momB : curr.momA;

        // If player is very low HP and AI is healthy, AI tries a pin!
        if (cPHp <= 24 && Math.random() < 0.55) {
          const playerKickout = cPStam >= 25 || Math.random() < 0.45;
          if (!playerKickout) {
            soundEngine.playVictoryFanfare();
            const aiWinSide: 'A' | 'B' = pIsA ? 'B' : 'A';
            const aiStep: MatchNarrativeStep = {
              phaseLabel: `Balasan ${enemyW.name}`,
              text: `${enemyW.name} langsung mengunci pinfall! 1... 2... 3!! Anda kehabisan tenaga untuk kickout!`,
              animA: aiWinSide === 'A' ? 'victory' : 'downed',
              animB: aiWinSide === 'B' ? 'victory' : 'downed',
              refState: 'count3',
              effectText: '3!!',
            };
            return {
              ...curr,
              animA: aiStep.animA,
              animB: aiStep.animB,
              refState: 'count3',
              effectText: '3!!',
              moveBanner: undefined,
              shake: false,
              finished: true,
              winnerSide: aiWinSide,
              finish: 'Clean Pinfall',
              log: [...curr.log, aiStep],
              busy: false,
            };
          } else {
            soundEngine.playStrike();
            const kickStep: MatchNarrativeStep = {
              phaseLabel: 'Kickout 2.9!',
              text: `${enemyW.name} mencoba menutup laga! 1... 2... ANDA BERHASIL KICKOUT DI DETIK 2.9!`,
              animA: pIsA ? 'taunt' : 'hit',
              animB: pIsA ? 'hit' : 'taunt',
              refState: 'count2',
              effectText: 'KICKOUT!',
            };
            return {
              ...curr,
              crowdRating: Number(Math.min(5.0, curr.crowdRating + 0.2).toFixed(2)),
              animA: kickStep.animA,
              animB: kickStep.animB,
              refState: 'count2',
              effectText: 'KICKOUT!',
              moveBanner: undefined,
              shake: false,
              log: [...curr.log, kickStep],
              busy: false,
            };
          }
        }

        // AI Finisher if AI Momentum >= 85
        let aiDmg = Math.round(9 + (enemyW.attributes.brawl + enemyW.attributes.technical) * 0.045);
        let aiAnim: PixelAnimationState = 'attack';
        let aiBanner: string | undefined;
        let aiText = `${enemyW.name} membalas dengan serangan balik cepat!`;

        if (cEMom >= 85 && !guarded) {
          aiDmg = 22;
          aiAnim = 'move_slam';
          aiBanner = enemyW.customMove?.name || enemyW.finisher;
          aiText = `AWAS! ${enemyW.name} menghantam Anda dengan ${aiBanner}! (-${aiDmg} HP)`;
          soundEngine.playSlam();
        } else if (guarded) {
          aiDmg = Math.max(2, Math.round(aiDmg * 0.3));
          const counterDmg = 8;
          aiText = `${playerW.name} menangkis serangan ${enemyW.name} dan melayangkan counter cepat! (-${counterDmg} HP lawan)`;
          soundEngine.playStrike();
          const finalEHp = Math.max(4, cEHp - counterDmg);
          const finalPHp = Math.max(5, cPHp - aiDmg);
          const step: MatchNarrativeStep = {
            phaseLabel: `Counter`,
            text: aiText,
            animA: pIsA ? 'attack' : 'hit',
            animB: pIsA ? 'hit' : 'attack',
            refState: 'stand',
            effectText: 'COUNTER!',
          };
          return {
            ...curr,
            hpA: pIsA ? finalPHp : finalEHp,
            hpB: pIsA ? finalEHp : finalPHp,
            momA: pIsA ? Math.min(100, curr.momA + 12) : Math.max(10, curr.momA - 5),
            momB: pIsA ? Math.max(10, curr.momB - 5) : Math.min(100, curr.momB + 12),
            crowdRating: Number(Math.min(5.0, curr.crowdRating + 0.14).toFixed(2)),
            animA: step.animA,
            animB: step.animB,
            refState: 'stand',
            effectText: 'COUNTER!',
            moveBanner: undefined,
            shake: false,
            log: [...curr.log, step],
            busy: false,
          };
        } else {
          soundEngine.playStrike();
          aiText = `${enemyW.name} membalas dengan ${enemyW.style === 'High-Flyer' ? 'tendangan akrobatik' : 'bantingan keras'}! (-${aiDmg} HP)`;
        }

        const nextPhpAfterAi = Math.max(5, cPHp - aiDmg);
        const nextAiMom = aiBanner ? 15 : Math.min(100, cEMom + 18);
        const aiStep: MatchNarrativeStep = {
          phaseLabel: `Serangan ${enemyW.name}`,
          text: aiText,
          animA: pIsA ? 'hit' : aiAnim,
          animB: pIsA ? aiAnim : 'hit',
          refState: 'stand',
          effectText: aiBanner ? 'HIT!' : undefined,
          moveBanner: aiBanner,
          shake: Boolean(aiBanner),
        };

        return {
          ...curr,
          hpA: pIsA ? nextPhpAfterAi : curr.hpA,
          hpB: pIsA ? curr.hpB : nextPhpAfterAi,
          stamA: pIsA ? curr.stamA : Math.min(100, cEStam + 4),
          stamB: pIsA ? Math.min(100, cEStam + 4) : curr.stamB,
          momA: pIsA ? curr.momA : nextAiMom,
          momB: pIsA ? nextAiMom : curr.momB,
          crowdRating: Number(Math.min(5.0, curr.crowdRating + 0.08).toFixed(2)),
          animA: aiStep.animA,
          animB: aiStep.animB,
          refState: 'stand',
          effectText: aiStep.effectText,
          moveBanner: aiBanner,
          shake: Boolean(aiBanner),
          log: [...curr.log, aiStep],
          busy: false,
        };
      });
    }, 520);
  };

  const activeSimStep = mode === 'sim' && simData ? simData.narrative[simStepIdx] : undefined;
  const activeNarrativeLog =
    mode === 'play' && playState
      ? [...playState.log].reverse()
      : mode === 'sim' && simData
        ? simData.narrative.slice(0, simStepIdx + 1).reverse()
        : [];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4">
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-700 rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[94dvh]">
        {/* Header */}
        <div className="px-4 py-3 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="text-[10px] uppercase tracking-wider font-bold text-amber-400 block truncate">
              {preShowState.venueTier === 'backyard'
                ? 'BELAKANG RING · TANPA KAMERA TV'
                : targetEvent?.type === 'PPV'
                  ? 'PREMIUM LIVE EVENT'
                  : targetEvent?.type === 'House Show'
                    ? 'HOUSE SHOW TUR LOKAL'
                    : `WEEKLY SHOW · MINGGU ${preShowState.week}`}
            </span>
            <h2 className="font-pixel text-xs sm:text-sm text-white mt-0.5 truncate">
              {finalReport ? finalReport.showName : targetEvent?.name ?? `${preShowState.promotionShort} Show #${preShowState.week}`}
            </h2>
          </div>

          {!finalReport && (
            <div className="flex items-center gap-1.5 shrink-0">
              {mode === 'sim' && !isPromo && (
                <button
                  type="button"
                  onClick={() => {
                    setMode('play');
                    initPlayRuntime(currentSlot, playerSide);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-xs font-bold text-emerald-300 border border-emerald-500/40"
                  title="Ambil Alih Kontrol Pertandingan"
                >
                  <Gamepad2 className="w-3.5 h-3.5" /> Mainkan
                </button>
              )}
              {mode === 'play' && !playState?.finished && (
                <button
                  type="button"
                  onClick={() => {
                    setMode('sim');
                    setSimStepIdx(0);
                    setSimData(buildSimPreview(currentSlot, preShowState));
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-xs font-bold text-sky-300 border border-sky-500/40"
                >
                  <Zap className="w-3.5 h-3.5" /> Sim
                </button>
              )}
              {mode === 'sim' && (
                <button
                  type="button"
                  onClick={() => setSpeed((s) => (s === 1 ? 2 : 1))}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-sky-300 border border-slate-700"
                >
                  {speed}x
                </button>
              )}
              <button
                type="button"
                onClick={handleSkipAll}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-xs font-bold text-amber-300 border border-amber-500/40"
              >
                <FastForward className="w-3.5 h-3.5" /> Skip
              </button>
            </div>
          )}
        </div>

        {/* Body */}
        <div className="p-3.5 sm:p-4 overflow-y-auto space-y-3">
          {!finalReport && currentSlot && leftW && rightW ? (
            <>
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="font-semibold text-slate-200">
                  Segmen {slotIdx + 1} / {validSlots.length} · {currentSlot.matchType}
                </span>
                {currentSlot.isMainEvent && (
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
                    {sideA.map((w) => w.name).join(' & ')}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-950/85 text-[11px] font-bold text-rose-300 border border-slate-700 truncate">
                    {sideB.map((w) => w.name).join(' & ')}
                  </span>
                </div>

                {(activeSimStep?.moveBanner || playState?.moveBanner) && (
                  <div className="absolute bottom-2 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-amber-400 text-slate-950 font-pixel text-[9px] flex items-center gap-1 shadow-lg whitespace-nowrap">
                    <Zap className="w-3 h-3 fill-slate-950" />{' '}
                    {(activeSimStep?.moveBanner || playState?.moveBanner || '').toUpperCase()}!
                  </div>
                )}
              </div>

              {/* MODE 1: CHOOSE PLAY OR SIM */}
              {mode === 'choose' && (
                <div className="p-3.5 rounded-xl bg-slate-950 border border-amber-500/40 space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-white text-sm">
                      Ingin Memainkan Match Ini Sendiri?
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Pilih kontrol pegulat atau tonton simulasi
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPlayerSide('A')}
                      className={`p-2 rounded-xl border text-xs font-bold min-h-[40px] truncate ${
                        playerSide === 'A'
                          ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                          : 'bg-slate-900 border-slate-800 text-slate-400'
                      }`}
                    >
                      Kontrol: {leftW.name}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPlayerSide('B')}
                      className={`p-2 rounded-xl border text-xs font-bold min-h-[40px] truncate ${
                        playerSide === 'B'
                          ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                          : 'bg-slate-900 border-slate-800 text-slate-400'
                      }`}
                    >
                      Kontrol: {rightW.name}
                    </button>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setMode('play');
                        initPlayRuntime(currentSlot, playerSide);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs min-h-[44px]"
                    >
                      <Gamepad2 className="w-4 h-4" /> Mainkan Match Ini!
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('sim');
                        setSimStepIdx(0);
                        setSimData(buildSimPreview(currentSlot, preShowState));
                      }}
                      className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 font-bold text-xs border border-slate-700 min-h-[44px]"
                    >
                      <Zap className="w-4 h-4" /> Simulasi Otomatis
                    </button>
                  </div>
                </div>
              )}

              {/* MODE 2: PLAYABLE RING COMBAT HUD & CONTROLS */}
              {mode === 'play' && playState && (
                <div className="space-y-2.5">
                  {/* HP / Stamina / Momentum Bars */}
                  <div className="grid grid-cols-2 gap-2.5 p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-[11px]">
                    <div className="space-y-1">
                      <div className="flex justify-between font-bold text-sky-300">
                        <span className="truncate">{leftW.name} {playerSide === 'A' ? '(ANDA)' : ''}</span>
                        <span>{playState.hpA}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div className="h-full bg-sky-500 transition-all" style={{ width: `${playState.hpA}%` }} />
                      </div>
                      <div className="flex justify-between text-[10px] text-slate-400">
                        <span>Stam {playState.stamA}%</span>
                        <span className="text-amber-300 font-bold">Mom {playState.momA}%</span>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between font-bold text-rose-300">
                        <span className="truncate">{rightW.name} {playerSide === 'B' ? '(ANDA)' : ''}</span>
                        <span>{playState.hpB}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div className="h-full bg-rose-500 transition-all" style={{ width: `${playState.hpB}%` }} />
                      </div>
                      <div className="flex justify-between text-[10px] text-slate-400">
                        <span>Stam {playState.stamB}%</span>
                        <span className="text-amber-300 font-bold">Mom {playState.momB}%</span>
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  {!playState.finished ? (
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 text-[11px]">
                      <button
                        type="button"
                        disabled={playState.busy}
                        onClick={() => handlePlayerAction('strike')}
                        className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-700 font-bold text-white min-h-[44px] flex flex-col items-center justify-center"
                      >
                        <Swords className="w-3.5 h-3.5 text-sky-400 mb-0.5" /> Strike
                      </button>
                      <button
                        type="button"
                        disabled={playState.busy}
                        onClick={() => handlePlayerAction('grapple')}
                        className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-700 font-bold text-white min-h-[44px] flex flex-col items-center justify-center"
                      >
                        <Flame className="w-3.5 h-3.5 text-orange-400 mb-0.5" /> Bantingan
                      </button>
                      <button
                        type="button"
                        disabled={playState.busy}
                        onClick={() => handlePlayerAction('aerial')}
                        className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-700 font-bold text-white min-h-[44px] flex flex-col items-center justify-center"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-amber-400 mb-0.5" /> Aerial
                      </button>
                      <button
                        type="button"
                        disabled={playState.busy}
                        onClick={() => handlePlayerAction('taunt')}
                        className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-700 font-bold text-white min-h-[44px] flex flex-col items-center justify-center"
                      >
                        <Star className="w-3.5 h-3.5 text-yellow-400 mb-0.5" /> Taunt
                      </button>
                      <button
                        type="button"
                        disabled={playState.busy}
                        onClick={() => handlePlayerAction('counter')}
                        className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-700 font-bold text-white min-h-[44px] flex flex-col items-center justify-center"
                      >
                        <Shield className="w-3.5 h-3.5 text-emerald-400 mb-0.5" /> Bertahan
                      </button>
                      {(playerSide === 'A' ? playState.momA : playState.momB) >= 80 ? (
                        <button
                          type="button"
                          disabled={playState.busy}
                          onClick={() => handlePlayerAction('finisher')}
                          className="p-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-extrabold min-h-[44px] flex flex-col items-center justify-center shadow-lg shadow-amber-500/20"
                        >
                          <Zap className="w-3.5 h-3.5 fill-slate-950 mb-0.5" /> FINISHER!
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={playState.busy}
                          onClick={() => handlePlayerAction('pin')}
                          className="p-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-extrabold min-h-[44px] flex flex-col items-center justify-center"
                        >
                          <Trophy className="w-3.5 h-3.5 mb-0.5" /> Pin 1-2-3
                        </button>
                      )}
                      {(playerSide === 'A' ? playState.momA : playState.momB) >= 80 && (
                        <button
                          type="button"
                          disabled={playState.busy}
                          onClick={() => handlePlayerAction('pin')}
                          className="col-span-3 sm:col-span-6 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs min-h-[40px]"
                        >
                          Lakukan Pinfall / Kuncian Menang Sekarang! (Rating Laga: {playState.crowdRating.toFixed(2)}★)
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-400 flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-bold text-emerald-200">
                        Pertandingan Selesai! Pemenang:{' '}
                        {playState.winnerSide === 'A' ? sideA.map((w) => w.name).join(' & ') : sideB.map((w) => w.name).join(' & ')}{' '}
                        ({playState.crowdRating.toFixed(2)}★)
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          completeCurrentSlot({
                            winnerSide: playState.winnerSide ?? 'A',
                            finish: playState.finish,
                            rating: playState.crowdRating,
                            narrative: playState.log,
                          })
                        }
                        className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs min-h-[38px]"
                      >
                        {slotIdx < validSlots.length - 1 ? 'Lanjut Segmen Berikutnya →' : 'Lihat Hasil Show →'}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Live Play-by-Play Narrative Feed */}
              {activeNarrativeLog.length > 0 && (
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-amber-400">
                    <span>Narasi Pertandingan (Play-by-Play)</span>
                    <span className="font-mono-num text-slate-400">
                      {mode === 'play' && playState
                        ? `Rating Live ${playState.crowdRating.toFixed(1)}★`
                        : simData
                          ? `Heat ${simData.crowdHeat}%`
                          : ''}
                    </span>
                  </div>
                  <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                    {activeNarrativeLog.map((step, i) => (
                      <div
                        key={i}
                        className={`p-2 rounded-lg text-xs leading-relaxed ${
                          i === 0
                            ? 'bg-slate-900 border border-amber-500/40 text-white font-semibold'
                            : 'bg-slate-900/40 text-slate-400'
                        }`}
                      >
                        <span className="text-[10px] font-bold text-sky-400 mr-1.5">[{step.phaseLabel}]</span>
                        {step.text}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : finalReport ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[11px] text-slate-400">Rating Show</div>
                  <div className="mt-1 text-lg font-extrabold font-mono-num text-amber-400 flex items-center gap-1">
                    <Star className="w-4 h-4 fill-amber-400" /> {finalReport.overallRating.toFixed(2)}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[11px] text-slate-400">Penonton</div>
                  <div className="mt-1 text-lg font-extrabold font-mono-num text-sky-300 flex items-center gap-1">
                    <Users className="w-4 h-4" /> {finalReport.attendance.toLocaleString('id-ID')}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[11px] text-slate-400">Laba Bersih</div>
                  <div
                    className={`mt-1 text-lg font-extrabold font-mono-num flex items-center gap-1 ${
                      finalReport.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    <Coins className="w-4 h-4" /> {formatCurrency(finalReport.netProfit)}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[11px] text-slate-400">Perubahan Fans</div>
                  <div
                    className={`mt-1 text-lg font-extrabold font-mono-num ${
                      finalReport.fanChange >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {finalReport.fanChange >= 0 ? '+' : ''}
                    {finalReport.fanChange.toLocaleString('id-ID')}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Hasil Pertandingan</h3>
                {finalReport.results.map((r) => (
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
          ) : null}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 bg-slate-950 border-t border-slate-800 flex justify-end gap-2">
          {finalReport ? (
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm min-h-[44px]"
            >
              <CheckCircle2 className="w-4 h-4" /> Lanjut ke Konferensi Pers & Minggu Baru
            </button>
          ) : mode === 'sim' && simData ? (
            <button
              type="button"
              onClick={() => {
                if (simStepIdx < simData.narrative.length - 1) {
                  setSimStepIdx(simData.narrative.length - 1);
                } else {
                  completeCurrentSlot({
                    winnerSide: simData.winnerSide,
                    finish: simData.finish,
                    rating: simData.rating,
                    narrative: simData.narrative,
                  });
                }
              }}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs min-h-[40px]"
            >
              <Play className="w-3.5 h-3.5" /> Percepat Segmen
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
};
