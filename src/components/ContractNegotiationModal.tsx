import React, { useState } from 'react';
import { X, Handshake, AlertTriangle, CheckCircle2 } from 'lucide-react';
import {
  CardRole,
  ContractClause,
  ContractOffer,
  NegotiationSession,
  PixelSpriteDNA,
} from '../types/game';
import { ALL_CONTRACT_CLAUSES, evaluateContractOffer } from '../engine/contractEngine';
import { formatCurrency } from '../engine/wrestlerUtils';
import { PixelSpriteCanvas } from './PixelSpriteCanvas';

interface ContractNegotiationModalProps {
  initialSession: NegotiationSession;
  sprite: PixelSpriteDNA;
  isChampion?: boolean;
  availableCash: number;
  onClose: () => void;
  onSigned: (session: NegotiationSession) => void;
}

const ROLES: CardRole[] = ['Opener', 'Midcard', 'Upper Midcard', 'Main Eventer'];

export const ContractNegotiationModal: React.FC<ContractNegotiationModalProps> = ({
  initialSession,
  sprite,
  isChampion = false,
  availableCash,
  onClose,
  onSigned,
}) => {
  const [session, setSession] = useState<NegotiationSession>(initialSession);
  const [offer, setOffer] = useState<ContractOffer>(initialSession.currentOffer);

  const toggleClause = (clause: ContractClause) => {
    setOffer((prev) => ({
      ...prev,
      clauses: prev.clauses.includes(clause)
        ? prev.clauses.filter((c) => c !== clause)
        : [...prev.clauses, clause],
    }));
  };

  const handleSubmitOffer = () => {
    const next = evaluateContractOffer(session, offer, availableCash);
    setSession(next);
  };

  const spriteMood =
    session.status === 'accepted'
      ? 'victory'
      : session.status === 'walked_away'
        ? 'hit'
        : session.patience < 45
          ? 'taunt'
          : 'idle';

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-lg bg-slate-900 border-t sm:border border-slate-700 rounded-t-2xl sm:rounded-2xl max-h-[92dvh] flex flex-col overflow-hidden">
        <div className="px-4 py-3 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase tracking-wider font-bold text-amber-400">
              MEJA NEGOSIASI KONTRAK · PUTARAN {session.round}
            </span>
            <h2 className="font-bold text-sm sm:text-base text-white">{session.targetName}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 min-h-[40px] min-w-[40px] flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto space-y-4">
          {/* Wrestler Reaction + Patience */}
          <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-950 border border-slate-800">
            <div className="p-1.5 rounded-xl bg-slate-900 border border-slate-800 shrink-0">
              <PixelSpriteCanvas dna={sprite} state={spriteMood} isChampion={isChampion} size={72} fps={5} />
            </div>
            <div className="flex-1 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400 font-semibold">Kesabaran Agen</span>
                <span className="font-mono-num font-bold text-amber-300">{session.patience}%</span>
              </div>
              <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    session.patience > 60 ? 'bg-emerald-400' : session.patience > 30 ? 'bg-amber-400' : 'bg-rose-500'
                  }`}
                  style={{ width: `${session.patience}%` }}
                />
              </div>
              <p className="text-xs text-slate-200 leading-snug pt-0.5">{session.feedback}</p>
            </div>
          </div>

          {session.status === 'active' ? (
            <div className="space-y-3 text-xs">
              {/* Weekly Wage */}
              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-300 font-semibold">Gaji Mingguan</span>
                  <span className="font-mono-num font-bold text-emerald-400 text-sm">
                    {formatCurrency(offer.weeklyWage)} / mg
                  </span>
                </div>
                <input
                  type="range"
                  min={500}
                  max={6000}
                  step={50}
                  value={offer.weeklyWage}
                  onChange={(e) => setOffer({ ...offer, weeklyWage: Number(e.target.value) })}
                  className="w-full accent-amber-400"
                />
              </div>

              {/* Signing Bonus + Weeks */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5">
                  <div className="text-slate-400">Signing Bonus</div>
                  <div className="font-mono-num font-bold text-amber-300">{formatCurrency(offer.signingBonus)}</div>
                  <input
                    type="range"
                    min={0}
                    max={10000}
                    step={250}
                    value={offer.signingBonus}
                    onChange={(e) => setOffer({ ...offer, signingBonus: Number(e.target.value) })}
                    className="w-full accent-amber-400"
                  />
                </div>
                <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5">
                  <div className="text-slate-400">Durasi Kontrak</div>
                  <div className="font-mono-num font-bold text-sky-300">{offer.weeks} Minggu</div>
                  <input
                    type="range"
                    min={12}
                    max={48}
                    step={4}
                    value={offer.weeks}
                    onChange={(e) => setOffer({ ...offer, weeks: Number(e.target.value) })}
                    className="w-full accent-sky-400"
                  />
                </div>
              </div>

              {/* Role */}
              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
                <div className="text-slate-300 font-semibold">Jaminan Peran di Card</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {ROLES.map((role) => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => setOffer({ ...offer, role })}
                      className={`py-2 px-2.5 rounded-lg border text-xs font-bold min-h-[38px] ${
                        offer.role === role
                          ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                          : 'bg-slate-900 border-slate-800 text-slate-400'
                      }`}
                    >
                      {role}
                    </button>
                  ))}
                </div>
              </div>

              {/* Clauses */}
              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
                <div className="text-slate-300 font-semibold">Klausul Khusus</div>
                <div className="flex flex-wrap gap-1.5">
                  {ALL_CONTRACT_CLAUSES.map((clause) => {
                    const active = offer.clauses.includes(clause);
                    return (
                      <button
                        key={clause}
                        type="button"
                        onClick={() => toggleClause(clause)}
                        className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold min-h-[34px] ${
                          active
                            ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                            : 'bg-slate-900 border-slate-800 text-slate-400'
                        }`}
                      >
                        {active ? '✓ ' : '+ '}
                        {clause}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : session.status === 'accepted' ? (
            <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-xs space-y-2">
              <div className="flex items-center gap-2 font-bold text-sm text-emerald-300">
                <CheckCircle2 className="w-5 h-5" /> Kontrak Disetujui!
              </div>
              <p>
                {session.targetName} sepakat dengan gaji{' '}
                <strong>{formatCurrency(session.currentOffer.weeklyWage)}/mg</strong> selama{' '}
                <strong>{session.currentOffer.weeks} minggu</strong> sebagai{' '}
                <strong>{session.currentOffer.role}</strong>.
              </p>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs space-y-2">
              <div className="flex items-center gap-2 font-bold text-sm text-rose-300">
                <AlertTriangle className="w-5 h-5" /> Negosiasi Gagal
              </div>
              <p>Kesabaran agen habis. Coba lagi di lain waktu dengan tawaran yang lebih kompetitif.</p>
            </div>
          )}
        </div>

        <div className="px-4 py-3 bg-slate-950 border-t border-slate-800 flex gap-2 pb-safe">
          {session.status === 'active' ? (
            <button
              type="button"
              onClick={handleSubmitOffer}
              className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs min-h-[44px]"
            >
              <Handshake className="w-4 h-4" /> Ajukan Tawaran Kontrak
            </button>
          ) : session.status === 'accepted' ? (
            <button
              type="button"
              onClick={() => onSigned(session)}
              className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs min-h-[44px]"
            >
              <CheckCircle2 className="w-4 h-4" /> Sahkan & Tandatangani
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs min-h-[44px]"
            >
              Tutup
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
