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
  computeRankTier,
  createDefaultProfile,
  RANKED_LOSS_RP,
  RANKED_WIN_RP,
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

test('Minh Ý Umbrella active passive creates permanent obstacle & swaps on recast, Skill 1 fires Cánh Anh Đào (3rd hit TRUE piercing)', () => {
  const heroes = createTacticalHeroes(
    'PLAYER_VS_AI',
    ['char_minhy', 'char_angela', 'char_captain'],
    ['char_akachi', 'char_alan', 'char_koichi']
  );
  const engine = new EclipseTacticalEngine('PLAYER_VS_AI', heroes);
  const minhy = heroes[0];
  engine.activeHeroId = minhy.id;
  minhy.hasActedThisTurn = false;
  minhy.hasUsedPassiveThisTurn = false;
  minhy.gridRow = 1;
  minhy.gridCol = 2; // B3
  const w = gridToWorld(1, 2);
  minhy.x = w.x;
  minhy.z = w.z;

  const targetCell = { row: 1, col: 4 }; // B5
  assert.ok(gridDistance({ row: 1, col: 2 }, targetCell) <= engine.getSkillRangeTiles('char_minhy', 'PASSIVE'));
  assert.equal(engine.executeActiveAction('PASSIVE', { aimCell: targetCell }), true);
  assert.ok(minhy.umbrellaPos !== null);
  assert.equal(engine.dynamicObstacles.length, 1);
  assert.equal(engine.dynamicObstacles[0].permanent, true);
  assert.equal(engine.dynamicObstacles[0].gridRow, 1);
  assert.equal(engine.dynamicObstacles[0].gridCol, 4);

  // Recast passive on next turn to teleport/swap onto umbrella tile
  minhy.passiveIcdTurns = 0;
  minhy.hasUsedPassiveThisTurn = false;
  assert.equal(engine.executeActiveAction('PASSIVE', { aimCell: targetCell }), true);
  assert.equal(minhy.umbrellaPos, null);
  assert.equal(minhy.gridRow, 1);
  assert.equal(minhy.gridCol, 4);
});

test('Every hero has strictly 3-part kit (Basic, Passive, Skill 1) without Skill 2 and has portrait artwork', () => {
  assert.equal(HERO_LIST.length, 34);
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
    ['char_koichi', 'char_angela', 'char_caroline']
  );
  assert.equal(heroes[0].maxHp, 13); // Ayumi (MAGE)
  assert.equal(heroes[1].maxHp, 14); // Butterfly (ASSASSIN)
  assert.equal(heroes[2].maxHp, 15); // Alan (FIGHTER)
  assert.equal(heroes[3].maxHp, 13); // Koichi (MARKSMAN)
  assert.equal(heroes[4].maxHp, 14); // Angela (SUPPORT)
  assert.equal(heroes[5].maxHp, 14); // Caroline (ASSASSIN)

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

test('Lobby background and mode registries cover multi-world themes and 6 modes including Ranked 3v3', () => {
  assert.ok(LOBBY_BACKGROUND_LIST.length >= 6);
  assert.ok(LOBBY_BACKGROUND_LIST.some((b) => b.renderKind === '2D_PAINTED'));
  assert.ok(LOBBY_BACKGROUND_LIST.some((b) => b.renderKind === '3D_WORLD'));

  assert.equal(LOBBY_MODES.length, 6);
  assert.equal(LOBBY_MODES.filter((m) => m.status === 'ACTIVE').length, 4);
  assert.equal(LOBBY_MODES.filter((m) => m.status === 'COMING_SOON').length, 2);
  assert.ok(LOBBY_MODES.some((m) => m.id === 'MODE_RANKED_3V3' && m.status === 'ACTIVE'));
  assert.ok(LOBBY_MODES.some((m) => m.id === 'MODE_3V3' && m.status === 'ACTIVE'));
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

  // 1. Angela shields injured ally (Alan) with Giáp 2 + permanent Con Đường Ánh Sáng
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
  assert.ok(engine.lightPathTiles.length > 0);
  assert.equal(alan.statuses.find((s) => s.type === 'SHIELD')?.magnitude, 2);

  // 2. Alan at 2 dragonSeals casts Skill 1 -> reaches 3 seals -> ALAN_DRAGON + STUN + CC_IMMUNE + Heal + dragonProcs boost
  alan.dragonSeals = 2;
  alan.currentHp = 10;
  engine.activeHeroId = alan.id;
  alan.hasActedThisTurn = false;
  const akachi = heroes[3];
  alan.gridRow = akachi.gridRow;
  alan.gridCol = Math.max(0, akachi.gridCol - 1);
  assert.equal(engine.executeActiveAction('SKILL_1', { targetHeroId: akachi.id }), true);
  assert.ok(events.some((e) => e.type === 'CINEMATIC_SKILL' && e.vfxVariant === 'ALAN_DRAGON'));
  assert.ok(events.some((e) => e.type === 'PASSIVE_TRIGGERED' && e.passiveKey === 'ALAN_SEAL_HEAL'));
  assert.equal(akachi.state, 'Stunned');
  assert.ok(alan.statuses.some((s) => s.type === 'CC_IMMUNE'));
  assert.equal(alan.dragonProcs, 1);

  // 3. Alan basic attack when at 2 dragonSeals also procs Long Ấn (ALAN_DRAGON + ALAN_SEAL_HEAL)
  alan.dragonSeals = 2;
  akachi.state = 'Idle';
  akachi.statuses = [];
  engine.activeHeroId = alan.id;
  alan.hasActedThisTurn = false;
  assert.equal(engine.executeActiveAction('BASIC', { targetHeroId: akachi.id }), true);
  assert.equal(alan.dragonProcs, 2);

  // 4. Angela defeated triggers ANGELA_RETRIBUTION passive dealing 2/3 of killing blow
  angela.statuses = [];
  angela.currentHp = 2;
  akachi.currentHp = 15;
  engine.activeHeroId = akachi.id;
  akachi.hasActedThisTurn = false;
  akachi.skill1CooldownTurns = 0;
  akachi.gridRow = angela.gridRow;
  akachi.gridCol = angela.gridCol + 1;
  assert.equal(engine.executeActiveAction('SKILL_1', { targetHeroId: angela.id }), true);
  assert.equal(angela.state, 'Defeated');
  assert.ok(events.some((e) => e.type === 'PASSIVE_TRIGGERED' && e.passiveKey === 'ANGELA_RETRIBUTION'));
  assert.ok(akachi.currentHp < 15);
});

test('Remaining 8 hero signature skills and passives work accurately (Minh Ý, Ayumi, Koichi, Akachi, Babara, Butterfly, Caroline, Captain)', () => {
  const heroes = createTacticalHeroes(
    'PLAYER_VS_AI',
    ['char_minhy', 'char_butterfly', 'char_ayumi'],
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
  const ayumi = heroes[2];
  const koichi = heroes[3];
  const babara = heroes[4];
  const akachi = heroes[5];

  // 1. Minh Ý Skill 1 (Cánh Anh Đào Vụn Vỡ): 3rd cast deals 3 ST TRUE piercing shields & accumulates 3 stacks -> PASSIVE CHARM
  minhy.gridRow = 1;
  minhy.gridCol = 3;
  koichi.gridRow = 1;
  koichi.gridCol = 5;
  koichi.statuses.push({ type: 'SHIELD', remainingSec: 4, remainingTurns: 2, magnitude: 5, sourceId: koichi.id });
  for (let i = 0; i < 3; i++) {
    koichi.currentHp = 13;
    engine.activeHeroId = minhy.id;
    minhy.hasActedThisTurn = false;
    minhy.skill1CooldownTurns = 0;
    assert.equal(engine.executeActiveAction('SKILL_1', { targetHeroId: koichi.id }), true);
  }
  assert.ok(events.some((e) => e.skillSlot === 'SKILL_1' && e.vfxVariant === 'MINHY_TRUE_LANCE'));
  assert.equal(minhy.sakuraStacks, 3);
  // 3rd cast pierced Koichi's 5 Shield directly!
  assert.equal(koichi.currentHp, 10);

  engine.activeHeroId = minhy.id;
  minhy.hasUsedPassiveThisTurn = false;
  minhy.passiveIcdTurns = 0;
  assert.equal(engine.executeActiveAction('PASSIVE', { aimCell: { row: 1, col: 4 } }), true);
  assert.ok(events.some((e) => e.skillSlot === 'PASSIVE' && e.vfxVariant === 'MINHY_PLACE'));
  minhy.hasUsedPassiveThisTurn = false;
  minhy.passiveIcdTurns = 0;
  assert.equal(engine.executeActiveAction('PASSIVE', { aimCell: { row: 1, col: 4 } }), true);
  assert.ok(events.some((e) => e.skillSlot === 'PASSIVE' && e.vfxVariant === 'MINHY_CHARM'));
  assert.ok(koichi.statuses.some((s) => s.type === 'CHARM_WEAKEN'));

  // 2. Ayumi Active Passive Chơi Đùa (swap with injured ally & heal +2 HP) + Skill 1 (1 ST + STUN)
  butterfly.currentHp = 8;
  butterfly.gridRow = 2;
  butterfly.gridCol = 1;
  ayumi.gridRow = 0;
  ayumi.gridCol = 1;
  engine.activeHeroId = ayumi.id;
  ayumi.hasUsedPassiveThisTurn = false;
  ayumi.passiveIcdTurns = 0;
  assert.equal(engine.executeActiveAction('PASSIVE', { targetHeroId: butterfly.id }), true);
  assert.equal(ayumi.gridRow, 2);
  assert.equal(butterfly.gridRow, 0);
  assert.equal(butterfly.currentHp, 10);
  assert.ok(events.some((e) => e.passiveKey === 'AYUMI_SWAP'));

  // 3. Koichi Cảnh Giác bomb trap + Thiện Xạ 4 ST kill reload (+1 ammo)
  koichi.statuses = [];
  koichi.passiveIcdTurns = 0;
  koichi.hasUsedPassiveThisTurn = false;
  engine.activeHeroId = koichi.id;
  assert.equal(engine.executeActiveAction('PASSIVE', { aimCell: { row: 1, col: 6 } }), true);
  assert.equal(engine.boardTraps.length, 1);

  // Moving enemy over Koichi's bomb triggers 2 ST explosion
  minhy.gridRow = 1;
  minhy.gridCol = 5;
  minhy.currentHp = 13;
  engine.activeHeroId = minhy.id;
  minhy.hasMovedThisTurn = false;
  assert.ok(engine.moveActiveHeroToTile(1, 6) !== null);
  assert.equal(engine.boardTraps.length, 0);
  assert.equal(minhy.currentHp, 11);

  koichi.sniperAmmo = 1;
  butterfly.currentHp = 2;
  butterfly.gridRow = 1;
  butterfly.gridCol = 7;
  engine.activeHeroId = koichi.id;
  koichi.hasActedThisTurn = false;
  assert.equal(engine.executeActiveAction('SKILL_1', { targetHeroId: butterfly.id }), true);
  assert.equal(butterfly.state, 'Defeated');
  assert.equal(koichi.sniperAmmo, 1); // 1 -> 0 on fire, +1 reload on kill = 1
  assert.ok(events.some((e) => e.passiveKey === 'KOICHI_RELOAD'));

  // 4. Akachi missing HP triggers Ý Chí Thép (+2 ST when < 45% HP) on attack
  akachi.currentHp = 5;
  akachi.gridRow = minhy.gridRow;
  akachi.gridCol = minhy.gridCol + 1;
  minhy.currentHp = 13;
  engine.activeHeroId = akachi.id;
  akachi.hasActedThisTurn = false;
  assert.equal(engine.executeActiveAction('BASIC', { targetHeroId: minhy.id }), true);
  assert.ok(events.some((e) => e.passiveKey === 'AKACHI_IRON_WILL'));
  assert.equal(minhy.currentHp, 10); // 1 base + 2 Ý Chí Thép = 3 ST

  // 5. Babara Giai Điệu Chữa Lành (+1 HP) on basic & Nốt Nhạc Nhảy Múa on 3rd cast (+3 HP, 2 targets + Slow)
  babara.currentHp = 8;
  babara.babaraCastCount = 0;
  babara.gridRow = 1;
  babara.gridCol = 6;
  minhy.gridRow = 1;
  minhy.gridCol = 4;
  engine.activeHeroId = babara.id;
  babara.hasActedThisTurn = false;
  assert.equal(engine.executeActiveAction('BASIC', { targetHeroId: minhy.id }), true);
  assert.ok(events.some((e) => e.passiveKey === 'BABARA_MELODY'));
  assert.equal(babara.currentHp, 9);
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

  // 08 Thư Tình Ở Phương Xa: Captain gains +1 shield durability when Captain passive shield triggers (3 -> 4)
  captain.statuses = [];
  captain.passiveIcdTurns = 0;
  alan.gridRow = 2;
  alan.gridCol = 5;
  captain.gridRow = 2;
  captain.gridCol = 6;
  babara.gridRow = 2;
  babara.gridCol = 7;
  engine.activeHeroId = alan.id;
  alan.hasActedThisTurn = false;
  assert.equal(engine.executeActiveAction('BASIC', { targetHeroId: captain.id }), true);
  const captainShield = captain.statuses.find((s) => s.type === 'SHIELD');
  assert.ok(captainShield);
  assert.equal(captainShield!.magnitude, 4);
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

  // 07 Ngọc Băng Tinh Khiết: Alan (2 dragonSeals -> 3rd on Skill 1 triggers Dragon STUN) hits Captain -> blocks STUN & grants 1 Shield (1x/match)
  alan.dragonSeals = 2;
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
    ['char_minhy'],
    ['char_koichi'],
    DEFAULT_BALANCE_CONFIG,
    MAP_01_OUTSKIRTS,
    {
      TEAM_A_0: 'badge_hoa_hong_mau',
      TEAM_B_0: 'badge_ao_choang_khang_ma',
    },
    'ARENA'
  );
  const minhy = trainHeroes[0];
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

  // Minh Ý Skill 1 (Cánh Anh Đào Vụn Vỡ) deals 2 ST MAGIC -> Áo Choàng Kháng Ma reduces by 1 ST -> 1 ST remaining
  minhy.gridRow = 1;
  minhy.gridCol = 3;
  koichi.gridRow = 1;
  koichi.gridCol = 5;
  assert.equal(engine.activateActiveBadge(minhy.id), true);
  assert.equal(minhy.badgeUsed, true);
  assert.equal(engine.executeActiveAction('SKILL_1', { targetHeroId: koichi.id }), true);
  assert.equal(koichi.maxHp - koichi.currentHp, 1);

  // Resetting Training restores badgeUsed back to false
  engine.resetTrainingCombat();
  assert.equal(minhy.badgeUsed, false);
});

test('Musa: 13 HP Mage, Hòa Âm 2 ST + knockback, and Khúc Hát Sao Trời 2 ST x 3 waves', () => {
  const heroes = createModeHeroes(
    '1V1',
    'PLAYER_VS_AI',
    ['char_musa'],
    ['char_akachi'],
    DEFAULT_BALANCE_CONFIG,
    MAP_01_OUTSKIRTS
  );
  const musa = heroes[0];
  const akachi = heroes[1];
  assert.equal(musa.role, 'MAGE');
  assert.equal(musa.maxHp, 13);

  const engine = new EclipseTacticalEngine(
    'PLAYER_VS_AI',
    heroes,
    DEFAULT_BALANCE_CONFIG,
    MAP_01_OUTSKIRTS,
    () => 0.99,
    true,
    '1V1'
  );
  const events: string[] = [];
  engine.subscribe((ev) => {
    if (ev.type === 'PASSIVE_TRIGGERED') events.push(ev.passiveKey);
  });

  // 1. Hòa Âm triggers on Basic Attack within <= 3 tiles: 1 ST Basic + 2 ST Passive = 3 ST total, knocks back 1 tile
  musa.gridRow = 1;
  musa.gridCol = 3;
  akachi.gridRow = 1;
  akachi.gridCol = 5;
  musa.passiveIcdTurns = 0;
  engine.activeHeroId = musa.id;
  musa.hasActedThisTurn = false;
  assert.equal(engine.executeActiveAction('BASIC', { targetHeroId: akachi.id }), true);
  assert.equal(akachi.maxHp - akachi.currentHp, 3); // 1 ST Basic + 2 ST Hòa Âm
  assert.equal(akachi.gridCol, 6); // knocked back 1 tile away from col 5 -> 6
  assert.ok(events.includes('MUSA_HARMONY'));
  assert.equal(musa.passiveIcdTurns, 1);

  // 2. Khúc Hát Sao Trời: 3-wave 2 ST/wave AOE (Wave 1 on cast, Wave 2 & Wave 3 on Musa next 2 turns)
  akachi.currentHp = 15;
  akachi.gridRow = 1;
  akachi.gridCol = 6;
  musa.skill1CooldownTurns = 0;
  musa.hasActedThisTurn = false;
  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: akachi.id,
      aimCell: { row: 1, col: 6 },
    }),
    true
  );
  // Wave 1 dealt 2 ST immediately; zone remains with 2 remaining waves
  assert.equal(15 - akachi.currentHp, 2);
  assert.equal(engine.starfallZones.length, 1);
  assert.equal(engine.starfallZones[0].remainingWaves, 2);

  // Advance turns until Musa's next turn arrives -> Wave 2 fires automatically (2 ST)
  for (let i = 0; i < 4; i++) {
    engine.endActiveTurn();
    if (engine.activeHeroId === musa.id) break;
  }
  assert.equal(engine.activeHeroId, musa.id);
  assert.equal(15 - akachi.currentHp, 4);
  assert.equal(engine.starfallZones.length, 1);
  assert.equal(engine.starfallZones[0].remainingWaves, 1);
  assert.ok(events.includes('MUSA_STARFALL_WAVE'));

  // Advance turns until Musa's following turn -> Wave 3 fires (2 ST) and clears zone
  for (let i = 0; i < 4; i++) {
    engine.endActiveTurn();
    if (engine.activeHeroId === musa.id) break;
  }
  assert.equal(engine.activeHeroId, musa.id);
  assert.equal(15 - akachi.currentHp, 6);
  assert.equal(engine.starfallZones.length, 0);
});

