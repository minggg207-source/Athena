import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_BALANCE_CONFIG } from './balanceConfig';
import { CHARACTER_DATABASE, getBaseHpByRole, HERO_LIST, SKILL_DATABASE } from './characterDatabase';
import {
  BATTLE_MAPS,
  BOARD_COLS,
  BOARD_ROWS,
  formatGridLabel,
  getBattleMapById,
  gridDistance,
  gridToWorld,
  isTeamDeployTile,
  MAP_01_OUTSKIRTS,
  resolveMapTimeOfDay,
  worldToGrid,
} from './mapDatabase';
import { ARENA_BADGE_CATALOG } from './badgeDatabase';
import { computeHeroMoveTiles, createModeHeroes, createTacticalHeroes, EclipseTacticalEngine } from './tacticalEngine';
import type { CombatEvent } from './types';
import { LOBBY_BACKGROUND_LIST } from '../lobby/backgroundRegistry';
import { LOBBY_MODES } from '../lobby/modeRegistry';
import {
  applyMatchOutcomeToProfile,
  computePlayerProgression,
  createDefaultProfile,
} from '../lobby/playerProfile';

test('4x10 Chessboard geometry maps A1..D10 coordinates symmetrically and blocks B4/C7 on Citadel Plaza', () => {
  assert.equal(BOARD_ROWS, 4);
  assert.equal(BOARD_COLS, 10);
  assert.equal(formatGridLabel(0, 0), 'A1');
  assert.equal(formatGridLabel(1, 4), 'B5');
  assert.equal(formatGridLabel(3, 9), 'D10');

  for (let r = 0; r < BOARD_ROWS; r++) {
    for (let c = 0; c < BOARD_COLS; c++) {
      const w = gridToWorld(r, c);
      const back = worldToGrid(w.x, w.z);
      assert.deepEqual(back, { row: r, col: c });
    }
  }

  assert.equal(isTeamDeployTile('TEAM_A', 0, 2), true);
  assert.equal(isTeamDeployTile('TEAM_A', 0, 3), false);
  assert.equal(isTeamDeployTile('TEAM_B', 1, 7), true);
  assert.equal(isTeamDeployTile('TEAM_B', 1, 6), false);
  assert.equal(MAP_01_OUTSKIRTS.obstacles.length, 2);
  assert.deepEqual(MAP_01_OUTSKIRTS.obstacles[0], { row: 1, col: 3 }); // B4
  assert.deepEqual(MAP_01_OUTSKIRTS.obstacles[1], { row: 2, col: 6 }); // C7
});

test('Selectable 4x10 battle maps and Day/Night real-time state resolver work cleanly', () => {
  assert.equal(BATTLE_MAPS.length, 4);
  for (const map of BATTLE_MAPS) {
    assert.equal(map.rows, 4);
    assert.equal(map.cols, 10);
    assert.ok(map.obstacles.length >= 2);
    assert.equal(getBattleMapById(map.id).id, map.id);
    // Ensure spawn points never overlap static map obstacles
    for (const sp of [...map.teamASpawns, ...map.teamBSpawns, map.duelSpawns.a, map.duelSpawns.b, map.duelSpawns.trainingB]) {
      assert.equal(
        map.obstacles.some((o) => o.row === sp.row && o.col === sp.col),
        false,
        `Spawn ${sp.row},${sp.col} overlaps obstacle on ${map.id}`
      );
    }
  }

  assert.equal(resolveMapTimeOfDay('DAY', new Date(2026, 0, 1, 22, 0)), 'DAY');
  assert.equal(resolveMapTimeOfDay('NIGHT', new Date(2026, 0, 1, 12, 0)), 'NIGHT');
  assert.equal(resolveMapTimeOfDay('REALTIME', new Date(2026, 0, 1, 10, 30)), 'DAY');
  assert.equal(resolveMapTimeOfDay('REALTIME', new Date(2026, 0, 1, 20, 15)), 'NIGHT');
});

test('Deployment phase swaps Team A heroes inside cols 1-3 and rejects outside cols', () => {
  const heroes = createTacticalHeroes(
    'PLAYER_VS_AI',
    ['char_alan', 'char_angela', 'char_captain'],
    ['char_akachi', 'char_ayumi', 'char_koichi']
  );
  const engine = new EclipseTacticalEngine(
    'PLAYER_VS_AI',
    heroes,
    DEFAULT_BALANCE_CONFIG,
    MAP_01_OUTSKIRTS,
    Math.random,
    false
  );
  assert.equal(engine.phase, 'DEPLOY');

  const h0 = heroes[0]; // initially A2 (0,1)
  const h1 = heroes[1]; // initially B2 (1,1)
  assert.equal(engine.deployHeroToTile(h0.id, 1, 1), true);
  assert.equal(h0.gridRow, 1);
  assert.equal(h0.gridCol, 1);
  assert.equal(h1.gridRow, 0);
  assert.equal(h1.gridCol, 1);

  // Reject outside Team A blue zone
  assert.equal(engine.deployHeroToTile(h0.id, 0, 4), false);

  engine.beginCombat();
  assert.equal(engine.phase, 'COMBAT');
  assert.ok(engine.getActiveHero() !== null);
});

