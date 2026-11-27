import React, { useState } from 'react';
import {
  Play,
  PlusCircle,
  Trophy,
  UserCheck,
  Sparkles,
  Globe,
  Swords,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react';
import {
  GameState,
  PromoterProfile,
  PromotionLogo,
  StartingTier,
  WrestlingStyle,
} from '../types/game';
import {
  DEFAULT_LOGO,
  DEFAULT_PROMOTER_SPRITE,
  NATIONALITIES,
  STARTING_TIER_INFO,
  STYLE_STAT_PRESETS,
} from '../data/initialData';
import { formatCurrency } from '../engine/wrestlerUtils';
import { PixelSpriteCanvas } from '../components/PixelSpriteCanvas';
import { PixelSpriteEditor } from '../components/PixelSpriteEditor';
import { PromotionLogoCanvas } from '../components/PromotionLogoCanvas';
import { LogoEditor } from '../components/LogoEditor';

interface StartScreenProps {
  savedGame: GameState | null;
  onContinueSaved: () => void;
  onStartNewCareer: (
    promotionName: string,
    promoterProfile: PromoterProfile,
    options: {
      startingTier: StartingTier;
      logo: PromotionLogo;
      worldTitleName?: string;
      openWrestlerCreator?: boolean;
    }
  ) => void;
  canInstallPwa?: boolean;
  onInstallPwa?: () => void;
}

const STYLES = Object.keys(STYLE_STAT_PRESETS) as WrestlingStyle[];
const TIERS: StartingTier[] = ['backyard', 'indie', 'established'];

export const StartScreen: React.FC<StartScreenProps> = ({
  savedGame,
  onContinueSaved,
  onStartNewCareer,
  canInstallPwa,
  onInstallPwa,
}) => {
  const [step, setStep] = useState<'welcome' | 'promotion' | 'logo' | 'promoter'>(
    savedGame ? 'welcome' : 'promotion'
  );

  const [startingTier, setStartingTier] = useState<StartingTier>('backyard');
  const [promotionName, setPromotionName] = useState('Ring Belakang Nusantara');
  const [worldTitleName, setWorldTitleName] = useState('');
  const [logo, setLogo] = useState<PromotionLogo>({ ...DEFAULT_LOGO });

  const [promoterName, setPromoterName] = useState('Coach Arya');
  const [nationality, setNationality] = useState('Indonesia');
  const [backgroundStyle, setBackgroundStyle] = useState<WrestlingStyle>('Showman');
  const [age, setAge] = useState(30);
  const [bio, setBio] = useState('Promotor muda yang merintis liga gulat dari belakang ring.');
  const [sprite, setSprite] = useState({ ...DEFAULT_PROMOTER_SPRITE });

  const promoShort =
    promotionName
      .trim()
      .split(/\s+/)
      .map((w) => w[0])
      .join('')
      .toUpperCase()
      .slice(0, 4) || 'RBN';

  const handleLaunch = (openWrestlerCreator = false) => {
    const profile: PromoterProfile = {
      name: promoterName.trim() || 'Coach Arya',
      nationality,
      backgroundStyle,
      age,
      bio: bio.trim() || 'Promotor gulat profesional.',
      sprite,
    };
    onStartNewCareer(promotionName.trim() || 'Ring Belakang Nusantara', profile, {
      startingTier,
      logo,
      worldTitleName: worldTitleName.trim() || undefined,
      openWrestlerCreator,
    });
  };

  return (
    <div className="min-h-[100dvh] bg-[#0b0f19] text-slate-100 flex flex-col items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-2xl space-y-4">
        {/* Pixel Art Hero Header */}
        <div className="p-4 sm:p-6 rounded-2xl border border-amber-500/40 bg-gradient-to-br from-slate-900 via-[#12192d] to-slate-950 text-center space-y-2 shadow-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/40 text-[10px] font-bold text-amber-300 uppercase tracking-wider">
            <Trophy className="w-3.5 h-3.5" /> Pixel Wrestling Promoter Simulator
          </div>
          <h1 className="font-pixel text-base sm:text-xl text-white leading-relaxed">
            GULAT MANAGER 26
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 max-w-lg mx-auto">
            Mulai dari nol di belakang ring atau sirkuit indie: rancang logo promosi, ciptakan karakter promotor & pegulat pixel art, kejar kontrak TV, dan kuasai dunia gulat!
          </p>
          {canInstallPwa && onInstallPwa && (
            <div className="pt-1">
              <button
                type="button"
                onClick={onInstallPwa}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 text-sky-300 font-bold text-xs min-h-[38px]"
              >
                + Pasang Aplikasi (PWA) di HP / Desktop
              </button>
            </div>
          )}
        </div>

        {/* Step 0: Saved Career Choice */}
        {step === 'welcome' && savedGame && (
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                Karier Tersimpan (Local Storage)
              </span>
              <span className="font-mono-num text-[11px] text-slate-400 shrink-0">
                M{savedGame.season} · Minggu {savedGame.week}
              </span>
            </div>

            <div className="flex items-center gap-3.5 p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="flex items-center gap-2 shrink-0">
                <div className="p-1 rounded-xl bg-slate-900 border border-slate-800">
                  <PromotionLogoCanvas logo={savedGame.logo} size={48} />
                </div>
                <div className="p-1 rounded-xl bg-slate-900 border border-slate-800">
                  <PixelSpriteCanvas
                    dna={savedGame.promoterProfile.sprite}
                    state="taunt"
                    size={56}
                    fps={5}
                  />
                </div>
              </div>
              <div className="min-w-0 space-y-1">
                <h2 className="font-bold text-base text-white leading-tight">{savedGame.promotionName}</h2>
                <p className="text-xs text-amber-300 font-semibold leading-snug">
                  Promotor: {savedGame.promoterProfile.name} ({savedGame.promoterProfile.nationality} · {savedGame.promoterProfile.backgroundStyle})
                </p>
                <p className="text-xs text-slate-400 font-mono-num">
                  Kas {formatCurrency(savedGame.cash)} · {savedGame.fans.toLocaleString('id-ID')} Fans · {savedGame.tvDealPerWeek > 0 ? savedGame.tvDealName : 'Belakang Ring'}
                </p>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onContinueSaved}
                className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm min-h-[48px]"
              >
                <Play className="w-4 h-4 fill-slate-950" /> Lanjutkan Karier
              </button>
              <button
                type="button"
                onClick={() => setStep('promotion')}
                className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-sm border border-slate-700 min-h-[48px]"
              >
                <PlusCircle className="w-4 h-4 text-amber-400" /> Mulai Promosi Baru
              </button>
            </div>
          </div>
        )}

        {/* Step 1: Pilih Titik Awal + Nama Promosi + Nama Promotor */}
        {step === 'promotion' && (
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                  LANGKAH 1 / 3 · TITIK AWAL & NAMA PROMOSI
                </span>
                <h2 className="text-base font-bold text-white mt-0.5">
                  Tentukan Awal Perjalanan, Nama Gulat & Promotor
                </h2>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-500/40 font-pixel text-xs text-amber-300 shrink-0">
                {promoShort}
              </span>
            </div>

            {/* Starting Tier Picker */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-300">Pilih Skala Awal Promosi:</div>
              <div className="grid gap-2">
                {TIERS.map((t) => {
                  const info = STARTING_TIER_INFO[t];
                  const active = startingTier === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setStartingTier(t)}
                      className={`text-left p-3 rounded-xl border transition-colors ${
                        active
                          ? 'bg-amber-500/15 border-amber-400'
                          : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs sm:text-sm font-bold text-white">{info.title}</span>
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] font-extrabold text-amber-300 shrink-0">
                          {info.badge}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">{info.subtitle}</p>
                      <div className="mt-1.5 text-[10px] font-mono-num text-slate-300">
                        Kas {formatCurrency(info.cash)} · {info.fans.toLocaleString('id-ID')} Fans · Prestige {info.prestige} · {info.rosterCount} Pegulat
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 text-xs sm:text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Nama Promosi / Liga Gulat
                </label>
                <input
                  type="text"
                  value={promotionName}
                  onChange={(e) => setPromotionName(e.target.value)}
                  placeholder="Contoh: Ring Belakang Nusantara"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-amber-400 min-h-[44px]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Nama Promotor (Anda)
                </label>
                <input
                  type="text"
                  value={promoterName}
                  onChange={(e) => setPromoterName(e.target.value)}
                  placeholder="Contoh: Coach Arya"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-amber-400 min-h-[44px]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Nama Sabuk Gelar Utama Perusahaan (Opsional)
                </label>
                <input
                  type="text"
                  value={worldTitleName}
                  onChange={(e) => setWorldTitleName(e.target.value)}
                  placeholder={`Default: Sabuk Juara Dunia ${promoShort}`}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-amber-400 min-h-[44px]"
                />
              </div>
            </div>

            <div className="flex justify-between gap-2 pt-1">
              {savedGame ? (
                <button
                  type="button"
                  onClick={() => setStep('welcome')}
                  className="inline-flex items-center gap-1 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs min-h-[44px]"
                >
                  <ChevronLeft className="w-4 h-4" /> Kembali
                </button>
              ) : (
                <div />
              )}
              <button
                type="button"
                onClick={() => setStep('logo')}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs sm:text-sm min-h-[44px]"
              >
                Lanjut: Buat Logo Promosi <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Buat Logo Promosi */}
        {step === 'logo' && (
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                  LANGKAH 2 / 3 · IDENTITAS VISUAL
                </span>
                <h2 className="text-base font-bold text-white mt-0.5">
                  Buat Logo untuk {promotionName || 'Promosi Anda'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setStep('promotion')}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 text-xs font-bold text-slate-300 min-h-[36px] shrink-0 whitespace-nowrap"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Kembali
              </button>
            </div>

            <LogoEditor value={logo} promotionShort={promoShort} onChange={setLogo} />

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setStep('promoter')}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs sm:text-sm min-h-[44px]"
              >
                Lanjut: Buat Karakter Promotor <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Buat Karakter Promotor */}
        {step === 'promoter' && (
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
                  LANGKAH 3 / 3 · KARAKTER PROMOTOR
                </span>
                <h2 className="text-base font-bold text-white mt-0.5">
                  Kustomisasi Promotor: {promoterName || 'Coach Arya'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setStep('logo')}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 text-xs font-bold text-slate-300 min-h-[36px] shrink-0 whitespace-nowrap"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Ubah Logo
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1 flex items-center gap-1">
                  <Globe className="w-3.5 h-3.5 text-sky-400" /> Nasionalitas Promotor
                </label>
                <select
                  value={nationality}
                  onChange={(e) => setNationality(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white min-h-[42px]"
                >
                  {NATIONALITIES.map((n) => (
                    <option key={n.label} value={n.label}>
                      [{n.code}] {n.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1 flex items-center gap-1">
                  <Swords className="w-3.5 h-3.5 text-amber-400" /> Gaya Gulat / Latar Belakang
                </label>
                <select
                  value={backgroundStyle}
                  onChange={(e) => setBackgroundStyle(e.target.value as WrestlingStyle)}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white min-h-[42px]"
                >
                  {STYLES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">Usia</label>
                <input
                  type="number"
                  min={20}
                  max={70}
                  value={age}
                  onChange={(e) => setAge(Math.max(20, Math.min(70, Number(e.target.value) || 30)))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white min-h-[42px]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">Bio Singkat</label>
                <input
                  type="text"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white min-h-[42px]"
                />
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200">
              <strong>Keahlian Promotor ({backgroundStyle}):</strong>{' '}
              {STYLE_STAT_PRESETS[backgroundStyle].promoterPerk}
            </div>

            <PixelSpriteEditor value={sprite} onChange={setSprite} />

            <div className="grid sm:grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => handleLaunch(true)}
                className="inline-flex items-center justify-center gap-1.5 py-3 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-xs sm:text-sm min-h-[48px]"
              >
                <Sparkles className="w-4 h-4" /> Mulai & Buat Pegulat Bintang
              </button>
              <button
                type="button"
                onClick={() => handleLaunch(false)}
                className="inline-flex items-center justify-center gap-1.5 py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs sm:text-sm min-h-[48px]"
              >
                <UserCheck className="w-4 h-4" /> Langsung Masuk Arena
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
