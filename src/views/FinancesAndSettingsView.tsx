import React, { useState } from 'react';
import {
  Wallet,
  History,
  Save,
  RotateCcw,
  Download,
  Home,
  Tv,
  CheckCircle2,
  Lock,
  BadgeDollarSign,
  ShoppingBag,
  Ticket,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GameState, SponsorDeal, TicketPriceMode, TVDealOption } from '../types/game';
import { SPONSOR_CATALOG, TV_DEAL_CATALOG } from '../data/initialData';
import { formatCurrency } from '../engine/wrestlerUtils';

interface FinancesAndSettingsViewProps {
  mode: 'finances' | 'settings';
  state: GameState;
  onManualSave: () => void;
  onResetGame: (promoName: string, promoterName: string) => void;
  onBackToStart: () => void;
  onSignTvDeal: (deal: TVDealOption) => void;
  onSignSponsor: (sponsor: SponsorDeal) => void;
  onChangeTicketMode: (mode: TicketPriceMode) => void;
  onToggleSound: () => void;
  canInstallPwa?: boolean;
  onInstallPwa?: () => void;
}

const TICKET_MODES: { id: TicketPriceMode; label: string; desc: string }[] = [
  { id: 'Murah', label: 'Murah (-25%)', desc: 'Penonton +22% & pertumbuhan fans lebih cepat' },
  { id: 'Standar', label: 'Standar', desc: 'Keseimbangan ideal pemasukan & jumlah penonton' },
  { id: 'Premium', label: 'Premium (+35%)', desc: 'Laba per kursi tinggi, penonton sedikit berkurang' },
];