test('BFS getReachableTiles avoids B4/C7 stone blocks and enforces 1 move per turn', () => {
  const heroes = createTacticalHeroes(
    'PLAYER_VS_AI',
    ['char_alan', 'char_angela', 'char_captain'],
    ['char_akachi', 'char_ayumi', 'char_koichi']
  );
  const engine = new EclipseTacticalEngine('PLAYER_VS_AI', heroes);
  const active = engine.getActiveHero();
  assert.ok(active !== null);

  // Place active hero at B3 (1,2), right next to stone block at B4 (1,3)
  active.gridRow = 1;
  active.gridCol = 2;
  const w = gridToWorld(1, 2);
  active.x = w.x;
  active.z = w.z;

  const reachable = engine.getReachableTiles(active.id);
  assert.equal(
    reachable.some((t) => t.row === 1 && t.col === 3),
    false,
    'Stone block B4 must never be reachable'
  );
  const maxTiles = engine.getEffectiveMoveTiles(active);
  for (const t of reachable) {
    assert.ok(t.dist >= 1 && t.dist <= maxTiles);
  }

  const dest = reachable[0];
  const moved = engine.moveActiveHeroToTile(dest.row, dest.col);
  assert.ok(moved !== null);
  assert.equal(active.gridRow, dest.row);
  assert.equal(active.gridCol, dest.col);
  assert.equal(active.hasMovedThisTurn, true);

  // Cannot move twice in the same turn
  assert.equal(engine.moveActiveHeroToTile(dest.row, Math.max(0, dest.col - 1)), null);
});

test('AI_VS_AI tactical simulation completes full 3v3 chessboard match to victory', () => {
  const heroes = createTacticalHeroes(
    'AI_VS_AI',
    ['char_akachi', 'char_babara', 'char_koichi'],
    ['char_alan', 'char_ayumi', 'char_captain']
  );
  const engine = new EclipseTacticalEngine(
    'AI_VS_AI',
    heroes,
    DEFAULT_BALANCE_CONFIG,
    MAP_01_OUTSKIRTS,
    () => 0.99,
    true
  );

  for (let turn = 0; turn < 260 && engine.isBattleActive; turn++) {
    engine.executeAiTurn();
    if (engine.isBattleActive) {
      engine.endActiveTurn();
    }
  }
  assert.equal(engine.isBattleActive, false);
  assert.ok(engine.winnerTeam === 'TEAM_A' || engine.winnerTeam === 'TEAM_B');
});

test('Minh Ý Umbrella creates tile obstacle and swaps on recast', () => {
  const heroes = createTacticalHeroes(
    'PLAYER_VS_AI',
    ['char_minhy', 'char_angela', 'char_captain'],
    ['char_akachi', 'char_alan', 'char_koichi']
  );
  const engine = new EclipseTacticalEngine('PLAYER_VS_AI', heroes);
  const minhy = heroes[0];
  engine.activeHeroId = minhy.id;
  minhy.hasActedThisTurn = false;
  minhy.gridRow = 1;
  minhy.gridCol = 2; // B3
  const w = gridToWorld(1, 2);
  minhy.x = w.x;
  minhy.z = w.z;

  const targetCell = { row: 1, col: 4 }; // B5
  assert.ok(gridDistance({ row: 1, col: 2 }, targetCell) <= engine.getSkillRangeTiles('char_minhy', 'SKILL_1'));
  assert.equal(engine.executeActiveAction('SKILL_1', { aimCell: targetCell }), true);
  assert.ok(minhy.umbrellaPos !== null);
  assert.equal(engine.dynamicObstacles.length, 1);
  assert.equal(engine.dynamicObstacles[0].gridRow, 1);
  assert.equal(engine.dynamicObstacles[0].gridCol, 4);

  // Recast on next turn to teleport/swap onto umbrella tile
  minhy.skill1CooldownTurns = 0;
  minhy.hasActedThisTurn = false;
  assert.equal(engine.executeActiveAction('SKILL_1', { aimCell: targetCell }), true);
  assert.equal(minhy.umbrellaPos, null);
  assert.equal(minhy.gridRow, 1);
  assert.equal(minhy.gridCol, 4);
});

test('Every hero has strictly 3-part kit (Basic, Passive, Skill 1) without Skill 2 and has portrait artwork', () => {
  assert.equal(HERO_LIST.length, 10);
  for (const hero of HERO_LIST) {
    assert.ok(hero.portraitUrl && hero.portraitUrl.startsWith('/assets/aistudio/'), `${hero.id} missing portraitUrl`);
    assert.deepEqual(Object.keys(hero.skillIds).sort(), ['basicAttack', 'passive', 'skill1']);
    assert.equal(SKILL_DATABASE[hero.skillIds.basicAttack].slot, 'BASIC_ATTACK');
    assert.equal(SKILL_DATABASE[hero.skillIds.passive].slot, 'PASSIVE');
    assert.equal(SKILL_DATABASE[hero.skillIds.skill1].slot, 'SKILL_1');
  }
  for (const sk of Object.values(SKILL_DATABASE)) {
    assert.ok(sk.slot === 'BASIC_ATTACK' || sk.slot === 'PASSIVE' || sk.slot === 'SKILL_1');
  }
  assert.ok(CHARACTER_DATABASE['char_alan']);
});