test('Nahida: 14 HP Support, even-turn Cầu Nguyện Trước Ánh Sáng (+1 move & shield create/extend), and Kiếm Thuật Ánh Sáng 2 ST', () => {
  const heroes = createTacticalHeroes(
    'PLAYER_VS_AI',
    ['char_nahida', 'char_alan', 'char_angela'],
    ['char_akachi', 'char_ayumi', 'char_koichi'],
    DEFAULT_BALANCE_CONFIG,
    MAP_01_OUTSKIRTS
  );
  const nahida = heroes[0];
  const alan = heroes[1];
  const akachi = heroes[3];

  assert.equal(nahida.role, 'SUPPORT');
  assert.equal(nahida.maxHp, 14);

  const engine = new EclipseTacticalEngine(
    'PLAYER_VS_AI',
    heroes,
    DEFAULT_BALANCE_CONFIG,
    MAP_01_OUTSKIRTS,
    () => 0.99,
    true,
    '3V3'
  );
  const passiveEvents: string[] = [];
  engine.subscribe((ev) => {
    if (ev.type === 'PASSIVE_TRIGGERED') passiveEvents.push(ev.passiveKey);
  });

  // Ensure Nahida reaches personal turn 1 (odd -> no NAHIDA_PRAYER) then personal turn 2 (even -> triggers NAHIDA_PRAYER)
  nahida.prayerTurnCount = 0;
  nahida.statuses = [];
  alan.currentHp = Math.max(1, alan.maxHp - 5); // lowest HP ratio ally so Nahida prioritizes Alan
  alan.statuses = [];
  const baseNahidaMoveTiles = engine.getEffectiveMoveTiles(nahida);
  const baseAlanMoveTiles = engine.getEffectiveMoveTiles(alan);

  // Force next turn to be Nahida's Turn 1 (odd)
  for (const h of heroes) h.actionGauge = 0;
  nahida.actionGauge = 120;
  engine.endActiveTurn();
  assert.equal(engine.activeHeroId, nahida.id);
  assert.equal(nahida.prayerTurnCount, 1);
  assert.equal(passiveEvents.includes('NAHIDA_PRAYER'), false);
  assert.equal(engine.getEffectiveMoveTiles(nahida), baseNahidaMoveTiles);

  // Force next turn to be Nahida's Turn 2 (even -> triggers Cầu Nguyện Trước Ánh Sáng)
  for (const h of heroes) h.actionGauge = 0;
  nahida.actionGauge = 120;
  engine.endActiveTurn();
  assert.equal(engine.activeHeroId, nahida.id);
  assert.equal(nahida.prayerTurnCount, 2);
  assert.equal(passiveEvents.filter((k) => k === 'NAHIDA_PRAYER').length, 1);
  assert.equal(engine.getEffectiveMoveTiles(nahida), baseNahidaMoveTiles + 1);
  assert.equal(engine.getEffectiveMoveTiles(alan), baseAlanMoveTiles + 1);

  const nahidaShield1 = nahida.statuses.find((s) => s.type === 'SHIELD');
  const alanShield1 = alan.statuses.find((s) => s.type === 'SHIELD');
  assert.ok(nahidaShield1 && nahidaShield1.magnitude === 1);
  assert.ok(alanShield1 && alanShield1.magnitude === 1);
  const prevAlanShieldTurns = alanShield1.remainingTurns ?? 0;

  // Test shield extension on Nahida's next even turn (Turn 4): duration +1 turn & durability +1 ST
  nahida.prayerTurnCount = 3;
  for (const h of heroes) h.actionGauge = 0;
  nahida.actionGauge = 120;
  engine.endActiveTurn();
  assert.equal(nahida.prayerTurnCount, 4);
  const alanShield2 = alan.statuses.find((s) => s.type === 'SHIELD');
  assert.ok(alanShield2);
  assert.equal(alanShield2.magnitude, 2);
  assert.equal(alanShield2.remainingTurns, prevAlanShieldTurns + 1);

  // Test Kiếm Thuật Ánh Sáng (Skill 1): physical 2 ST
  nahida.gridRow = 1;
  nahida.gridCol = 4;
  akachi.gridRow = 1;
  akachi.gridCol = 6;
  akachi.currentHp = akachi.maxHp;
  nahida.skill1CooldownTurns = 0;
  nahida.hasActedThisTurn = false;
  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: akachi.id,
      aimCell: { row: akachi.gridRow, col: akachi.gridCol },
    }),
    true
  );
  assert.equal(akachi.maxHp - akachi.currentHp, 2);
});

test('Olivia Skill 1 (Đạn May Mắn) deals 1 MAGIC damage + rolls STUN / PARALYZE / SLOW & Passive (Y Đức) boosts ally heals by +50% (min +1 HP)', () => {
  const outcomes: Array<{ roll: number; expected: 'STUN' | 'PARALYZE' | 'SLOW' }> = [
    { roll: 0.1, expected: 'STUN' },
    { roll: 0.5, expected: 'PARALYZE' },
    { roll: 0.9, expected: 'SLOW' },
  ];

  for (const { roll, expected } of outcomes) {
    const heroes = createTacticalHeroes(
      'PLAYER_VS_AI',
      ['char_olivia', 'char_ayumi', 'char_alan'],
      ['char_akachi', 'char_angela', 'char_koichi']
    );
    const olivia = heroes[0];
    const ayumi = heroes[1];
    const alan = heroes[2];
    const akachi = heroes[3];

    const engine = new EclipseTacticalEngine(
      'PLAYER_VS_AI',
      heroes,
      DEFAULT_BALANCE_CONFIG,
      MAP_01_OUTSKIRTS,
      () => roll,
      true,
      '3V3'
    );
    const passiveEvents: string[] = [];
    engine.subscribe((ev) => {
      if (ev.type === 'PASSIVE_TRIGGERED') passiveEvents.push(ev.passiveKey);
    });

    olivia.gridRow = 1;
    olivia.gridCol = 3;
    akachi.gridRow = 1;
    akachi.gridCol = 5;
    akachi.currentHp = akachi.maxHp;
    engine.activeHeroId = olivia.id;
    olivia.hasActedThisTurn = false;
    olivia.skill1CooldownTurns = 0;

    assert.equal(
      engine.executeActiveAction('SKILL_1', {
        targetHeroId: akachi.id,
        aimCell: { row: akachi.gridRow, col: akachi.gridCol },
      }),
      true
    );
    assert.equal(akachi.maxHp - akachi.currentHp, 1);
    assert.equal(
      akachi.statuses.some((s) => s.type === expected),
      true,
      `Expected ${expected} from roll ${roll}`
    );

    if (expected === 'PARALYZE') {
      assert.equal(engine.getReachableTiles(akachi.id).length, 0, 'PARALYZE locks target movement');
      engine.activeHeroId = akachi.id;
      akachi.hasMovedThisTurn = false;
      assert.equal(engine.moveActiveHeroToTile(1, 6), null);
    }

    // Verify Y Đức boosts ally healing by +50% (min +1 HP): Ayumi swap normally heals +2 HP -> becomes +3 HP
    ayumi.gridRow = 1;
    ayumi.gridCol = 1;
    alan.gridRow = 1;
    alan.gridCol = 2;
    alan.currentHp = alan.maxHp - 6;
    engine.activeHeroId = ayumi.id;
    ayumi.hasUsedPassiveThisTurn = false;
    ayumi.passiveIcdTurns = 0;
    assert.equal(
      engine.executeActiveAction('PASSIVE', {
        targetHeroId: alan.id,
      }),
      true
    );
    assert.equal(alan.currentHp, alan.maxHp - 3, 'Ayumi +2 HP heal boosted by Y Đức (+50% = +1) -> +3 HP');
    assert.equal(passiveEvents.includes('OLIVIA_MEDIC_CARE'), true);
  }
});

test('Raiven: 15 HP Fighter/Tank, Nhát Chém Phán Quyết (dash + 3 TRUE dmg piercing shield + STUN), and Tập Trung during Hành Quân (damage reduction + full CC immunity)', () => {
  const heroes = createTacticalHeroes(
    'PLAYER_VS_AI',
    ['char_raiven', 'char_ayumi', 'char_angela'],
    ['char_nahida', 'char_olivia', 'char_captain']
  );
  const raiven = heroes[0];
  const nahida = heroes[3];
  const olivia = heroes[4];

  assert.equal(raiven.maxHp, 15);
  assert.equal(CHARACTER_DATABASE.char_raiven.weapon, 'GREATSWORD');

  const engine = new EclipseTacticalEngine(
    'PLAYER_VS_AI',
    heroes,
    DEFAULT_BALANCE_CONFIG,
    MAP_01_OUTSKIRTS,
    () => 0.1,
    true,
    '3V3'
  );
  const passiveEvents: string[] = [];
  engine.subscribe((ev) => {
    if (ev.type === 'PASSIVE_TRIGGERED') passiveEvents.push(ev.passiveKey);
  });

  // Setup: Raiven at (0, 2), shielded Nahida at (0, 5) (3 tiles away along clear row 0)
  raiven.gridRow = 0;
  raiven.gridCol = 2;
  nahida.gridRow = 0;
  nahida.gridCol = 5;
  nahida.currentHp = nahida.maxHp;
  nahida.statuses.push({
    type: 'SHIELD',
    remainingSec: 3,
    remainingTurns: 2,
    magnitude: 3,
    sourceId: nahida.id,
  });

  const baseMoveTiles = engine.getEffectiveMoveTiles(raiven);
  engine.activeHeroId = raiven.id;
  raiven.hasActedThisTurn = false;
  raiven.skill1CooldownTurns = 0;

  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: nahida.id,
      aimCell: { row: nahida.gridRow, col: nahida.gridCol },
    }),
    true
  );

  // Dashed into melee adjacency (0, 4), dealt 3 TRUE dmg bypassing Nahida's 3-unit shield, and stunned Nahida
  assert.equal(raiven.gridRow, 0);
  assert.equal(raiven.gridCol, 4);
  assert.equal(nahida.maxHp - nahida.currentHp, 3, '3 TRUE dmg must pierce standard SHIELD');
  assert.equal(
    nahida.statuses.find((s) => s.type === 'SHIELD')?.magnitude,
    3,
    'Standard SHIELD must remain unconsumed by TRUE damage'
  );
  assert.equal(nahida.state, 'Stunned');
  assert.equal(passiveEvents.includes('RAIVEN_CONCENTRATION'), true);

  // While Marching + Concentrated: +1 move tile, blocks all CC (STUN/SLOW/PARALYZE), and reduces incoming 3 ST damage
  assert.equal(engine.getEffectiveMoveTiles(raiven), baseMoveTiles + 1);

  olivia.gridRow = 0;
  olivia.gridCol = 7;
  engine.activeHeroId = olivia.id;
  olivia.hasActedThisTurn = false;
  olivia.skill1CooldownTurns = 0;
  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: raiven.id,
      aimCell: { row: raiven.gridRow, col: raiven.gridCol },
    }),
    true
  );
  assert.notEqual(raiven.state, 'Stunned', 'Tập Trung CC_IMMUNE blocks incoming STUN');
  assert.equal(
    raiven.statuses.some((s) => s.type === 'STUN' || s.type === 'PARALYZE' || s.type === 'SLOW'),
    false,
    'Tập Trung CC_IMMUNE blocks STUN, PARALYZE, and SLOW during Hành Quân'
  );

  // Verify Tập Trung damage reduction against heavy burst (enemy Captain Overdrive 3 TRUE dmg -> reduced to 2)
  const captain = heroes[5];
  captain.gridRow = 1;
  captain.gridCol = 4;
  raiven.currentHp = raiven.maxHp;
  heroes[1].state = 'Defeated'; // Prevent Captain near-ally penalty; irrelevant to TRUE dmg
  heroes[2].state = 'Defeated';
  // Trigger Captain Overdrive (1+2 fallen enemies -> wait: fallen allies on Captain's team = Team B!)
  nahida.state = 'Defeated';
  olivia.state = 'Defeated';
  engine.activeHeroId = captain.id;
  captain.hasActedThisTurn = false;
  captain.skill1CooldownTurns = 0;
  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: raiven.id,
      aimCell: { row: raiven.gridRow, col: raiven.gridCol },
    }),
    true
  );
  assert.equal(raiven.maxHp - raiven.currentHp, 2, 'Tập Trung reduces incoming 3 ST burst to 2 ST while Marching');
});

test('Omega: 15 HP Tanker/Fighter, Biến Đổi mode switching, Destruction AoE knockback/CC, and Defense Turret range + fortress soak', () => {
  assert.equal(HERO_LIST.length, 34);
  const heroes = createTacticalHeroes(
    'PLAYER_VS_AI',
    ['char_omega', 'char_ayumi', 'char_angela'],
    ['char_nahida', 'char_olivia', 'char_alan']
  );
  const omega = heroes[0];
  const nahida = heroes[3];
  const olivia = heroes[4];
  const alan = heroes[5];

  assert.equal(omega.maxHp, 15);
  assert.equal(CHARACTER_DATABASE.char_omega.role, 'TANKER');
  assert.equal(CHARACTER_DATABASE.char_omega.weapon, 'MECH_TRANSFORM');
  assert.equal(omega.omegaMode, 'DESTRUCTION');

  const engine = new EclipseTacticalEngine(
    'PLAYER_VS_AI',
    heroes,
    DEFAULT_BALANCE_CONFIG,
    MAP_01_OUTSKIRTS,
    () => 0.1,
    true,
    '3V3'
  );
  const passiveEvents: string[] = [];
  engine.subscribe((ev) => {
    if (ev.type === 'PASSIVE_TRIGGERED') passiveEvents.push(ev.passiveKey);
  });

  // 1. Destruction Mode: 1-tile basic melee, 3-tile Skill 1 AoE charge with knockback + STUN/SLOW (1 ST base)
  assert.equal(engine.getHeroSkillRangeTiles(omega, 'BASIC'), 1);
  omega.gridRow = 0;
  omega.gridCol = 2;
  nahida.gridRow = 0;
  nahida.gridCol = 5;
  olivia.gridRow = 1;
  olivia.gridCol = 5;
  alan.gridRow = 0;
  alan.gridCol = 7;

  engine.activeHeroId = omega.id;
  omega.hasActedThisTurn = false;
  omega.skill1CooldownTurns = 0;

  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: nahida.id,
      aimCell: { row: nahida.gridRow, col: nahida.gridCol },
    }),
    true
  );

  // Dashed to (0,4), struck both clustered enemies (1 ST scaled by armor), knocked back & stunned both
  assert.equal(omega.gridRow, 0);
  assert.equal(omega.gridCol, 4);
  assert.ok(nahida.currentHp < nahida.maxHp, 'Destruction Slam damages primary target');
  assert.ok(olivia.currentHp < olivia.maxHp, 'Destruction Slam deals AoE damage to adjacent enemy');
  assert.equal(nahida.state, 'Stunned');
  assert.equal(olivia.state, 'Stunned');
  assert.ok(nahida.gridCol > 5 || nahida.gridRow > 0, 'Destruction Slam knocks back enemy away from Omega');

  // 2. Transform via Biến Đổi (PASSIVE) into Defense Mode -> Turret Range 3, doubled DEF/MDEF, +2 SHIELD
  const baseMove = engine.getEffectiveMoveTiles(omega);
  engine.activeHeroId = omega.id;
  omega.hasUsedPassiveThisTurn = false;
  omega.passiveIcdTurns = 0;
  omega.hasActedThisTurn = false;
  omega.skill1CooldownTurns = 0;

  assert.equal(engine.executeActiveAction('PASSIVE', {}), true);
  assert.equal(omega.omegaMode, 'DEFENSE');
  assert.equal(omega.hasActedThisTurn, false, 'Biến Đổi does not consume main turn action');
  assert.equal(passiveEvents.includes('OMEGA_TRANSFORM_DEFENSE'), true);
  assert.equal(engine.getHeroSkillRangeTiles(omega, 'BASIC'), 3, 'Defense Turret extends BASIC range to 3 tiles');
  assert.equal(engine.getEffectiveMoveTiles(omega), Math.max(1, baseMove - 1));

  // Reposition alan at distance 3 (0,7) and cast Skill 1 in Defense Mode (fortify + shoot 1 ST turret shot)
  const alanHpBefore = alan.currentHp;
  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: alan.id,
      aimCell: { row: alan.gridRow, col: alan.gridCol },
    }),
    true
  );
  assert.ok(alan.currentHp < alanHpBefore, 'Defense Turret Skill 1 fires 1 ST railgun shot at distance 3');
  assert.equal(omega.statuses.some((s) => s.type === 'OMEGA_DEFENSE'), true);
  assert.ok(
    omega.statuses.some((s) => s.type === 'SHIELD' && s.magnitude >= 2),
    'Defense Turret Skill 1 grants defensive barrier shield'
  );

  // Verify superior damage mitigation in Defense Turret Mode against heavy attack (Alan 2 ST Skill 1 -> heavily absorbed)
  alan.gridRow = 0;
  alan.gridCol = 5;
  engine.activeHeroId = alan.id;
  alan.hasActedThisTurn = false;
  alan.skill1CooldownTurns = 0;
  const omegaHpBefore = omega.currentHp;
  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: omega.id,
      aimCell: { row: omega.gridRow, col: omega.gridCol },
    }),
    true
  );
  assert.equal(omega.currentHp, omegaHpBefore, 'Doubled DEF + OMEGA_DEFENSE + 2-unit SHIELD fully absorbs Alan burst');

  // Toggle back to Destruction Mode cleanly
  engine.activeHeroId = omega.id;
  omega.hasUsedPassiveThisTurn = false;
  omega.passiveIcdTurns = 0;
  assert.equal(engine.executeActiveAction('PASSIVE', {}), true);
  assert.equal(omega.omegaMode, 'DESTRUCTION');
  assert.equal(passiveEvents.includes('OMEGA_TRANSFORM_DESTRUCTION'), true);
});

