import React, { useState } from 'react';
import { Dices, Shirt } from 'lucide-react';
import {
  AttireStyle,
  BodyBuild,
  HeadgearStyle,
  PixelAnimationState,
  PixelSpriteDNA,
} from '../types/game';
import { PixelSpriteCanvas } from './PixelSpriteCanvas';

interface PixelSpriteEditorProps {
  value: PixelSpriteDNA;
  onChange: (next: PixelSpriteDNA) => void;
  isChampion?: boolean;
}

const SKIN_SWATCHES = ['#f8d9c4', '#efc2a4', '#d99b6c', '#b8764b', '#8d5524'];
const PRIMARY_SWATCHES = ['#dc2626', '#2563eb', '#059669', '#7c3aed', '#d97706', '#db2777', '#1e293b', '#0f766e'];
const SECONDARY_SWATCHES = ['#f8fafc', '#fde047', '#38bdf8', '#bef264', '#fb7185', '#f97316', '#a855f7'];
const HAIR_SWATCHES = ['#0f172a', '#451a03', '#facc15', '#dc2626', '#06b6d4', '#cbd5e1', '#ec4899'];
const BOOT_SWATCHES = ['#09090b', '#7f1d1d', '#1e3a8a', '#f8fafc', '#78350f', '#064e3b'];

const BUILDS: { id: BodyBuild; label: string }[] = [
  { id: 'cruiser', label: 'Ringan' },
  { id: 'athletic', label: 'Atletis' },
  { id: 'heavy', label: 'Berat' },
  { id: 'giant', label: 'Raksasa' },
];

const HEADGEARS: { id: HeadgearStyle; label: string }[] = [
  { id: 'spiky', label: 'Rambut: Spiky' },
  { id: 'mohawk', label: 'Rambut: Mohawk' },
  { id: 'long', label: 'Rambut: Gondrong' },
  { id: 'dreadlocks', label: 'Rambut: Gimbal (Dreadlocks)' },
  { id: 'afro', label: 'Rambut: Afro' },
  { id: 'undercut', label: 'Rambut: Undercut' },
  { id: 'twin_braids', label: 'Rambut: Kepang Dua' },
  { id: 'mullet', label: 'Rambut: Mullet' },
  { id: 'ponytail', label: 'Rambut: Kuncir' },
  { id: 'crown_fade', label: 'Rambut: Fade Mahkota' },
  { id: 'bald_beard', label: 'Plontos + Jenggot' },
  { id: 'lucha_mask', label: 'Topeng: Lucha Klasik' },
  { id: 'oni_mask', label: 'Topeng: Oni Bertanduk' },
  { id: 'demon_mask', label: 'Topeng: Iblis Kabuki' },
  { id: 'phantom_mask', label: 'Topeng: Phantom' },
  { id: 'bandana_mask', label: 'Topeng: Bandana Jalanan' },
  { id: 'wolf_hood', label: 'Topeng: Tudung Serigala' },
  { id: 'cyber_helmet', label: 'Helm: Cyber Armor' },
  { id: 'samurai_kabuto', label: 'Helm: Kabuto Samurai' },
  { id: 'visor', label: 'Aksesori: Visor Cyber' },
  { id: 'gold_crown', label: 'Aksesori: Mahkota Juara' },
  { id: 'cowboy_hat', label: 'Topi: Koboi Outlaw' },
];

const ATTIRES: { id: AttireStyle; label: string }[] = [
  { id: 'trunks', label: 'Celana Ring Klasik' },
  { id: 'tights', label: 'Celana Panjang Pro' },
  { id: 'singlet', label: 'Singlet Pegulat' },
  { id: 'street', label: 'Gaya Jalanan' },
  { id: 'armor_vest', label: 'Rompi Taktis' },
  { id: 'kimono', label: 'Gi / Kimono Bela Diri' },
  { id: 'lucha_suit', label: 'Kostum Lucha Full-Body' },
  { id: 'suit', label: 'Jas Eksekutif / Mafia' },
  { id: 'leather_jacket', label: 'Jaket Kulit Biker' },
  { id: 'cyber_suit', label: 'Armor Cyber Neon' },
  { id: 'tribal', label: 'Kain Tradisional & Selempang' },
];