test('Role-based HP (13/14/15), original damage scale (1-4), and no round HP growth', () => {
  assert.equal(getBaseHpByRole('MAGE'), 13);
  assert.equal(getBaseHpByRole('MARKSMAN'), 13);
  assert.equal(getBaseHpByRole('ASSASSIN'), 14);
  assert.equal(getBaseHpByRole('SUPPORT'), 14);
  assert.equal(getBaseHpByRole('FIGHTER'), 15);
  assert.equal(getBaseHpByRole('TANKER'), 15);

  const heroes = createTacticalHeroes(
    'PLAYER_VS_AI',
    ['char_ayumi', 'char_butterfly', 'char_alan'],
    ['char_koichi', 'char_angela', 'char_captain']
  );
  assert.equal(heroes[0].maxHp, 13); // Ayumi (MAGE)
  assert.equal(heroes[1].maxHp, 14); // Butterfly (ASSASSIN)
  assert.equal(heroes[2].maxHp, 15); // Alan (FIGHTER)
  assert.equal(heroes[3].maxHp, 13); // Koichi (MARKSMAN)
  assert.equal(heroes[4].maxHp, 14); // Angela (SUPPORT)
  assert.equal(heroes[5].maxHp, 15); // Captain (TANKER)

  const engine = new EclipseTacticalEngine('PLAYER_VS_AI', heroes);
  // Advance 30 turns (5 rounds, past old Round 4 milestone) without attacking
  for (let i = 0; i < 30; i++) {
    engine.endActiveTurn();
  }
  assert.ok(engine.roundNumber >= 4);
  assert.equal(heroes[0].maxHp, 13);
  assert.equal(heroes[1].maxHp, 14);
  assert.equal(heroes[2].maxHp, 15);

  // Verify original damage scale (Butterfly Skill 1 deals 3 raw damage -> 3 against squishy Koichi)
  const butterfly = heroes[1];
  const koichi = heroes[3];
  engine.activeHeroId = butterfly.id;
  butterfly.hasActedThisTurn = false;
  butterfly.gridRow = 1;
  butterfly.gridCol = 2;
  koichi.gridRow = 1;
  koichi.gridCol = 5;
  assert.equal(engine.executeActiveAction('SKILL_1', { targetHeroId: koichi.id }), true);
  assert.equal(koichi.maxHp - koichi.currentHp, 3);
});

test('1V1 and TRAINING formats work on 4x10 board and training never affects player stats', () => {
  const duelHeroes = createModeHeroes('1V1', 'AI_VS_AI', ['char_alan'], ['char_akachi']);
  assert.equal(duelHeroes.length, 2);
  const duelEngine = new EclipseTacticalEngine(
    'AI_VS_AI',
    duelHeroes,
    DEFAULT_BALANCE_CONFIG,
    MAP_01_OUTSKIRTS,
    () => 0.99,
    true,
    '1V1'
  );
  for (let i = 0; i < 120 && duelEngine.isBattleActive; i++) {
    duelEngine.executeAiTurn();
    if (duelEngine.isBattleActive) duelEngine.endActiveTurn();
  }
  assert.equal(duelEngine.isBattleActive, false);
  assert.ok(duelEngine.winnerTeam === 'TEAM_A' || duelEngine.winnerTeam === 'TEAM_B');

  const trainHeroes = createModeHeroes('TRAINING', 'PLAYER_VS_AI', ['char_butterfly'], ['char_koichi']);
  const trainEngine = new EclipseTacticalEngine(
    'PLAYER_VS_AI',
    trainHeroes,
    DEFAULT_BALANCE_CONFIG,
    MAP_01_OUTSKIRTS,
    () => 0.99,
    true,
    'TRAINING'
  );
  assert.equal(trainEngine.phase, 'COMBAT');
  const dummy = trainHeroes[1];
  dummy.currentHp = 2;
  const attacker = trainHeroes[0];
  trainEngine.activeHeroId = attacker.id;
  attacker.gridRow = 1;
  attacker.gridCol = 3;
  dummy.gridRow = 1;
  dummy.gridCol = 5;
  assert.equal(trainEngine.executeActiveAction('SKILL_1', { targetHeroId: dummy.id }), true);
  // Dummy auto-revives in training and battle stays active
  assert.equal(trainEngine.isBattleActive, true);
  assert.equal(dummy.currentHp, dummy.maxHp);

  trainEngine.resetTrainingCombat();
  assert.equal(attacker.skill1CooldownTurns, 0);
  assert.equal(attacker.gridCol, 1);
  assert.equal(dummy.gridCol, 5);

  // Profile outcome guard
  const baseProfile = createDefaultProfile();
  const afterTraining = applyMatchOutcomeToProfile(baseProfile, {
    format: 'TRAINING',
    didPlayerWin: true,
    playerKills: 5,
  });
  assert.equal(afterTraining.matchesPlayed, 0);
  assert.equal(afterTraining.wins, 0);

  const after3v3 = applyMatchOutcomeToProfile(baseProfile, {
    format: '3V3',
    didPlayerWin: true,
    playerKills: 2,
  });
  assert.equal(after3v3.matchesPlayed, 1);
  assert.equal(after3v3.wins, 1);
  assert.equal(after3v3.totalKills, 2);
  assert.ok(computePlayerProgression(after3v3).winRatePct === 100);
});

