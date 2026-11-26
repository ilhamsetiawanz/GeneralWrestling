import React, { useMemo, useState } from 'react';
import { Flame, Plus, Search, Shield, Trash2, UserPlus, Users } from 'lucide-react';
import { Alignment, Faction, Wrestler } from '../types/game';
import { calculateOverall } from '../engine/wrestlerUtils';
import { WrestlerCard } from '../components/WrestlerCard';

interface RosterViewProps {
  roster: Wrestler[];
  factions: Faction[];
  tagChemistry: Record<string, number>;
  onSelectWrestler: (w: Wrestler, mode?: 'profile' | 'talk') => void;
  onNegotiateWrestler: (w: Wrestler) => void;
  onOpenCreator: () => void;
  onCreateFaction: (faction: Faction) => void;
  onDeleteFaction: (id: string) => void;
}

export const RosterView: React.FC<RosterViewProps> = ({
  roster,
  factions,
  tagChemistry,
  onSelectWrestler,
  onNegotiateWrestler,
  onOpenCreator,
  onCreateFaction,
  onDeleteFaction,
}) => {
  const [subTab, setSubTab] = useState<'cards' | 'factions'>('cards');
  const [query, setQuery] = useState('');
  const [alignmentFilter, setAlignmentFilter] = useState<'All' | Alignment>('All');
  const [sortBy, setSortBy] = useState<'ovr' | 'pop' | 'morale' | 'contract'>('ovr');

  // New Faction state
  const [creatingFaction, setCreatingFaction] = useState(false);
  const [facName, setFacName] = useState('');
  const [facAlign, setFacAlign] = useState<Alignment>('Heel');
  const [facLeader, setFacLeader] = useState(roster[0]?.id ?? '');
  const [facMembers, setFacMembers] = useState<string[]>(roster.slice(0, 3).map((w) => w.id));

  const filtered = useMemo(() => {
    return roster
      .filter((w) => {
        if (alignmentFilter !== 'All' && w.alignment !== alignmentFilter) return false;
        if (query.trim()) {
          const q = query.toLowerCase();
          return (
            w.name.toLowerCase().includes(q) ||
            w.style.toLowerCase().includes(q) ||
            w.gimmick.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'ovr') return calculateOverall(b.attributes) - calculateOverall(a.attributes);
        if (sortBy === 'pop') return b.popularity - a.popularity;
        if (sortBy === 'morale') return b.morale - a.morale;
        return a.contract.weeksRemaining - b.contract.weeksRemaining;
      });
  }, [roster, query, alignmentFilter, sortBy]);

  const chemistryPairs = useMemo(() => {
    return Object.entries(tagChemistry)
      .map(([key, score]) => {
        const [aId, bId] = key.split('|');
        const a = roster.find((w) => w.id === aId);
        const b = roster.find((w) => w.id === bId);
        return a && b ? { key, names: `${a.name} & ${b.name}`, score } : null;
      })
      .filter((x): x is { key: string; names: string; score: number } => Boolean(x))
      .sort((a, b) => b.score - a.score);
  }, [tagChemistry, roster]);

  const toggleMember = (id: string) => {
    setFacMembers((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleCreateFaction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!facName.trim() || facMembers.length < 2) return;
    onCreateFaction({
      id: `fac-${Date.now()}`,
      name: facName.trim(),
      alignment: facAlign,
      leaderId: facLeader || facMembers[0],
      memberIds: facMembers.includes(facLeader) ? facMembers : [facLeader, ...facMembers],
      heat: 50,
      active: true,
    });
    setFacName('');
    setCreatingFaction(false);
  };

  return (
    <div className="space-y-4">
      {/* Sub-Tabs */}
      <div className="p-1.5 rounded-2xl bg-slate-900 border border-slate-800 grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => setSubTab('cards')}
          className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-extrabold min-h-[40px] ${
            subTab === 'cards' ? 'bg-amber-500 text-slate-950' : 'bg-slate-950 text-slate-400'
          }`}
        >
          <Users className="w-4 h-4" /> Kartu Pegulat ({roster.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('factions')}
          className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-extrabold min-h-[40px] ${
            subTab === 'factions' ? 'bg-sky-500 text-slate-950' : 'bg-slate-950 text-slate-400'
          }`}
        >
          <Shield className="w-4 h-4" /> Faksi & Chemistry ({factions.length})
        </button>
      </div>

      {subTab === 'cards' ? (
        <>
          <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 space-y-2.5">
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Cari nama, gaya, atau gimmick pegulat..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400 min-h-[42px]"
                />
              </div>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs font-semibold text-slate-200 min-h-[42px]"
              >
                <option value="ovr">Urutkan: Overall (OVR)</option>
                <option value="pop">Urutkan: Popularitas</option>
                <option value="morale">Urutkan: Moral</option>
                <option value="contract">Urutkan: Sisa Kontrak</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(['All', 'Face', 'Heel', 'Tweener'] as const).map((align) => (
                  <button
                    key={align}
                    type="button"
                    onClick={() => setAlignmentFilter(align)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border shrink-0 min-h-[34px] ${
                      alignmentFilter === align
                        ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    {align === 'All' ? `Semua (${roster.length})` : align}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={onOpenCreator}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs shrink-0 min-h-[34px]"
              >
                <UserPlus className="w-3.5 h-3.5" /> Buat Pegulat
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {filtered.map((w) => (
              <WrestlerCard
                key={w.id}
                wrestler={w}
                onSelect={(selected) => onSelectWrestler(selected, 'profile')}
                onTalk={(selected) => onSelectWrestler(selected, 'talk')}
                onNegotiate={onNegotiateWrestler}
              />
            ))}
          </div>
        </>
      ) : (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Shield className="w-4 h-4 text-sky-400" /> Faksi / Stable Pegulat
              </h2>
              <p className="text-xs text-slate-400">
                Kelompokkan pegulat ke dalam satu kubu untuk memicu perang faksi & bonus rating!
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCreatingFaction((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500 text-slate-950 font-extrabold text-xs min-h-[38px]"
            >
              <Plus className="w-4 h-4" /> Bentuk Faksi
            </button>
          </div>

          {creatingFaction && (
            <form onSubmit={handleCreateFaction} className="p-4 rounded-2xl bg-slate-900 border border-amber-500/40 space-y-3 text-xs">
              <div className="grid sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  required
                  value={facName}
                  onChange={(e) => setFacName(e.target.value)}
                  placeholder="Nama Faksi (mis: Aliansi Bayangan)"
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white min-h-[40px]"
                />
                <select
                  value={facAlign}
                  onChange={(e) => setFacAlign(e.target.value as Alignment)}
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white min-h-[40px]"
                >
                  <option value="Heel">Heel</option>
                  <option value="Face">Face</option>
                  <option value="Tweener">Tweener</option>
                </select>
                <select
                  value={facLeader}
                  onChange={(e) => setFacLeader(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white min-h-[40px]"
                >
                  {roster.map((w) => (
                    <option key={w.id} value={w.id}>Pemimpin: {w.name}</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {roster.map((w) => {
                  const picked = facMembers.includes(w.id);
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => toggleMember(w.id)}
                      className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold ${
                        picked ? 'bg-sky-500/20 border-sky-400 text-sky-300' : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      {picked ? '✓ ' : '+ '}
                      {w.name}
                    </button>
                  );
                })}
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-extrabold"
              >
                Resmikan Faksi
              </button>
            </form>
          )}

          <div className="grid sm:grid-cols-2 gap-3">
            {factions.map((fac) => {
              const members = fac.memberIds
                .map((id) => roster.find((w) => w.id === id))
                .filter((w): w is Wrestler => Boolean(w));
              return (
                <div key={fac.id} className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-slate-800 text-amber-300">
                        {fac.alignment} · Heat {fac.heat}
                      </span>
                      <h3 className="text-sm font-bold text-white mt-1">{fac.name}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteFaction(fac.id)}
                      className="p-2 rounded-lg bg-slate-950 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300"
                      aria-label="Bubarkan Faksi"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    {members.map((m) => (
                      <span
                        key={m.id}
                        className={`px-2 py-1 rounded-lg border ${
                          m.id === fac.leaderId
                            ? 'bg-amber-500/15 border-amber-400 text-amber-300 font-bold'
                            : 'bg-slate-950 border-slate-800 text-slate-300'
                        }`}
                      >
                        {m.id === fac.leaderId ? '★ ' : ''}
                        {m.name}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-2.5">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Flame className="w-4 h-4 text-orange-400" /> Tag Team Chemistry
            </h3>
            {chemistryPairs.length === 0 ? (
              <p className="text-xs text-slate-500">Booking laga Tag Team 2v2 untuk membangun chemistry pasangan!</p>
            ) : (
              <div className="grid sm:grid-cols-2 gap-2 text-xs">
                {chemistryPairs.map((pair) => (
                  <div key={pair.key} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                    <span className="font-semibold text-slate-200">{pair.names}</span>
                    <span className="font-mono-num font-bold text-emerald-400">{pair.score}/100</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
