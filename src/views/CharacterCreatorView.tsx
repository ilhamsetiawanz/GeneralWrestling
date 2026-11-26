import React, { useState } from 'react';
import { UserPlus, UserCog, Sparkles, Globe, Swords, CheckCircle2, Shield } from 'lucide-react';
import {
  Alignment,
  CardRole,
  CustomMove,
  GameState,
  MoveAnimType,
  MoveCategory,
  PixelAnimationState,
  PixelSpriteDNA,
  PromoterProfile,
  PromotionLogo,
  Wrestler,
  WrestlerAttributes,
  WrestlingStyle,
} from '../types/game';
import { NATIONALITIES, STYLE_STAT_PRESETS } from '../data/initialData';
import { calculateOverall, formatCurrency, getEstimatedMarketWage } from '../engine/wrestlerUtils';
import { PixelSpriteEditor } from '../components/PixelSpriteEditor';
import { PixelSpriteCanvas } from '../components/PixelSpriteCanvas';
import { LogoEditor } from '../components/LogoEditor';

interface CharacterCreatorViewProps {
  state: GameState;
  initialSubTab?: 'wrestler' | 'promoter' | 'logo';
  onCreateWrestler: (wrestler: Wrestler, registrationFee: number) => void;
  onUpdatePromoter: (profile: PromoterProfile) => void;
  onUpdateLogo: (logo: PromotionLogo) => void;
}

const STYLES = Object.keys(STYLE_STAT_PRESETS) as WrestlingStyle[];
const BONUS_POINTS_MAX = 12;

const MOVE_ANIMS: { id: MoveAnimType; label: string; previewState: PixelAnimationState }[] = [
  { id: 'strike_combo', label: 'Kombo Pukulan / Lariat', previewState: 'attack' },
  { id: 'aerial_leap', label: 'Lompatan Udara (Aerial)', previewState: 'move_aerial' },
  { id: 'power_slam', label: 'Bantingan Berat (Slam)', previewState: 'move_slam' },
  { id: 'submission_hold', label: 'Kuncian Sendi (Submission)', previewState: 'move_submission' },
];