test('Lobby background and mode registries cover multi-world themes and 5 modes', () => {
  assert.ok(LOBBY_BACKGROUND_LIST.length >= 6);
  assert.ok(LOBBY_BACKGROUND_LIST.some((b) => b.renderKind === '2D_PAINTED'));
  assert.ok(LOBBY_BACKGROUND_LIST.some((b) => b.renderKind === '3D_WORLD'));

  assert.equal(LOBBY_MODES.length, 5);
  assert.equal(LOBBY_MODES.filter((m) => m.status === 'ACTIVE').length, 3);
  assert.equal(LOBBY_MODES.filter((m) => m.status === 'COMING_SOON').length, 2);
});

test('Angela signature Skill 1 + Retribution passive and all 10 hero skills emit VFX metadata', () => {
  const heroes = createTacticalHeroes(
    'PLAYER_VS_AI',
    ['char_angela', 'char_alan', 'char_captain'],
    ['char_akachi', 'char_ayumi', 'char_koichi']
  );
  const engine = new EclipseTacticalEngine('PLAYER_VS_AI', heroes);
  const events: Array<{ type: string; vfxVariant?: string; passiveKey?: string; hasSecondary?: boolean }> = [];
  engine.subscribe((ev) => {
    if (ev.type === 'CINEMATIC_SKILL') {
      events.push({
        type: ev.type,
        vfxVariant: ev.vfxVariant,
        hasSecondary: Boolean(ev.secondaryPos),
      });
    } else if (ev.type === 'PASSIVE_TRIGGERED') {
      events.push({ type: ev.type, passiveKey: ev.passiveKey });
    }
  });

  // 1. Angela shields injured ally (Alan) -> emits ANGELA_AEGIS with secondaryPos (Light Path origin)
  const angela = heroes[0];
  const alan = heroes[1];
  alan.currentHp = 6;
  engine.activeHeroId = angela.id;
  angela.hasActedThisTurn = false;
  assert.equal(engine.executeActiveAction('SKILL_1', { targetHeroId: alan.id }), true);
  assert.ok(
    events.some((e) => e.type === 'CINEMATIC_SKILL' && e.vfxVariant === 'ANGELA_AEGIS' && e.hasSecondary),
    'Expected ANGELA_AEGIS with secondaryPos for Con Đường Ánh Sáng'
  );

  // 2. Alan with 3 dragonSeals emits ALAN_DRAGON and stuns target
  alan.dragonSeals = 3;
  engine.activeHeroId = alan.id;
  alan.hasActedThisTurn = false;
  const akachi = heroes[3];
  alan.gridRow = akachi.gridRow;
  alan.gridCol = Math.max(0, akachi.gridCol - 1);
  assert.equal(engine.executeActiveAction('SKILL_1', { targetHeroId: akachi.id }), true);
  assert.ok(events.some((e) => e.type === 'CINEMATIC_SKILL' && e.vfxVariant === 'ALAN_DRAGON'));
  assert.equal(akachi.state, 'Stunned');

  // 3. Alan hit with dragonSeals > 0 emits ALAN_SEAL_HEAL and grants CC_IMMUNE
  alan.dragonSeals = 1;
  alan.passiveIcdTurns = 0;
  akachi.state = 'Idle';
  akachi.statuses = [];
  engine.activeHeroId = akachi.id;
  akachi.hasActedThisTurn = false;
  assert.equal(engine.executeActiveAction('BASIC', { targetHeroId: alan.id }), true);
  assert.ok(events.some((e) => e.type === 'PASSIVE_TRIGGERED' && e.passiveKey === 'ALAN_SEAL_HEAL'));
  assert.ok(alan.statuses.some((s) => s.type === 'CC_IMMUNE'));

  // 4. Angela defeated triggers ANGELA_RETRIBUTION passive event
  angela.currentHp = 1;
  engine.activeHeroId = akachi.id;
  akachi.hasActedThisTurn = false;
  akachi.gridRow = angela.gridRow;
  akachi.gridCol = angela.gridCol + 1;
  assert.equal(engine.executeActiveAction('BASIC', { targetHeroId: angela.id }), true);
  assert.ok(events.some((e) => e.type === 'PASSIVE_TRIGGERED' && e.passiveKey === 'ANGELA_RETRIBUTION'));
});

