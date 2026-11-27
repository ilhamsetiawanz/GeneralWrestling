import { describe, expect, it } from 'vitest';
import { createInitialGameState, SAVE_VERSION } from '../../data/initialData';
import { buildPromotionLogoGrid, buildWrestlerPixelGrid } from '../pixelRenderer';
import {
  advancePreparationDays,
  advanceTournamentMatch,
  createTournament,
  getPairKey,
  runShowAndAdvanceWeek,
  predictSlotRating,
} from '../simulationEngine';
import { evaluateContractOffer, startNegotiationForProspect } from '../contractEngine';
import { buildWrestlerDialogueGraph, evaluateConditionExpr } from '../dialogueEngine';
import { migrateGameState } from '../saveSystem';

describe('Pixel-Art Renderer & Logo Builder', () => {
  it('renders 24x24 pixel grids across all animation states, masks, and hairstyles', () => {
    const state = createInitialGameState();
    const baseDna = state.roster[0].sprite;

    for (const anim of [
      'idle',
      'taunt',
      'attack',
      'hit',
      'victory',
      'move_aerial',
      'move_slam',
      'move_submission',
      'downed',
      'grapple',
      'pinning',
      'entrance',
    ] as const) {
      const grid = buildWrestlerPixelGrid({ dna: baseDna, state: anim, frame: 1, isChampion: true });
      expect(grid.w).toBe(24);
      expect(grid.h).toBe(24);
      expect(grid.grid.flat().filter(Boolean).length).toBeGreaterThan(40);
    }

    for (const headgear of [
      'oni_mask',
      'phantom_mask',
      'bandana_mask',
      'cyber_helmet',
      'afro',
      'undercut',
      'twin_braids',
      'demon_mask',
      'wolf_hood',
      'gold_crown',
      'cowboy_hat',
      'samurai_kabuto',
      'dreadlocks',
    ] as const) {
      const grid = buildWrestlerPixelGrid({
        dna: {
          ...baseDna,
          headgear,
          attire: 'kimono',
          hasSunglasses: true,
          hasShoulderPads: true,
          hasGloves: true,
          hasAura: true,
        },
        state: 'taunt',
        frame: 0,
      });
      expect(grid.grid.flat().filter(Boolean).length).toBeGreaterThan(40);
    }
  });

  it('builds 16x16 promotion logos from shapes and custom 8x8 pixel grids', () => {
    const shieldLogo = buildPromotionLogoGrid({
      shape: 'shield',
      primary: '#dc2626',
      secondary: '#facc15',
      accent: '#0f172a',
    });
    expect(shieldLogo.w).toBe(16);
    expect(shieldLogo.h).toBe(16);
    expect(shieldLogo.grid.flat().filter(Boolean).length).toBeGreaterThan(30);

    const customPixels = Array.from({ length: 8 }, (_, r) =>
      Array.from({ length: 8 }, (_, c) => (r === c ? '#facc15' : ''))
    );
    const customLogo = buildPromotionLogoGrid({
      shape: 'custom',
      primary: '#dc2626',
      secondary: '#facc15',
      accent: '#0f172a',
      customPixels,
    });
    expect(customLogo.grid.flat().filter(Boolean).length).toBeGreaterThan(20);
  });
});