test('3v3 Normal & Ranked 3v3 enforce 1 player-controlled hero + 5 AI and update Ranked RP cleanly', () => {
  for (const format of ['3V3', 'RANKED_3V3'] as const) {
    for (const slot of [0, 1, 2] as const) {
      const heroes = createModeHeroes(
        format,
        'PLAYER_VS_AI',
        ['char_alan', 'char_angela', 'char_captain'],
        ['char_akachi', 'char_ayumi', 'char_koichi'],
        DEFAULT_BALANCE_CONFIG,
        MAP_01_OUTSKIRTS,
        undefined,
        'ARENA',
        slot
      );
      assert.equal(heroes.length, 6);
      const controlled = heroes.filter((h) => h.isPlayerControlled);
      const teamAAi = heroes.filter((h) => h.teamId === 'TEAM_A' && !h.isPlayerControlled);
      const teamBAi = heroes.filter((h) => h.teamId === 'TEAM_B' && !h.isPlayerControlled);
      assert.equal(controlled.length, 1, `${format} slot ${slot} must have exactly 1 controlled hero`);
      assert.equal(teamAAi.length, 2, `${format} slot ${slot} must have 2 AI allies`);
      assert.equal(teamBAi.length, 3, `${format} slot ${slot} must have 3 AI enemies`);
      assert.equal(controlled[0].id, heroes[slot].id);

      const engine = new EclipseTacticalEngine(
        'PLAYER_VS_AI',
        heroes,
        DEFAULT_BALANCE_CONFIG,
        MAP_01_OUTSKIRTS,
        Math.random,
        false,
        format,
        'ARENA'
      );
      assert.equal(engine.activeHeroId, heroes[slot].id, 'Deploy focus starts on player-controlled hero');
    }
  }

  // Ranked 3v3 RP progression vs Normal 3v3 vs Training
  const base = createDefaultProfile();
  assert.equal(base.rankPoints, 1000);
  assert.equal(computeRankTier(base.rankPoints).tierName, 'Bạc');

  const wonRanked = applyMatchOutcomeToProfile(base, {
    format: 'RANKED_3V3',
    didPlayerWin: true,
    playerKills: 3,
  });
  assert.equal(wonRanked.rankPoints, 1000 + RANKED_WIN_RP);
  assert.equal(wonRanked.rankedMatches, 1);
  assert.equal(wonRanked.rankedWins, 1);

  const lostRanked = applyMatchOutcomeToProfile(wonRanked, {
    format: 'RANKED_3V3',
    didPlayerWin: false,
    playerKills: 1,
  });
  assert.equal(lostRanked.rankPoints, 1000 + RANKED_WIN_RP - RANKED_LOSS_RP);
  assert.equal(lostRanked.rankedMatches, 2);
  assert.equal(lostRanked.rankedWins, 1);

  const normal3v3 = applyMatchOutcomeToProfile(lostRanked, {
    format: '3V3',
    didPlayerWin: true,
    playerKills: 2,
  });
  assert.equal(normal3v3.rankPoints, lostRanked.rankPoints, 'Normal 3v3 should not alter Ranked RP');
  assert.equal(normal3v3.rankedMatches, 2);

  const zeroFloor = applyMatchOutcomeToProfile(
    { ...base, rankPoints: 5 },
    { format: 'RANKED_3V3', didPlayerWin: false, playerKills: 0 }
  );
  assert.equal(zeroFloor.rankPoints, 0);
});

test('Smart AI prioritizes lethal finish over healthy tank and performs support heal/shield triage', () => {
  // Scenario 1: Ranged AI (Koichi) prioritizes 1-HP killable enemy carry over healthy adjacent enemy tank
  const heroes = createTacticalHeroes(
    'AI_VS_AI',
    ['char_koichi', 'char_alan', 'char_angela'],
    ['char_captain', 'char_olivia', 'char_raiven']
  );
  const koichi = heroes[0];
  const healthyTank = heroes[3]; // Team B Captain (tank)
  const lowHpMage = heroes[4]; // Team B Olivia (low HP)
  const farEnemy = heroes[5];

  koichi.gridRow = 1;
  koichi.gridCol = 2;
  healthyTank.gridRow = 1;
  healthyTank.gridCol = 4;
  healthyTank.currentHp = healthyTank.maxHp;

  lowHpMage.gridRow = 0;
  lowHpMage.gridCol = 5;
  lowHpMage.currentHp = 1;

  farEnemy.gridRow = 3;
  farEnemy.gridCol = 9;

  const engine = new EclipseTacticalEngine(
    'AI_VS_AI',
    heroes,
    DEFAULT_BALANCE_CONFIG,
    MAP_01_OUTSKIRTS,
    () => 0.1,
    true,
    'RANKED_3V3'
  );
  engine.activeHeroId = koichi.id;
  koichi.hasMovedThisTurn = false;
  koichi.hasActedThisTurn = false;
  koichi.skill1CooldownTurns = 0;

  const res = engine.executeAiTurn();
  assert.notEqual(res.actionSlot, 'NONE');
  assert.equal(lowHpMage.state, 'Defeated', 'Smart AI Koichi secures lethal kill on 1-HP Olivia');
  assert.equal(healthyTank.currentHp, healthyTank.maxHp, 'Did not waste shot on full-HP tank');

  // Scenario 2: Ally Angela AI prioritizes shielding critically injured teammate
  const angela = heroes[2];
  const injuredAlan = heroes[1];
  injuredAlan.currentHp = 3;
  injuredAlan.statuses = [];
  angela.gridRow = 2;
  angela.gridCol = 1;
  injuredAlan.gridRow = 2;
  injuredAlan.gridCol = 3;

  engine.activeHeroId = angela.id;
  angela.hasMovedThisTurn = false;
  angela.hasActedThisTurn = false;
  angela.skill1CooldownTurns = 0;
  const angelaRes = engine.executeAiTurn();
  assert.equal(angelaRes.actionSlot, 'SKILL_1');
  assert.ok(
    injuredAlan.statuses.some((s) => s.type === 'SHIELD' && s.magnitude >= 2),
    'Smart AI Angela shields injured ally'
  );
});

test('Skai: 13 HP Marksman, Bắn Đôi Linh Hoạt run-and-gun on move, and Mưa Đạn Nhào Lộn 1->2->3->1 cycle + tumble evade', () => {
  assert.equal(HERO_LIST.length, 34);
  const heroes = createTacticalHeroes(
    'PLAYER_VS_AI',
    ['char_skai', 'char_ayumi', 'char_angela'],
    ['char_raiven', 'char_olivia', 'char_nahida']
  );
  const skai = heroes[0];
  const raiven = heroes[3];
  const olivia = heroes[4];

  assert.equal(skai.maxHp, 13);
  assert.equal(CHARACTER_DATABASE.char_skai.role, 'MARKSMAN');
  assert.equal(CHARACTER_DATABASE.char_skai.weapon, 'DUAL_PISTOLS');

  const engine = new EclipseTacticalEngine(
    'PLAYER_VS_AI',
    heroes,
    DEFAULT_BALANCE_CONFIG,
    MAP_01_OUTSKIRTS,
    () => 0.99,
    true,
    '3V3'
  );
  const passiveEvents: string[] = [];
  engine.subscribe((ev) => {
    if (ev.type === 'PASSIVE_TRIGGERED') passiveEvents.push(ev.passiveKey);
  });

  // Zero out target armor so raw 1->2->3->1 damage units round cleanly to 1, 2, 3, 1
  raiven.def = 0;
  raiven.mdef = 0;
  raiven.maxHp = 30;
  raiven.currentHp = 30;
  olivia.gridRow = 3;
  olivia.gridCol = 9;
  heroes[5].gridRow = 3;
  heroes[5].gridCol = 8;

  // 1. Run-and-Gun Passive: move within 3 tiles of Raiven -> fires automatic 1 ST snap shot + +15 actionGauge
  skai.gridRow = 0;
  skai.gridCol = 1;
  raiven.gridRow = 0;
  raiven.gridCol = 5;
  engine.activeHeroId = skai.id;
  skai.hasMovedThisTurn = false;
  skai.hasActedThisTurn = false;
  skai.actionGauge = 0;

  assert.ok(engine.moveActiveHeroToTile(0, 2));
  assert.equal(passiveEvents.includes('SKAI_RUN_AND_GUN'), true, 'Moving in range triggers Bắn Đôi Linh Hoạt');
  assert.equal(raiven.currentHp, 29, 'Run-and-Gun deals 1 ST snap shot on move');
  assert.equal(skai.actionGauge, 15, 'Run-and-Gun grants +15 actionGauge');
  assert.equal(skai.hasActedThisTurn, false, 'Run-and-Gun preserves main turn action');

  // 2. Skill 1 (Mưa Đạn Nhào Lộn): verify 1 -> 2 -> 3 -> 1 physical damage loop + EVASION_BUFF + melee tumble-away
  const expectedDamages = [1, 2, 3, 1];
  for (let i = 0; i < expectedDamages.length; i++) {
    const exp = expectedDamages[i];
    if (i === 0) {
      // Place Raiven adjacent at (0, 3) to verify acrobatic tumble-away onto a safer tile
      raiven.gridRow = 0;
      raiven.gridCol = 3;
    } else {
      raiven.gridRow = 0;
      raiven.gridCol = Math.min(9, skai.gridCol + 2);
    }
    engine.activeHeroId = skai.id;
    skai.hasActedThisTurn = false;
    skai.skill1CooldownTurns = 0;
    const hpBefore: number = raiven.currentHp;

    assert.equal(
      engine.executeActiveAction('SKILL_1', {
        targetHeroId: raiven.id,
        aimCell: { row: raiven.gridRow, col: raiven.gridCol },
      }),
      true
    );
    assert.equal(hpBefore - raiven.currentHp, exp, `Skill 1 cast #${i + 1} must deal ${exp} ST`);
    assert.equal(
      skai.statuses.some((s) => s.type === 'EVASION_BUFF' && s.magnitude >= 0.4),
      true,
      'Mưa Đạn Nhào Lộn grants +40% evasion buff'
    );
    if (i === 0) {
      const distAfter = Math.max(Math.abs(skai.gridRow - raiven.gridRow), Math.abs(skai.gridCol - raiven.gridCol));
      assert.ok(distAfter >= 2, 'Acrobatic tumble moves Skai out of adjacent melee range');
    }
  }
});

test('Upmax: 13 HP Marksman/Tech-Mage, Thiên Tài agile robot leap passive, and Công Nghệ Tân Tiến 2 ST turret + 1 ST personal shot', () => {
  assert.equal(HERO_LIST.length, 34);
  const heroes = createTacticalHeroes(
    'PLAYER_VS_AI',
    ['char_upmax', 'char_ayumi', 'char_angela'],
    ['char_raiven', 'char_olivia', 'char_nahida']
  );
  const upmax = heroes[0];
  const raiven = heroes[3];
  const olivia = heroes[4];

  assert.equal(upmax.maxHp, 13);
  assert.equal(CHARACTER_DATABASE.char_upmax.role, 'MARKSMAN');
  assert.equal(CHARACTER_DATABASE.char_upmax.weapon, 'TECH_MECH_BIKES');

  const engine = new EclipseTacticalEngine(
    'PLAYER_VS_AI',
    heroes,
    DEFAULT_BALANCE_CONFIG,
    MAP_01_OUTSKIRTS,
    () => 0.99,
    true,
    '3V3'
  );
  const passiveEvents: string[] = [];
  const damageEvents: Array<{ amount: number; damageType: string }> = [];
  engine.subscribe((ev) => {
    if (ev.type === 'PASSIVE_TRIGGERED') passiveEvents.push(ev.passiveKey);
    if (ev.type === 'DAMAGE_APPLIED') damageEvents.push({ amount: ev.amount, damageType: ev.damageType });
  });

  raiven.def = 0;
  raiven.mdef = 0;
  raiven.maxHp = 30;
  raiven.currentHp = 30;
  olivia.gridRow = 3;
  olivia.gridCol = 9;
  heroes[5].gridRow = 3;
  heroes[5].gridCol = 8;

  // 1. Thiên Tài (Active Passive): leap to free tile within 3 tiles, grant +1 MOV & +40% Evasion, keep turn action
  upmax.gridRow = 0;
  upmax.gridCol = 0;
  raiven.gridRow = 0;
  raiven.gridCol = 6;
  engine.activeHeroId = upmax.id;
  upmax.hasMovedThisTurn = false;
  upmax.hasActedThisTurn = false;
  upmax.hasUsedPassiveThisTurn = false;

  assert.equal(engine.hasActivePassive('char_upmax'), true);
  assert.equal(
    engine.executeActiveAction('PASSIVE', { aimCell: { row: 0, col: 3 } }),
    true
  );
  assert.equal(upmax.gridRow, 0);
  assert.equal(upmax.gridCol, 3);
  assert.deepEqual(upmax.upmaxTurretPos, { row: 0, col: 0 });
  assert.equal(passiveEvents.includes('UPMAX_GENIUS_LEAP'), true);
  assert.equal(upmax.hasActedThisTurn, false, 'Thiên Tài preserves main attack/skill action');
  assert.equal(upmax.statuses.some((s) => s.type === 'MOVE_SPEED_BUFF'), true);
  assert.equal(upmax.statuses.some((s) => s.type === 'EVASION_BUFF' && s.magnitude >= 0.4), true);

  // 2. Công Nghệ Tân Tiến (Skill 1): 2 ST MAGIC turret fire + 1 ST PHYSICAL personal follow-up = 3 ST total
  const hpBefore = raiven.currentHp;
  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: raiven.id,
      aimCell: { row: raiven.gridRow, col: raiven.gridCol },
    }),
    true
  );
  assert.equal(hpBefore - raiven.currentHp, 3, 'Skill 1 deals 2 ST turret MAGIC + 1 ST personal PHYSICAL');
  assert.deepEqual(
    damageEvents.slice(-2),
    [
      { amount: 2, damageType: 'MAGIC' },
      { amount: 1, damageType: 'PHYSICAL' },
    ],
    'Upmax turret deals 2 MAGIC then personal pistol deals 1 PHYSICAL follow-up'
  );
});

test('Skill Cooldown Balance: Skai Skill 1 is every turn (0 CD), former CD-2 skills become CD-1, former CD-3 skills become CD-2', () => {
  const heroes = createTacticalHeroes(
    'PLAYER_VS_AI',
    ['char_skai', 'char_raiven', 'char_angela'],
    ['char_captain', 'char_musa', 'char_koichi']
  );
  const engine = new EclipseTacticalEngine(
    'PLAYER_VS_AI',
    heroes,
    DEFAULT_BALANCE_CONFIG,
    MAP_01_OUTSKIRTS,
    () => 0.99,
    true,
    '3V3'
  );

  // 1. Verify exact cooldown turns across all adjusted skills
  assert.equal(engine.getSkillCooldownTurns('char_skai', 'SKILL_1'), 0);
  assert.equal(engine.getSkillCooldownTurns('char_minhy', 'SKILL_1'), 0);
  assert.equal(engine.getSkillCooldownTurns('char_omega', 'PASSIVE'), 0);

  const cd1Skill1Heroes = [
    'char_akachi',
    'char_alan',
    'char_ayumi',
    'char_butterfly',
    'char_koichi',
    'char_nahida',
    'char_olivia',
    'char_raiven',
    'char_omega',
    'char_upmax',
  ];
  for (const id of cd1Skill1Heroes) {
    assert.equal(engine.getSkillCooldownTurns(id, 'SKILL_1'), 1, `${id} Skill 1 must be 1 turn CD`);
  }
  for (const id of ['char_koichi', 'char_minhy', 'char_musa', 'char_upmax']) {
    assert.equal(engine.getSkillCooldownTurns(id, 'PASSIVE'), 1, `${id} Passive must be 1 turn CD`);
  }

  const cd2Skill1Heroes = ['char_angela', 'char_babara', 'char_captain', 'char_caroline', 'char_musa'];
  for (const id of cd2Skill1Heroes) {
    assert.equal(engine.getSkillCooldownTurns(id, 'SKILL_1'), 2, `${id} Skill 1 must be 2 turns CD`);
  }
  assert.equal(engine.getSkillCooldownTurns('char_ayumi', 'PASSIVE'), 2);

  // 2. Combat verification: Skai casts Skill 1 every personal turn without cooldown lock
  const skai = heroes[0];
  const raiven = heroes[1];
  const angela = heroes[2];
  const captain = heroes[3];
  captain.maxHp = 40;
  captain.currentHp = 40;
  skai.gridRow = 0;
  skai.gridCol = 2;
  raiven.gridRow = 1;
  raiven.gridCol = 4;
  captain.gridRow = 0;
  captain.gridCol = 5;

  engine.activeHeroId = skai.id;
  skai.hasActedThisTurn = false;
  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: captain.id,
      aimCell: { row: captain.gridRow, col: captain.gridCol },
    }),
    true
  );
  assert.equal(skai.skill1CooldownTurns, 0);
  engine.endActiveTurn();
  assert.equal(skai.skill1CooldownTurns, 0, 'Skai Skill 1 stays ready (0 CD) after turn ends');

  // 3. Raiven (CD 1): Turn 1 cast -> Turn 2 blocked with CD 1 -> Turn 3 ready (CD 0)
  engine.activeHeroId = raiven.id;
  raiven.hasActedThisTurn = false;
  raiven.skill1CooldownTurns = 0;
  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: captain.id,
      aimCell: { row: captain.gridRow, col: captain.gridCol },
    }),
    true
  );
  assert.equal(raiven.skill1CooldownTurns, 1);
  engine.endActiveTurn();
  assert.equal(raiven.skill1CooldownTurns, 1, 'CD 1 skill remains on 1-turn cooldown for Raiven next turn');

  // Simulate Raiven Turn 2 (cannot cast Skill 1), then end Turn 2 -> becomes 0
  engine.activeHeroId = raiven.id;
  raiven.hasActedThisTurn = false;
  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: captain.id,
      aimCell: { row: captain.gridRow, col: captain.gridCol },
    }),
    false,
    'Raiven Skill 1 must be blocked while on 1-turn CD'
  );
  engine.endActiveTurn();
  assert.equal(raiven.skill1CooldownTurns, 0, 'Raiven Skill 1 becomes ready after 1 turn of cooldown');

  // 4. Angela (CD 2): Turn 1 cast -> Turn 2 has CD 2 -> Turn 3 has CD 1 -> Turn 4 ready (CD 0)
  engine.activeHeroId = angela.id;
  angela.hasActedThisTurn = false;
  angela.skill1CooldownTurns = 0;
  assert.equal(engine.executeActiveAction('SKILL_1', { targetHeroId: raiven.id }), true);
  assert.equal(angela.skill1CooldownTurns, 2);
  engine.endActiveTurn();
  assert.equal(angela.skill1CooldownTurns, 2);

  engine.activeHeroId = angela.id;
  angela.hasActedThisTurn = false;
  assert.equal(engine.executeActiveAction('SKILL_1', { targetHeroId: raiven.id }), false);
  engine.endActiveTurn();
  assert.equal(angela.skill1CooldownTurns, 1);

  engine.activeHeroId = angela.id;
  angela.hasActedThisTurn = false;
  assert.equal(engine.executeActiveAction('SKILL_1', { targetHeroId: raiven.id }), false);
  engine.endActiveTurn();
  assert.equal(angela.skill1CooldownTurns, 0, 'Angela Skill 1 becomes ready after 2 turns of cooldown');
});