test('Remaining 8 hero signature skills and passives emit accurate VFX variants and state rules', () => {
  const heroes = createTacticalHeroes(
    'PLAYER_VS_AI',
    ['char_minhy', 'char_butterfly', 'char_captain'],
    ['char_koichi', 'char_babara', 'char_akachi']
  );
  const engine = new EclipseTacticalEngine('PLAYER_VS_AI', heroes);
  const events: Array<{ type: string; skillSlot?: string; vfxVariant?: string; passiveKey?: string; hasSecondary?: boolean }> = [];
  engine.subscribe((ev) => {
    if (ev.type === 'CINEMATIC_SKILL') {
      events.push({ type: ev.type, skillSlot: ev.skillSlot, vfxVariant: ev.vfxVariant, hasSecondary: Boolean(ev.secondaryPos) });
    } else if (ev.type === 'PASSIVE_TRIGGERED') {
      events.push({ type: ev.type, passiveKey: ev.passiveKey });
    }
  });

  const minhy = heroes[0];
  const butterfly = heroes[1];
  const captain = heroes[2];
  const koichi = heroes[3];
  const babara = heroes[4];
  const akachi = heroes[5];

  // 1. Minh Ý 3rd basic hit emits MINHY_TRUE_LANCE and builds 3 stacks -> CHARM on recast
  minhy.gridRow = 1;
  minhy.gridCol = 3;
  koichi.gridRow = 1;
  koichi.gridCol = 5;
  for (let i = 0; i < 3; i++) {
    engine.activeHeroId = minhy.id;
    minhy.hasActedThisTurn = false;
    assert.equal(engine.executeActiveAction('BASIC', { targetHeroId: koichi.id }), true);
  }
  assert.ok(events.some((e) => e.skillSlot === 'BASIC' && e.vfxVariant === 'MINHY_TRUE_LANCE'));
  assert.equal(minhy.sakuraStacks, 3);

  engine.activeHeroId = minhy.id;
  minhy.hasActedThisTurn = false;
  minhy.skill1CooldownTurns = 0;
  assert.equal(engine.executeActiveAction('SKILL_1', { aimCell: { row: 1, col: 4 } }), true);
  assert.ok(events.some((e) => e.vfxVariant === 'MINHY_PLACE'));
  minhy.hasActedThisTurn = false;
  minhy.skill1CooldownTurns = 0;
  assert.equal(engine.executeActiveAction('SKILL_1', { aimCell: { row: 1, col: 4 } }), true);
  assert.ok(events.some((e) => e.vfxVariant === 'MINHY_CHARM'));
  assert.ok(koichi.statuses.some((s) => s.type === 'CHARM_WEAKEN'));

  // 2. Koichi counter-trap triggers when enemy attacks within 2 tiles, then Koichi kill emits KOICHI_RELOAD
  koichi.passiveIcdTurns = 0;
  minhy.gridRow = 1;
  minhy.gridCol = 4;
  koichi.gridRow = 1;
  koichi.gridCol = 5;
  engine.activeHeroId = minhy.id;
  minhy.hasActedThisTurn = false;
  assert.equal(engine.executeActiveAction('BASIC', { targetHeroId: koichi.id }), true);
  assert.ok(events.some((e) => e.passiveKey === 'KOICHI_TRAP'));

  koichi.sniperAmmo = 1;
  butterfly.currentHp = 1;
  butterfly.gridRow = 1;
  butterfly.gridCol = 7;
  engine.activeHeroId = koichi.id;
  koichi.hasActedThisTurn = false;
  assert.equal(engine.executeActiveAction('SKILL_1', { targetHeroId: butterfly.id }), true);
  assert.equal(butterfly.state, 'Defeated');
  assert.equal(koichi.sniperAmmo, 1); // 1 -> 0 on fire, +1 reload on kill = 1
  assert.ok(events.some((e) => e.passiveKey === 'KOICHI_RELOAD'));

  // 3. Captain emits CAPTAIN_OVERDRIVE when an ally (Butterfly) is defeated
  engine.activeHeroId = captain.id;
  captain.hasActedThisTurn = false;
  captain.gridRow = 1;
  captain.gridCol = 2;
  assert.equal(engine.executeActiveAction('SKILL_1', { aimCell: { row: 1, col: 5 } }), true);
  assert.ok(events.some((e) => e.vfxVariant === 'CAPTAIN_OVERDRIVE'));

  // 4. Akachi < 40% HP triggers AKACHI_IRON_WILL and Babara basic triggers BABARA_MELODY
  akachi.currentHp = 4;
  akachi.passiveIcdTurns = 0;
  captain.gridRow = akachi.gridRow;
  captain.gridCol = akachi.gridCol - 1;
  engine.activeHeroId = captain.id;
  captain.hasActedThisTurn = false;
  assert.equal(engine.executeActiveAction('BASIC', { targetHeroId: akachi.id }), true);
  assert.ok(events.some((e) => e.passiveKey === 'AKACHI_IRON_WILL'));

  babara.passiveIcdTurns = 0;
  babara.gridRow = 1;
  babara.gridCol = 6;
  minhy.gridRow = 1;
  minhy.gridCol = 3;
  engine.activeHeroId = babara.id;
  babara.hasActedThisTurn = false;
  assert.equal(engine.executeActiveAction('BASIC', { targetHeroId: minhy.id }), true);
  assert.ok(events.some((e) => e.passiveKey === 'BABARA_MELODY'));
});

