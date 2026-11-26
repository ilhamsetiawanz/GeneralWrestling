import React, { useState } from 'react';
import { Eraser, Paintbrush } from 'lucide-react';
import { LogoShape, PromotionLogo } from '../types/game';
import { PromotionLogoCanvas } from './PromotionLogoCanvas';

interface LogoEditorProps {
  value: PromotionLogo;
  promotionShort: string;
  onChange: (next: PromotionLogo) => void;
}

const SHAPES: { id: LogoShape; label: string }[] = [
  { id: 'shield', label: 'Perisai' },
  { id: 'crown', label: 'Mahkota' },
  { id: 'belt', label: 'Sabuk' },
  { id: 'star', label: 'Bintang' },
  { id: 'bolt', label: 'Petir' },
  { id: 'mask', label: 'Topeng' },
  { id: 'custom', label: 'Gambar Sendiri' },
];

const COLORS = ['#dc2626', '#2563eb', '#059669', '#d97706', '#7c3aed', '#facc15', '#38bdf8', '#f8fafc', '#0f172a'];

function makeEmptyBitmap(): string[][] {
  return Array.from({ length: 8 }, () => Array<string>(8).fill(''));
}

export const LogoEditor: React.FC<LogoEditorProps> = ({
  value,
  promotionShort,
  onChange,
}) => {
  const [brushColor, setBrushColor] = useState(value.primary);

  const pixels = value.customPixels ?? makeEmptyBitmap();

  const handleCellClick = (r: number, c: number) => {
    const next = pixels.map((row) => [...row]);
    next[r][c] = next[r][c] === brushColor ? '' : brushColor;
    onChange({ ...value, shape: 'custom', customPixels: next });
  };

  return (
    <div className="p-3 sm:p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3 text-xs">
      <div className="flex items-center gap-4 bg-slate-900/90 p-3 rounded-xl border border-slate-800">
        <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 shrink-0 flex flex-col items-center gap-1">
          <PromotionLogoCanvas logo={value} size={64} />
          <span className="font-pixel text-[9px] text-amber-300">{promotionShort}</span>
        </div>
        <div className="space-y-2 flex-1">
          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
            Desain Logo Promosi Pixel-Art
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SHAPES.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() =>
                  onChange({
                    ...value,
                    shape: s.id,
                    customPixels: s.id === 'custom' && !value.customPixels ? makeEmptyBitmap() : value.customPixels,
                  })
                }
                className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold min-h-[32px] ${
                  value.shape === s.id
                    ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {value.shape === 'custom' ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-slate-300 flex items-center gap-1">
              <Paintbrush className="w-3.5 h-3.5 text-amber-400" /> Ketuk kotak untuk melukis pixel (8×8):
            </span>
            <button
              type="button"
              onClick={() => onChange({ ...value, customPixels: makeEmptyBitmap() })}
              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 text-slate-300 text-[11px]"
            >
              <Eraser className="w-3 h-3" /> Bersihkan
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setBrushColor(c)}
                style={{ backgroundColor: c }}
                className={`w-6 h-6 rounded border-2 ${
                  brushColor === c ? 'border-white scale-110' : 'border-slate-700'
                }`}
              />
            ))}
          </div>
          <div className="grid grid-cols-8 gap-1 max-w-[240px] mx-auto bg-slate-900 p-2 rounded-xl border border-slate-800">
            {pixels.map((row, r) =>
              row.map((cell, c) => (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onClick={() => handleCellClick(r, c)}
                  style={{ backgroundColor: cell || '#0f172a' }}
                  className="aspect-square rounded-sm border border-slate-800"
                  aria-label={`Pixel ${r},${c}`}
                />
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-2.5 text-[10px]">
          <div>
            <div className="text-slate-400 mb-1">Warna Utama</div>
            <div className="flex flex-wrap gap-1">
              {COLORS.slice(0, 6).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => onChange({ ...value, primary: c })}
                  style={{ backgroundColor: c }}
                  className={`w-6 h-6 rounded border-2 ${
                    value.primary === c ? 'border-white scale-110' : 'border-slate-700'
                  }`}
                />
              ))}
            </div>
          </div>
          <div>
            <div className="text-slate-400 mb-1">Warna Kedua</div>
            <div className="flex flex-wrap gap-1">
              {COLORS.slice(3, 9).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => onChange({ ...value, secondary: c })}
                  style={{ backgroundColor: c }}
                  className={`w-6 h-6 rounded border-2 ${
                    value.secondary === c ? 'border-white scale-110' : 'border-slate-700'
                  }`}
                />
              ))}
            </div>
          </div>
          <div>
            <div className="text-slate-400 mb-1">Aksen</div>
            <div className="flex flex-wrap gap-1">
              {COLORS.slice(0, 6).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => onChange({ ...value, accent: c })}
                  style={{ backgroundColor: c }}
                  className={`w-6 h-6 rounded border-2 ${
                    value.accent === c ? 'border-white scale-110' : 'border-slate-700'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