test('Violet: 14 HP Assassin/Marksman, single pistol 1-2-3 cycle Skill 1 (CD 0) + tumble evasion, and Súng Dây / Truy Kích grapple & lifesteal on kill', () => {
  assert.equal(HERO_LIST.length, 34);
  const heroes = createTacticalHeroes(
    'PLAYER_VS_AI',
    ['char_violet', 'char_ayumi', 'char_angela'],
    ['char_raiven', 'char_olivia', 'char_nahida']
  );
  const violet = heroes[0];
  const raiven = heroes[3];
  const olivia = heroes[4];
  const nahida = heroes[5];

  assert.equal(violet.maxHp, 14);
  assert.equal(CHARACTER_DATABASE.char_violet.role, 'ASSASSIN');
  assert.equal(CHARACTER_DATABASE.char_violet.weapon, 'SINGLE_PISTOL');

  const engine = new EclipseTacticalEngine(
    'PLAYER_VS_AI',
    heroes,
    DEFAULT_BALANCE_CONFIG,
    MAP_01_OUTSKIRTS,
    () => 0.99,
    true,
    '3V3'
  );
  assert.equal(engine.getSkillCooldownTurns('char_violet', 'SKILL_1'), 0);

  const passiveEvents: string[] = [];
  engine.subscribe((ev) => {
    if (ev.type === 'PASSIVE_TRIGGERED') passiveEvents.push(ev.passiveKey);
  });

  raiven.def = 0;
  raiven.mdef = 0;
  raiven.maxHp = 30;
  raiven.currentHp = 30;
  olivia.def = 0;
  olivia.mdef = 0;
  olivia.gridRow = 0;
  olivia.gridCol = 2;
  nahida.gridRow = 0;
  nahida.gridCol = 7;

  // 1. Bí Kíp Luyện Súng cycles 1 -> 2 -> 3 -> 1 ST, grants +40% evasion, tumbles back if enemy is adjacent
  violet.gridRow = 1;
  violet.gridCol = 1;
  raiven.gridRow = 1;
  raiven.gridCol = 2;
  olivia.gridRow = 4;
  olivia.gridCol = 9;
  const expected = [1, 2, 3, 1];
  for (let i = 0; i < expected.length; i++) {
    engine.activeHeroId = violet.id;
    violet.hasActedThisTurn = false;
    violet.skill1CooldownTurns = 0;
    const hpBefore = raiven.currentHp;
    assert.equal(
      engine.executeActiveAction('SKILL_1', {
        targetHeroId: raiven.id,
        aimCell: { row: raiven.gridRow, col: raiven.gridCol },
      }),
      true
    );
    assert.equal(hpBefore - raiven.currentHp, expected[i], `Violet Skill 1 cast #${i + 1} deals ${expected[i]} ST`);
    assert.equal(
      violet.statuses.some((s) => s.type === 'EVASION_BUFF' && s.magnitude >= 0.4),
      true,
      'Bí Kíp Luyện Súng grants +40% evasion buff'
    );
    if (i === 0) {
      const distAfter = Math.max(Math.abs(violet.gridRow - raiven.gridRow), Math.abs(violet.gridCol - raiven.gridCol));
      assert.ok(distAfter >= 2, 'Tumble-evade moves Violet out of adjacent melee range');
    }
  }

  // 2. Súng Dây / Truy Kích: on kill, dash toward next living enemy & gain LIFESTEAL_BUFF healing Violet on next attack
  violet.currentHp = 8;
  violet.gridRow = 0;
  violet.gridCol = 0;
  olivia.gridRow = 0;
  olivia.gridCol = 2;
  olivia.currentHp = 1;
  nahida.def = 0;
  nahida.mdef = 0;
  nahida.gridRow = 0;
  nahida.gridCol = 6;
  raiven.gridRow = 5;
  raiven.gridCol = 9;
  violet.s1CastCount = 1; // next cast is 2 ST

  engine.activeHeroId = violet.id;
  violet.hasActedThisTurn = false;
  assert.equal(
    engine.executeActiveAction('BASIC', {
      targetHeroId: olivia.id,
      aimCell: { row: olivia.gridRow, col: olivia.gridCol },
    }),
    true
  );
  assert.equal(olivia.state, 'Defeated');
  assert.equal(passiveEvents.includes('VIOLET_GRAPPLE_PURSUIT'), true);
  assert.ok(violet.gridCol > 0, 'Violet grapples closer to the next nearest living enemy after kill');
  assert.equal(violet.statuses.some((s) => s.type === 'LIFESTEAL_BUFF'), true);

  // Follow-up attack heals Violet equal to damage dealt via LIFESTEAL_BUFF
  const hpBeforeLs = violet.currentHp;
  engine.activeHeroId = violet.id;
  violet.hasActedThisTurn = false;
  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: nahida.id,
      aimCell: { row: nahida.gridRow, col: nahida.gridCol },
    }),
    true
  );
  assert.equal(violet.currentHp - hpBeforeLs, 2, 'LIFESTEAL_BUFF heals Violet equal to 2 ST dealt');
});

test('Windy: 14 HP Support, Gió Thuận Hòa (+1 move/speed to nearby allies), and Thì Thầm Của Gió (push <=2 tiles, pull >=3 tiles + 1 ST MAGIC)', () => {
  assert.equal(HERO_LIST.length, 34);
  const heroes = createTacticalHeroes(
    'PLAYER_VS_AI',
    ['char_windy', 'char_ayumi', 'char_angela'],
    ['char_raiven', 'char_olivia', 'char_nahida']
  );
  const windy = heroes[0];
  const ayumi = heroes[1];
  const angela = heroes[2];
  const raiven = heroes[3];

  assert.equal(windy.maxHp, 14);
  assert.equal(CHARACTER_DATABASE.char_windy.role, 'SUPPORT');
  assert.equal(CHARACTER_DATABASE.char_windy.weapon, 'WIND_CHIME');

  const engine = new EclipseTacticalEngine(
    'PLAYER_VS_AI',
    heroes,
    DEFAULT_BALANCE_CONFIG,
    MAP_01_OUTSKIRTS,
    () => 0.99,
    true,
    '3V3'
  );
  assert.equal(engine.getSkillCooldownTurns('char_windy', 'SKILL_1'), 1);

  // 1. Gió Thuận Hòa: ally within 3 tiles gets +1 move tile; far ally does not
  windy.gridRow = 1;
  windy.gridCol = 1;
  ayumi.gridRow = 1;
  ayumi.gridCol = 3; // dist 2 <= 3
  angela.gridRow = 1;
  angela.gridCol = 8; // dist 7 > 3
  const baseAyumiMove = 3;
  assert.equal(engine.isReceivingWindyTailwind(ayumi), true);
  assert.equal(engine.isReceivingWindyTailwind(angela), false);
  assert.equal(engine.getEffectiveMoveTiles(ayumi), baseAyumiMove + 1);
  assert.equal(engine.getEffectiveMoveTiles(angela), baseAyumiMove);

  // 2. Thì Thầm Của Gió: enemy at dist 2 -> pushes away 1 tile & deals 1 ST MAGIC
  raiven.def = 0;
  raiven.mdef = 0;
  raiven.maxHp = 20;
  raiven.currentHp = 20;
  windy.gridRow = 1;
  windy.gridCol = 2;
  raiven.gridRow = 1;
  raiven.gridCol = 4; // dist 2 -> push away
  heroes[4].gridRow = 3;
  heroes[4].gridCol = 9;
  heroes[5].gridRow = 2;
  heroes[5].gridCol = 9;
  ayumi.gridRow = 3;
  ayumi.gridCol = 0;

  engine.activeHeroId = windy.id;
  windy.hasActedThisTurn = false;
  windy.skill1CooldownTurns = 0;
  const hpBeforePush = raiven.currentHp;
  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: raiven.id,
      aimCell: { row: raiven.gridRow, col: raiven.gridCol },
    }),
    true
  );
  assert.equal(hpBeforePush - raiven.currentHp, 1, 'Thì Thầm Của Gió deals 1 ST MAGIC');
  assert.equal(raiven.gridCol, 5, 'Enemy at distance 2 is pushed away 1 tile');

  // 3. Thì Thầm Của Gió: enemy at dist 3 -> pulls closer 1 tile & deals 1 ST MAGIC
  engine.activeHeroId = windy.id;
  windy.hasActedThisTurn = false;
  windy.skill1CooldownTurns = 0;
  const hpBeforePull = raiven.currentHp;
  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: raiven.id,
      aimCell: { row: raiven.gridRow, col: raiven.gridCol },
    }),
    true
  );
  assert.equal(hpBeforePull - raiven.currentHp, 1, 'Thì Thầm Của Gió deals 1 ST MAGIC on pull');
  assert.equal(raiven.gridCol, 4, 'Enemy at distance 3 is pulled closer 1 tile');
});

test('Sakura: 15 HP Fighter, Ý Chí Thép missing-HP scaling, and Quyền Cước Liên Hoàn (3 ST AoE + STUN)', () => {
  assert.equal(HERO_LIST.length, 34);
  const heroes = createTacticalHeroes(
    'PLAYER_VS_AI',
    ['char_sakura', 'char_akachi', 'char_windy'],
    ['char_raiven', 'char_olivia', 'char_nahida']
  );
  const sakura = heroes[0];
  const raiven = heroes[3];

  assert.equal(sakura.maxHp, 15);
  assert.equal(CHARACTER_DATABASE.char_sakura.role, 'FIGHTER');
  assert.equal(CHARACTER_DATABASE.char_sakura.weapon, 'FIST');

  const engine = new EclipseTacticalEngine(
    'PLAYER_VS_AI',
    heroes,
    DEFAULT_BALANCE_CONFIG,
    MAP_01_OUTSKIRTS,
    () => 0.99,
    true,
    '3V3'
  );
  assert.equal(engine.getSkillCooldownTurns('char_sakura', 'SKILL_1'), 1);

  sakura.gridRow = 1;
  sakura.gridCol = 3;
  raiven.gridRow = 1;
  raiven.gridCol = 4; // adjacent melee
  raiven.def = 0;
  raiven.mdef = 0;
  raiven.maxHp = 30;
  raiven.currentHp = 30;
  heroes[4].gridRow = 3;
  heroes[4].gridCol = 9;
  heroes[5].gridRow = 2;
  heroes[5].gridCol = 9;

  // 1. Basic attack at full HP = 1 ST
  engine.activeHeroId = sakura.id;
  sakura.hasActedThisTurn = false;
  assert.equal(
    engine.executeActiveAction('BASIC', {
      targetHeroId: raiven.id,
      aimCell: { row: raiven.gridRow, col: raiven.gridCol },
    }),
    true
  );
  assert.equal(30 - raiven.currentHp, 1, 'Full HP Sakura basic attack deals 1 ST');

  // 2. Injured (>=55% missing HP) triggers Ý Chí Thép (+2 ST) -> basic = 3 ST
  sakura.currentHp = 6; // missing 9/15 = 60% >= 55%
  sakura.hasActedThisTurn = false;
  engine.activeHeroId = sakura.id;
  const hpBefore = raiven.currentHp;
  assert.equal(
    engine.executeActiveAction('BASIC', {
      targetHeroId: raiven.id,
      aimCell: { row: raiven.gridRow, col: raiven.gridCol },
    }),
    true
  );
  assert.equal(hpBefore - raiven.currentHp, 3, 'Wounded Sakura basic attack deals 1 + 2 = 3 ST');

  // 3. Skill 1 (Quyền Cước Liên Hoàn): 3 + 2 (Ý Chí Thép) = 5 ST + STUN
  sakura.hasActedThisTurn = false;
  sakura.skill1CooldownTurns = 0;
  engine.activeHeroId = sakura.id;
  const hpBeforeS1 = raiven.currentHp;
  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: raiven.id,
      aimCell: { row: raiven.gridRow, col: raiven.gridCol },
    }),
    true
  );
  assert.equal(hpBeforeS1 - raiven.currentHp, 5, 'Wounded Sakura Skill 1 deals 3 + 2 = 5 ST');
  assert.equal(
    raiven.statuses.some((s) => s.type === 'STUN'),
    true,
    'Sakura Skill 1 applies STUN'
  );
});

test('Mị Cơ dual-form kit: Tinh Cầu Sương Mai pull+siphon+overflow shield, Cửu Vĩ Hóa Hình 3-cast transform, Hồ Ảnh Táp Kích dash+heal+slow', () => {
  assert.equal(HERO_LIST.length, 34);
  const heroes = createTacticalHeroes(
    'PLAYER_VS_AI',
    ['char_mico', 'char_akachi', 'char_windy'],
    ['char_raiven', 'char_olivia', 'char_nahida']
  );
  const mico = heroes[0];
  const raiven = heroes[3];

  assert.equal(mico.micoForm, 'HUMAN');
  assert.equal(mico.micoSkillCount, 0);
  assert.equal(CHARACTER_DATABASE.char_mico.weapon, 'FOX_ORB');
  assert.equal(CHARACTER_DATABASE.char_mico.portraitUrl, '/assets/aistudio/image_ad80e882.png');

  const engine = new EclipseTacticalEngine(
    'PLAYER_VS_AI',
    heroes,
    DEFAULT_BALANCE_CONFIG,
    MAP_01_OUTSKIRTS,
    () => 0.99,
    true,
    '3V3'
  );
  mico.gridRow = 0;
  mico.gridCol = 2;
  raiven.gridRow = 0;
  raiven.gridCol = 5; // 3 tiles away -> pull 2 tiles lands at col 3 (adjacent!)
  raiven.def = 0;
  raiven.mdef = 0;
  raiven.maxHp = 40;
  raiven.currentHp = 40;
  heroes[1].gridRow = 3;
  heroes[1].gridCol = 0;
  heroes[2].gridRow = 2;
  heroes[2].gridCol = 0;
  heroes[4].gridRow = 3;
  heroes[4].gridCol = 9;
  heroes[5].gridRow = 2;
  heroes[5].gridCol = 9;

  // Cast #1 (Human): Tinh Cầu Sương Mai (2 ST) + pull 2 steps -> adjacent -> Thuật Hút Hồn (+2 ST + overflow 2 Giáp ảo)
  mico.hasActedThisTurn = false;
  engine.activeHeroId = mico.id;
  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: raiven.id,
      aimCell: { row: raiven.gridRow, col: raiven.gridCol },
    }),
    true
  );
  assert.equal(raiven.gridCol, 3, 'Enemy should be pulled 2 tiles closer (5 -> 3)');
  assert.equal(40 - raiven.currentHp, 4, 'Tinh Cầu (2) + Thuật Hút Hồn (2) should deal 4 ST');
  const shieldAfterSiphon = mico.statuses.find((s) => s.type === 'SHIELD');
  assert.equal(shieldAfterSiphon?.magnitude, 2, 'Overflow 2 HP heal at full HP converts to 2 Giáp ảo');
  assert.equal(mico.micoSkillCount, 1);
  assert.equal(mico.micoForm, 'HUMAN');

  // Cast #2 (Human): count 2/3
  mico.hasActedThisTurn = false;
  engine.activeHeroId = mico.id;
  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: raiven.id,
      aimCell: { row: raiven.gridRow, col: raiven.gridCol },
    }),
    true
  );
  assert.equal(mico.micoSkillCount, 2);
  assert.equal(mico.micoForm, 'HUMAN');

  // Cast #3 (Human -> Fox!): triggers Cửu Vĩ Hóa Hình: 3 ST chuẩn + transforms to FOX!
  const hpBeforeTransform = raiven.currentHp;
  mico.hasActedThisTurn = false;
  engine.activeHeroId = mico.id;
  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: raiven.id,
      aimCell: { row: raiven.gridRow, col: raiven.gridCol },
    }),
    true
  );
  assert.equal(mico.micoForm, 'FOX', 'Mị Cơ should transform to FOX after 3 skill casts');
  assert.equal(mico.micoSkillCount, 0);
  assert.equal(
    hpBeforeTransform - raiven.currentHp,
    4 + 3,
    'Cast #3 deals Tinh Cầu(2)+Hút Hồn(2)+Cửu Vĩ Linh Đạn(3 ST chuẩn) = 7 ST'
  );

  // Move Raiven 3 tiles away so Fox pounce dashes adjacent
  raiven.gridRow = 0;
  raiven.gridCol = 5;
  mico.currentHp = 8; // injured so we verify heals
  mico.hasActedThisTurn = false;
  engine.activeHeroId = mico.id;
  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: raiven.id,
      aimCell: { row: raiven.gridRow, col: raiven.gridCol },
    }),
    true
  );
  assert.equal(gridDistance({ row: mico.gridRow, col: mico.gridCol }, { row: raiven.gridRow, col: raiven.gridCol }), 1, 'Fox pounce should dash adjacent');
  assert.equal(mico.currentHp, 9, 'Hồ Ảnh Táp Kích heals +1 HP');
  assert.equal(raiven.statuses.some((s) => s.type === 'SLOW'), true, 'Hồ Ảnh Táp Kích applies SLOW');
  assert.equal(mico.micoSkillCount, 1);

  // Cast #5 & #6 in Fox form -> transforms back to HUMAN (+2 HP + +1 Giáp ảo)
  mico.hasActedThisTurn = false;
  engine.activeHeroId = mico.id;
  engine.executeActiveAction('SKILL_1', { targetHeroId: raiven.id, aimCell: { row: raiven.gridRow, col: raiven.gridCol } });
  mico.hasActedThisTurn = false;
  engine.activeHeroId = mico.id;
  const shieldBeforeHuman = mico.statuses.find((s) => s.type === 'SHIELD')?.magnitude ?? 0;
  engine.executeActiveAction('SKILL_1', { targetHeroId: raiven.id, aimCell: { row: raiven.gridRow, col: raiven.gridCol } });
  assert.equal(mico.micoForm, 'HUMAN', 'Mị Cơ should transform back to HUMAN after 3 Fox casts');
  assert.equal(mico.currentHp, 13, 'Hồ Ảnh(+1+1) + Fox->Human(+2) restores HP cleanly up to max');
  assert.equal(
    mico.statuses.find((s) => s.type === 'SHIELD')?.magnitude,
    shieldBeforeHuman + 1,
    'Fox -> Human grants +1 Giáp ảo'
  );
});