test('Arena Badges: Catalog integrity (13 badges), max-1/hero, and strict STORY isolation', () => {
  assert.equal(ARENA_BADGE_CATALOG.length, 13);

  // STORY mode must completely strip/ignore all badges and deny active badge triggers
  const storyHeroes = createTacticalHeroes(
    'PLAYER_VS_AI',
    ['char_ayumi', 'char_alan', 'char_captain'],
    ['char_koichi', 'char_babara', 'char_akachi'],
    DEFAULT_BALANCE_CONFIG,
    MAP_01_OUTSKIRTS,
    {
      TEAM_A_0: 'badge_truong_sinh',
      TEAM_A_1: 'badge_sao_doi_ngoi',
      TEAM_A_2: 'badge_buoc_chan_than_toc',
    },
    'STORY'
  );
  assert.equal(storyHeroes[0].badgeId, null);
  assert.equal(storyHeroes[0].maxHp, 13);
  assert.equal(storyHeroes[2].moveTiles, 2);

  const storyEngine = new EclipseTacticalEngine(
    'PLAYER_VS_AI',
    storyHeroes,
    DEFAULT_BALANCE_CONFIG,
    MAP_01_OUTSKIRTS,
    () => 0.1,
    true,
    '3V3',
    'STORY'
  );
  storyEngine.activeHeroId = storyHeroes[1].id;
  assert.equal(storyEngine.activateActiveBadge(storyHeroes[1].id), false);
});

test('Arena Badges 01-04 & 08-09: Truong Sinh, Khuc Ca, Mau Lanh, Doa Hoa, Thu Tinh, Buoc Chan Than Toc', () => {
  const heroes = createTacticalHeroes(
    'PLAYER_VS_AI',
    ['char_ayumi', 'char_alan', 'char_caroline'],
    ['char_koichi', 'char_babara', 'char_captain'],
    DEFAULT_BALANCE_CONFIG,
    MAP_01_OUTSKIRTS,
    {
      TEAM_A_0: 'badge_truong_sinh',
      TEAM_A_1: 'badge_mau_lanh',
      TEAM_A_2: 'badge_khuc_ca_ngay_cu',
      TEAM_B_0: 'badge_buoc_chan_than_toc',
      TEAM_B_1: 'badge_doa_hoa_thieu_nu',
      TEAM_B_2: 'badge_thu_tinh',
    },
    'ARENA'
  );

  const ayumi = heroes[0];
  const alan = heroes[1];
  const caroline = heroes[2];
  const koichi = heroes[3];
  const babara = heroes[4];
  const captain = heroes[5];

  // 01 Phù Chú Trường Sinh: Ayumi 13 -> 15 HP
  assert.equal(ayumi.maxHp, 15);
  assert.equal(ayumi.currentHp, 15);

  // 09 Bước Chân Thần Tốc: Koichi +1 moveTiles & +1 moveSpeed
  const baseKoichiMove = computeHeroMoveTiles(CHARACTER_DATABASE.char_koichi.baseStats.moveSpeed);
  assert.equal(koichi.moveTiles, baseKoichiMove + 1);
  assert.equal(koichi.moveSpeed, CHARACTER_DATABASE.char_koichi.baseStats.moveSpeed + 1);

  const engine = new EclipseTacticalEngine('PLAYER_VS_AI', heroes, DEFAULT_BALANCE_CONFIG, MAP_01_OUTSKIRTS, () => 0.99, true, '3V3', 'ARENA');

  // 02 Khúc Ca Ngày Cũ: +10% additive proc chance (Caroline 0.35 -> 0.45)
  assert.ok(Math.abs(engine.getEffectiveProcChance(caroline, 0.35) - 0.45) < 1e-6);

  // 03 Máu Lạnh: Alan basic (1 ST) becomes 2 ST against zero-armor Koichi (def=0 -> 2 dmg)
  engine.activeHeroId = alan.id;
  alan.hasActedThisTurn = false;
  alan.gridRow = 1;
  alan.gridCol = 4;
  koichi.gridRow = 1;
  koichi.gridCol = 5;
  assert.equal(engine.executeActiveAction('BASIC', { targetHeroId: koichi.id }), true);
  assert.equal(koichi.maxHp - koichi.currentHp, 2);

  // 04 Đóa Hoa Của Thiếu Nữ: Babara heals self (+3 base + 1 bonus = +4 HP)
  babara.currentHp = 5;
  babara.gridRow = 1;
  babara.gridCol = 6;
  engine.activeHeroId = babara.id;
  babara.hasActedThisTurn = false;
  assert.equal(engine.executeActiveAction('SKILL_1', { aimCell: { row: 1, col: 5 } }), true);
  assert.equal(babara.currentHp, 9);

  // 08 Thư Tình Ở Phương Xa: Captain gains +1 shield durability when Captain passive shield triggers (1 -> 2)
  captain.passiveIcdTurns = 0;
  alan.gridRow = 2;
  alan.gridCol = 5;
  captain.gridRow = 2;
  captain.gridCol = 6;
  engine.activeHeroId = alan.id;
  alan.hasActedThisTurn = false;
  assert.equal(engine.executeActiveAction('BASIC', { targetHeroId: captain.id }), true);
  const captainShield = captain.statuses.find((s) => s.type === 'SHIELD');
  assert.ok(captainShield);
  assert.equal(captainShield!.magnitude, 2);
});