export const FinancesAndSettingsView: React.FC<FinancesAndSettingsViewProps> = ({
  mode,
  state,
  onManualSave,
  onResetGame,
  onBackToStart,
  onSignTvDeal,
  onSignSponsor,
  onChangeTicketMode,
  onToggleSound,
  canInstallPwa,
  onInstallPwa,
}) => {
  const [promoName, setPromoName] = useState(state.promotionName);
  const [promoterName, setPromoterName] = useState(state.promoterName);

  const weeklyWages = state.roster.reduce((acc, w) => acc + w.contract.weeklyWage, 0);
  const upkeepPerLvl = state.venueTier === 'backyard' ? 180 : 650;
  const upkeep =
    (state.facilities.trainingCenterLevel +
      state.facilities.medicalBayLevel +
      state.facilities.productionLevel +
      state.facilities.scoutingNetworkLevel) *
    upkeepPerLvl;

  const merchLeaders = Object.entries(state.merchSalesByWrestler)
    .map(([id, total]) => ({
      wrestler: state.roster.find((w) => w.id === id),
      total,
    }))
    .filter((x) => Boolean(x.wrestler))
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gulat-manager-week-${state.week}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (mode === 'finances') {
    return (
      <div className="space-y-4">
        <div className="grid sm:grid-cols-3 gap-3">
          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
            <div className="text-xs text-slate-400 flex items-center gap-1.5">
              <Wallet className="w-4 h-4 text-emerald-400" /> Saldo Kas Saat Ini
            </div>
            <div className="mt-1 font-mono-num text-xl font-extrabold text-emerald-400">
              {formatCurrency(state.cash)}
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
            <div className="text-xs text-slate-400">Kontrak TV Aktif</div>
            <div className="mt-1 font-mono-num text-lg font-extrabold text-sky-300">
              {state.tvDealPerWeek > 0 ? `${formatCurrency(state.tvDealPerWeek)}/mg` : 'Belum Ada ($0)'}
            </div>
            <div className="text-[11px] text-slate-500 truncate">{state.tvDealName}</div>
          </div>
          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
            <div className="text-xs text-slate-400">Beban Gaji + Fasilitas / Mg</div>
            <div className="mt-1 font-mono-num text-xl font-extrabold text-rose-400">
              -{formatCurrency(weeklyWages + upkeep)}
            </div>
          </div>
        </div>

        {/* Ticket Pricing & Merch Leaders */}
        <div className="grid lg:grid-cols-2 gap-3">
          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-2.5">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Ticket className="w-4 h-4 text-amber-400" /> Strategi Harga Tiket Arena
            </h3>
            <div className="grid gap-2">
              {TICKET_MODES.map((tm) => {
                const active = state.ticketPriceMode === tm.id;
                return (
                  <button
                    key={tm.id}
                    type="button"
                    onClick={() => onChangeTicketMode(tm.id)}
                    className={`text-left p-2.5 rounded-xl border text-xs ${
                      active
                        ? 'bg-amber-500/15 border-amber-400 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    <div className="font-bold text-amber-300">{tm.label}</div>
                    <div className="text-[11px]">{tm.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-2.5">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-emerald-400" /> Top Seller Merchandise
            </h3>
            {merchLeaders.length === 0 ? (
              <p className="text-xs text-slate-500">Jalankan show untuk melacak bintang dengan penjualan merchandise tertinggi.</p>
            ) : (
              <div className="space-y-1.5 text-xs">
                {merchLeaders.map((item, idx) => (
                  <div key={item.wrestler!.id} className="p-2 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                    <span className="font-semibold text-slate-200">
                      #{idx + 1} {item.wrestler!.name}
                    </span>
                    <span className="font-mono-num font-bold text-emerald-400">{formatCurrency(item.total)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sponsors */}
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <BadgeDollarSign className="w-4 h-4 text-emerald-400" /> Sponsor Apron Ring
            </h3>
            <p className="text-xs text-slate-400">
              Pasang logo sponsor di apron ring untuk tambahan kas mingguan & bonus rating show.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 gap-2.5">
            {SPONSOR_CATALOG.map((sp) => {
              const isCurrent = state.activeSponsorId === sp.id;
              const unlocked = state.prestige >= sp.minPrestige;
              return (
                <div
                  key={sp.id}
                  className={`p-3 rounded-xl border flex flex-col justify-between gap-2 text-xs ${
                    isCurrent ? 'bg-emerald-500/10 border-emerald-400' : 'bg-slate-950 border-slate-800'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-white flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: sp.color }} />
                        {sp.name}
                      </span>
                      <span className="font-mono-num font-bold text-emerald-400">{formatCurrency(sp.weeklyPay)}/mg</span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">{sp.description}</p>
                    <div className="text-[10px] text-slate-500 mt-1">
                      Syarat Prestige {sp.minPrestige} · Bonus +{formatCurrency(sp.bonusPay)} (≥{sp.bonusRatingTarget}★)
                    </div>
                  </div>
                  {isCurrent ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Sponsor Aktif
                    </span>
                  ) : unlocked ? (
                    <button
                      type="button"
                      onClick={() => onSignSponsor(sp)}
                      className="py-2 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-[11px] min-h-[36px]"
                    >
                      Pilih Sponsor Ini
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                      <Lock className="w-3.5 h-3.5" /> Butuh Prestige {sp.minPrestige}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* TV Deal & Venue Progression */}
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Tv className="w-4 h-4 text-sky-400" /> Negosiasi Kontrak TV & Upgrade Arena
            </h3>
            <p className="text-xs text-slate-400">
              Tingkatkan Prestige ({state.prestige}/100) & Basis Fans ({state.fans.toLocaleString('id-ID')}) untuk naik kelas dari belakang ring ke siaran televisi!
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-2.5">
            {TV_DEAL_CATALOG.map((deal) => {
              const isCurrent = state.tvDealId === deal.id;
              const unlocked = state.prestige >= deal.minPrestige && state.fans >= deal.minFans;
              return (
                <div
                  key={deal.id}
                  className={`p-3 rounded-xl border flex flex-col justify-between gap-2 text-xs ${
                    isCurrent
                      ? 'bg-sky-500/10 border-sky-400'
                      : 'bg-slate-950 border-slate-800'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-white">{deal.name}</span>
                      <span className="font-mono-num font-bold text-emerald-400 shrink-0">
                        {formatCurrency(deal.weeklyPay)}/mg
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">{deal.description}</p>
                    <div className="text-[10px] text-slate-500 mt-1.5 font-mono-num">
                      Syarat: Prestige {deal.minPrestige} · Fans {deal.minFans.toLocaleString('id-ID')}
                    </div>
                  </div>
                  {isCurrent ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-300">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Kontrak Aktif
                    </span>
                  ) : unlocked ? (
                    <button
                      type="button"
                      onClick={() => onSignTvDeal(deal)}
                      className="py-2 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-[11px] min-h-[36px]"
                    >
                      Tandatangani Kontrak Ini
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                      <Lock className="w-3.5 h-3.5" /> Belum memenuhi syarat
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Show History */}
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <History className="w-4 h-4 text-amber-400" /> Riwayat Show & Keuangan
          </h3>
          {state.showHistory.length === 0 ? (
            <p className="text-xs text-slate-500">Belum ada show yang dijalankan. Mulai show pertama Anda di tab Booking!</p>
          ) : (
            <div className="space-y-2">
              {state.showHistory.map((sh) => (
                <div
                  key={sh.id}
                  className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-bold text-white">
                      {sh.showName} · <span className="text-amber-400">{sh.overallRating.toFixed(2)}★</span>
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Tiket {formatCurrency(sh.ticketRevenue)} · TV {formatCurrency(sh.tvRevenue)} · Merch {formatCurrency(sh.merchRevenue)}
                    </div>
                  </div>
                  <div className="text-right font-mono-num">
                    <div className={`font-extrabold ${sh.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {sh.netProfit >= 0 ? '+' : ''}{formatCurrency(sh.netProfit)}
                    </div>
                    <div className="text-[10px] text-slate-500">Penonton: {sh.attendance.toLocaleString('id-ID')}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 max-w-xl">
      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
        <h2 className="text-sm font-bold text-white">Audio, Simpan & Ekspor Karier</h2>
        <p className="text-xs text-slate-400">
          Progres otomatis tersimpan ke `localStorage` browser setelah tiap aksi. Terakhir disimpan:{' '}
          <span className="text-slate-200">{new Date(state.lastSavedAt).toLocaleString('id-ID')}</span>
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onToggleSound}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold text-xs border border-slate-700 min-h-[44px]"
          >
            {state.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            Efek Suara 8-Bit: {state.soundEnabled ? 'AKTIF' : 'BISU'}
          </button>
          <button
            type="button"
            onClick={onManualSave}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs min-h-[44px]"
          >
            <Save className="w-4 h-4" /> Simpan Sekarang
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-700 min-h-[44px]"
          >
            <Download className="w-4 h-4" /> Ekspor JSON
          </button>
          <button
            type="button"
            onClick={onBackToStart}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 font-bold text-xs border border-sky-500/40 min-h-[44px]"
          >
            <Home className="w-4 h-4" /> Layar Awal
          </button>
          {canInstallPwa && onInstallPwa && (
            <button
              type="button"
              onClick={onInstallPwa}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs min-h-[44px]"
            >
              <Download className="w-4 h-4" /> Pasang Aplikasi (PWA)
            </button>
          )}
        </div>
      </div>

      <div className="p-4 rounded-2xl bg-slate-900 border border-rose-500/40 space-y-3 text-xs">
        <h2 className="text-sm font-bold text-rose-300">Mulai Karier Baru (Reset)</h2>
        <div className="grid sm:grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[10px] text-slate-400 mb-1">Nama Promosi</label>
            <input
              type="text"
              value={promoName}
              onChange={(e) => setPromoName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white min-h-[40px]"
            />
          </div>
          <div>
            <label className="block text-[10px] text-slate-400 mb-1">Nama Promotor</label>
            <input
              type="text"
              value={promoterName}
              onChange={(e) => setPromoterName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white min-h-[40px]"
            />
          </div>
        </div>
        <button
          type="button"
          onClick={() => onResetGame(promoName, promoterName)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs min-h-[44px]"
        >
          <RotateCcw className="w-4 h-4" /> Reset & Mulai Musim Baru
        </button>
      </div>
    </div>
  );
};