export const CharacterCreatorView: React.FC<CharacterCreatorViewProps> = ({
  state,
  initialSubTab = 'wrestler',
  onCreateWrestler,
  onUpdatePromoter,
  onUpdateLogo,
}) => {
  const [subTab, setSubTab] = useState<'wrestler' | 'promoter' | 'logo'>(initialSubTab);

  // Wrestler Creator Form
  const [wName, setWName] = useState('');
  const [wNickname, setWNickname] = useState('');
  const [wNationality, setWNationality] = useState('Indonesia');
  const [wAge, setWAge] = useState(23);
  const [wStyle, setWStyle] = useState<WrestlingStyle>('High-Flyer');
  const [wAlignment, setWAlignment] = useState<Alignment>('Face');
  const [wRole, setWRole] = useState<CardRole>('Upper Midcard');
  const [wGimmick, setWGimmick] = useState('Pendatang baru penuh tekad dengan gaya bertarung spektakuler');
  const [wCatchphrase, setWCatchphrase] = useState('Tak ada yang bisa menghentikan mimpiku!');
  const [customMove, setCustomMove] = useState<CustomMove>({
    name: 'Nusantara 450 Splash',
    category: 'Aerial',
    animType: 'aerial_leap',
    power: 82,
  });

  const [bonusAlloc, setBonusAlloc] = useState<Record<keyof WrestlerAttributes, number>>({
    brawl: 2,
    technical: 2,
    aerial: 4,
    stamina: 2,
    mic: 1,
    psychology: 1,
    starPower: 0,
  });
  const [wSprite, setWSprite] = useState<PixelSpriteDNA>({
    skin: '#d99b6c',
    hair: '#0f172a',
    primary: '#dc2626',
    secondary: '#fde047',
    accent: '#38bdf8',
    bootColor: '#0f172a',
    build: 'athletic',
    headgear: 'oni_mask',
    attire: 'tights',
    hasCape: false,
  });

  // Promoter & Logo Editor Form
  const [pProfile, setPProfile] = useState<PromoterProfile>(state.promoterProfile);
  const [draftLogo, setDraftLogo] = useState<PromotionLogo>(state.logo);

  const usedBonus = Object.values(bonusAlloc).reduce((a, b) => a + b, 0);
  const remainingBonus = BONUS_POINTS_MAX - usedBonus;

  const basePreset = STYLE_STAT_PRESETS[wStyle].attrs;
  const finalAttrs: WrestlerAttributes = {
    brawl: Math.min(95, basePreset.brawl + bonusAlloc.brawl),
    technical: Math.min(95, basePreset.technical + bonusAlloc.technical),
    aerial: Math.min(95, basePreset.aerial + bonusAlloc.aerial),
    stamina: Math.min(95, basePreset.stamina + bonusAlloc.stamina),
    mic: Math.min(95, basePreset.mic + bonusAlloc.mic),
    psychology: Math.min(95, basePreset.psychology + bonusAlloc.psychology),
    starPower: Math.min(95, basePreset.starPower + bonusAlloc.starPower),
  };

  const customCount = state.roster.filter((w) => w.id.startsWith('w-custom-')).length;
  const registrationFee = customCount === 0 ? 0 : state.venueTier === 'backyard' ? 750 : 2500;
  const ovr = calculateOverall(finalAttrs);
  const estWage =
    state.venueTier === 'backyard'
      ? Math.max(250, Math.round(getEstimatedMarketWage(ovr, 45, wRole) * 0.25))
      : getEstimatedMarketWage(ovr, 68, wRole);

  const adjustStat = (key: keyof WrestlerAttributes, delta: number) => {
    setBonusAlloc((prev) => {
      const nextVal = prev[key] + delta;
      if (nextVal < 0 || nextVal > 8) return prev;
      if (delta > 0 && remainingBonus <= 0) return prev;
      return { ...prev, [key]: nextVal };
    });
  };

  const handleCreateWrestlerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wName.trim() || state.cash < registrationFee) return;
    const natObj = NATIONALITIES.find((n) => n.label === wNationality) ?? NATIONALITIES[0];

    const created: Wrestler = {
      id: `w-custom-${Date.now()}`,
      name: wName.trim(),
      nickname: wNickname.trim() || 'Bintang Baru',
      origin: `${natObj.city}, ${natObj.label}`,
      nationality: natObj.label,
      age: wAge,
      style: wStyle,
      alignment: wAlignment,
      gimmick: wGimmick.trim() || STYLE_STAT_PRESETS[wStyle].desc,
      finisher: customMove.name.trim() || 'Signature Finisher',
      customMove: {
        ...customMove,
        name: customMove.name.trim() || 'Signature Finisher',
      },
      catchphrase: wCatchphrase.trim() || 'Waktunya beraksi!',
      attributes: finalAttrs,
      potential: Math.min(98, ovr + 12),
      condition: 98,
      morale: 92,
      momentum: 72,
      popularity: state.venueTier === 'backyard' ? 42 : 68,
      injuredWeeks: 0,
      wins: 0,
      losses: 0,
      draws: 0,
      titleReigns: 0,
      isChampion: false,
      traits: ['Crowd Darling', 'Workhorse'],
      sprite: { ...wSprite },
      contract: {
        weeklyWage: estWage,
        weeksRemaining: 32,
        role: wRole,
        clauses: [],
        signedWeek: state.week,
      },
      trainingFocus: 'balanced',
      trainingIntensity: 'normal',
      promises: [],
    };

    onCreateWrestler(created, registrationFee);
    setWName('');
    setWNickname('');
  };

  const movePreviewState =
    MOVE_ANIMS.find((m) => m.id === customMove.animType)?.previewState ?? 'attack';

  return (
    <div className="space-y-4">
      {/* Sub-Tab Switcher */}
      <div className="p-2 rounded-2xl bg-slate-900 border border-slate-800 grid grid-cols-3 gap-1.5">
        <button
          type="button"
          onClick={() => setSubTab('wrestler')}
          className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-[11px] sm:text-xs font-extrabold min-h-[42px] ${
            subTab === 'wrestler'
              ? 'bg-amber-500 text-slate-950'
              : 'bg-slate-950 text-slate-400 hover:text-slate-200'
          }`}
        >
          <UserPlus className="w-4 h-4 shrink-0" /> Pegulat
        </button>
        <button
          type="button"
          onClick={() => setSubTab('promoter')}
          className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-[11px] sm:text-xs font-extrabold min-h-[42px] ${
            subTab === 'promoter'
              ? 'bg-sky-500 text-slate-950'
              : 'bg-slate-950 text-slate-400 hover:text-slate-200'
          }`}
        >
          <UserCog className="w-4 h-4 shrink-0" /> Promotor
        </button>
        <button
          type="button"
          onClick={() => setSubTab('logo')}
          className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-[11px] sm:text-xs font-extrabold min-h-[42px] ${
            subTab === 'logo'
              ? 'bg-emerald-500 text-slate-950'
              : 'bg-slate-950 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Shield className="w-4 h-4 shrink-0" /> Logo
        </button>
      </div>

      {subTab === 'wrestler' && (
        <form onSubmit={handleCreateWrestlerSubmit} className="space-y-4">
          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" /> Bengkel Karakter Pegulat
                </h2>
                <p className="text-xs text-slate-400">
                  Buat pegulat dengan nasionalitas, gaya gulat, topeng/rambut pixel art, serta jurus finisher sendiri.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-500/40 font-mono-num font-extrabold text-amber-300">
                OVR {ovr}
              </span>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Nama Pegulat *</label>
                <input
                  type="text"
                  required
                  value={wName}
                  onChange={(e) => setWName(e.target.value)}
                  placeholder="Contoh: Rajawali Emas"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white min-h-[40px]"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Julukan (Nickname)</label>
                <input
                  type="text"
                  value={wNickname}
                  onChange={(e) => setWNickname(e.target.value)}
                  placeholder="Contoh: Putra Mahkota Ring"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white min-h-[40px]"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1 flex items-center gap-1">
                  <Globe className="w-3 h-3 text-sky-400" /> Nasionalitas
                </label>
                <select
                  value={wNationality}
                  onChange={(e) => setWNationality(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white min-h-[40px]"
                >
                  {NATIONALITIES.map((n) => (
                    <option key={n.label} value={n.label}>
                      [{n.code}] {n.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] text-slate-400 mb-1 flex items-center gap-1">
                  <Swords className="w-3 h-3 text-amber-400" /> Gaya Gulat
                </label>
                <select
                  value={wStyle}
                  onChange={(e) => setWStyle(e.target.value as WrestlingStyle)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white min-h-[40px]"
                >
                  {STYLES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Alignment</label>
                <select
                  value={wAlignment}
                  onChange={(e) => setWAlignment(e.target.value as Alignment)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white min-h-[40px]"
                >
                  <option value="Face">Face (Favorit Penonton)</option>
                  <option value="Heel">Heel (Antagonis)</option>
                  <option value="Tweener">Tweener (Netral)</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Peran Awal & Usia</label>
                <div className="flex gap-1.5">
                  <select
                    value={wRole}
                    onChange={(e) => setWRole(e.target.value as CardRole)}
                    className="flex-1 px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white min-h-[40px]"
                  >
                    <option value="Main Eventer">Main Eventer</option>
                    <option value="Upper Midcard">Upper Midcard</option>
                    <option value="Midcard">Midcard</option>
                    <option value="Opener">Opener</option>
                  </select>
                  <input
                    type="number"
                    min={18}
                    max={45}
                    value={wAge}
                    onChange={(e) => setWAge(Math.max(18, Math.min(45, Number(e.target.value) || 24)))}
                    className="w-16 px-2 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-center min-h-[40px]"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[10px] text-slate-400 mb-1">Gimmick / Karakter</label>
                <input
                  type="text"
                  value={wGimmick}
                  onChange={(e) => setWGimmick(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white min-h-[40px]"
                />
              </div>

              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Slogan (Catchphrase)</label>
                <input
                  type="text"
                  value={wCatchphrase}
                  onChange={(e) => setWCatchphrase(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white min-h-[40px]"
                />
              </div>
            </div>
          </div>

          {/* Pixel Art Sprite Editor */}
          <PixelSpriteEditor value={wSprite} onChange={setWSprite} />

          {/* Custom Move / Finisher Creator with Live Animation Preview */}
          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 text-xs">
            <div className="font-bold text-sm text-amber-300 flex items-center gap-2">
              <Swords className="w-4 h-4" /> Buat Jurus Andalan (Custom Move & Animasi)
            </div>
            <div className="flex flex-col sm:flex-row items-center gap-3 bg-slate-950 p-3 rounded-xl border border-slate-800">
              <div className="p-2 rounded-xl bg-slate-900 border border-slate-800 shrink-0 flex flex-col items-center">
                <PixelSpriteCanvas dna={wSprite} state={movePreviewState} size={84} fps={6} />
                <span className="text-[10px] text-amber-300 font-bold mt-1">Aksi Jurus</span>
              </div>
              <div className="grid sm:grid-cols-2 gap-2.5 flex-1 w-full">
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Nama Jurus Finisher</label>
                  <input
                    type="text"
                    value={customMove.name}
                    onChange={(e) => setCustomMove({ ...customMove, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-white min-h-[38px]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Kategori</label>
                  <select
                    value={customMove.category}
                    onChange={(e) => setCustomMove({ ...customMove, category: e.target.value as MoveCategory })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-white min-h-[38px]"
                  >
                    <option value="Strike">Strike (Pukulan/Tendangan)</option>
                    <option value="Grapple">Grapple (Bantingan)</option>
                    <option value="Aerial">Aerial (Terbang dari Tali)</option>
                    <option value="Submission">Submission (Kuncian)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Animasi Jurus di Ring</label>
                  <select
                    value={customMove.animType}
                    onChange={(e) => setCustomMove({ ...customMove, animType: e.target.value as MoveAnimType })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-white min-h-[38px]"
                  >
                    {MOVE_ANIMS.map((m) => (
                      <option key={m.id} value={m.id}>{m.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">
                    Daya Hancur (Power: <strong className="text-amber-300">{customMove.power}</strong>)
                  </label>
                  <input
                    type="range"
                    min={65}
                    max={98}
                    value={customMove.power}
                    onChange={(e) => setCustomMove({ ...customMove, power: Number(e.target.value) })}
                    className="w-full accent-amber-400 mt-2"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Attribute Bonus Points */}
          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-white">Distribusi Poin Bonus Atribut</span>
              <span className="px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 font-mono-num font-bold">
                Sisa Poin: {remainingBonus}
              </span>
            </div>

            <div className="grid sm:grid-cols-2 gap-2">
              {([
                ['brawl', 'Brawl'],
                ['technical', 'Teknik'],
                ['aerial', 'Aerial'],
                ['stamina', 'Stamina'],
                ['mic', 'Mic / Promo'],
                ['psychology', 'Psikologi'],
                ['starPower', 'Star Power'],
              ] as [keyof WrestlerAttributes, string][]).map(([key, label]) => (
                <div key={key} className="p-2 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-slate-300 font-semibold">{label}</div>
                    <div className="text-[10px] text-slate-500">
                      Dasar {basePreset[key]} + {bonusAlloc[key]} = <strong className="text-amber-300">{finalAttrs[key]}</strong>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => adjustStat(key, -1)}
                      className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold"
                    >
                      -
                    </button>
                    <span className="w-7 text-center font-mono-num font-bold text-white">{finalAttrs[key]}</span>
                    <button
                      type="button"
                      onClick={() => adjustStat(key, 1)}
                      className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-800">
              <div className="text-xs text-slate-400">
                Gaji Mingguan: <strong className="text-white font-mono-num">{formatCurrency(estWage)}/mg</strong> ·{' '}
                Biaya Daftar:{' '}
                <strong className="text-emerald-400 font-mono-num">
                  {registrationFee === 0 ? 'GRATIS (Karakter Pertama!)' : formatCurrency(registrationFee)}
                </strong>
              </div>
              <button
                type="submit"
                disabled={!wName.trim() || state.cash < registrationFee}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-extrabold text-xs min-h-[44px]"
              >
                <CheckCircle2 className="w-4 h-4" /> Masukkan Pegulat ke Roster
              </button>
            </div>
          </div>
        </form>
      )}

      {subTab === 'promoter' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 text-xs">
            <h2 className="text-sm sm:text-base font-bold text-white">Profil & Karakter Promotor</h2>
            <div className="grid sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Nama Promotor</label>
                <input
                  type="text"
                  value={pProfile.name}
                  onChange={(e) => setPProfile({ ...pProfile, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white min-h-[40px]"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Nasionalitas</label>
                <select
                  value={pProfile.nationality}
                  onChange={(e) => setPProfile({ ...pProfile, nationality: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white min-h-[40px]"
                >
                  {NATIONALITIES.map((n) => (
                    <option key={n.label} value={n.label}>
                      [{n.code}] {n.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Gaya Gulat / Latar Belakang</label>
                <select
                  value={pProfile.backgroundStyle}
                  onChange={(e) => setPProfile({ ...pProfile, backgroundStyle: e.target.value as WrestlingStyle })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white min-h-[40px]"
                >
                  {STYLES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Usia</label>
                <input
                  type="number"
                  min={20}
                  max={75}
                  value={pProfile.age}
                  onChange={(e) => setPProfile({ ...pProfile, age: Number(e.target.value) || 34 })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white min-h-[40px]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[10px] text-slate-400 mb-1">Bio Promotor</label>
                <input
                  type="text"
                  value={pProfile.bio}
                  onChange={(e) => setPProfile({ ...pProfile, bio: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white min-h-[40px]"
                />
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200">
              <strong>Bonus Gaya ({pProfile.backgroundStyle}):</strong>{' '}
              {STYLE_STAT_PRESETS[pProfile.backgroundStyle].promoterPerk}
            </div>
          </div>

          <PixelSpriteEditor
            value={pProfile.sprite}
            onChange={(sprite) => setPProfile({ ...pProfile, sprite })}
          />

          <button
            type="button"
            onClick={() => onUpdatePromoter(pProfile)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-xs min-h-[44px]"
          >
            <CheckCircle2 className="w-4 h-4" /> Simpan Perubahan Karakter Promotor
          </button>
        </div>
      )}

      {subTab === 'logo' && (
        <div className="space-y-4">
          <LogoEditor
            value={draftLogo}
            promotionShort={state.promotionShort}
            onChange={setDraftLogo}
          />
          <button
            type="button"
            onClick={() => onUpdateLogo(draftLogo)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs min-h-[44px]"
          >
            <CheckCircle2 className="w-4 h-4" /> Simpan Logo Promosi
          </button>
        </div>
      )}
    </div>
  );
};