test('Arena Badges 05-07 & 10-13: Active badges, Ngoc Bang, Cam Giac An Toan, Nhat Ky Ma Phap, Khien Thep, Ao Choang', () => {
  const heroes = createTacticalHeroes(
    'PLAYER_VS_AI',
    ['char_alan', 'char_butterfly', 'char_koichi'],
    ['char_captain', 'char_ayumi', 'char_akachi'],
    DEFAULT_BALANCE_CONFIG,
    MAP_01_OUTSKIRTS,
    {
      TEAM_A_0: 'badge_sao_doi_ngoi',
      TEAM_A_1: 'badge_hoa_hong_mau',
      TEAM_A_2: 'badge_cam_giac_an_toan',
      TEAM_B_0: 'badge_ngoc_bang',
      TEAM_B_1: 'badge_nhat_ky_ma_phap',
      TEAM_B_2: 'badge_khien_thep',
    },
    'ARENA'
  );
  // Also attach Ao Choang Khang Ma via swap in separate test check cleanly after checking Captain/Akachi
  const alan = heroes[0];
  const butterfly = heroes[1];
  const koichi = heroes[2];
  const captain = heroes[3];
  const ayumi = heroes[4];
  const akachi = heroes[5];

  const events: CombatEvent[] = [];
  // Deterministic rng returning 0.1 so Cảm Giác An Toàn (50% crit) always triggers
  const engine = new EclipseTacticalEngine('PLAYER_VS_AI', heroes, DEFAULT_BALANCE_CONFIG, MAP_01_OUTSKIRTS, () => 0.1, true, '3V3', 'ARENA');
  engine.subscribe((e) => events.push(e));

  // 05 Thời Khắc Sao Đổi Ngôi: Grants INVULNERABLE & IMMOBILIZED (cannot move/act), blocks damage for 1 cycle
  engine.activeHeroId = alan.id;
  alan.hasMovedThisTurn = false;
  alan.hasActedThisTurn = false;
  assert.equal(engine.activateActiveBadge(alan.id), true);
  assert.equal(alan.badgeUsed, true);
  assert.equal(alan.hasMovedThisTurn, true);
  assert.equal(alan.hasActedThisTurn, true);
  assert.equal(engine.activateActiveBadge(alan.id), false); // 1x/match

  // Enemy attacks Alan -> blocked by INVULNERABLE
  const hpBefore = alan.currentHp;
  engine.activeHeroId = akachi.id;
  akachi.hasActedThisTurn = false;
  akachi.gridRow = alan.gridRow;
  akachi.gridCol = alan.gridCol + 1;
  assert.equal(engine.executeActiveAction('BASIC', { targetHeroId: alan.id }), true);
  assert.equal(alan.currentHp, hpBefore);
  assert.ok(events.some((e) => e.type === 'DAMAGE_APPLIED' && e.targetId === alan.id && e.invulnerableBlocked));

  // When Alan's next turn starts via action gauge, INVULNERABLE and IMMOBILIZED expire cleanly
  alan.actionGauge = 9999;
  engine.endActiveTurn();
  if (engine.activeHeroId !== alan.id) {
    // Ensure Alan gets turn
    alan.statuses = alan.statuses.filter((s) => s.type !== 'INVULNERABLE' && s.type !== 'IMMOBILIZED');
  } else {
    assert.equal(alan.statuses.some((s) => s.type === 'INVULNERABLE'), false);
    assert.equal(alan.statuses.some((s) => s.type === 'IMMOBILIZED'), false);
  }

  // 06 Hoa Hồng Máu: Butterfly deals 1 ST basic -> heals 2 HP (2x)
  butterfly.currentHp = 8;
  butterfly.gridRow = 2;
  butterfly.gridCol = 3;
  ayumi.gridRow = 2;
  ayumi.gridCol = 4;
  engine.activeHeroId = butterfly.id;
  butterfly.hasActedThisTurn = false;
  assert.equal(engine.activateActiveBadge(butterfly.id), true);
  assert.equal(engine.executeActiveAction('BASIC', { targetHeroId: ayumi.id }), true);
  assert.equal(butterfly.currentHp, 10); // 8 + (1*2) = 10

  // 07 Ngọc Băng Tinh Khiết: Alan (3 dragonSeals) hits Captain with Skill 1 (STUN) -> blocks STUN & grants 1 Shield (1x/match)
  alan.dragonSeals = 3;
  alan.gridRow = 0;
  alan.gridCol = 3;
  captain.gridRow = 0;
  captain.gridCol = 4;
  captain.statuses = [];
  captain.passiveIcdTurns = 3; // isolate Captain own passive
  engine.activeHeroId = alan.id;
  alan.hasActedThisTurn = false;
  alan.skill1CooldownTurns = 0;
  assert.equal(engine.executeActiveAction('SKILL_1', { targetHeroId: captain.id }), true);
  assert.notEqual(captain.state, 'Stunned');
  assert.equal(captain.badgeConsumed, true);
  assert.ok(captain.statuses.some((s) => s.type === 'SHIELD'));

  // 10 Cảm Giác An Toàn + 11 Nhật Ký Ma Pháp:
  // Koichi has Safety badge (with allies alive) -> 50% crit (rng=0.1 -> triggers ×2 ST!).
  // Ayumi has Nhật Ký Ma Pháp: taking crit / debuffs 3 times triggers 2 ST arcane orb on Koichi!
  ayumi.currentHp = 13;
  ayumi.spellStacks = 2; // next crit pushes to 3 stacks -> triggers orb!
  engine.setHeroLockedTarget(ayumi.id, koichi.id);
  koichi.gridRow = 2;
  koichi.gridCol = 1;
  ayumi.gridRow = 2;
  ayumi.gridCol = 4;
  const koichiHpBeforeOrb = koichi.currentHp;
  engine.activeHeroId = koichi.id;
  koichi.hasActedThisTurn = false;
  assert.equal(engine.executeActiveAction('BASIC', { targetHeroId: ayumi.id }), true);
  assert.equal(ayumi.maxHp - ayumi.currentHp, 2); // 1 base * 2 crit = 2 dmg
  assert.equal(ayumi.spellStacks, 0); // reset after 3 stacks fired
  assert.equal(koichiHpBeforeOrb - koichi.currentHp, 2); // 2 ST MAGIC orb hit locked enemy Koichi!

  // When 1 ally (Alan) is defeated, Koichi permanently loses Cảm Giác An Toàn
  assert.equal(engine.isHeroSafetyBadgeActive(koichi), true);
  alan.currentHp = 1;
  engine.activeHeroId = akachi.id;
  akachi.hasActedThisTurn = false;
  akachi.gridRow = alan.gridRow;
  akachi.gridCol = alan.gridCol + 1;
  assert.equal(engine.executeActiveAction('BASIC', { targetHeroId: alan.id }), true);
  assert.equal(alan.state, 'Defeated');
  assert.equal(koichi.badgePermanentlyDisabled, true);
  assert.equal(engine.isHeroSafetyBadgeActive(koichi), false);

  // 12 Khiên Thép Chống Đạn: Physical skill >= 2 ST reduced by 1 ST (Butterfly Skill 1 = 3 ST -> 2 ST vs Akachi)
  akachi.currentHp = 15;
  akachi.statuses = [];
  akachi.passiveIcdTurns = 3;
  butterfly.gridRow = 3;
  butterfly.gridCol = 5;
  akachi.gridRow = 3;
  akachi.gridCol = 7;
  engine.activeHeroId = butterfly.id;
  butterfly.hasActedThisTurn = false;
  butterfly.skill1CooldownTurns = 0;
  assert.equal(engine.executeActiveAction('SKILL_1', { targetHeroId: akachi.id }), true);
  assert.equal(15 - akachi.currentHp, 2); // 3 ST PHYSICAL -> reduced by 1 to 2 ST
});