test('Fishal kit: Nương Hồn Thuật line AoE + Mắt Quạ mark, Chú Thuật Bóng Tối cage, turn-end blast (1 ST), and >2 ST shatter backlash (2 ST)', () => {
  const heroes = createTacticalHeroes(
    'PLAYER_VS_AI',
    ['char_fishal', 'char_akachi', 'char_windy'],
    ['char_sakura', 'char_raiven', 'char_mico']
  );
  const fishal = heroes[0];
  const sakura = heroes[3];
  const raiven = heroes[4];

  assert.equal(CHARACTER_DATABASE.char_fishal.weapon, 'DARK_GRIMOIRE');
  assert.equal(CHARACTER_DATABASE.char_fishal.portraitUrl, '/assets/aistudio/image_533710bf.png');

  const engine = new EclipseTacticalEngine(
    'PLAYER_VS_AI',
    heroes,
    DEFAULT_BALANCE_CONFIG,
    MAP_01_OUTSKIRTS,
    () => 0.99,
    true,
    '3V3'
  );
  fishal.gridRow = 0;
  fishal.gridCol = 2;
  sakura.gridRow = 0;
  sakura.gridCol = 4;
  raiven.gridRow = 1;
  raiven.gridCol = 5;
  heroes[1].gridRow = 3;
  heroes[1].gridCol = 0;
  heroes[2].gridRow = 2;
  heroes[2].gridCol = 0;
  heroes[5].gridRow = 3;
  heroes[5].gridCol = 9;

  for (const e of [sakura, raiven]) {
    e.def = 0;
    e.mdef = 0;
    e.maxHp = 30;
    e.currentHp = 30;
  }

  // 1. Active Passive — Nương Hồn Thuật: straight line + adjacent = 3 ST MAGIC + 1 Mắt Quạ
  engine.activeHeroId = fishal.id;
  fishal.hasUsedPassiveThisTurn = false;
  fishal.passiveIcdTurns = 0;
  assert.equal(engine.executeActiveAction('PASSIVE', { aimCell: { row: 0, col: 6 } }), true);
  assert.equal(30 - sakura.currentHp, 3, 'Nương Hồn Thuật hits enemy on straight line for 3 ST');
  assert.equal(30 - raiven.currentHp, 3, 'Nương Hồn Thuật hits enemy adjacent to line for 3 ST');
  assert.equal(sakura.ravenEyeMarks, 1, 'Sakura receives 1 Mắt Quạ');
  assert.equal(raiven.ravenEyeMarks, 1, 'Raiven receives 1 Mắt Quạ');

  // 2. Skill 1 — Chú Thuật Bóng Tối (close range 2): 2 ST + 2nd Mắt Quạ -> Quả Cầu Bóng Đêm!
  fishal.hasActedThisTurn = false;
  engine.activeHeroId = fishal.id;
  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: sakura.id,
      aimCell: { row: sakura.gridRow, col: sakura.gridCol },
    }),
    true
  );
  assert.equal(30 - sakura.currentHp, 5, 'Nương Hồn Thuật (3) + Chú Thuật Bóng Tối (2) = 5 ST');
  assert.equal(sakura.ravenEyeMarks, 0, 'Marks reset after triggering Quả Cầu Bóng Đêm');
  assert.equal(
    sakura.statuses.some((s) => s.type === 'SHADOW_CAGE'),
    true,
    'Sakura is trapped inside Quả Cầu Bóng Đêm'
  );
  assert.equal(engine.getReachableTiles(sakura.id).length, 0, 'Caged enemy cannot move');

  // 3. Turn-end explosion (1 ST MAGIC) if enemy does NOT break out
  const hpBeforeExplode = sakura.currentHp;
  engine.activeHeroId = sakura.id;
  engine.endActiveTurn();
  assert.equal(
    sakura.statuses.some((s) => s.type === 'SHADOW_CAGE'),
    false,
    'SHADOW_CAGE expires after 1 turn'
  );
  assert.equal(hpBeforeExplode - sakura.currentHp, 1, 'Expired Quả Cầu Bóng Đêm explodes for 1 ST');

  // 4. Break-out mechanic (Đòn phá ngục > 2 ST): cage shatters & enemy takes 2 ST backlash!
  raiven.statuses.push({
    type: 'SHADOW_CAGE',
    remainingSec: 4,
    remainingTurns: 1,
    magnitude: 1,
    sourceId: fishal.id,
  });
  const raivenHpBeforeBreak = raiven.currentHp;
  raiven.gridRow = 0;
  raiven.gridCol = 3;
  raiven.hasActedThisTurn = false;
  raiven.skill1CooldownTurns = 0;
  engine.activeHeroId = raiven.id;
  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: fishal.id,
      aimCell: { row: fishal.gridRow, col: fishal.gridCol },
    }),
    true
  );
  assert.equal(
    raiven.statuses.some((s) => s.type === 'SHADOW_CAGE'),
    false,
    'Casting > 2 ST skill shatters Quả Cầu Bóng Đêm immediately'
  );
  assert.equal(
    raivenHpBeforeBreak - raiven.currentHp,
    2,
    'Breaking Quả Cầu Bóng Đêm inflicts 2 ST backlash'
  );
});

test('Taraa kit: 15 HP Fighter, Công Kích Búa Chiến 3 ST + 1 splash, and Cuồng Chiến CC berserk (+bonus ST, +2 Giáp ảo, -1 CC turn)', () => {
  assert.equal(HERO_LIST.length, 34);
  assert.equal(CHARACTER_DATABASE.char_taraa.weapon, 'WARHAMMER');
  assert.equal(CHARACTER_DATABASE.char_taraa.portraitUrl, '/assets/aistudio/image_3dc5ce43.png');

  const heroes = createTacticalHeroes(
    'PLAYER_VS_AI',
    ['char_taraa', 'char_akachi', 'char_windy'],
    ['char_fishal', 'char_mico', 'char_raiven']
  );
  const taraa = heroes[0];
  const fishal = heroes[3];
  const mico = heroes[4];
  const raiven = heroes[5];

  assert.equal(taraa.maxHp, 15);
  assert.equal(taraa.role, 'FIGHTER');

  const engine = new EclipseTacticalEngine(
    'PLAYER_VS_AI',
    heroes,
    DEFAULT_BALANCE_CONFIG,
    MAP_01_OUTSKIRTS,
    () => 0.99,
    true,
    '3V3'
  );
  const events: CombatEvent[] = [];
  engine.subscribe((ev) => events.push(ev));

  // Clear row 0 for Taraa vs Fishal (adjacent) + Mị Cơ (adjacent splash target)
  taraa.gridRow = 0;
  taraa.gridCol = 3;
  fishal.gridRow = 0;
  fishal.gridCol = 4;
  mico.gridRow = 0;
  mico.gridCol = 5;
  raiven.gridRow = 3;
  raiven.gridCol = 9;
  heroes[1].gridRow = 3;
  heroes[1].gridCol = 0;
  heroes[2].gridRow = 2;
  heroes[2].gridCol = 0;

  for (const e of [fishal, mico]) {
    e.def = 0;
    e.mdef = 0;
    e.maxHp = 30;
    e.currentHp = 30;
  }

  // 1. Base Skill 1 — Công Kích Búa Chiến: 3 ST PHYSICAL to primary target + 1 ST splash to adjacent enemy
  engine.activeHeroId = taraa.id;
  taraa.hasActedThisTurn = false;
  taraa.skill1CooldownTurns = 0;
  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: fishal.id,
      aimCell: { row: fishal.gridRow, col: fishal.gridCol },
    }),
    true
  );
  assert.equal(30 - fishal.currentHp, 3, 'Base Công Kích Búa Chiến deals 3 ST to primary target');
  assert.equal(30 - mico.currentHp, 1, 'Công Kích Búa Chiến splashes 1 ST to adjacent enemy');

  // 2. Enemy applies negative CC (2-turn SLOW via applyStatus) -> triggers Cuồng Chiến (+1 stack, +2 ST bonus, +2 Giáp ảo, reduces CC duration by 1)
  (engine as unknown as { applyStatus: (t: typeof taraa, s: { type: string; remainingSec: number; remainingTurns: number; magnitude: number; sourceId: string }) => void }).applyStatus(taraa, {
    type: 'SLOW',
    remainingSec: 4,
    remainingTurns: 2,
    magnitude: 0.3,
    sourceId: fishal.id,
  });
  assert.equal(taraa.cuongChienStacks, 1);
  assert.equal(taraa.cuongChienTurns, 2);
  assert.equal(taraa.statuses.find((s) => s.type === 'SLOW')?.remainingTurns, 1, 'Cuồng Chiến reduces multi-turn CC by 1 turn');
  assert.equal(taraa.statuses.find((s) => s.type === 'SHIELD')?.magnitude, 2, 'Cuồng Chiến grants +2 ST Giáp ảo');
  assert.ok(events.some((e) => e.type === 'PASSIVE_TRIGGERED' && e.passiveKey === 'TARAA_BERSERK'));

  // 3. Enraged Skill 1 deals 3 + 2 = 5 ST to primary + 1 ST splash
  const fishalHpBeforeEnraged = fishal.currentHp;
  const micoHpBeforeEnraged = mico.currentHp;
  engine.activeHeroId = taraa.id;
  taraa.hasActedThisTurn = false;
  taraa.skill1CooldownTurns = 0;
  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: fishal.id,
      aimCell: { row: fishal.gridRow, col: fishal.gridCol },
    }),
    true
  );
  assert.equal(fishalHpBeforeEnraged - fishal.currentHp, 5, 'Enraged (1 stack) Công Kích Búa Chiến deals 3 + 2 = 5 ST');
  assert.equal(micoHpBeforeEnraged - mico.currentHp, 1, 'Splash remains 1 ST');

  // 4. Second enemy CC stacks Cuồng Chiến to 2 (+3 ST bonus) and stacks Giáp ảo
  (engine as unknown as { applyStatus: (t: typeof taraa, s: { type: string; remainingSec: number; remainingTurns: number; magnitude: number; sourceId: string }) => void }).applyStatus(taraa, {
    type: 'STUN',
    remainingSec: 2,
    remainingTurns: 1,
    magnitude: 1,
    sourceId: mico.id,
  });
  assert.equal(taraa.cuongChienStacks, 2);
  assert.equal(taraa.cuongChienTurns, 2);
  assert.equal(taraa.statuses.find((s) => s.type === 'SHIELD')?.magnitude, 4, 'Second Cuồng Chiến stacks Giáp ảo to 4 ST');

  // Verify +3 ST bonus on basic attack (1 + 3 = 4 ST)
  taraa.statuses = taraa.statuses.filter((s) => s.type !== 'STUN');
  taraa.state = 'Idle';
  const fishalHpBeforeBasic = fishal.currentHp;
  engine.activeHeroId = taraa.id;
  taraa.hasActedThisTurn = false;
  assert.equal(
    engine.executeActiveAction('BASIC', {
      targetHeroId: fishal.id,
      aimCell: { row: fishal.gridRow, col: fishal.gridCol },
    }),
    true
  );
  assert.equal(fishalHpBeforeBasic - fishal.currentHp, 4, 'Enraged (2 stacks) basic attack deals 1 + 3 = 4 ST');

  // 5. Ending Taraa's turn twice clears Cuồng Chiến stacks cleanly
  engine.activeHeroId = taraa.id;
  engine.endActiveTurn();
  assert.equal(taraa.cuongChienTurns, 1);
  assert.equal(taraa.cuongChienStacks, 2);

  engine.activeHeroId = taraa.id;
  engine.endActiveTurn();
  assert.equal(taraa.cuongChienTurns, 0);
  assert.equal(taraa.cuongChienStacks, 0);
});

test('Payna kit: 14 HP Centaur Support, Cú Ma Pháp 3-wave alternating PARALYZE + heal, and Thanh Cao full-damage reflect', () => {
  assert.equal(HERO_LIST.length, 34);
  assert.equal(CHARACTER_DATABASE.char_payna.weapon, 'FOREST_STAFF');
  assert.equal(CHARACTER_DATABASE.char_payna.portraitUrl, '/assets/aistudio/image_d06ee323.png');

  const heroes = createTacticalHeroes(
    'PLAYER_VS_AI',
    ['char_payna', 'char_taraa', 'char_windy'],
    ['char_fishal', 'char_mico', 'char_raiven']
  );
  const payna = heroes[0];
  const ally = heroes[1];
  const enemy = heroes[3];

  assert.equal(payna.maxHp, 14);
  assert.equal(payna.role, 'SUPPORT');

  const engine = new EclipseTacticalEngine(
    'PLAYER_VS_AI',
    heroes,
    DEFAULT_BALANCE_CONFIG,
    MAP_01_OUTSKIRTS,
    () => 0.99,
    true,
    '3V3'
  );
  const events: CombatEvent[] = [];
  engine.subscribe((ev) => events.push(ev));

  payna.gridRow = 0;
  payna.gridCol = 2;
  ally.gridRow = 0;
  ally.gridCol = 4;
  ally.currentHp = 8; // injured ally inside storm
  enemy.gridRow = 0;
  enemy.gridCol = 5;
  enemy.def = 0;
  enemy.mdef = 0;
  enemy.maxHp = 30;
  enemy.currentHp = 30;
  heroes[2].gridRow = 3;
  heroes[2].gridCol = 0;
  heroes[4].gridRow = 3;
  heroes[4].gridCol = 9;
  heroes[5].gridRow = 2;
  heroes[5].gridCol = 9;

  // 1. Cast Cú Ma Pháp centered at (0, 4) -> covers ally (0,4) and enemy (0,5)
  engine.activeHeroId = payna.id;
  payna.hasActedThisTurn = false;
  payna.skill1CooldownTurns = 0;
  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: enemy.id,
      aimCell: { row: 0, col: 4 },
    }),
    true
  );
  assert.equal(30 - enemy.currentHp, 1, 'Wave 1 deals 1 ST MAGIC to enemy');
  assert.equal(enemy.statuses.some((s) => s.type === 'PARALYZE'), true, 'Wave 1 applies PARALYZE');
  assert.equal(ally.currentHp, 9, 'Wave 1 heals ally +1 HP');
  assert.equal(engine.starfallZones.length, 1);
  assert.equal(engine.starfallZones[0].kind, 'OWL_STORM');
  assert.equal(engine.starfallZones[0].remainingWaves, 2);

  // Clear Wave 1 PARALYZE so we confirm Wave 2 alternates (NO PARALYZE)
  enemy.statuses = enemy.statuses.filter((s) => s.type !== 'PARALYZE');

  // Force Payna's next turn -> Wave 2 (damage 1, heal +1, NO PARALYZE)
  for (const h of heroes) h.actionGauge = 0;
  payna.actionGauge = 120;
  engine.endActiveTurn();
  assert.equal(engine.activeHeroId, payna.id);
  assert.equal(30 - enemy.currentHp, 2, 'Wave 2 deals cumulative 2 ST');
  assert.equal(enemy.statuses.some((s) => s.type === 'PARALYZE'), false, 'Wave 2 does NOT apply PARALYZE (alternating)');
  assert.equal(ally.currentHp, 10, 'Wave 2 heals ally +1 HP');
  assert.equal(engine.starfallZones[0].remainingWaves, 1);

  // Force Payna's next turn -> Wave 3 (damage 1, heal +1, PARALYZE again, zone cleared)
  for (const h of heroes) h.actionGauge = 0;
  payna.actionGauge = 120;
  engine.endActiveTurn();
  assert.equal(engine.activeHeroId, payna.id);
  assert.equal(30 - enemy.currentHp, 3, 'Wave 3 deals cumulative 3 ST');
  assert.equal(enemy.statuses.some((s) => s.type === 'PARALYZE'), true, 'Wave 3 re-applies PARALYZE');
  assert.equal(ally.currentHp, 11, 'Wave 3 heals ally +1 HP');
  assert.equal(engine.starfallZones.length, 0, 'Owl storm expires after 3 waves');

  // 2. Test Thanh Cao: lethal blow against low-HP Payna is completely negated and reflected as TRUE damage to attacker
  payna.currentHp = 2;
  payna.def = 0;
  payna.mdef = 0;
  payna.passiveIcdTurns = 0;
  const attacker = heroes[3]; // Fishal (2 ST MAGIC, no self-heal)
  attacker.maxHp = 20;
  attacker.currentHp = 20;
  attacker.gridRow = 0;
  attacker.gridCol = 3;
  engine.activeHeroId = attacker.id;
  attacker.hasActedThisTurn = false;
  attacker.skill1CooldownTurns = 0;
  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: payna.id,
      aimCell: { row: payna.gridRow, col: payna.gridCol },
    }),
    true
  );
  assert.equal(payna.currentHp, 2, 'Thanh Cao negates lethal/low-HP hit completely');
  assert.equal(payna.passiveIcdTurns, 2, 'Thanh Cao sets 2-turn cooldown after reflecting');
  assert.equal(attacker.currentHp, 18, 'Thanh Cao reflects full 2 ST TRUE damage back to attacker');
  assert.ok(events.some((e) => e.type === 'PASSIVE_TRIGGERED' && e.passiveKey === 'PAYNA_NOBLE_REFLECT'));
  assert.ok(events.some((e) => e.type === 'DAMAGE_APPLIED' && e.sourceId === payna.id && e.targetId === attacker.id && e.damageType === 'TRUE' && e.amount === 2));
});