const ACCESSORIES: {
  key: 'hasCape' | 'hasFacePaint' | 'hasScars' | 'hasSunglasses' | 'hasShoulderPads' | 'hasGloves' | 'hasBeard' | 'hasAura';
  label: string;
}[] = [
  { key: 'hasCape', label: 'Jubah (Cape)' },
  { key: 'hasFacePaint', label: 'Cat Wajah' },
  { key: 'hasScars', label: 'Bekas Luka' },
  { key: 'hasSunglasses', label: 'Kacamata Hitam' },
  { key: 'hasShoulderPads', label: 'Bantalan Bahu' },
  { key: 'hasGloves', label: 'Sarung Tangan MMA' },
  { key: 'hasBeard', label: 'Jenggot / Kumis' },
  { key: 'hasAura', label: 'Aura Bintang' },
];

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export const PixelSpriteEditor: React.FC<PixelSpriteEditorProps> = ({
  value,
  onChange,
  isChampion = false,
}) => {
  const [previewMood, setPreviewMood] = useState<PixelAnimationState>('idle');

  const randomize = () => {
    const sec = pick(SECONDARY_SWATCHES);
    onChange({
      skin: pick(SKIN_SWATCHES),
      hair: pick(HAIR_SWATCHES),
      primary: pick(PRIMARY_SWATCHES),
      secondary: sec,
      accent: pick(SECONDARY_SWATCHES),
      bootColor: pick(BOOT_SWATCHES),
      build: pick(BUILDS).id,
      headgear: pick(HEADGEARS).id,
      attire: pick(ATTIRES).id,
      hasCape: Math.random() < 0.25,
      hasFacePaint: Math.random() < 0.2,
      hasScars: Math.random() < 0.2,
      hasSunglasses: Math.random() < 0.2,
      hasShoulderPads: Math.random() < 0.2,
      hasGloves: Math.random() < 0.35,
      hasBeard: Math.random() < 0.25,
      hasAura: Math.random() < 0.15,
    });
  };

  return (
    <div className="p-3 sm:p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
      {/* Live Animated Preview Stage */}
      <div className="flex flex-col sm:flex-row items-center gap-3 bg-slate-900/90 p-3 rounded-xl border border-slate-800">
        <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 bg-[radial-gradient(circle_at_50%_40%,rgba(245,158,11,0.16),transparent_70%)] shrink-0">
          <PixelSpriteCanvas dna={value} state={previewMood} isChampion={isChampion} size={96} fps={6} />
        </div>
        <div className="flex-1 w-full space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1">
              <Shirt className="w-3.5 h-3.5" /> Wardrobe & Preview Pixel
            </span>
            <button
              type="button"
              onClick={randomize}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-sky-300 border border-slate-700 min-h-[34px]"
            >
              <Dices className="w-3.5 h-3.5" /> Acak
            </button>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-1">
            {([
              ['idle', 'Idle'],
              ['taunt', 'Taunt'],
              ['attack', 'Strike'],
              ['grapple', 'Grapple'],
              ['move_aerial', 'Aerial'],
              ['move_slam', 'Slam'],
              ['pinning', 'Pin'],
              ['victory', 'Menang'],
            ] as [PixelAnimationState, string][]).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => setPreviewMood(m)}
                className={`py-1.5 px-1 rounded-lg text-[10px] font-bold border min-h-[34px] ${
                  previewMood === m
                    ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Build, Headgear, Attire */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
        <div>
          <label className="block text-[10px] text-slate-400 mb-1">Postur Tubuh</label>
          <select
            value={value.build}
            onChange={(e) => onChange({ ...value, build: e.target.value as BodyBuild })}
            className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-800 text-white min-h-[38px]"
          >
            {BUILDS.map((b) => (
              <option key={b.id} value={b.id}>{b.label}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] text-slate-400 mb-1">Kepala / Rambut / Topeng (22)</label>
          <select
            value={value.headgear}
            onChange={(e) => onChange({ ...value, headgear: e.target.value as HeadgearStyle })}
            className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-800 text-white min-h-[38px]"
          >
            {HEADGEARS.map((h) => (
              <option key={h.id} value={h.id}>{h.label}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] text-slate-400 mb-1">Gaya Kostum / Wardrobe (11)</label>
          <select
            value={value.attire}
            onChange={(e) => onChange({ ...value, attire: e.target.value as AttireStyle })}
            className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-800 text-white min-h-[38px]"
          >
            {ATTIRES.map((a) => (
              <option key={a.id} value={a.id}>{a.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Color Swatches */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-[10px]">
        <div>
          <div className="text-slate-400 mb-1">Warna Kulit</div>
          <div className="flex flex-wrap gap-1.5">
            {SKIN_SWATCHES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => onChange({ ...value, skin: c })}
                style={{ backgroundColor: c }}
                className={`w-6 h-6 rounded-md border-2 ${
                  value.skin === c ? 'border-white scale-110' : 'border-slate-700'
                }`}
                aria-label={`Kulit ${c}`}
              />
            ))}
          </div>
        </div>

        <div>
          <div className="text-slate-400 mb-1">Kostum Utama</div>
          <div className="flex flex-wrap gap-1.5">
            {PRIMARY_SWATCHES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => onChange({ ...value, primary: c })}
                style={{ backgroundColor: c }}
                className={`w-6 h-6 rounded-md border-2 ${
                  value.primary === c ? 'border-white scale-110' : 'border-slate-700'
                }`}
                aria-label={`Utama ${c}`}
              />
            ))}
          </div>
        </div>

        <div>
          <div className="text-slate-400 mb-1">Warna Sekunder / Trim</div>
          <div className="flex flex-wrap gap-1.5">
            {SECONDARY_SWATCHES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => onChange({ ...value, secondary: c })}
                style={{ backgroundColor: c }}
                className={`w-6 h-6 rounded-md border-2 ${
                  value.secondary === c ? 'border-white scale-110' : 'border-slate-700'
                }`}
                aria-label={`Sekunder ${c}`}
              />
            ))}
          </div>
        </div>

        <div>
          <div className="text-slate-400 mb-1">Warna Aksen / Efek</div>
          <div className="flex flex-wrap gap-1.5">
            {SECONDARY_SWATCHES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => onChange({ ...value, accent: c })}
                style={{ backgroundColor: c }}
                className={`w-6 h-6 rounded-md border-2 ${
                  value.accent === c ? 'border-white scale-110' : 'border-slate-700'
                }`}
                aria-label={`Aksen ${c}`}
              />
            ))}
          </div>
        </div>

        <div>
          <div className="text-slate-400 mb-1">Rambut / Jenggot</div>
          <div className="flex flex-wrap gap-1.5">
            {HAIR_SWATCHES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => onChange({ ...value, hair: c })}
                style={{ backgroundColor: c }}
                className={`w-6 h-6 rounded-md border-2 ${
                  value.hair === c ? 'border-white scale-110' : 'border-slate-700'
                }`}
                aria-label={`Rambut ${c}`}
              />
            ))}
          </div>
        </div>

        <div>
          <div className="text-slate-400 mb-1">Sepatu / Boot</div>
          <div className="flex flex-wrap gap-1.5">
            {BOOT_SWATCHES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => onChange({ ...value, bootColor: c })}
                style={{ backgroundColor: c }}
                className={`w-6 h-6 rounded-md border-2 ${
                  value.bootColor === c ? 'border-white scale-110' : 'border-slate-700'
                }`}
                aria-label={`Boot ${c}`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Wardrobe Accessories */}
      <div className="space-y-1.5 pt-1">
        <div className="text-[10px] text-slate-400">Aksesori Wardrobe Tambahan:</div>
        <div className="flex flex-wrap gap-1.5">
          {ACCESSORIES.map(({ key, label }) => {
            const active = Boolean(value[key]);
            return (
              <button
                key={key}
                type="button"
                onClick={() => onChange({ ...value, [key]: !active })}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border min-h-[34px] ${
                  active
                    ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                    : 'bg-slate-900 border-slate-800 text-slate-400'
                }`}
              >
                {active ? '✓ ' : '+ '}
                {label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