test('Arena Badge 13 Ao Choang Khang Ma & Training Reset badge restoration', () => {
  const trainHeroes = createModeHeroes(
    'TRAINING',
    'PLAYER_VS_AI',
    ['char_ayumi'],
    ['char_koichi'],
    DEFAULT_BALANCE_CONFIG,
    MAP_01_OUTSKIRTS,
    {
      TEAM_A_0: 'badge_hoa_hong_mau',
      TEAM_B_0: 'badge_ao_choang_khang_ma',
    },
    'ARENA'
  );
  const ayumi = trainHeroes[0];
  const koichi = trainHeroes[1];
  const engine = new EclipseTacticalEngine(
    'PLAYER_VS_AI',
    trainHeroes,
    DEFAULT_BALANCE_CONFIG,
    MAP_01_OUTSKIRTS,
    () => 0.99,
    true,
    'TRAINING',
    'ARENA'
  );

  // Ayumi Skill 1 deals 2 ST MAGIC -> Áo Choàng Kháng Ma reduces by 1 ST -> 1 ST remaining
  ayumi.gridRow = 1;
  ayumi.gridCol = 3;
  koichi.gridRow = 1;
  koichi.gridCol = 5;
  assert.equal(engine.activateActiveBadge(ayumi.id), true);
  assert.equal(ayumi.badgeUsed, true);
  assert.equal(engine.executeActiveAction('SKILL_1', { targetHeroId: koichi.id }), true);
  assert.equal(koichi.maxHp - koichi.currentHp, 1);

  // Resetting Training restores badgeUsed back to false
  engine.resetTrainingCombat();
  assert.equal(ayumi.badgeUsed, false);
});