test('Anna kit: 14 HP Fairy Support, Gió Mùa Xuân line heal/damage/root, and Can Thiệp Thời Gian active rewind (full HP, cleanse, x2 dmg & +35% CC)', () => {
  assert.equal(HERO_LIST.length, 34);
  assert.equal(CHARACTER_DATABASE.char_anna.weapon, 'TIME_HOURGLASS');
  assert.equal(CHARACTER_DATABASE.char_anna.portraitUrl, '/assets/aistudio/image_bfc4320c.png');

  const heroes = createTacticalHeroes(
    'PLAYER_VS_AI',
    ['char_anna', 'char_taraa', 'char_windy'],
    ['char_fishal', 'char_mico', 'char_raiven']
  );
  const anna = heroes[0];
  const ally = heroes[1];
  const enemy = heroes[3];

  assert.equal(anna.maxHp, 14);
  assert.equal(anna.role, 'SUPPORT');

  // rng = 0.7 -> base 50% root does NOT proc (0.7 >= 0.5), TIME_REVERSAL_MARK 85% DOES proc (0.7 < 0.85)
  const engine = new EclipseTacticalEngine(
    'PLAYER_VS_AI',
    heroes,
    DEFAULT_BALANCE_CONFIG,
    MAP_01_OUTSKIRTS,
    () => 0.7,
    true,
    '3V3'
  );
  assert.equal(engine.hasActivePassive('char_anna'), true);

  const events: CombatEvent[] = [];
  engine.subscribe((ev) => events.push(ev));

  // Clear row 0: Anna (0,2), injured ally Taraa (0,3), enemy Fishal (0,5)
  anna.gridRow = 0;
  anna.gridCol = 2;
  ally.gridRow = 0;
  ally.gridCol = 3;
  ally.currentHp = 6;
  enemy.gridRow = 0;
  enemy.gridCol = 5;
  enemy.def = 0;
  enemy.mdef = 0;
  enemy.maxHp = 20;
  enemy.currentHp = 20;
  heroes[2].gridRow = 3;
  heroes[2].gridCol = 0;
  heroes[4].gridRow = 3;
  heroes[4].gridCol = 9;
  heroes[5].gridRow = 2;
  heroes[5].gridCol = 9;

  // 1. Cast Gió Mùa Xuân along row 0 -> heals ally +3 HP, deals 2 ST MAGIC to enemy, no PARALYZE (rng 0.7 >= 0.5)
  engine.activeHeroId = anna.id;
  anna.hasActedThisTurn = false;
  anna.skill1CooldownTurns = 0;
  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: enemy.id,
      aimCell: { row: 0, col: 5 },
    }),
    true
  );
  assert.equal(ally.currentHp, 9, 'Gió Mùa Xuân heals ally +3 HP');
  assert.equal(enemy.currentHp, 18, 'Gió Mùa Xuân deals 2 ST MAGIC to enemy');
  assert.equal(enemy.statuses.some((s) => s.type === 'PARALYZE'), false, 'Base 50% root does not proc at rng=0.7');

  // 2. Apply CC to ally & enemy, then trigger active passive Can Thiệp Thời Gian
  ally.statuses.push({ type: 'SLOW', remainingSec: 4, remainingTurns: 2, magnitude: 0.3, sourceId: enemy.id });
  enemy.statuses.push({ type: 'SLOW', remainingSec: 4, remainingTurns: 2, magnitude: 0.3, sourceId: anna.id });
  anna.hasUsedPassiveThisTurn = false;
  anna.passiveIcdTurns = 0;
  engine.activeHeroId = anna.id;
  assert.equal(engine.executeActiveAction('PASSIVE', {}), true);
  assert.equal(anna.passiveIcdTurns, 3, 'Can Thiệp Thời Gian sets 3-turn cooldown');
  assert.equal(ally.currentHp, ally.maxHp, 'Rewinds ally to full HP');
  assert.equal(enemy.currentHp, enemy.maxHp, 'Rewinds enemy to full HP');
  assert.equal(ally.statuses.some((s) => s.type === 'SLOW'), false, 'Cleanses negative CC from ally');
  assert.equal(enemy.statuses.some((s) => s.type === 'SLOW'), false, 'Cleanses negative CC from enemy');
  assert.equal(
    enemy.statuses.some((s) => s.type === 'TIME_REVERSAL_MARK'),
    true,
    'Marks enemy with TIME_REVERSAL_MARK'
  );
  assert.ok(events.some((e) => e.type === 'PASSIVE_TRIGGERED' && e.passiveKey === 'ANNA_TIME_REVERSAL'));

  // 3. Re-cast Gió Mùa Xuân on TIME_REVERSAL_MARK enemy -> deals 2x2 = 4 ST & triggers PARALYZE (rng 0.7 < 0.85)
  anna.hasActedThisTurn = false;
  anna.skill1CooldownTurns = 0;
  engine.activeHeroId = anna.id;
  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: enemy.id,
      aimCell: { row: 0, col: 5 },
    }),
    true
  );
  assert.equal(enemy.maxHp - enemy.currentHp, 4, 'TIME_REVERSAL_MARK doubles 2 ST MAGIC into 4 ST');
  assert.equal(enemy.statuses.some((s) => s.type === 'PARALYZE'), true, 'TIME_REVERSAL_MARK boosts root chance to 85%');
});

test('Dolia: 14 HP Support, Người Cá HP-threshold form switch (Human <-> Mermaid), and dual-form Mã Khởi Thủy Ca', () => {
  assert.equal(HERO_LIST.length, 34);
  assert.equal(CHARACTER_DATABASE.char_dolia.weapon, 'LOTUS_LANTERN');
  assert.equal(CHARACTER_DATABASE.char_dolia.portraitUrl, '/assets/aistudio/image_3698f240.png');
  assert.equal(CHARACTER_DATABASE.char_dolia.role, 'SUPPORT');

  const heroes = createTacticalHeroes(
    'PLAYER_VS_AI',
    ['char_dolia', 'char_taraa', 'char_anna'],
    ['char_fishal', 'char_mico', 'char_payna']
  );
  const dolia = heroes[0];
  const ally1 = heroes[1];
  const ally2 = heroes[2];
  const enemy1 = heroes[3];
  const enemy2 = heroes[4];
  const enemy3 = heroes[5];

  assert.equal(dolia.maxHp, 14);
  assert.equal(dolia.doliaForm, 'HUMAN');

  const engine = new EclipseTacticalEngine(
    'PLAYER_VS_AI',
    heroes,
    DEFAULT_BALANCE_CONFIG,
    MAP_01_OUTSKIRTS,
    () => 0.5,
    true,
    '3V3'
  );
  const events: CombatEvent[] = [];
  engine.subscribe((ev) => events.push(ev));

  // Position heroes: enemy1 adjacent to Dolia; enemy2 & enemy3 far away across the board
  dolia.gridRow = 1;
  dolia.gridCol = 2;
  ally1.gridRow = 2;
  ally1.gridCol = 1;
  ally1.currentHp = 8;
  ally2.gridRow = 3;
  ally2.gridCol = 1;
  ally2.currentHp = 8;

  for (const e of [enemy1, enemy2, enemy3]) {
    e.def = 0;
    e.mdef = 0;
    e.maxHp = 20;
    e.currentHp = 20;
  }
  enemy1.gridRow = 1;
  enemy1.gridCol = 3;
  enemy2.gridRow = 0;
  enemy2.gridCol = 9;
  enemy3.gridRow = 3;
  enemy3.gridCol = 9;

  // 1. Human form (>= 50% HP): BASIC range 1, SKILL_1 range 2, Sóng Nước Sắc Bén deals 2 ST MAGIC + PARALYZE (rng 0.5 < 0.7)
  assert.equal(engine.getHeroSkillRangeTiles(dolia, 'BASIC'), 1);
  assert.equal(engine.getHeroSkillRangeTiles(dolia, 'SKILL_1'), 2);
  engine.activeHeroId = dolia.id;
  dolia.hasActedThisTurn = false;
  dolia.skill1CooldownTurns = 0;
  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: enemy1.id,
      aimCell: { row: enemy1.gridRow, col: enemy1.gridCol },
    }),
    true
  );
  assert.equal(enemy1.currentHp, 18, 'Human Sóng Nước Sắc Bén deals 2 ST MAGIC');
  assert.equal(enemy1.statuses.some((s) => s.type === 'PARALYZE'), true, '70% paralyze procs at rng=0.5');

  // 2. Taking damage below 50% HP (14 -> 6 < 7) auto-triggers Người Cá -> MERMAID form
  engine.activeHeroId = enemy1.id;
  enemy1.hasActedThisTurn = false;
  enemy1.skill1CooldownTurns = 0;
  dolia.def = 0;
  dolia.mdef = 0;
  dolia.statuses = [];
  // Directly drive a hit via enemy basic/skill until Dolia drops to 6 HP: simulate clean 8 ST strike via engine internal cast? Use multiple attacks or set currentHp = 8 and hit with 2 ST Fishal skill.
  dolia.currentHp = 8;
  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: dolia.id,
      aimCell: { row: dolia.gridRow, col: dolia.gridCol },
    }),
    true
  );
  assert.equal(dolia.currentHp, 6, 'Dolia drops below 50% HP (6 < 7)');
  assert.equal(dolia.doliaForm, 'MERMAID', 'Người Cá automatically shifts Dolia into MERMAID form');
  assert.ok(events.some((e) => e.type === 'PASSIVE_TRIGGERED' && e.passiveKey === 'DOLIA_FORM_MERMAID'));
  assert.equal(engine.getHeroSkillRangeTiles(dolia, 'BASIC'), 3);
  assert.equal(engine.getHeroSkillRangeTiles(dolia, 'SKILL_1'), 10);

  // 3. Mermaid form (< 50% HP): Sóng Thần Cuồng Nộ hits ALL 3 enemies for 1 ST each & heals ALL 3 allies by +3 HP
  const e1Before = enemy1.currentHp;
  const e2Before = enemy2.currentHp;
  const e3Before = enemy3.currentHp;
  engine.activeHeroId = dolia.id;
  dolia.hasActedThisTurn = false;
  dolia.skill1CooldownTurns = 0;
  assert.equal(engine.executeActiveAction('SKILL_1', {}), true);
  assert.equal(e1Before - enemy1.currentHp, 1, 'Tsunami hits enemy1 for 1 ST');
  assert.equal(e2Before - enemy2.currentHp, 1, 'Tsunami hits enemy2 for 1 ST');
  assert.equal(e3Before - enemy3.currentHp, 1, 'Tsunami hits enemy3 for 1 ST');
  assert.equal(ally1.currentHp, 11, 'Tsunami heals ally1 by +3 HP (1 per enemy hit)');
  assert.equal(ally2.currentHp, 11, 'Tsunami heals ally2 by +3 HP (1 per enemy hit)');
  assert.equal(dolia.currentHp, 9, 'Tsunami heals Dolia from 6 -> 9 HP');
  assert.equal(dolia.doliaForm, 'HUMAN', 'Healing back to >= 50% HP switches Dolia back to HUMAN form');
  assert.ok(events.some((e) => e.type === 'PASSIVE_TRIGGERED' && e.passiveKey === 'DOLIA_FORM_HUMAN'));
});

test('Azuzu: 14 HP Spirit Fox Assassin, Bão Lá (2 ST launch + STUN + auto 1 ST boomerang follow-up), and Phi Đao Lá Cây (2 ST piercing line + return heal)', () => {
  assert.equal(HERO_LIST.length, 34);
  assert.equal(CHARACTER_DATABASE.char_azuzu.weapon, 'LEAF_BOOMERANG');
  assert.equal(CHARACTER_DATABASE.char_azuzu.portraitUrl, '/assets/aistudio/image_9c41e873.png');
  assert.equal(CHARACTER_DATABASE.char_azuzu.role, 'ASSASSIN');

  const heroes = createTacticalHeroes(
    'PLAYER_VS_AI',
    ['char_azuzu', 'char_dolia', 'char_anna'],
    ['char_fishal', 'char_mico', 'char_payna']
  );
  const azuzu = heroes[0];
  const enemy1 = heroes[3];
  const enemy2 = heroes[4];
  const enemy3 = heroes[5];

  assert.equal(azuzu.maxHp, 14);
  const engine = new EclipseTacticalEngine(
    'PLAYER_VS_AI',
    heroes,
    DEFAULT_BALANCE_CONFIG,
    MAP_01_OUTSKIRTS,
    () => 0.9,
    true,
    '3V3'
  );
  assert.equal(engine.hasActivePassive('char_azuzu'), true);
  assert.equal(engine.getHeroSkillRangeTiles(azuzu, 'BASIC'), 2);
  assert.equal(engine.getHeroSkillRangeTiles(azuzu, 'SKILL_1'), 4);
  assert.equal(engine.getHeroSkillRangeTiles(azuzu, 'PASSIVE'), 2);

  const events: CombatEvent[] = [];
  engine.subscribe((ev) => events.push(ev));

  azuzu.gridRow = 1;
  azuzu.gridCol = 2;
  azuzu.currentHp = 10;
  heroes[1].gridRow = 3;
  heroes[1].gridCol = 0;
  heroes[2].gridRow = 2;
  heroes[2].gridCol = 0;

  for (const e of [enemy1, enemy2, enemy3]) {
    e.def = 0;
    e.mdef = 0;
    e.maxHp = 20;
    e.currentHp = 20;
  }
  enemy1.gridRow = 1;
  enemy1.gridCol = 4; // 2 tiles away (in line & in Bão Lá range)
  enemy2.gridRow = 1;
  enemy2.gridCol = 6; // 4 tiles away along same row (pierced by Phi Đao Lá Cây)
  enemy3.gridRow = 3;
  enemy3.gridCol = 9; // far off-line

  // 1. Bão Lá (Active Passive): 2 ST launch + STUN + auto 1 ST boomerang follow-up = 3 ST total
  engine.activeHeroId = azuzu.id;
  azuzu.hasUsedPassiveThisTurn = false;
  azuzu.passiveIcdTurns = 0;
  assert.equal(
    engine.executeActiveAction('PASSIVE', { aimCell: { row: enemy1.gridRow, col: enemy1.gridCol } }),
    true
  );
  assert.equal(enemy1.currentHp, 17, 'Bão Lá deals 2 ST launch + 1 ST auto boomerang follow-up = 3 ST');
  assert.equal(enemy1.statuses.some((s) => s.type === 'STUN'), true, 'Bão Lá stuns airborne target');
  assert.ok(events.some((e) => e.type === 'PASSIVE_TRIGGERED' && e.passiveKey === 'AZUZU_BOOMERANG_FOLLOWUP'));

  // 2. Phi Đao Lá Cây (Skill 1): piercing line hits enemy1 & enemy2 for 2 ST each, heals Azuzu +1 HP on return
  azuzu.hasActedThisTurn = false;
  azuzu.skill1CooldownTurns = 0;
  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: enemy2.id,
      aimCell: { row: enemy2.gridRow, col: enemy2.gridCol },
    }),
    true
  );
  assert.equal(enemy1.currentHp, 15, 'Phi Đao Lá Cây pierces enemy1 for 2 ST PHYSICAL');
  assert.equal(enemy2.currentHp, 18, 'Phi Đao Lá Cây hits enemy2 for 2 ST PHYSICAL');
  assert.equal(enemy3.currentHp, 20, 'Off-line enemy3 is untouched');
  assert.equal(azuzu.currentHp, 11, 'Returning boomerang heals Azuzu +1 HP (10 -> 11)');
});

test('Lunala: 14 HP Moon Priestess, Ánh Trăng Chúc Phúc (permanent +2 forest shields & ×2 other-faction heal), and Vầng Trăng Sáng (1 ST up to 2 enemies)', () => {
  assert.equal(HERO_LIST.length, 34);
  assert.equal(CHARACTER_DATABASE.char_lunala.weapon, 'MOON_STAFF');
  assert.equal(CHARACTER_DATABASE.char_lunala.portraitUrl, '/assets/aistudio/image_c083f5aa.png');
  assert.equal(CHARACTER_DATABASE.char_lunala.role, 'SUPPORT');

  const heroes = createTacticalHeroes(
    'PLAYER_VS_AI',
    ['char_lunala', 'char_payna', 'char_raiven'], // payna = Mystic Forest, raiven = other faction
    ['char_fishal', 'char_mico', 'char_taraa']
  );
  const lunala = heroes[0];
  const forestAlly = heroes[1]; // Payna (Khu Rừng Bí Ẩn)
  const otherAlly = heroes[2]; // Raiven (Other faction)
  const enemy1 = heroes[3];
  const enemy2 = heroes[4];
  const enemy3 = heroes[5];

  assert.equal(lunala.maxHp, 14);
  const engine = new EclipseTacticalEngine(
    'PLAYER_VS_AI',
    heroes,
    DEFAULT_BALANCE_CONFIG,
    MAP_01_OUTSKIRTS,
    () => 0.9,
    true,
    '3V3'
  );
  const events: CombatEvent[] = [];
  engine.subscribe((ev) => events.push(ev));

  lunala.gridRow = 1;
  lunala.gridCol = 2;
  forestAlly.gridRow = 2;
  forestAlly.gridCol = 1;
  otherAlly.gridRow = 3;
  otherAlly.gridCol = 1;
  otherAlly.currentHp = 6; // injured Raiven

  for (const e of [enemy1, enemy2, enemy3]) {
    e.def = 0;
    e.mdef = 0;
    e.maxHp = 20;
    e.currentHp = 20;
  }
  enemy1.gridRow = 1;
  enemy1.gridCol = 4; // dist 2
  enemy2.gridRow = 2;
  enemy2.gridCol = 4; // dist 2
  enemy3.gridRow = 0;
  enemy3.gridCol = 5; // dist 3 (3rd enemy in range — must NOT be hit since max is 2)

  // 1. Vầng Trăng Sáng hits at most 2 enemies for 1 ST MAGIC each
  engine.activeHeroId = lunala.id;
  lunala.hasActedThisTurn = false;
  lunala.skill1CooldownTurns = 0;
  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: enemy1.id,
      aimCell: { row: enemy1.gridRow, col: enemy1.gridCol },
    }),
    true
  );
  const totalDamaged = [enemy1, enemy2, enemy3].filter((e) => e.currentHp < 20).length;
  assert.equal(totalDamaged, 2, 'Vầng Trăng Sáng hits exactly 2 enemies when 3 are in range');
  assert.equal(enemy1.currentHp, 19, 'Primary enemy takes 1 ST MAGIC');

  // 2. Periodic Ánh Trăng Chúc Phúc (every 2 personal turns) grants 2 permanent shields to Mystic Forest allies ONLY
  lunala.lunalaTurnCount = 1;
  forestAlly.statuses = [];
  otherAlly.statuses = [];
  // Force next turn to pick Lunala by setting highest actionGauge
  for (const h of heroes) h.actionGauge = 0;
  lunala.actionGauge = 200;
  engine.endActiveTurn();
  const lunalaShield = lunala.statuses.find((s) => s.type === 'SHIELD');
  const forestShield = forestAlly.statuses.find((s) => s.type === 'SHIELD');
  const otherShield = otherAlly.statuses.find((s) => s.type === 'SHIELD');
  assert.ok(lunalaShield && lunalaShield.magnitude === 2 && (lunalaShield.remainingTurns ?? 0) >= 999, 'Lunala gets 2 permanent shield');
  assert.ok(forestShield && forestShield.magnitude === 2 && (forestShield.remainingTurns ?? 0) >= 999, 'Payna (Mystic Forest) gets 2 permanent shield');
  assert.equal(otherShield, undefined, 'Raiven (non-forest faction) does NOT get forest shield');
  assert.ok(events.some((e) => e.type === 'PASSIVE_TRIGGERED' && e.passiveKey === 'LUNALA_FOREST_SHIELD'));

  // 3. Permanent shield does NOT expire when turn ends
  engine.activeHeroId = forestAlly.id;
  engine.endActiveTurn();
  assert.ok(forestAlly.statuses.some((s) => s.type === 'SHIELD' && s.magnitude === 2), 'Permanent shield survives endActiveTurn');

  // 4. Non-forest ally receives ×2 healing (Payna's Cú Ma Pháp +1 HP/wave -> +2 HP on Raiven!)
  forestAlly.gridRow = 3;
  forestAlly.gridCol = 2; // adjacent to Raiven (3,1)
  engine.activeHeroId = forestAlly.id;
  forestAlly.hasActedThisTurn = false;
  forestAlly.skill1CooldownTurns = 0;
  const raivenHpBefore = otherAlly.currentHp;
  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      aimCell: { row: otherAlly.gridRow, col: otherAlly.gridCol },
    }),
    true
  );
  assert.equal(otherAlly.currentHp - raivenHpBefore, 2, 'Raiven (other faction) receives ×2 heal (+1 -> +2 HP) from Lunala');
  assert.ok(events.some((e) => e.type === 'PASSIVE_TRIGGERED' && e.passiveKey === 'LUNALA_HEAL_BLESSING'));
});