describe('Zero-to-Hero & Promoter Simulation Engine', () => {
  it('starts from zero in backyard tier at bottom league rank with custom title name and weekly press conference', () => {
    const state = createInitialGameState('Ring Belakang', 'Coach Arya', undefined, {
      startingTier: 'backyard',
      worldTitleName: 'Sabuk Raja Gudang',
    });

    expect(state.venueTier).toBe('backyard');
    expect(state.tvDealPerWeek).toBe(0);
    expect(state.championId).toBeNull();
    expect(state.roster.length).toBe(4);
    expect(state.championships[0].name).toBe('Sabuk Raja Gudang');
    expect(state.rivalPromotions.length).toBe(8);
    // All rivals start above backyard prestige (6) so player starts realistically at bottom rank
    expect(state.rivalPromotions.every((r) => r.prestige > state.prestige)).toBe(true);

    const { nextState, report } = runShowAndAdvanceWeek(state, () => 0.6);
    expect(report.tvRevenue).toBe(0);
    expect(report.tvViewers).toBe(0);
    expect(report.results[1].titleChanged).toBe(true);
    expect(report.results[1].narrative?.length).toBeGreaterThanOrEqual(5);
    expect(nextState.championId).toBe(state.roster[0].id);
    // Post-match press conference triggers even on non-PPV Week 1
    expect(nextState.pendingPress?.length).toBeGreaterThan(0);
  });

  it('respects interactive match outcome overrides when player plays a match', () => {
    const state = createInitialGameState('Ring Belakang', 'Coach Arya', undefined, {
      startingTier: 'backyard',
    });
    const mainSlot = state.bookingCard[1];
    // Script was A, but player played as B and won with 4.75★!
    const { nextState, report } = runShowAndAdvanceWeek(state, () => 0.5, {
      [mainSlot.id]: {
        winnerSide: 'B',
        finish: 'Submission',
        rating: 4.75,
      },
    });
    expect(report.results[1].winnerSide).toBe('B');
    expect(report.results[1].finish).toBe('Submission');
    expect(report.results[1].rating).toBe(4.75);
    expect(nextState.championId).toBe(state.roster[1].id);
  });

  it('simulates established show, advances week, updates storyline heat, and tracks scouting', () => {
    const state = createInitialGameState('NPW', 'Coach Arya', undefined, {
      startingTier: 'established',
    });
    const predicted = predictSlotRating(
      state.bookingCard[2],
      state.roster,
      state.storylines,
      state.facilities.productionLevel
    );
    expect(predicted).toBeGreaterThanOrEqual(1.0);
    expect(predicted).toBeLessThanOrEqual(5.0);

    const { nextState, report } = runShowAndAdvanceWeek(state, () => 0.5);
    expect(nextState.currentDate).toBe('2026-01-10');
    expect(nextState.week).toBe(1);
    expect(report.results.length).toBe(3);
    expect(report.overallRating).toBeGreaterThan(1.5);
    expect(nextState.showHistory.length).toBe(1);

    const st1Before = state.storylines.find((s) => s.id === 'st-1')!;
    const st1After = nextState.storylines.find((s) => s.id === 'st-1')!;
    expect(st1After.heat).toBeGreaterThan(st1Before.heat);

    const indoProspectBefore = state.prospects.find((p) => p.region === 'Indonesia')!;
    const indoProspectAfter = nextState.prospects.find((p) => p.id === indoProspectBefore.id)!;
    expect(indoProspectAfter.scoutProgress).toBeGreaterThan(indoProspectBefore.scoutProgress);
  });

  it('handles championship title changes when titleOnTheLine is true', () => {
    const state = createInitialGameState('NPW', 'Coach Arya', undefined, {
      startingTier: 'established',
    });
    state.bookingCard[2].titleOnTheLine = true;
    state.bookingCard[2].winnerSide = 'B';

    const { nextState, report } = runShowAndAdvanceWeek(state, () => 0.9);
    const mainEventRes = report.results[2];
    expect(mainEventRes.titleChanged).toBe(true);
    expect(nextState.championId).toBe('w-kurogane');
  });
});

describe('Contract Negotiation Engine', () => {
  it('accepts fair offers and walks away when patience runs out', () => {
    const state = createInitialGameState();
    const prospect = state.prospects[0];
    const session = startNegotiationForProspect(prospect);

    const accepted = evaluateContractOffer(
      session,
      {
        weeklyWage: prospect.desiredWage + 200,
        signingBonus: 1500,
        weeks: 24,
        role: prospect.desiredRole,
        clauses: prospect.desiredClauses,
      },
      state.cash + 50000
    );
    expect(accepted.status).toBe('accepted');

    let lowball = session;
    for (let i = 0; i < 4 && lowball.status === 'active'; i++) {
      lowball = evaluateContractOffer(
        lowball,
        {
          weeklyWage: 500,
          signingBonus: 0,
          weeks: 48,
          role: 'Opener',
          clauses: [],
        },
        state.cash
      );
    }
    expect(lowball.status).toBe('walked_away');
  });
});

