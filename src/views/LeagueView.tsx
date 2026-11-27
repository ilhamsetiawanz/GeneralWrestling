import React, { useState } from 'react';
import {
  Award,
  Check,
  Crown,
  Edit3,
  Globe2,
  Medal,
  Play,
  Plus,
  Swords,
  Trash2,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { GameState, Wrestler } from '../types/game';
import { getInRingScore } from '../engine/wrestlerUtils';
import { PixelSpriteCanvas } from '../components/PixelSpriteCanvas';

interface LeagueViewProps {
  state: GameState;
  onStartTournament: (name: string, size: 4 | 8, prizeTitleId?: string) => void;
  onPlayTournamentMatch: (matchId: string) => void;
  onClearTournament: () => void;
  onInductHallOfFame: (wrestler: Wrestler) => void;
  onForbiddenDoorMatch: (rivalId: string) => void;
  onRenameChampionship: (titleId: string, newName: string) => void;
  onCreateChampionship: (name: string, tier: 'World' | 'Midcard' | 'Tag') => void;
  onDeleteChampionship: (titleId: string) => void;
}

function getTierLabel(prestige: number): string {
  if (prestige >= 65) return 'Global';
  if (prestige >= 36) return 'Nasional';
  if (prestige >= 16) return 'Indie';
  return 'Backyard';
}

export const LeagueView: React.FC<LeagueViewProps> = ({
  state,
  onStartTournament,
  onPlayTournamentMatch,
  onClearTournament,
  onInductHallOfFame,
  onForbiddenDoorMatch,
  onRenameChampionship,
  onCreateChampionship,
  onDeleteChampionship,
}) => {
  const [subTab, setSubTab] = useState<'rivals' | 'titles' | 'tournament' | 'hof'>('rivals');
  const [tName, setTName] = useState('Turnamen Bintang Nusantara');
  const [tSize, setTSize] = useState<4 | 8>(4);
  const [tPrizeTitle, setTPrizeTitle] = useState<string>('title-world');

  // Championship edit/create state
  const [editingTitleId, setEditingTitleId] = useState<string | null>(null);
  const [editingTitleName, setEditingTitleName] = useState('');
  const [newTitleName, setNewTitleName] = useState('');
  const [newTitleTier, setNewTitleTier] = useState<'World' | 'Midcard' | 'Tag'>('Midcard');

  // Build League Standings combining player promotion + rivals
  const standings = [
    {
      id: 'player',
      name: state.promotionName,
      short: state.promotionShort,
      region: state.promoterProfile.nationality,
      prestige: state.prestige,
      fans: state.fans,
      lastRating: state.showHistory[0]?.overallRating ?? 0,
      isPlayer: true,
    },
    ...state.rivalPromotions.map((r) => ({
      id: r.id,
      name: r.name,
      short: r.short,
      region: r.region,
      prestige: r.prestige,
      fans: r.fans,
      lastRating: r.lastShowRating,
      isPlayer: false,
    })),
  ].sort((a, b) => b.prestige - a.prestige || b.fans - a.fans);

  const playerRank = standings.findIndex((s) => s.isPlayer) + 1;
  const tourn = state.activeTournament;
  const hofEligible = state.roster.filter(
    (w) => !state.hallOfFame.some((h) => h.wrestlerName === w.name) && (w.titleReigns >= 1 || w.wins >= 8)
  );

  const handleSaveRename = (id: string) => {
    const trimmed = editingTitleName.trim();
    if (trimmed) {
      onRenameChampionship(id, trimmed);
    }
    setEditingTitleId(null);
  };

  const handleCreateTitleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitleName.trim()) return;
    onCreateChampionship(newTitleName.trim(), newTitleTier);
    setNewTitleName('');
  };

  return (
    <div className="space-y-4">
      {/* Sub-navigation */}
      <div className="p-1.5 rounded-2xl bg-slate-900 border border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        {([
          ['rivals', 'Liga Rival', Globe2],
          ['titles', 'Sabuk Juara', Award],
          ['tournament', 'Turnamen', Trophy],
          ['hof', 'Hall of Fame', Crown],
        ] as const).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubTab(id)}
            className={`inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-extrabold min-h-[40px] ${
              subTab === id
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-950 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" /> {label}
          </button>
        ))}
      </div>

      {/* 1. RIVAL PROMOTIONS & FORBIDDEN DOOR */}
      {subTab === 'rivals' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Globe2 className="w-4 h-4 text-sky-400" /> Klasemen Perang Rating & Promosi Dunia
              </h2>
              <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/40 text-[11px] font-extrabold text-amber-300 font-mono-num">
                Peringkat #{playerRank} dari {standings.length} · Kelas {getTierLabel(state.prestige)}
              </span>
            </div>

            <div className="space-y-2">
              {standings.map((row, idx) => (
                <div
                  key={row.id}
                  className={`p-3 rounded-xl border flex items-center justify-between gap-2 text-xs ${
                    row.isPlayer
                      ? 'bg-amber-500/15 border-amber-400'
                      : 'bg-slate-950 border-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-lg flex items-center justify-center font-mono-num font-extrabold shrink-0 ${
                        idx === 0
                          ? 'bg-amber-400 text-slate-950'
                          : row.isPlayer
                            ? 'bg-amber-500/30 text-amber-200'
                            : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      #{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="font-bold text-white truncate flex items-center gap-1.5">
                        <span className="truncate">{row.name}</span>
                        {row.isPlayer && <span className="text-amber-300 shrink-0">(Anda)</span>}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono-num">
                        {getTierLabel(row.prestige)} · {row.region} · Fans {row.fans.toLocaleString('id-ID')} · Show{' '}
                        {row.lastRating > 0 ? `${row.lastRating.toFixed(1)}★` : '-'}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[10px] text-slate-400">Prestige</div>
                    <div className="font-mono-num font-extrabold text-sm text-sky-300">{row.prestige}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Swords className="w-4 h-4 text-rose-400" /> Laga Lintas Promosi (Forbidden Door)
              </h3>
              <p className="text-xs text-slate-400">
                Undang juara promosi rival untuk laga eksibisi spesial ($2,500 biaya undangan) demi mendongkrak Prestige & Fans!
              </p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {state.rivalPromotions.map((rival) => (
                <div key={rival.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex flex-col justify-between gap-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="p-1 rounded-lg bg-slate-900 border border-slate-800 shrink-0">
                      <PixelSpriteCanvas dna={rival.championSprite} state="taunt" isChampion size={52} fps={5} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold text-amber-400">{rival.short} · {rival.region}</div>
                      <div className="text-xs font-bold text-white truncate">{rival.championName}</div>
                      <div className="text-[10px] text-slate-400">{rival.championStyle} · OVR {rival.championOvr}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={state.cash < 2500 || state.roster.length === 0}
                    onClick={() => onForbiddenDoorMatch(rival.id)}
                    className="py-2 px-3 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 disabled:opacity-40 border border-rose-500/40 text-rose-300 font-bold text-[11px] min-h-[36px]"
                  >
                    Tantang ($2,500)
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 2. MULTI CHAMPIONSHIPS, RENAME & CREATE CUSTOM BELT */}
      {subTab === 'titles' && (
        <div className="space-y-4">
          {/* Create New Championship Form */}
          <form
            onSubmit={handleCreateTitleSubmit}
            className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 text-xs"
          >
            <div>
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-emerald-400" /> Buat Sabuk Gelar Baru ({state.promotionShort})
              </h2>
              <p className="text-slate-400 mt-0.5">
                Buat nama gelar resmi baru untuk perusahaan Anda atau ubah nama gelar yang sudah ada di bawah.
              </p>
            </div>
            <div className="grid sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={newTitleName}
                onChange={(e) => setNewTitleName(e.target.value)}
                placeholder={`Contoh: Sabuk Hardcore ${state.promotionShort}`}
                className="sm:col-span-2 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white min-h-[42px]"
              />
              <select
                value={newTitleTier}
                onChange={(e) => setNewTitleTier(e.target.value as 'World' | 'Midcard' | 'Tag')}
                className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white min-h-[42px]"
              >
                <option value="World">Divisi Utama (World)</option>
                <option value="Midcard">Divisi Menengah (Midcard)</option>
                <option value="Tag">Divisi Tag Team (2v2)</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={!newTitleName.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-extrabold text-xs min-h-[42px]"
            >
              <Plus className="w-4 h-4" /> Tambah Gelar Perusahaan
            </button>
          </form>

          <div className="grid md:grid-cols-3 gap-3">
            {state.championships.map((title) => {
              const holders = title.holderIds
                .map((id) => state.roster.find((w) => w.id === id))
                .filter((w): w is Wrestler => Boolean(w));
              const isEditing = editingTitleId === title.id;
              const isDefaultWorld = title.id === 'title-world';

              return (
                <div
                  key={title.id}
                  className="p-4 rounded-2xl bg-slate-900 border border-amber-500/40 space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold uppercase">
                        Sabuk {title.tier}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-mono-num text-slate-400">
                          {title.defenses}× Def
                        </span>
                        {!isEditing && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTitleId(title.id);
                              setEditingTitleName(title.name);
                            }}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300"
                            title="Ubah Nama Gelar"
                            aria-label="Ubah Nama Gelar"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {!isDefaultWorld && state.championships.length > 1 && (
                          <button
                            type="button"
                            onClick={() => onDeleteChampionship(title.id)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300"
                            title="Hapus Gelar"
                            aria-label="Hapus Gelar"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {isEditing ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={editingTitleName}
                          onChange={(e) => setEditingTitleName(e.target.value)}
                          className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-amber-400 text-xs font-bold text-white"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveRename(title.id)}
                          className="p-1.5 rounded-lg bg-emerald-500 text-slate-950"
                          aria-label="Simpan Nama Gelar"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingTitleId(null)}
                          className="p-1.5 rounded-lg bg-slate-800 text-slate-300"
                          aria-label="Batal"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <h3 className="font-bold text-sm text-white">{title.name}</h3>
                    )}

                    {holders.length > 0 ? (
                      <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center gap-2.5">
                        <PixelSpriteCanvas dna={holders[0].sprite} state="taunt" isChampion size={56} fps={5} />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-amber-300 truncate">
                            {holders.map((h) => h.name).join(' & ')}
                          </div>
                          <div className="text-[11px] text-slate-400">Juara sejak Minggu {title.reignStartWeek}</div>
                        </div>
                      </div>
                    ) : (
                      <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-amber-300 font-bold text-center">
                        SABUK KOSONG (VACANT)
                      </div>
                    )}
                  </div>

                  <div className="space-y-1 border-t border-slate-800 pt-2 text-[11px]">
                    <div className="font-bold text-slate-400">Riwayat Pemegang Gelar:</div>
                    {title.history.length === 0 ? (
                      <div className="text-slate-500">Belum ada juara terdahulu.</div>
                    ) : (
                      title.history.slice(0, 4).map((h, i) => (
                        <div key={i} className="text-slate-300 flex justify-between gap-2">
                          <span className="truncate">{h.holderNames.join(' & ')}</span>
                          <span className="font-mono-num text-slate-500 shrink-0">
                            Mg {h.wonWeek}{h.lostWeek ? `–${h.lostWeek}` : '+'}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. KNOCKOUT TOURNAMENT */}
      {subTab === 'tournament' && (
        <div className="space-y-4">
          {!tourn ? (
            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 text-xs">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-400" /> Buat Turnamen Sistem Gugur
              </h2>
              <p className="text-slate-400">
                Selenggarakan turnamen 4 atau 8 pegulat untuk mencari penantang #1 atau menobatkan Juara Baru!
              </p>
              <div className="grid sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Nama Turnamen</label>
                  <input
                    type="text"
                    value={tName}
                    onChange={(e) => setTName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white min-h-[40px]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Jumlah Peserta</label>
                  <select
                    value={tSize}
                    onChange={(e) => setTSize(Number(e.target.value) as 4 | 8)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white min-h-[40px]"
                  >
                    <option value={4}>4 Pegulat (Semifinal → Final)</option>
                    <option value={8} disabled={state.roster.length < 8}>
                      8 Pegulat (Perempatfinal → Final) {state.roster.length < 8 ? '(Butuh 8 roster)' : ''}
                    </option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Hadiah Sabuk</label>
                  <select
                    value={tPrizeTitle}
                    onChange={(e) => setTPrizeTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white min-h-[40px]"
                  >
                    <option value="">Piala Turnamen (+Momentum & Pop)</option>
                    {state.championships
                      .filter((c) => c.tier !== 'Tag')
                      .map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                  </select>
                </div>
              </div>
              <button
                type="button"
                disabled={state.roster.length < tSize}
                onClick={() => onStartTournament(tName.trim() || 'Turnamen Nusantara', tSize, tPrizeTitle || undefined)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-extrabold text-xs min-h-[42px]"
              >
                <Trophy className="w-4 h-4" /> Mulai Turnamen Sekarang
              </button>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-slate-900 border border-amber-500/40 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold uppercase text-amber-400">
                    {tourn.active ? `BABAK ${tourn.currentRound}` : 'TURNAMEN SELESAI'}
                  </span>
                  <h2 className="font-bold text-base text-white">{tourn.name}</h2>
                </div>
                <button
                  type="button"
                  onClick={onClearTournament}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
                >
                  {tourn.active ? 'Batalkan' : 'Tutup & Mulai Baru'}
                </button>
              </div>

              {tourn.winnerId && (
                <div className="p-3 rounded-xl bg-emerald-500/20 border border-emerald-400 text-emerald-200 text-xs font-bold flex items-center gap-2">
                  <Crown className="w-4 h-4 text-amber-300" />
                  Juara Turnamen: {state.roster.find((w) => w.id === tourn.winnerId)?.name}!
                </div>
              )}

              <div className="space-y-2.5">
                {tourn.matches.map((m) => {
                  const pA = state.roster.find((w) => w.id === m.participantAId);
                  const pB = state.roster.find((w) => w.id === m.participantBId);
                  const ready = Boolean(pA && pB && !m.winnerId);
                  const winner = state.roster.find((w) => w.id === m.winnerId);

                  return (
                    <div key={m.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div>
                        <span className="text-[10px] font-bold text-slate-500 uppercase mr-2">Babak {m.round}</span>
                        <span className="font-bold text-white">
                          {pA ? `${pA.name} (${getInRingScore(pA.attributes)})` : 'TBD'} vs{' '}
                          {pB ? `${pB.name} (${getInRingScore(pB.attributes)})` : 'TBD'}
                        </span>
                        {winner && (
                          <div className="text-[11px] text-emerald-400 font-semibold mt-0.5">
                            Pemenang: {winner.name} ({m.rating?.toFixed(1)}★)
                          </div>
                        )}
                      </div>
                      {ready && (
                        <button
                          type="button"
                          onClick={() => onPlayTournamentMatch(m.id)}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs min-h-[36px]"
                        >
                          <Play className="w-3.5 h-3.5 fill-slate-950" /> Mainkan Laga
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. HALL OF FAME & SEASON AWARDS */}
      {subTab === 'hof' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Medal className="w-4 h-4 text-amber-400" /> Penghargaan Akhir Musim
            </h2>
            {state.seasonAwards.length === 0 ? (
              <div className="text-xs text-slate-400 space-y-1">
                <p>Penghargaan resmi diberikan setiap akhir musim (Minggu ke-48).</p>
                {state.bestMatchThisSeason && (
                  <p className="text-amber-300">
                    Kandidat Match of the Year saat ini: <strong>{state.bestMatchThisSeason.summary}</strong>
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                {state.seasonAwards.map((a) => (
                  <div key={a.season} className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1">
                    <div className="font-bold text-amber-300">Musim #{a.season}</div>
                    <div className="text-slate-200">Pegulat Terbaik: <strong>{a.wrestlerOfYearName}</strong></div>
                    <div className="text-slate-300">Laga Terbaik: {a.matchOfYearSummary} ({a.matchOfYearRating.toFixed(1)}★)</div>
                    <div className="text-slate-400">Rivalitas Terbaik: {a.feudOfYearTitle}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Crown className="w-4 h-4 text-amber-400" /> Hall of Fame {state.promotionShort}
            </h3>
            {state.hallOfFame.length > 0 && (
              <div className="grid sm:grid-cols-2 gap-2.5">
                {state.hallOfFame.map((entry) => (
                  <div key={entry.id} className="p-3 rounded-xl bg-gradient-to-br from-amber-950/30 to-slate-950 border border-amber-500/40 flex items-center gap-3">
                    <PixelSpriteCanvas dna={entry.sprite} state="victory" isChampion size={56} fps={5} />
                    <div className="text-xs">
                      <div className="font-bold text-amber-300">{entry.wrestlerName}</div>
                      <div className="text-[11px] text-slate-400">"{entry.nickname}" · M{entry.inductedSeason}</div>
                      <div className="text-[11px] text-slate-300 mt-0.5">{entry.accolades}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2 pt-1">
              <div className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" /> Kandidat Layak Hall of Fame (Juara / ≥8 Menang):
              </div>
              {hofEligible.length === 0 ? (
                <p className="text-xs text-slate-500">Belum ada pegulat yang memenuhi syarat Hall of Fame.</p>
              ) : (
                <div className="grid sm:grid-cols-2 gap-2">
                  {hofEligible.map((w) => (
                    <div key={w.id} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2 text-xs">
                      <div>
                        <div className="font-bold text-white">{w.name}</div>
                        <div className="text-[10px] text-slate-400">{w.titleReigns}× Juara · {w.wins} Menang</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onInductHallOfFame(w)}
                        className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400 text-amber-300 font-bold text-[11px]"
                      >
                        Lantik HOF
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