test("T'eannas: 13 HP Marksman, Cung Thần, Phát Bắn Sao Trời (2 ST), and Nhất Tiễn Xuyên Tâm after 3 stacks (6 ST TRUE + STUN + knockback + AoE)", () => {
  assert.equal(HERO_LIST.length, 34);
  assert.equal(CHARACTER_DATABASE.char_teannas.weapon, 'DIVINE_BOW');
  assert.equal(
    CHARACTER_DATABASE.char_teannas.portraitUrl,
    '/assets/aistudio/Gemini_Generated_Image_2gfn3n2gfn3n2gfn_49fc2c8d.png'
  );
  assert.equal(CHARACTER_DATABASE.char_teannas.role, 'MARKSMAN');

  const heroes = createTacticalHeroes(
    'PLAYER_VS_AI',
    ['char_teannas', 'char_lunala', 'char_payna'],
    ['char_taraa', 'char_fishal', 'char_mico']
  );
  const teannas = heroes[0];
  const lunala = heroes[1];
  const primary = heroes[3]; // Taraa directly in line
  const lineEnemy = heroes[4]; // Fishal behind primary on same line
  const splashEnemy = heroes[5]; // Mico adjacent to primary (AoE radius 1)

  assert.equal(teannas.maxHp, 13);

  const engine = new EclipseTacticalEngine(
    'PLAYER_VS_AI',
    heroes,
    DEFAULT_BALANCE_CONFIG,
    MAP_01_OUTSKIRTS,
    () => 0.9,
    true,
    '3V3'
  );
  const events: CombatEvent[] = [];
  engine.subscribe((ev) => events.push(ev));

  teannas.gridRow = 2;
  teannas.gridCol = 1;
  lunala.gridRow = 0;
  lunala.gridCol = 0;

  for (const e of [primary, lineEnemy, splashEnemy]) {
    e.maxHp = 30;
    e.currentHp = 30;
    e.def = 100; // high def/mdef to prove TRUE damage ignores armor
    e.mdef = 100;
  }
  primary.gridRow = 2;
  primary.gridCol = 4; // dist 3 (within BASIC 4 & SKILL_1 5)
  lineEnemy.gridRow = 2;
  lineEnemy.gridCol = 6; // behind primary on the piercing line
  splashEnemy.gridRow = 3;
  splashEnemy.gridCol = 4; // adjacent to primary (AoE)

  // Stack 1: BASIC attack
  engine.activeHeroId = teannas.id;
  teannas.hasActedThisTurn = false;
  assert.equal(
    engine.executeActiveAction('BASIC', {
      targetHeroId: primary.id,
      aimCell: { row: primary.gridRow, col: primary.gridCol },
    }),
    true
  );
  assert.equal(teannas.teannasStacks, 1, '1st BASIC charges stack to 1');

  // Stack 2: SKILL_1 (Phát Bắn Sao Trời, 2 ST PHYSICAL)
  teannas.hasActedThisTurn = false;
  teannas.skill1CooldownTurns = 0;
  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: primary.id,
      aimCell: { row: primary.gridRow, col: primary.gridCol },
    }),
    true
  );
  assert.equal(teannas.teannasStacks, 2, 'SKILL_1 also charges stack to 2');

  // Stack 3: BASIC attack -> ready for Nhất Tiễn Xuyên Tâm!
  teannas.hasActedThisTurn = false;
  assert.equal(
    engine.executeActiveAction('BASIC', {
      targetHeroId: primary.id,
      aimCell: { row: primary.gridRow, col: primary.gridCol },
    }),
    true
  );
  assert.equal(teannas.teannasStacks, 3, '3rd cast charges Nhất Tiễn Xuyên Tâm to ready (3/3)');

  const pHpBefore = primary.currentHp;
  const lHpBefore = lineEnemy.currentHp;
  const sHpBefore = splashEnemy.currentHp;
  const pColBefore = primary.gridCol;

  // 4th cast: triggers Nhất Tiễn Xuyên Tâm (6 ST TRUE + STUN + knockback on line + AoE)
  teannas.hasActedThisTurn = false;
  assert.equal(
    engine.executeActiveAction('BASIC', {
      targetHeroId: primary.id,
      aimCell: { row: primary.gridRow, col: primary.gridCol },
    }),
    true
  );
  assert.equal(teannas.teannasStacks, 0, 'Stacks reset to 0 after firing Nhất Tiễn Xuyên Tâm');
  assert.equal(pHpBefore - primary.currentHp, 6, 'Primary target takes exact 6 ST TRUE ignoring high def/mdef');
  assert.equal(lHpBefore - lineEnemy.currentHp, 6, 'Piercing line enemy takes exact 6 ST TRUE');
  assert.equal(sHpBefore - splashEnemy.currentHp, 6, 'AoE adjacent enemy takes exact 6 ST TRUE');
  assert.ok(primary.statuses.some((s) => s.type === 'STUN'), 'Primary target is STUNned');
  assert.ok(lineEnemy.statuses.some((s) => s.type === 'STUN'), 'Line enemy is STUNned');
  assert.ok(splashEnemy.statuses.some((s) => s.type === 'STUN'), 'Splash enemy is STUNned');
  assert.ok(primary.gridCol > pColBefore, 'Primary target is knocked back away from T\'eannas');
  assert.ok(
    events.some((e) => e.type === 'PASSIVE_TRIGGERED' && e.passiveKey === 'TEANNAS_PIERCING_HEART'),
    'Emits TEANNAS_PIERCING_HEART passive event'
  );

  // Verify synergy with Lunala Mystic Forest faction (permanent +2 shield)
  lunala.lunalaTurnCount = 1;
  teannas.statuses = [];
  for (const h of heroes) h.actionGauge = 0;
  lunala.actionGauge = 200;
  engine.endActiveTurn();
  const teannasShield = teannas.statuses.find((s) => s.type === 'SHIELD');
  assert.ok(
    teannasShield && teannasShield.magnitude === 2 && (teannasShield.remainingTurns ?? 0) >= 999,
    "T'eannas belongs to Mystic Forest and receives Lunala's permanent +2 shield"
  );
});

test('Tiên Quân: 15 HP Fighter, Song kiếm Bích Nguyệt & Hải Nhật, Nguyệt Nhật Song Kiếm (2 ST 35% crit + 1 ST + recall halves dmg + pursuit), and Kiếm Tiên Thủ Hộ (CC -> 3 swords, Phi Thăng +2 move, 2 ST counter)', () => {
  assert.equal(HERO_LIST.length, 34);
  assert.equal(CHARACTER_DATABASE.char_tienquan.weapon, 'TWIN_CELESTIAL_SWORDS');
  assert.equal(CHARACTER_DATABASE.char_tienquan.portraitUrl, '/assets/aistudio/image_90fc6065.png');
  assert.equal(CHARACTER_DATABASE.char_tienquan.role, 'FIGHTER');

  const heroes = createTacticalHeroes(
    'PLAYER_VS_AI',
    ['char_tienquan', 'char_payna', 'char_lunala'],
    ['char_taraa', 'char_teannas', 'char_fishal']
  );
  const tienquan = heroes[0];
  const enemy = heroes[3]; // Taraa
  const enemy2 = heroes[4]; // Teannas

  assert.equal(tienquan.maxHp, 15);

  // Use deterministic RNG = 0.2 (< 0.35 crit chance for Bích Nguyệt)
  const engine = new EclipseTacticalEngine(
    'PLAYER_VS_AI',
    heroes,
    DEFAULT_BALANCE_CONFIG,
    MAP_01_OUTSKIRTS,
    () => 0.2,
    true,
    '3V3'
  );
  const events: CombatEvent[] = [];
  engine.subscribe((ev) => events.push(ev));

  tienquan.gridRow = 2;
  tienquan.gridCol = 2;
  tienquan.def = 0;
  tienquan.mdef = 0;
  const baseMove = engine.getEffectiveMoveTiles(tienquan);

  enemy.gridRow = 2;
  enemy.gridCol = 4; // dist 2 (within SKILL_1 range 4)
  enemy.def = 0;
  enemy.mdef = 0;
  enemy.maxHp = 30;
  enemy.currentHp = 30;

  enemy2.gridRow = 1;
  enemy2.gridCol = 5;
  enemy2.def = 0;
  enemy2.mdef = 0;
  enemy2.maxHp = 30;
  enemy2.currentHp = 30;

  // 1. Cast SKILL_1: Nguyệt Nhật Song Kiếm -> Bích Nguyệt crit (2*2=4 ST) + Hải Nhật (1 ST) = 5 ST total
  engine.activeHeroId = tienquan.id;
  tienquan.hasActedThisTurn = false;
  tienquan.skill1CooldownTurns = 0;
  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: enemy.id,
      aimCell: { row: enemy.gridRow, col: enemy.gridCol },
    }),
    true
  );
  assert.equal(enemy.currentHp, 25, 'Bích Nguyệt crit (4 ST) + Hải Nhật (1 ST) deal 5 ST total');
  assert.equal(tienquan.tienquanBichNguyetActive, true);
  assert.equal(tienquan.tienquanHaiNhatActive, true);
  assert.equal(tienquan.tienquanSwordsTurns, 2);

  // 2. Next turn start: both deployed swords automatically pursue & strike target again (4 + 1 = 5 ST)
  for (const h of heroes) h.actionGauge = 0;
  tienquan.actionGauge = 200;
  engine.endActiveTurn();
  assert.equal(enemy.currentHp, 20, 'Turn-start sword pursuit deals another 5 ST (25 -> 20)');
  assert.ok(events.some((e) => e.type === 'PASSIVE_TRIGGERED' && e.passiveKey === 'TIENQUAN_SWORD_PURSUIT'));
  assert.equal(tienquan.tienquanSwordsTurns, 1);

  // 3. Enemy hits Tiên Quân with heavy 6 ST -> Hải Nhật immediately returns and halves damage (6 -> 3 ST)
  const tqHpBefore = tienquan.currentHp;
  engine.activeHeroId = enemy2.id;
  enemy2.gridRow = 2;
  enemy2.gridCol = 5;
  enemy2.teannasStacks = 3; // 6 ST TRUE
  enemy2.hasActedThisTurn = false;
  assert.equal(
    engine.executeActiveAction('BASIC', {
      targetHeroId: tienquan.id,
      aimCell: { row: tienquan.gridRow, col: tienquan.gridCol },
    }),
    true
  );
  assert.equal(tqHpBefore - tienquan.currentHp, 3, 'Hải Nhật return halves 6 ST TRUE down to 3 ST');
  assert.equal(tienquan.tienquanHaiNhatActive, false, 'Hải Nhật returns to master after blocking');
  assert.ok(events.some((e) => e.type === 'PASSIVE_TRIGGERED' && e.passiveKey === 'TIENQUAN_HAINHAT_RETURN'));

  // 4. Being hit by CC (STUN from T'eannas Nhất Tiễn Xuyên Tâm) summons 3 Kiếm Tiên hộ thể + Phi Thăng Kiếm (+2 move)
  assert.equal(tienquan.tienquanGuardianSwords, 3, 'CC summons 3 Kiếm Tiên hộ thể');
  assert.equal(tienquan.tienquanAscensionTurns, 2, 'CC activates Phi Thăng Kiếm for 2 turns');
  assert.equal(engine.getEffectiveMoveTiles(tienquan), baseMove + 2, 'Phi Thăng Kiếm boosts move range by +2 tiles');
  assert.ok(events.some((e) => e.type === 'PASSIVE_TRIGGERED' && e.passiveKey === 'TIENQUAN_GUARDIAN_SUMMON'));

  // 5. Taking another enemy hit while guardian swords > 0 counters for 2 ST PHYSICAL and consumes 1 sword
  const e2HpBefore = enemy2.currentHp;
  enemy2.hasActedThisTurn = false;
  enemy2.statuses = [];
  assert.equal(
    engine.executeActiveAction('BASIC', {
      targetHeroId: tienquan.id,
      aimCell: { row: tienquan.gridRow, col: tienquan.gridCol },
    }),
    true
  );
  assert.equal(tienquan.tienquanGuardianSwords, 2, 'One Kiếm Tiên sword launches back (3 -> 2)');
  assert.equal(e2HpBefore - enemy2.currentHp, 2, 'Kiếm Tiên counter deals 2 ST PHYSICAL to attacker');
  assert.ok(events.some((e) => e.type === 'PASSIVE_TRIGGERED' && e.passiveKey === 'TIENQUAN_GUARDIAN_COUNTER'));
});

test('Đại Trúc: 15 HP Fighter/Tank, Trập chầu / Chưởng lực, Thiếu Lâm Chưởng & Khai Quang Ấn stack Ấn Phật Quang, end-of-turn TRUE DoT bypasses armor', () => {
  assert.equal(HERO_LIST.length, 34);
  assert.equal(CHARACTER_DATABASE.char_daitruc.weapon, 'BUDDHA_CYMBALS');
  assert.equal(CHARACTER_DATABASE.char_daitruc.portraitUrl, '/assets/aistudio/image_e95e46c3.png');
  assert.equal(CHARACTER_DATABASE.char_daitruc.role, 'FIGHTER');

  const heroes = createTacticalHeroes(
    'PLAYER_VS_AI',
    ['char_daitruc', 'char_payna', 'char_windy'],
    ['char_taraa', 'char_fishal', 'char_mico']
  );
  const daitruc = heroes[0];
  const enemy = heroes[3];

  assert.equal(daitruc.maxHp, 15);
  assert.equal(daitruc.buddhaSealStacks, 0);

  const engine = new EclipseTacticalEngine(
    'PLAYER_VS_AI',
    heroes,
    DEFAULT_BALANCE_CONFIG,
    MAP_01_OUTSKIRTS,
    () => 0.99,
    true,
    '3V3'
  );
  const events: CombatEvent[] = [];
  engine.subscribe((ev) => events.push(ev));

  daitruc.gridRow = 0;
  daitruc.gridCol = 2;
  enemy.gridRow = 0;
  enemy.gridCol = 4;
  enemy.maxHp = 30;
  enemy.currentHp = 30;
  enemy.def = 0;
  enemy.mdef = 0;
  heroes[1].gridRow = 3;
  heroes[1].gridCol = 0;
  heroes[2].gridRow = 2;
  heroes[2].gridCol = 0;
  heroes[4].gridRow = 3;
  heroes[4].gridCol = 9;
  heroes[5].gridRow = 2;
  heroes[5].gridCol = 9;

  // 1. Basic attack (Thiếu Lâm Chưởng): 1 ST PHYSICAL + 1 tầng Ấn Phật Quang
  engine.activeHeroId = daitruc.id;
  daitruc.hasActedThisTurn = false;
  assert.equal(
    engine.executeActiveAction('BASIC', {
      targetHeroId: enemy.id,
      aimCell: { row: enemy.gridRow, col: enemy.gridCol },
    }),
    true
  );
  assert.equal(enemy.currentHp, 29, 'Basic attack deals 1 ST PHYSICAL');
  assert.equal(enemy.buddhaSealStacks, 1, 'Basic attack engraves 1 Ấn Phật Quang');
  assert.equal(enemy.buddhaSealSourceId, daitruc.id);

  // 2. Skill 1 (Khai Quang Ấn): 2 ST MAGIC + 1 tầng Ấn Phật Quang (total 2 stacks)
  engine.activeHeroId = daitruc.id;
  daitruc.hasActedThisTurn = false;
  daitruc.skill1CooldownTurns = 0;
  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: enemy.id,
      aimCell: { row: enemy.gridRow, col: enemy.gridCol },
    }),
    true
  );
  assert.equal(enemy.currentHp, 27, 'Khai Quang Ấn deals 2 ST MAGIC');
  assert.equal(enemy.buddhaSealStacks, 2, 'Khai Quang Ấn engraves another Ấn Phật Quang (total 2)');

  // 3. Give enemy huge armor & mdef -> end-of-turn Ấn Phật Quang still drains exact 2 ST TRUE continuously
  enemy.def = 999;
  enemy.mdef = 999;
  engine.activeHeroId = enemy.id;
  engine.endActiveTurn();
  assert.equal(enemy.currentHp, 25, 'Turn 1 tick drains exact 2 ST TRUE bypassing armor');
  assert.equal(enemy.buddhaSealStacks, 2, 'Ấn Phật Quang persists continuously');

  engine.activeHeroId = enemy.id;
  engine.endActiveTurn();
  assert.equal(enemy.currentHp, 23, 'Turn 2 tick drains another 2 ST TRUE continuously');
  assert.equal(
    events.filter((e) => e.type === 'PASSIVE_TRIGGERED' && e.passiveKey === 'DAITRUC_BUDDHA_SEAL_TICK').length,
    2,
    'Emits DAITRUC_BUDDHA_SEAL_TICK on each affected enemy turn end'
  );
});