describe('Dialogue & Save Migration', () => {
  it('evaluates dialogue conditions and includes backyard context options when no TV deal', () => {
    const state = createInitialGameState('Ring Belakang', 'Coach Arya', undefined, {
      startingTier: 'backyard',
    });
    const graph = buildWrestlerDialogueGraph(state.roster[0], {
      promotionName: state.promotionName,
      tvDealPerWeek: state.tvDealPerWeek,
      prestige: state.prestige,
    });
    expect(graph.vars.no_tv).toBe(true);
    expect(graph.nodes[graph.start].choices?.length).toBeGreaterThan(3);
    expect(evaluateConditionExpr('!has_promise', { has_promise: false })).toBe(true);
    expect(evaluateConditionExpr('!has_promise', { has_promise: true })).toBe(false);
  });

  it('migrates v1 saves to v4 and refuses future-version saves', () => {
    const state = createInitialGameState('Liga Garuda', 'Coach Bintang', {
      nationality: 'Jepang',
      backgroundStyle: 'Striker',
    });
    const v1Legacy = { ...state, version: 1 } as Record<string, unknown>;
    delete v1Legacy.promoterProfile;
    delete v1Legacy.logo;
    delete v1Legacy.championships;
    delete v1Legacy.factions;
    const migrated = migrateGameState(v1Legacy);
    expect(migrated).not.toBeNull();
    expect(migrated?.version).toBe(SAVE_VERSION);
    expect(migrated?.promoterProfile.name).toBe('Coach Bintang');
    expect(migrated?.logo.shape).toBeDefined();
    expect(migrated?.championships.length).toBe(3);
    expect(migrated?.rivalPromotions.length).toBe(8);
    expect(migrated?.currentDate).toBe('2026-01-05');
    expect(migrated?.schedule.length).toBeGreaterThan(0);

    const future = { ...state, version: SAVE_VERSION + 5 };
    expect(migrateGameState(future)).toBeNull();
  });

  it('supports daily preparation without jumping weeks and custom House Show / PPV scheduling', () => {
    const state = createInitialGameState('NPW', 'Coach Arya', undefined, {
      startingTier: 'established',
    });
    state.roster[0].condition = 75;
    state.roster[0].trainingFocus = 'rest';
    state.roster[1].trainingFocus = 'brawl';
    const brawlBefore = state.roster[1].attributes.brawl;

    // 1 prep day: stays in Week 1, advances date by 1 day, recovers rest & trains!
    const day1 = advancePreparationDays(state, 1, () => 0.01);
    expect(day1.nextState.currentDate).toBe('2026-01-06');
    expect(day1.nextState.week).toBe(1);
    expect(day1.weekCrossed).toBe(false);
    expect(day1.nextState.roster[0].condition).toBeGreaterThan(75);
    expect(day1.nextState.roster[1].attributes.brawl).toBe(brawlBefore + 1);

    // 6 more prep days crosses Monday 2026-01-12 -> enters Week 2!
    const week2 = advancePreparationDays(day1.nextState, 6, () => 0.5);
    expect(week2.nextState.currentDate).toBe('2026-01-12');
    expect(week2.nextState.week).toBe(2);
    expect(week2.weekCrossed).toBe(true);

    // Run scheduled House Show on 2026-01-13 -> no TV revenue, House Show eventType!
    const houseEvent = week2.nextState.schedule.find((e) => e.type === 'House Show' && !e.completed)!;
    expect(houseEvent).toBeDefined();
    const { report } = runShowAndAdvanceWeek(week2.nextState, () => 0.5, undefined, houseEvent.id);
    expect(report.eventType).toBe('House Show');
    expect(report.tvRevenue).toBe(0);
    expect(report.isPPV).toBe(false);
  });

  it('runs 4-wrestler knockout tournament, tag chemistry, PPV press conference, and sponsors', () => {
    const state = createInitialGameState('NPW', 'Coach Arya', undefined, {
      startingTier: 'established',
    });

    // Tournament bracket test
    const ids = state.roster.slice(0, 4).map((w) => w.id);
    let tourn = createTournament('Piala Garuda', 4, ids, 'title-world');
    expect(tourn.matches.length).toBe(3);
    tourn = advanceTournamentMatch(tourn, 'tm-r1-0', ids[0], 4.0);
    tourn = advanceTournamentMatch(tourn, 'tm-r1-1', ids[2], 3.8);
    expect(tourn.currentRound).toBe(2);
    tourn = advanceTournamentMatch(tourn, 'tm-r2-0', ids[0], 4.5);
    expect(tourn.active).toBe(false);
    expect(tourn.winnerId).toBe(ids[0]);

    // Tag Team Chemistry & PPV Press Conference
    state.week = 4; // PPV week
    state.bookingCard[0] = {
      id: 'slot-tag',
      slotIndex: 0,
      isMainEvent: false,
      matchType: 'Tag Team 2v2',
      participantIds: [ids[0], ids[1], ids[2], ids[3]],
      winnerSide: 'A',
      finish: 'Clean Pinfall',
      intensity: 'Normal',
      titleOnTheLine: true,
      targetTitleId: 'title-tag',
    };
    const { nextState } = runShowAndAdvanceWeek(state, () => 0.5);
    expect(nextState.tagChemistry[getPairKey(ids[0], ids[1])]).toBeGreaterThan(0);
    expect(nextState.pendingPress?.length).toBeGreaterThan(0);
    expect(nextState.championships.find((c) => c.id === 'title-tag')?.holderIds).toEqual([ids[0], ids[1]]);
    expect(Object.keys(nextState.merchSalesByWrestler).length).toBeGreaterThan(0);
  });
});
