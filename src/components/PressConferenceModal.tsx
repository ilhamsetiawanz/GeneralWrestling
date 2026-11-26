import React, { useState } from 'react';
import { Mic2, CheckCircle2 } from 'lucide-react';
import { PressQuestion } from '../types/game';

interface PressConferenceModalProps {
  questions: PressQuestion[];
  onAnswer: (effects: {
    prestigeDelta: number;
    moraleDelta: number;
    fanDelta: number;
    heatBoost: number;
  }) => void;
  onClose: () => void;
}

export const PressConferenceModal: React.FC<PressConferenceModalProps> = ({
  questions,
  onAnswer,
  onClose,
}) => {
  const [idx, setIdx] = useState(0);
  const [quote, setQuote] = useState<string | null>(null);

  const current = questions[idx];
  if (!current) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-3">
      <div className="w-full max-w-lg bg-slate-900 border border-amber-500/40 rounded-2xl overflow-hidden shadow-2xl">
        <div className="px-4 py-3 bg-slate-950 border-b border-slate-800 flex items-center gap-2">
          <Mic2 className="w-4 h-4 text-amber-400" />
          <div>
            <div className="text-[10px] font-bold uppercase text-amber-400">
              KONFERENSI PERS PASCA-PPV ({idx + 1}/{questions.length})
            </div>
            <div className="text-xs font-bold text-white">{current.reporter}</div>
          </div>
        </div>

        <div className="p-4 space-y-3 text-xs sm:text-sm">
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 leading-relaxed">
            "{current.question}"
          </div>

          {quote ? (
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-xs font-semibold">
                {quote}
              </div>
              <button
                type="button"
                onClick={() => {
                  setQuote(null);
                  if (idx < questions.length - 1) setIdx((i) => i + 1);
                  else onClose();
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs min-h-[42px]"
              >
                <CheckCircle2 className="w-4 h-4" />
                {idx < questions.length - 1 ? 'Pertanyaan Berikutnya' : 'Tutup Konferensi Pers'}
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {current.options.map((opt, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    onAnswer(opt);
                    setQuote(opt.replyQuote);
                  }}
                  className="w-full text-left p-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-white min-h-[44px]"
                >
                  ▸ {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