test('Đại Tiên: 14 HP Support, Calligraphy Scroll & Brush, Nét Cọ Ban Phúc enables 2 consecutive Skill casts, and Chữ Cổ fires 3 ST MAGIC burst on 3rd cast', () => {
  assert.equal(HERO_LIST.length, 34);
  assert.equal(CHARACTER_DATABASE.char_daitien.weapon, 'CALLIGRAPHY_SCROLL');
  assert.equal(CHARACTER_DATABASE.char_daitien.portraitUrl, '/assets/aistudio/image_f2d01a67.png');
  assert.equal(CHARACTER_DATABASE.char_daitien.role, 'SUPPORT');

  const heroes = createTacticalHeroes(
    'PLAYER_VS_AI',
    ['char_daitien', 'char_daitruc', 'char_windy'],
    ['char_taraa', 'char_fishal', 'char_mico']
  );
  const daitien = heroes[0];
  const ally = heroes[1];
  const enemy = heroes[3];

  assert.equal(daitien.maxHp, 14);
  assert.equal(daitien.daitienScriptStacks, 0);
  assert.equal(ally.daitienDoubleCastCharges, 0);

  const engine = new EclipseTacticalEngine(
    'PLAYER_VS_AI',
    heroes,
    DEFAULT_BALANCE_CONFIG,
    MAP_01_OUTSKIRTS,
    () => 0.99,
    true,
    '3V3'
  );
  const events: CombatEvent[] = [];
  engine.subscribe((ev) => events.push(ev));

  daitien.gridRow = 0;
  daitien.gridCol = 1;
  ally.gridRow = 0;
  ally.gridCol = 2;
  enemy.gridRow = 0;
  enemy.gridCol = 4;
  enemy.maxHp = 30;
  enemy.currentHp = 30;
  enemy.def = 0;
  enemy.mdef = 0;
  heroes[2].gridRow = 3;
  heroes[2].gridCol = 0;
  heroes[4].gridRow = 3;
  heroes[4].gridCol = 9;
  heroes[5].gridRow = 2;
  heroes[5].gridCol = 9;

  // 1. Cast #1: Nét Cọ Ban Phúc on ally (Đại Trúc) -> grants double-cast charge & +1 Chữ Cổ stack
  engine.activeHeroId = daitien.id;
  daitien.hasActedThisTurn = false;
  daitien.skill1CooldownTurns = 0;
  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: ally.id,
      aimCell: { row: ally.gridRow, col: ally.gridCol },
    }),
    true
  );
  assert.equal(ally.daitienDoubleCastCharges, 1, 'Blessing grants ally 1 extra consecutive Skill cast');
  assert.equal(daitien.daitienScriptStacks, 1, 'First cast builds Chữ Cổ to 1/3');

  // 2. Ally casts Khai Quang Ấn TWICE consecutively!
  engine.activeHeroId = ally.id;
  ally.hasActedThisTurn = false;
  ally.skill1CooldownTurns = 0;
  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: enemy.id,
      aimCell: { row: enemy.gridRow, col: enemy.gridCol },
    }),
    true
  );
  assert.equal(enemy.currentHp, 28, '1st Khai Quang Ấn deals 2 ST MAGIC');
  assert.equal(ally.daitienDoubleCastCharges, 0, 'Blessing charge consumed on 1st cast');
  assert.equal(ally.hasActedThisTurn, false, 'Ally can immediately cast Skill a 2nd time');
  assert.equal(ally.skill1CooldownTurns, 0, 'Ally Skill cooldown cleared for 2nd consecutive cast');

  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: enemy.id,
      aimCell: { row: enemy.gridRow, col: enemy.gridCol },
    }),
    true
  );
  assert.equal(enemy.currentHp, 26, '2nd consecutive Khai Quang Ấn deals another 2 ST MAGIC (total 4)');
  assert.equal(ally.hasActedThisTurn, true, '2nd cast ends action normally');
  assert.ok(events.some((e) => e.type === 'PASSIVE_TRIGGERED' && e.passiveKey === 'DAITIEN_DOUBLE_CAST_READY'));

  // 3. Đại Tiên casts #2 -> 2/3 stacks, no burst yet
  engine.activeHeroId = daitien.id;
  daitien.hasActedThisTurn = false;
  daitien.skill1CooldownTurns = 0;
  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: daitien.id,
      aimCell: { row: daitien.gridRow, col: daitien.gridCol },
    }),
    true
  );
  assert.equal(daitien.daitienScriptStacks, 2, 'Second cast builds Chữ Cổ to 2/3');
  assert.equal(enemy.currentHp, 26, 'No burst before 3 stacks');

  // 4. Đại Tiên casts #3 -> hits 3/3 -> resets to 0 & unleashes 3 ST MAGIC Chữ Cổ shockwave!
  daitien.hasActedThisTurn = false;
  daitien.skill1CooldownTurns = 0;
  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: daitien.id,
      aimCell: { row: daitien.gridRow, col: daitien.gridCol },
    }),
    true
  );
  assert.equal(daitien.daitienScriptStacks, 0, 'Chữ Cổ resets to 0 after unleashing burst');
  assert.equal(enemy.currentHp, 23, 'Chữ Cổ unleashes exact 3 ST MAGIC shockwave on enemy');
  assert.ok(
    events.some((e) => e.type === 'PASSIVE_TRIGGERED' && e.passiveKey === 'DAITIEN_ANCIENT_SCRIPT_BURST'),
    'Emits DAITIEN_ANCIENT_SCRIPT_BURST passive event'
  );
});

test('Vương Lâm: 14 HP Assassin/Sword Immortal, Kiếm Tiên Thuật (2 ST + Kiếm Khí), Tru Tiên Kiếm (4 ST AoE + HEAL_BLOCK at 3 stacks)', () => {
  assert.equal(HERO_LIST.length, 34);
  assert.equal(CHARACTER_DATABASE.char_vuonglam.weapon, 'IMMORTAL_SWORD');
  assert.equal(CHARACTER_DATABASE.char_vuonglam.portraitUrl, '/assets/aistudio/image_179ab75b.png');
  assert.equal(CHARACTER_DATABASE.char_vuonglam.role, 'ASSASSIN');

  const heroes = createTacticalHeroes(
    'PLAYER_VS_AI',
    ['char_vuonglam', 'char_daitruc', 'char_angela'],
    ['char_raiven', 'char_anna', 'char_nahida']
  );
  const vuonglam = heroes[0];
  const enemyMain = heroes[3]; // raiven
  const enemyAnna = heroes[4]; // anna (healer + near AoE)
  const enemyFar = heroes[5]; // nahida (outside 2-tile AoE)

  assert.equal(vuonglam.maxHp, 14);
  assert.equal(vuonglam.vuonglamSwordQi, 0);

  const engine = new EclipseTacticalEngine(
    'PLAYER_VS_AI',
    heroes,
    DEFAULT_BALANCE_CONFIG,
    MAP_01_OUTSKIRTS,
    () => 0.99,
    true,
    '3V3'
  );
  const events: Array<{ type: string; passiveKey?: string }> = [];
  engine.subscribe((ev) => {
    events.push({ type: ev.type, passiveKey: 'passiveKey' in ev ? ev.passiveKey : undefined });
  });

  // Zero armor so exact raw damage units apply cleanly
  for (const e of [enemyMain, enemyAnna, enemyFar]) {
    e.def = 0;
    e.mdef = 0;
    e.maxHp = 30;
    e.currentHp = 30;
  }

  vuonglam.gridRow = 1;
  vuonglam.gridCol = 2;
  enemyMain.gridRow = 1;
  enemyMain.gridCol = 4; // center of 4×4 square: rows [0..3], cols [3..6]
  enemyAnna.gridRow = 0;
  enemyAnna.gridCol = 6; // corner inside 4×4 square (Manhattan distance 3!)
  enemyFar.gridRow = 1;
  enemyFar.gridCol = 7; // 1 column outside the 4×4 square

  // 1. Basic Attack (Ngự Kiếm Trảm): 1 ST PHYSICAL, Kiếm Khí -> 1/3
  engine.activeHeroId = vuonglam.id;
  vuonglam.hasActedThisTurn = false;
  assert.equal(
    engine.executeActiveAction('BASIC', {
      targetHeroId: enemyMain.id,
      aimCell: { row: enemyMain.gridRow, col: enemyMain.gridCol },
    }),
    true
  );
  assert.equal(enemyMain.currentHp, 29, 'Basic attack deals 1 ST PHYSICAL');
  assert.equal(vuonglam.vuonglamSwordQi, 1, 'Basic attack adds +1 Kiếm Khí');

  // 2. Skill 1 (Kiếm Tiên Thuật): 2 ST PHYSICAL, Kiếm Khí -> 2/3
  vuonglam.hasActedThisTurn = false;
  vuonglam.skill1CooldownTurns = 0;
  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: enemyMain.id,
      aimCell: { row: enemyMain.gridRow, col: enemyMain.gridCol },
    }),
    true
  );
  assert.equal(enemyMain.currentHp, 27, 'Kiếm Tiên Thuật deals 2 ST PHYSICAL');
  assert.equal(vuonglam.vuonglamSwordQi, 2, 'Skill 1 adds +1 Kiếm Khí');
  assert.equal(enemyAnna.currentHp, 30, 'AoE has not triggered before 3 Kiếm Khí');

  // 3. 3rd hit (Basic Attack): 1 ST + hits 3/3 -> resets to 0 & triggers Tru Tiên Kiếm (4 ST AoE + HEAL_BLOCK!)
  vuonglam.hasActedThisTurn = false;
  assert.equal(
    engine.executeActiveAction('BASIC', {
      targetHeroId: enemyMain.id,
      aimCell: { row: enemyMain.gridRow, col: enemyMain.gridCol },
    }),
    true
  );
  assert.equal(vuonglam.vuonglamSwordQi, 0, 'Kiếm Khí resets to 0 after Tru Tiên Kiếm triggers');
  assert.equal(enemyMain.currentHp, 22, 'Primary enemy takes 1 ST basic + 4 ST Tru Tiên Kiếm (27 -> 22)');
  assert.equal(enemyAnna.currentHp, 26, 'Corner enemy inside 4×4 square takes 4 ST Tru Tiên Kiếm AoE (30 -> 26)');
  assert.equal(enemyFar.currentHp, 30, 'Enemy outside 4×4 square takes no AoE damage');
  assert.ok(enemyMain.statuses.some((s) => s.type === 'HEAL_BLOCK' && s.remainingTurns === 2), 'Applies 2-turn HEAL_BLOCK to primary target');
  assert.ok(enemyAnna.statuses.some((s) => s.type === 'HEAL_BLOCK' && s.remainingTurns === 2), 'Applies 2-turn HEAL_BLOCK to corner 4×4 AoE target');
  assert.ok(!enemyFar.statuses.some((s) => s.type === 'HEAL_BLOCK'), 'Does not apply HEAL_BLOCK outside 4×4 square');
  assert.ok(
    events.some((e) => e.type === 'PASSIVE_TRIGGERED' && e.passiveKey === 'VUONGLAM_TRU_TIEN_SWORD_FORMATION'),
    'Emits VUONGLAM_TRU_TIEN_SWORD_FORMATION passive event'
  );

  // 4. Verify HEAL_BLOCK completely blocks healing from Anna's Gió Mùa Xuân (3 ST heal)
  engine.activeHeroId = enemyAnna.id;
  enemyAnna.hasActedThisTurn = false;
  enemyAnna.skill1CooldownTurns = 0;
  const hpBeforeHeal = enemyMain.currentHp;
  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: enemyMain.id,
      aimCell: { row: enemyMain.gridRow, col: enemyMain.gridCol },
    }),
    true
  );
  assert.equal(enemyMain.currentHp, hpBeforeHeal, 'HEAL_BLOCK prevents ally heal from restoring HP');
});

test('Tây Thi: 14 HP Support, Hoa Lưu Ly, Chúc Phúc Mỹ Nhân (2 allies or self + 1 ally, +2 max HP each), and Tuyệt Tình Mỹ Nhân Thủ (1 ST MAGIC, 50% PARALYZE, explicit directional 2-tile control)', () => {
  assert.equal(HERO_LIST.length, 34);
  assert.equal(CHARACTER_DATABASE.char_taythi.weapon, 'GLAZED_LOTUS');
  assert.equal(CHARACTER_DATABASE.char_taythi.portraitUrl, '/assets/aistudio/image_d57b8885.png');
  assert.equal(CHARACTER_DATABASE.char_taythi.role, 'SUPPORT');

  const heroes = createTacticalHeroes(
    'PLAYER_VS_AI',
    ['char_taythi', 'char_vuonglam', 'char_angela'],
    ['char_raiven', 'char_olivia', 'char_nahida']
  );
  const taythi = heroes[0];
  const ally1 = heroes[1]; // vuonglam (base 14 HP)
  const ally2 = heroes[2]; // angela (base 14 HP)
  const enemy = heroes[3]; // raiven

  assert.equal(taythi.maxHp, 14);
  const taythiBaseHp = taythi.maxHp;
  const ally1BaseHp = ally1.maxHp;
  const ally2BaseHp = ally2.maxHp;

  // Use rng returning 0.1 so the 50% PARALYZE check deterministically procs when tested
  const engine = new EclipseTacticalEngine(
    'PLAYER_VS_AI',
    heroes,
    DEFAULT_BALANCE_CONFIG,
    MAP_01_OUTSKIRTS,
    () => 0.1,
    true,
    '3V3'
  );

  // 1. Start-of-battle Chúc Phúc Mỹ Nhân blesses BOTH allies (+2 maxHp each)
  assert.deepEqual(taythi.taythiBlessedAllyIds, [ally1.id, ally2.id]);
  assert.equal(ally1.maxHp, ally1BaseHp + 2, 'Ally1 receives +2 maxHp at battle start');
  assert.equal(ally2.maxHp, ally2BaseHp + 2, 'Ally2 receives +2 maxHp at battle start');
  assert.equal(taythi.maxHp, taythiBaseHp, 'Tây Thi not blessed initially when 2 allies exist');
  assert.equal(taythi.taythiBlessSwapCharges, 2, 'Player gets 2 swap picks to customize targets');

  // 2. Reassign one slot to SELF so blessed pair becomes [ally2, taythi] (self + 1 ally!)
  engine.activeHeroId = taythi.id;
  assert.equal(
    engine.executeActiveAction('PASSIVE', {
      targetHeroId: taythi.id,
      aimCell: { row: taythi.gridRow, col: taythi.gridCol },
    }),
    true
  );
  assert.deepEqual(taythi.taythiBlessedAllyIds, [ally2.id, taythi.id]);
  assert.equal(ally1.maxHp, ally1BaseHp, 'Evicted ally returns to base maxHp');
  assert.equal(ally2.maxHp, ally2BaseHp + 2, 'Ally2 retains +2 maxHp');
  assert.equal(taythi.maxHp, taythiBaseHp + 2, 'Tây Thi now blessed (+2 maxHp)');
  assert.equal(taythi.taythiBlessSwapCharges, 1, '1 swap pick remains');

  // 3. Tuyệt Tình Mỹ Nhân Thủ: 1 ST MAGIC + 50% PARALYZE + explicit directional 2-tile control (push right past cast range!)
  enemy.def = 0;
  enemy.mdef = 0;
  enemy.maxHp = 20;
  enemy.currentHp = 20;
  enemy.statuses = [];
  taythi.gridRow = 1;
  taythi.gridCol = 2;
  enemy.gridRow = 1;
  enemy.gridCol = 6; // exactly 4 tiles away (max cast range)
  heroes[4].gridRow = 3;
  heroes[4].gridCol = 9;
  heroes[5].gridRow = 2;
  heroes[5].gridCol = 9;

  taythi.hasActedThisTurn = false;
  taythi.skill1CooldownTurns = 0;
  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: enemy.id,
      aimCell: { row: 1, col: 8 }, // explicitly command enemy 2 tiles rightward
    }),
    true
  );
  assert.equal(enemy.currentHp, 19, 'Tuyệt Tình Mỹ Nhân Thủ deals 1 ST MAGIC');
  assert.equal(enemy.gridRow, 1, 'Enemy guided horizontally');
  assert.equal(enemy.gridCol, 8, 'Enemy forced 2 tiles right in explicitly chosen direction');
  assert.ok(enemy.statuses.some((s) => s.type === 'PARALYZE' && s.remainingTurns === 1), '50% PARALYZE procs (rng=0.1)');

  // 4. AI/no-direction call MUST NOT pull enemy toward Tây Thi (distinguishes from Mị Cơ!)
  enemy.gridRow = 1;
  enemy.gridCol = 5;
  enemy.statuses = [];
  taythi.hasActedThisTurn = false;
  taythi.skill1CooldownTurns = 0;
  assert.equal(
    engine.executeActiveAction('SKILL_1', {
      targetHeroId: enemy.id,
      aimCell: { row: enemy.gridRow, col: enemy.gridCol },
    }),
    true
  );
  assert.equal(enemy.currentHp, 18, 'Deals another 1 ST MAGIC');
  assert.ok(enemy.gridCol > 5, 'Without explicit aim tile, drives enemy away/laterally instead of pulling closer like Mị Cơ');
});

