import React, { useMemo, useState } from 'react';
import { X, MessageSquare, FileSignature, Award, ShieldAlert, Dumbbell, Paintbrush, CheckCircle2 } from 'lucide-react';
import { CustomMove, DialogueNodeChoice, MoveAnimType, MoveCategory, Wrestler } from '../types/game';
import { calculateOverall, formatCurrency } from '../engine/wrestlerUtils';
import { buildWrestlerDialogueGraph, evaluateConditionExpr, DialogueContextInfo } from '../engine/dialogueEngine';
import { PixelSpriteCanvas } from './PixelSpriteCanvas';
import { PixelSpriteEditor } from './PixelSpriteEditor';

interface WrestlerDetailModalProps {
  wrestler: Wrestler;
  initialMode?: 'profile' | 'talk';
  currentWeek: number;
  dialogueContext?: DialogueContextInfo;
  onClose: () => void;
  onUpdateWrestler: (updated: Wrestler) => void;
  onOpenContract: (wrestler: Wrestler) => void;
}

export const WrestlerDetailModal: React.FC<WrestlerDetailModalProps> = ({
  wrestler,
  initialMode = 'profile',
  currentWeek,
  dialogueContext,
  onClose,
  onUpdateWrestler,
  onOpenContract,
}) => {
  const [tab, setTab] = useState<'profile' | 'talk' | 'customize'>(initialMode);
  const [draftSprite, setDraftSprite] = useState(wrestler.sprite);
  const [draftMove, setDraftMove] = useState<CustomMove>(
    wrestler.customMove ?? {
      name: wrestler.finisher,
      category: 'Strike',
      animType: 'strike_combo',
      power: 80,
    }
  );

  // Dialogue state
  const graph = useMemo(
    () => buildWrestlerDialogueGraph(wrestler, dialogueContext),
    [wrestler, dialogueContext]
  );
  const [nodeId, setNodeId] = useState<string>(graph.start);
  const [dialogueVars, setDialogueVars] = useState(graph.vars);
  const [lastEffectNote, setLastEffectNote] = useState<string>('');

  const currentNode = graph.nodes[nodeId] ?? graph.nodes[graph.start];
  const ovr = calculateOverall(wrestler.attributes);

  const handleChoice = (choice: DialogueNodeChoice) => {
    let updated = structuredClone(wrestler) as Wrestler;
    const notes: string[] = [];

    if (choice.effect) {
      if (choice.effect.moraleDelta) {
        updated.morale = Math.min(99, Math.max(10, updated.morale + choice.effect.moraleDelta));
        notes.push(`Moral ${choice.effect.moraleDelta >= 0 ? '+' : ''}${choice.effect.moraleDelta}`);
      }
      if (choice.effect.momentumDelta) {
        updated.momentum = Math.min(99, Math.max(10, updated.momentum + choice.effect.momentumDelta));
        notes.push(`Momentum ${choice.effect.momentumDelta >= 0 ? '+' : ''}${choice.effect.momentumDelta}`);
      }
      if (choice.effect.alignmentChange) {
        updated.alignment = choice.effect.alignmentChange;
        notes.push(`Alignment berubah ke ${choice.effect.alignmentChange}`);
      }
      if (choice.effect.promise) {
        updated.promises = [
          ...updated.promises,
          {
            id: `prom-${currentWeek}-${Date.now()}`,
            type: choice.effect.promise.type,
            description: choice.effect.promise.description,
            deadlineWeek: currentWeek + choice.effect.promise.weeks,
            fulfilled: false,
          },
        ];
        setDialogueVars((prev) => ({ ...prev, has_promise: true }));
        notes.push(`Janji dibuat (deadline Minggu ${currentWeek + choice.effect.promise.weeks})`);
      }
    }

    if (notes.length > 0) {
      onUpdateWrestler(updated);
      setLastEffectNote(notes.join(' · '));
    }

    setNodeId(choice.to);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-xl bg-slate-900 border-t sm:border border-slate-700 rounded-t-2xl sm:rounded-2xl max-h-[92dvh] flex flex-col overflow-hidden">
        {/* Top Bar */}
        <div className="px-4 py-3 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="font-mono-num font-extrabold text-sm px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
              OVR {ovr}
            </span>
            <div>
              <h2 className="font-bold text-sm sm:text-base text-white flex items-center gap-1.5">
                {wrestler.name}
                {wrestler.isChampion && <Award className="w-4 h-4 text-amber-400" />}
              </h2>
              <p className="text-[11px] text-slate-400">
                "{wrestler.nickname}" · {wrestler.origin}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 min-h-[40px] min-w-[40px] flex items-center justify-center"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switch */}
        <div className="px-4 pt-2.5 flex gap-2 border-b border-slate-800 bg-slate-950/60 overflow-x-auto">
          <button
            type="button"
            onClick={() => setTab('profile')}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-colors shrink-0 ${
              tab === 'profile' ? 'border-amber-400 text-amber-300' : 'border-transparent text-slate-400'
            }`}
          >
            Profil & Atribut
          </button>
          <button
            type="button"
            onClick={() => {
              setNodeId(graph.start);
              setTab('talk');
            }}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-colors inline-flex items-center gap-1.5 shrink-0 ${
              tab === 'talk' ? 'border-sky-400 text-sky-300' : 'border-transparent text-slate-400'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" /> Diskusi Promotor
          </button>
          <button
            type="button"
            onClick={() => setTab('customize')}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-colors inline-flex items-center gap-1.5 shrink-0 ${
              tab === 'customize' ? 'border-emerald-400 text-emerald-300' : 'border-transparent text-slate-400'
            }`}
          >
            <Paintbrush className="w-3.5 h-3.5" /> Tampilan & Move
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 overflow-y-auto space-y-4">
          {tab === 'profile' ? (
            <>
              <div className="flex items-center gap-4 bg-slate-950/70 p-3 rounded-xl border border-slate-800">
                <div className="p-2 rounded-xl bg-slate-900 border border-slate-800 shrink-0">
                  <PixelSpriteCanvas
                    dna={wrestler.sprite}
                    state="taunt"
                    isChampion={wrestler.isChampion}
                    size={96}
                    fps={5}
                  />
                </div>
                <div className="text-xs space-y-1.5 min-w-0">
                  <div className="flex flex-wrap gap-1.5">
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-200 font-semibold">
                      {wrestler.style}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 font-semibold">
                      {wrestler.alignment}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-amber-300 font-semibold">
                      Potensi {wrestler.potential}
                    </span>
                  </div>
                  <p className="text-slate-300 leading-snug">{wrestler.gimmick}</p>
                  <p className="text-amber-300/90 font-semibold">Finisher: {wrestler.finisher}</p>
                  <p className="text-slate-400 font-mono-num">
                    Rekor: {wrestler.wins}M - {wrestler.losses}K - {wrestler.draws}S · Pop {wrestler.popularity}
                  </p>
                </div>
              </div>

              {/* Attributes */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Atribut Pegulat
                </h3>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {[
                    ['Brawl / Pukulan', wrestler.attributes.brawl],
                    ['Teknik / Mat', wrestler.attributes.technical],
                    ['Aerial / Terbang', wrestler.attributes.aerial],
                    ['Stamina / Fisik', wrestler.attributes.stamina],
                    ['Mic / Kharisma', wrestler.attributes.mic],
                    ['Psikologi Ring', wrestler.attributes.psychology],
                    ['Star Power', wrestler.attributes.starPower],
                    ['Momentum', wrestler.momentum],
                  ].map(([label, val]) => (
                    <div key={String(label)} className="bg-slate-950/70 p-2 rounded-lg border border-slate-800">
                      <div className="flex justify-between mb-1">
                        <span className="text-slate-400">{label}</span>
                        <span className="font-mono-num font-bold text-white">{val}</span>
                      </div>
                      <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${Number(val) >= 82 ? 'bg-emerald-400' : Number(val) >= 68 ? 'bg-sky-400' : 'bg-amber-400'}`}
                          style={{ width: `${val}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Traits, Contract, Promises */}
              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5">
                  <div className="font-bold text-slate-300">Sifat & Kontrak</div>
                  <div className="flex flex-wrap gap-1">
                    {wrestler.traits.map((t) => (
                      <span key={t} className="px-2 py-0.5 rounded bg-slate-800 text-slate-200 text-[11px]">
                        {t}
                      </span>
                    ))}
                  </div>
                  <div className="text-slate-400 pt-1">
                    Gaji: <strong className="text-white font-mono-num">{formatCurrency(wrestler.contract.weeklyWage)}/mg</strong>
                  </div>
                  <div className="text-slate-400">
                    Sisa Kontrak: <strong className="text-amber-300 font-mono-num">{wrestler.contract.weeksRemaining} minggu</strong>
                  </div>
                  {wrestler.contract.clauses.length > 0 && (
                    <div className="text-rose-300 text-[11px]">
                      Klausul: {wrestler.contract.clauses.join(', ')}
                    </div>
                  )}
                </div>

                <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5">
                  <div className="font-bold text-slate-300 flex items-center gap-1">
                    <Dumbbell className="w-3.5 h-3.5 text-emerald-400" /> Latihan & Janji Aktif
                  </div>
                  <div className="text-slate-400">
                    Fokus: <strong className="text-emerald-300 uppercase">{wrestler.trainingFocus}</strong> ({wrestler.trainingIntensity})
                  </div>
                  {wrestler.promises.filter((p) => !p.fulfilled).length === 0 ? (
                    <p className="text-slate-500 text-[11px]">Belum ada janji aktif.</p>
                  ) : (
                    wrestler.promises
                      .filter((p) => !p.fulfilled)
                      .map((p) => (
                        <div key={p.id} className="p-1.5 rounded bg-amber-500/10 border border-amber-500/30 text-amber-200 text-[11px] flex items-start gap-1">
                          <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span>{p.description} (Minggu {p.deadlineWeek})</span>
                        </div>
                      ))
                  )}
                </div>
              </div>
            </>
          ) : tab === 'talk' ? (
            /* Dialogue Runner UI */
            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-950 border border-slate-800">
                <div className="p-1.5 rounded-xl bg-slate-900 border border-slate-800 shrink-0">
                  <PixelSpriteCanvas
                    dna={wrestler.sprite}
                    state={currentNode.mood}
                    isChampion={wrestler.isChampion}
                    size={72}
                    fps={6}
                  />
                </div>
                <div className="space-y-1">
                  <div className="text-[11px] font-bold text-sky-400 uppercase">{currentNode.speaker}</div>
                  <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">{currentNode.line}</p>
                </div>
              </div>

              {lastEffectNote && (
                <div className="px-3 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-semibold">
                  Dampak: {lastEffectNote}
                </div>
              )}

              <div className="space-y-2">
                {currentNode.end ? (
                  <button
                    type="button"
                    onClick={() => setTab('profile')}
                    className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs min-h-[44px]"
                  >
                    Selesai Berbicara
                  </button>
                ) : currentNode.choices ? (
                  currentNode.choices
                    .filter((c) => evaluateConditionExpr(c.if, dialogueVars))
                    .map((choice, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleChoice(choice)}
                        className="w-full text-left py-2.5 px-3.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-xs sm:text-sm font-medium text-slate-100 min-h-[44px] transition-colors"
                      >
                        ▸ {choice.text}
                      </button>
                    ))
                ) : currentNode.next ? (
                  <button
                    type="button"
                    onClick={() => setNodeId(currentNode.next!)}
                    className="w-full py-2.5 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-xs min-h-[44px]"
                  >
                    Lanjutkan
                  </button>
                ) : null}
              </div>
            </div>
          ) : (
            /* Customize Look (Mask/Hair) & Move */
            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
                <div className="font-bold text-amber-300">Ubah Jurus Andalan (Finisher / Move)</div>
                <div className="grid sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">Nama Move</label>
                    <input
                      type="text"
                      value={draftMove.name}
                      onChange={(e) => setDraftMove({ ...draftMove, name: e.target.value })}
                      className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-800 text-white min-h-[38px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">Kategori</label>
                    <select
                      value={draftMove.category}
                      onChange={(e) => setDraftMove({ ...draftMove, category: e.target.value as MoveCategory })}
                      className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-800 text-white min-h-[38px]"
                    >
                      <option value="Strike">Strike</option>
                      <option value="Grapple">Grapple</option>
                      <option value="Aerial">Aerial</option>
                      <option value="Submission">Submission</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] text-slate-400 mb-1">Animasi Jurus di Ring</label>
                    <select
                      value={draftMove.animType}
                      onChange={(e) => setDraftMove({ ...draftMove, animType: e.target.value as MoveAnimType })}
                      className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-800 text-white min-h-[38px]"
                    >
                      <option value="strike_combo">Kombo Pukulan / Lariat</option>
                      <option value="aerial_leap">Lompatan Udara (Aerial)</option>
                      <option value="power_slam">Bantingan Berat (Slam)</option>
                      <option value="submission_hold">Kuncian Sendi (Submission)</option>
                    </select>
                  </div>
                </div>
              </div>

              <PixelSpriteEditor
                value={draftSprite}
                onChange={setDraftSprite}
                isChampion={wrestler.isChampion}
              />

              <button
                type="button"
                onClick={() => {
                  onUpdateWrestler({
                    ...wrestler,
                    sprite: draftSprite,
                    finisher: draftMove.name.trim() || wrestler.finisher,
                    customMove: draftMove,
                  });
                  setTab('profile');
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs min-h-[42px]"
              >
                <CheckCircle2 className="w-4 h-4" /> Simpan Tampilan & Move Pegulat
              </button>
            </div>
          )}
        </div>

        {/* Bottom Actions */}
        <div className="px-4 py-3 bg-slate-950 border-t border-slate-800 flex gap-2 pb-safe">
          <button
            type="button"
            onClick={() => onOpenContract(wrestler)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs min-h-[44px]"
          >
            <FileSignature className="w-4 h-4" /> Negosiasi Kontrak
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs min-h-[44px]"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
