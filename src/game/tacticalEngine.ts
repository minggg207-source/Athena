import { DEFAULT_BALANCE_CONFIG, type BalanceConfig } from './balanceConfig';
import { CHARACTER_DATABASE, getBaseHpByRole, SKILL_DATABASE } from './characterDatabase';
import {
  ArenaCollisionSystem,
  BOARD_COLS,
  BOARD_ROWS,
  gridDistance,
  gridToWorld,
  isTeamDeployTile,
  isValidGridCoord,
  MAP_01_OUTSKIRTS,
  type MapDefinition,
  worldToGrid,
} from './mapDatabase';
import type {
  ArenaBadgeId,
  CombatEvent,
  CombatHero,
  DamageType,
  DynamicObstacle,
  GameModeContext,
  GridCoord,
  MatchFormat,
  StatusEffect,
  TacticalMatchMode,
  TacticalPhase,
  TeamId,
  Vec2,
  Vec3,
} from './types';

export interface MovePreview {
  row: number;
  col: number;
  x: number;
  y: number;
  z: number;
  distanceTiles: number;
  path: GridCoord[];
}

export interface ReachableTile {
  row: number;
  col: number;
  dist: number;
  path: GridCoord[];
}

export interface TurnOrderEntry {
  heroId: string;
  templateId: string;
  name: string;
  teamId: TeamId;
  isCurrent: boolean;
}

export function computeHeroMoveTiles(moveSpeed: number): number {
  return Math.max(2, Math.min(4, Math.round(moveSpeed * 0.6)));
}

export type BadgeAssignmentMap = Record<string, ArenaBadgeId | null | undefined>;

function resolveHeroBadgeId(
  badgeAssignments: BadgeAssignmentMap | undefined,
  teamId: TeamId,
  idx: number,
  templateId: string,
  gameContext: GameModeContext
): ArenaBadgeId | null {
  if (gameContext === 'STORY' || !badgeAssignments) return null;
  const slotKey = `${teamId}_${idx}`;
  if (slotKey in badgeAssignments) {
    return badgeAssignments[slotKey] ?? null;
  }
  return badgeAssignments[templateId] ?? null;
}

export function createTacticalHeroes(
  mode: TacticalMatchMode,
  teamAIds: readonly [string, string, string],
  teamBIds: readonly [string, string, string],
  balance: BalanceConfig = DEFAULT_BALANCE_CONFIG,
  map: MapDefinition = MAP_01_OUTSKIRTS,
  badgeAssignments?: BadgeAssignmentMap,
  gameContext: GameModeContext = 'ARENA'
): CombatHero[] {
  const heroes: CombatHero[] = [];
  const buildSide = (ids: readonly string[], teamId: TeamId, spawns: MapDefinition['teamASpawns']) => {
    ids.forEach((templateId, idx) => {
      const def = CHARACTER_DATABASE[templateId];
      if (!def) throw new Error(`Unknown hero templateId: ${templateId}`);
      const badgeId = resolveHeroBadgeId(badgeAssignments, teamId, idx, templateId, gameContext);
      const bonusHp = badgeId === 'badge_truong_sinh' ? 2 * balance.scale.hpPerUnit : 0;
      const maxHp = getBaseHpByRole(def.role) * balance.scale.hpPerUnit + bonusHp;
      const cell = spawns[idx];
      const world = gridToWorld(cell.row, cell.col);
      const bonusMove = badgeId === 'badge_buoc_chan_than_toc' ? 1 : 0;
      const moveTiles = computeHeroMoveTiles(def.baseStats.moveSpeed) + bonusMove;
      heroes.push({
        id: `${teamId}_${idx}_${templateId}`,
        templateId,
        name: def.name,
        teamId,
        role: def.role,
        isPlayerControlled: mode === 'PLAYER_VS_AI' && teamId === 'TEAM_A',
        x: world.x,
        y: 0,
        z: world.z,
        gridRow: cell.row,
        gridCol: cell.col,
        moveTiles,
        facingX: teamId === 'TEAM_A' ? 1 : -1,
        facingZ: 0,
        initialBaseHp: maxHp,
        maxHp,
        currentHp: maxHp,
        def: def.baseStats.def,
        mdef: def.baseStats.mdef,
        moveSpeed: def.baseStats.moveSpeed + bonusMove,
        moveRange: moveTiles,
        attackSpeed: def.baseStats.attackSpeed,
        attackRange: def.baseStats.attackRange,
        state: 'Idle',
        stateTimerSec: 0,
        recoilTimerSec: 0,
        knockbackVelX: 0,
        knockbackVelZ: 0,
        basicAttackTimer: 0,
        skill1Cooldown: 0,
        passiveIcdTimer: 0,
        hasMovedThisTurn: false,
        hasActedThisTurn: false,
        skill1CooldownTurns: 0,
        passiveIcdTurns: 0,
        actionGauge: idx * 8 + (teamId === 'TEAM_A' ? 12 : 4),
        basicHitCount: 0,
        dragonSeals: 0,
        sakuraStacks: 0,
        sniperAmmo: 3,
        umbrellaPos: null,
        butterflyFirstStrikeDone: false,
        badgeId,
        badgeUsed: false,
        badgeConsumed: false,
        badgePermanentlyDisabled: false,
        spellStacks: 0,
        statuses: [],
        lockedTargetId: null,
        damageDealt: 0,
        healingDone: 0,
        kills: 0,
      });
    });
  };

  buildSide(teamAIds, 'TEAM_A', map.teamASpawns);
  buildSide(teamBIds, 'TEAM_B', map.teamBSpawns);
  return heroes;
}

export function createModeHeroes(
  matchFormat: MatchFormat,
  mode: TacticalMatchMode,
  teamAIds: readonly string[],
  teamBIds: readonly string[],
  balance: BalanceConfig = DEFAULT_BALANCE_CONFIG,
  map: MapDefinition = MAP_01_OUTSKIRTS,
  badgeAssignments?: BadgeAssignmentMap,
  gameContext: GameModeContext = 'ARENA'
): CombatHero[] {
  if (matchFormat === '3V3') {
    const a: [string, string, string] = [
      teamAIds[0] ?? 'char_alan',
      teamAIds[1] ?? 'char_angela',
      teamAIds[2] ?? 'char_captain',
    ];
    const b: [string, string, string] = [
      teamBIds[0] ?? 'char_akachi',
      teamBIds[1] ?? 'char_ayumi',
      teamBIds[2] ?? 'char_koichi',
    ];
    return createTacticalHeroes(mode, a, b, balance, map, badgeAssignments, gameContext);
  }

  const duelA = teamAIds[0] ?? 'char_alan';
  const duelB = teamBIds[0] ?? 'char_akachi';
  const spawnsA: GridCoord[] = [map.duelSpawns.a];
  const spawnsB: GridCoord[] = [matchFormat === 'TRAINING' ? map.duelSpawns.trainingB : map.duelSpawns.b];

  const buildOne = (templateId: string, teamId: TeamId, cell: GridCoord): CombatHero => {
    const def = CHARACTER_DATABASE[templateId];
    if (!def) throw new Error(`Unknown hero templateId: ${templateId}`);
    const badgeId = resolveHeroBadgeId(badgeAssignments, teamId, 0, templateId, gameContext);
    const bonusHp = badgeId === 'badge_truong_sinh' ? 2 * balance.scale.hpPerUnit : 0;
    const maxHp = getBaseHpByRole(def.role) * balance.scale.hpPerUnit + bonusHp;
    const world = gridToWorld(cell.row, cell.col);
    const bonusMove = badgeId === 'badge_buoc_chan_than_toc' ? 1 : 0;
    const moveTiles = computeHeroMoveTiles(def.baseStats.moveSpeed) + bonusMove;
    return {
      id: `${teamId}_0_${templateId}`,
      templateId,
      name: def.name,
      teamId,
      role: def.role,
      isPlayerControlled: matchFormat === 'TRAINING' ? teamId === 'TEAM_A' : mode === 'PLAYER_VS_AI' && teamId === 'TEAM_A',
      x: world.x,
      y: 0,
      z: world.z,
      gridRow: cell.row,
      gridCol: cell.col,
      moveTiles,
      facingX: teamId === 'TEAM_A' ? 1 : -1,
      facingZ: 0,
      initialBaseHp: maxHp,
      maxHp,
      currentHp: maxHp,
      def: def.baseStats.def,
      mdef: def.baseStats.mdef,
      moveSpeed: def.baseStats.moveSpeed + bonusMove,
      moveRange: moveTiles,
      attackSpeed: def.baseStats.attackSpeed,
      attackRange: def.baseStats.attackRange,
      state: 'Idle',
      stateTimerSec: 0,
      recoilTimerSec: 0,
      knockbackVelX: 0,
      knockbackVelZ: 0,
      basicAttackTimer: 0,
      skill1Cooldown: 0,
      passiveIcdTimer: 0,
      hasMovedThisTurn: false,
      hasActedThisTurn: false,
      skill1CooldownTurns: 0,
      passiveIcdTurns: 0,
      actionGauge: teamId === 'TEAM_A' ? 12 : 4,
      basicHitCount: 0,
      dragonSeals: 0,
      sakuraStacks: 0,
      sniperAmmo: 3,
      umbrellaPos: null,
      butterflyFirstStrikeDone: false,
      badgeId,
      badgeUsed: false,
      badgeConsumed: false,
      badgePermanentlyDisabled: false,
      spellStacks: 0,
      statuses: [],
      lockedTargetId: null,
      damageDealt: 0,
      healingDone: 0,
      kills: 0,
    };
  };

  return [buildOne(duelA, 'TEAM_A', spawnsA[0]), buildOne(duelB, 'TEAM_B', spawnsB[0])];
}

export class EclipseTacticalEngine {
  public readonly mode: TacticalMatchMode;
  public readonly matchFormat: MatchFormat;
  public readonly gameContext: GameModeContext;
  public readonly heroes: CombatHero[];
  public readonly balance: BalanceConfig;
  public readonly collision: ArenaCollisionSystem;
  public readonly map: MapDefinition;

  public phase: TacticalPhase;
  public dynamicObstacles: DynamicObstacle[] = [];
  public isBattleActive = true;
  public winnerTeam: TeamId | null = null;
  public activeHeroId: string | null = null;
  public turnCount = 0;
  public roundNumber = 1;
  public matchElapsedSec = 0;
  public trainingDummyPassive = true;

  private listeners: Array<(e: CombatEvent) => void> = [];
  private idCounter = 0;
  private readonly rng: () => number;

  constructor(
    mode: TacticalMatchMode,
    heroes: CombatHero[],
    balance: BalanceConfig = DEFAULT_BALANCE_CONFIG,
    map: MapDefinition = MAP_01_OUTSKIRTS,
    rng: () => number = Math.random,
    startInCombat = true,
    matchFormat: MatchFormat = '3V3',
    gameContext: GameModeContext = 'ARENA'
  ) {
    this.mode = mode;
    this.matchFormat = matchFormat;
    this.gameContext = gameContext;
    this.heroes = heroes;
    this.balance = balance;
    this.map = map;
    this.collision = new ArenaCollisionSystem(map, balance.combat.agentRadius);
    this.rng = rng;

    if (this.gameContext === 'STORY') {
      for (const h of this.heroes) {
        h.badgeId = null;
        h.badgeUsed = false;
        h.badgeConsumed = false;
        h.badgePermanentlyDisabled = false;
        h.spellStacks = 0;
      }
    }

    if (matchFormat === '3V3' && heroes.length !== 6) {
      throw new Error('ECLIPSE Tactical 3v3 requires exactly 6 heroes.');
    }
    if ((matchFormat === '1V1' || matchFormat === 'TRAINING') && heroes.length !== 2) {
      throw new Error('ECLIPSE 1v1 / Training requires exactly 2 heroes.');
    }

    this.phase = startInCombat || mode === 'AI_VS_AI' || matchFormat === 'TRAINING' ? 'COMBAT' : 'DEPLOY';
    this.emit({ type: 'MATCH_STARTED', mode: mode === 'AI_VS_AI' ? 'AUTO_BATTLE_1V1_AI' : 'HERO_CONTROL_3V3' });
    if (this.phase === 'COMBAT') {
      this.advanceToNextTurn();
    } else {
      this.activeHeroId = heroes.find((h) => h.teamId === 'TEAM_A')?.id ?? null;
    }
  }

  public resetTrainingCombat(): void {
    if (this.matchFormat !== 'TRAINING') return;
    this.dynamicObstacles = [];
    this.isBattleActive = true;
    this.winnerTeam = null;
    this.turnCount = 1;
    this.roundNumber = 1;

    this.heroes.forEach((h) => {
      const cell = h.teamId === 'TEAM_A' ? this.map.duelSpawns.a : this.map.duelSpawns.trainingB;
      this.setHeroGridTile(h, cell.row, cell.col);
      h.facingX = h.teamId === 'TEAM_A' ? 1 : -1;
      h.facingZ = 0;
      h.currentHp = h.maxHp;
      h.state = 'Idle';
      h.hasMovedThisTurn = false;
      h.hasActedThisTurn = false;
      h.skill1CooldownTurns = 0;
      h.passiveIcdTurns = 0;
      h.statuses = [];
      h.basicHitCount = 0;
      h.dragonSeals = 0;
      h.sakuraStacks = 0;
      h.sniperAmmo = 3;
      h.umbrellaPos = null;
      h.butterflyFirstStrikeDone = false;
      h.badgeUsed = false;
      h.badgeConsumed = false;
      h.badgePermanentlyDisabled = false;
      h.spellStacks = 0;
      h.actionGauge = h.teamId === 'TEAM_A' ? 100 : 10;
    });

    const playerHero = this.heroes.find((h) => h.teamId === 'TEAM_A') ?? this.heroes[0];
    this.activeHeroId = playerHero.id;
    this.emit({ type: 'TURN_STARTED', heroId: playerHero.id, roundNumber: this.roundNumber });
  }

  public getEffectiveProcChance(hero: CombatHero, baseChance: number): number {
    if (this.gameContext !== 'ARENA') return baseChance;
    const bonus = hero.badgeId === 'badge_khuc_ca_ngay_cu' ? 0.1 : 0;
    return Math.min(1, baseChance + bonus);
  }

  public isHeroSafetyBadgeActive(hero: CombatHero): boolean {
    if (this.gameContext !== 'ARENA') return false;
    if (hero.badgeId !== 'badge_cam_giac_an_toan' || hero.badgePermanentlyDisabled) return false;
    return this.heroes.some((h) => h.id !== hero.id && h.teamId === hero.teamId && h.state !== 'Defeated');
  }

  public setHeroLockedTarget(heroId: string, targetHeroId: string | null): void {
    const hero = this.heroes.find((h) => h.id === heroId);
    if (hero) {
      hero.lockedTargetId = targetHeroId;
    }
  }

  public activateActiveBadge(heroId?: string): boolean {
    if (this.gameContext !== 'ARENA' || this.phase !== 'COMBAT' || !this.isBattleActive) return false;
    const active = this.getActiveHero();
    if (!active) return false;
    if (heroId && active.id !== heroId) return false;
    if (active.badgeUsed) return false;

    if (active.badgeId === 'badge_sao_doi_ngoi') {
      if (active.hasMovedThisTurn || active.hasActedThisTurn) return false;
      active.badgeUsed = true;
      active.hasMovedThisTurn = true;
      active.hasActedThisTurn = true;
      active.statuses.push(
        { type: 'INVULNERABLE', remainingSec: 4, remainingTurns: 2, magnitude: 1, sourceId: active.id },
        { type: 'IMMOBILIZED', remainingSec: 4, remainingTurns: 2, magnitude: 1, sourceId: active.id }
      );
      this.emit({
        type: 'PASSIVE_TRIGGERED',
        heroId: active.id,
        templateId: active.templateId,
        passiveKey: 'BADGE_SAO_DOI_NGOI',
        casterPos: { x: active.x, y: 0, z: active.z },
        colorHex: 0xfacc15,
      });
      return true;
    }

    if (active.badgeId === 'badge_hoa_hong_mau') {
      if (active.hasActedThisTurn || active.statuses.some((s) => s.type === 'IMMOBILIZED')) return false;
      active.badgeUsed = true;
      active.statuses.push({
        type: 'LIFESTEAL_2X',
        remainingSec: 3,
        remainingTurns: 1,
        magnitude: 2,
        sourceId: active.id,
      });
      this.emit({
        type: 'PASSIVE_TRIGGERED',
        heroId: active.id,
        templateId: active.templateId,
        passiveKey: 'BADGE_HOA_HONG_MAU',
        casterPos: { x: active.x, y: 0, z: active.z },
        colorHex: 0xe11d48,
      });
      return true;
    }

    return false;
  }

  public subscribe(listener: (e: CombatEvent) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private emit(event: CombatEvent): void {
    for (const l of this.listeners) l(event);
  }

  public beginCombat(): void {
    if (this.phase === 'COMBAT') return;
    this.phase = 'COMBAT';
    this.advanceToNextTurn();
  }

  public deployHeroToTile(heroId: string, row: number, col: number): boolean {
    if (this.phase !== 'DEPLOY') return false;
    const hero = this.heroes.find((h) => h.id === heroId && h.teamId === 'TEAM_A');
    if (!hero || !isValidGridCoord(row, col) || !isTeamDeployTile('TEAM_A', row, col)) return false;
    if (this.map.obstacles.some((o) => o.row === row && o.col === col)) return false;

    const occupant = this.heroes.find(
      (h) => h.id !== hero.id && h.teamId === 'TEAM_A' && h.gridRow === row && h.gridCol === col
    );
    if (occupant) {
      occupant.gridRow = hero.gridRow;
      occupant.gridCol = hero.gridCol;
      const ow = gridToWorld(occupant.gridRow, occupant.gridCol);
      occupant.x = ow.x;
      occupant.z = ow.z;
    }
    hero.gridRow = row;
    hero.gridCol = col;
    const w = gridToWorld(row, col);
    hero.x = w.x;
    hero.z = w.z;
    return true;
  }

  public getActiveHero(): CombatHero | null {
    if (!this.activeHeroId) return null;
    return this.heroes.find((h) => h.id === this.activeHeroId && h.state !== 'Defeated') ?? null;
  }

  public getEffectiveMoveTiles(hero: CombatHero): number {
    const base = hero.moveTiles ?? computeHeroMoveTiles(hero.moveSpeed);
    const hasSlow = hero.statuses.some((s) => s.type === 'SLOW');
    return hasSlow ? Math.max(1, base - 1) : base;
  }

  public getEffectiveMoveRange(hero: CombatHero): number {
    return this.getEffectiveMoveTiles(hero) * this.map.tileSize;
  }

  public getSkillCooldownTurns(templateId: string, _slot: 'SKILL_1' = 'SKILL_1'): number {
    const def = CHARACTER_DATABASE[templateId];
    const sk = SKILL_DATABASE[def.skillIds.skill1];
    return Math.max(2, Math.round(sk.cooldownSec / 3.2));
  }

  public getSkillRangeTiles(templateId: string, slot: 'BASIC' | 'SKILL_1'): number {
    const def = CHARACTER_DATABASE[templateId];
    const meters =
      slot === 'BASIC'
        ? def.baseStats.attackRange
        : SKILL_DATABASE[def.skillIds.skill1].rangeMeters;

    if (meters <= 2.5) return 1;
    if (meters <= 4.8) return 2;
    if (meters <= 7.2) return 3;
    if (meters <= 9.2) return 4;
    return 5;
  }

  public getSkillRange(templateId: string, slot: 'BASIC' | 'SKILL_1'): number {
    return this.getSkillRangeTiles(templateId, slot) * this.map.tileSize;
  }

  public getSkillAoeTiles(templateId: string, slot: 'BASIC' | 'SKILL_1'): number {
    if (slot === 'BASIC') return 0;
    if (templateId === 'char_akachi' || templateId === 'char_alan' || templateId === 'char_babara' || templateId === 'char_caroline' || templateId === 'char_minhy') {
      return 1;
    }
    return 0;
  }

  public getSkillAoeRadius(templateId: string, slot: 'SKILL_1'): number {
    return this.getSkillAoeTiles(templateId, slot) * this.map.tileSize;
  }

  public getReachableTiles(heroId: string): ReachableTile[] {
    const hero = this.heroes.find((h) => h.id === heroId && h.state !== 'Defeated');
    if (!hero) return [];

    const maxSteps = this.getEffectiveMoveTiles(hero);
    const start: GridCoord = { row: hero.gridRow, col: hero.gridCol };
    const queue: Array<{ row: number; col: number; dist: number; path: GridCoord[] }> = [
      { row: start.row, col: start.col, dist: 0, path: [start] },
    ];
    const bestDist = new Map<string, number>();
    bestDist.set(`${start.row},${start.col}`, 0);

    const results: ReachableTile[] = [];
    const dirs: Array<[number, number]> = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ];

    while (queue.length > 0) {
      const cur = queue.shift()!;
      if (cur.dist > 0) {
        const occupiedByHero = this.heroes.some(
          (h) => h.id !== hero.id && h.state !== 'Defeated' && h.gridRow === cur.row && h.gridCol === cur.col
        );
        if (!occupiedByHero) {
          results.push({ row: cur.row, col: cur.col, dist: cur.dist, path: cur.path });
        }
      }
      if (cur.dist >= maxSteps) continue;

      for (const [dr, dc] of dirs) {
        const nr = cur.row + dr;
        const nc = cur.col + dc;
        if (!isValidGridCoord(nr, nc)) continue;
        // Static obstacles & enemy dynamic obstacles block traversal; enemies block passing through, allies allow passing through
        if (this.map.obstacles.some((o) => o.row === nr && o.col === nc)) continue;
        if (this.dynamicObstacles.some((d) => d.blocksTeam === hero.teamId && d.gridRow === nr && d.gridCol === nc)) {
          continue;
        }
        const enemyAtTile = this.heroes.some(
          (h) => h.teamId !== hero.teamId && h.state !== 'Defeated' && h.gridRow === nr && h.gridCol === nc
        );
        if (enemyAtTile) continue;

        const key = `${nr},${nc}`;
        const nextDist = cur.dist + 1;
        if ((bestDist.get(key) ?? Infinity) > nextDist) {
          bestDist.set(key, nextDist);
          queue.push({
            row: nr,
            col: nc,
            dist: nextDist,
            path: [...cur.path, { row: nr, col: nc }],
          });
        }
      }
    }

    return results;
  }

  public getTargetableTiles(heroId: string, slot: 'BASIC' | 'SKILL_1'): GridCoord[] {
    const hero = this.heroes.find((h) => h.id === heroId && h.state !== 'Defeated');
    if (!hero) return [];
    const range = this.getSkillRangeTiles(hero.templateId, slot);
    const out: GridCoord[] = [];
    for (let r = 0; r < BOARD_ROWS; r++) {
      for (let c = 0; c < BOARD_COLS; c++) {
        if (this.map.obstacles.some((o) => o.row === r && o.col === c)) continue;
        if (gridDistance({ row: hero.gridRow, col: hero.gridCol }, { row: r, col: c }) <= range) {
          out.push({ row: r, col: c });
        }
      }
    }
    return out;
  }

  public getUpcomingTurnOrder(count = 7): TurnOrderEntry[] {
    const living = this.heroes.filter((h) => h.state !== 'Defeated');
    if (living.length === 0) return [];

    const sim = living.map((h) => ({
      hero: h,
      gauge: h.actionGauge ?? 0,
      speed: h.moveSpeed * 10 + h.attackSpeed * 12,
    }));

    const out: TurnOrderEntry[] = [];
    const active = this.getActiveHero();
    if (active && this.phase === 'COMBAT') {
      out.push({
        heroId: active.id,
        templateId: active.templateId,
        name: active.name,
        teamId: active.teamId,
        isCurrent: true,
      });
    }

    while (out.length < count) {
      let best = sim[0];
      for (const s of sim) {
        if (s.gauge > best.gauge) best = s;
      }
      if (best.gauge < 100) {
        for (const s of sim) s.gauge += s.speed;
        continue;
      }
      best.gauge -= 100;
      if (!(out.length === 1 && active && best.hero.id === active.id && (active.actionGauge ?? 0) >= 100)) {
        out.push({
          heroId: best.hero.id,
          templateId: best.hero.templateId,
          name: best.hero.name,
          teamId: best.hero.teamId,
          isCurrent: false,
        });
      }
    }
    return out.slice(0, count);
  }

  public previewGridMove(heroId: string, row: number, col: number): MovePreview | null {
    const reachable = this.getReachableTiles(heroId);
    const found = reachable.find((t) => t.row === row && t.col === col);
    if (!found) return null;
    const w = gridToWorld(found.row, found.col);
    return {
      row: found.row,
      col: found.col,
      x: w.x,
      y: 0,
      z: w.z,
      distanceTiles: found.dist,
      path: found.path,
    };
  }

  public previewMove(heroId: string, targetX: number, targetZ: number): MovePreview | null {
    const cell = worldToGrid(targetX, targetZ);
    if (!cell) return null;
    return this.previewGridMove(heroId, cell.row, cell.col);
  }

  public moveActiveHeroToTile(row: number, col: number): MovePreview | null {
    const hero = this.getActiveHero();
    if (
      this.phase !== 'COMBAT' ||
      !this.isBattleActive ||
      !hero ||
      hero.hasMovedThisTurn ||
      hero.statuses.some((s) => s.type === 'IMMOBILIZED')
    ) {
      return null;
    }

    const preview = this.previewGridMove(hero.id, row, col);
    if (!preview) return null;

    const from = gridToWorld(hero.gridRow, hero.gridCol);
    this.faceToward(hero, preview.x, preview.z);
    hero.gridRow = preview.row;
    hero.gridCol = preview.col;
    hero.x = preview.x;
    hero.y = 0;
    hero.z = preview.z;
    hero.hasMovedThisTurn = true;
    hero.state = 'Moving';
    hero.stateTimerSec = Math.min(0.85, Math.max(0.32, preview.distanceTiles * 0.2));

    this.emit({
      type: 'HERO_MOVE_ANIM',
      heroId: hero.id,
      from,
      to: { x: preview.x, y: 0, z: preview.z },
      path: preview.path.map((c) => gridToWorld(c.row, c.col)),
      durationSec: hero.stateTimerSec,
    });

    return preview;
  }

  public moveActiveHero(targetX: number, targetZ: number): MovePreview | null {
    const cell = worldToGrid(targetX, targetZ);
    if (!cell) return null;
    return this.moveActiveHeroToTile(cell.row, cell.col);
  }

  public executeActiveAction(
    slot: 'BASIC' | 'SKILL_1',
    target: { targetHeroId?: string; aimCell?: GridCoord; aimPos?: Vec2 }
  ): boolean {
    const hero = this.getActiveHero();
    if (
      this.phase !== 'COMBAT' ||
      !this.isBattleActive ||
      !hero ||
      hero.hasActedThisTurn ||
      hero.statuses.some((s) => s.type === 'IMMOBILIZED')
    ) {
      return false;
    }

    if (slot === 'SKILL_1' && (hero.skill1CooldownTurns ?? 0) > 0) return false;
    if (slot === 'SKILL_1' && hero.templateId === 'char_koichi' && hero.sniperAmmo <= 0) return false;

    const targetHero = target.targetHeroId
      ? this.heroes.find((h) => h.id === target.targetHeroId && h.state !== 'Defeated') ?? null
      : null;

    const aimCell: GridCoord = target.aimCell
      ? target.aimCell
      : targetHero
        ? { row: targetHero.gridRow, col: targetHero.gridCol }
        : target.aimPos
          ? worldToGrid(target.aimPos.x, target.aimPos.z) ?? { row: hero.gridRow, col: hero.gridCol }
          : { row: hero.gridRow, col: hero.gridCol };

    const aimWorld = gridToWorld(aimCell.row, aimCell.col);
    const rangeTiles = this.getSkillRangeTiles(hero.templateId, slot);
    const tileDist = gridDistance({ row: hero.gridRow, col: hero.gridCol }, aimCell);

    const isSelfOrTeamSkill =
      slot === 'SKILL_1' &&
      (hero.templateId === 'char_akachi' ||
        hero.templateId === 'char_angela' ||
        hero.templateId === 'char_babara');
    const isMinhyRecast = slot === 'SKILL_1' && hero.templateId === 'char_minhy' && hero.umbrellaPos !== null;

    if (!isMinhyRecast && !isSelfOrTeamSkill && tileDist > rangeTiles) {
      return false;
    }

    const def = CHARACTER_DATABASE[hero.templateId];
    if (aimCell.row !== hero.gridRow || aimCell.col !== hero.gridCol) {
      this.faceToward(hero, aimWorld.x, aimWorld.z);
    }
    hero.hasActedThisTurn = true;
    hero.state = slot === 'BASIC' ? 'Attacking' : 'Casting';
    hero.stateTimerSec = slot === 'BASIC' ? 0.65 : 1.15;

    const casterPos: Vec3 = { x: hero.x, y: 0, z: hero.z };

    if (slot === 'BASIC') {
      const victim =
        targetHero ??
        this.findLivingHeroAtTile(aimCell.row, aimCell.col, hero.teamId === 'TEAM_A' ? 'TEAM_B' : 'TEAM_A') ??
        this.findClosestEnemyInTileRange(hero, rangeTiles);
      if (!victim) {
        hero.hasActedThisTurn = false;
        return false;
      }
      const basicMeta = this.performBasicAttackTactical(hero, victim);
      const sk = SKILL_DATABASE[def.skillIds.basicAttack];
      this.emit({
        type: 'CINEMATIC_SKILL',
        heroId: hero.id,
        templateId: hero.templateId,
        skillSlot: 'BASIC',
        skillName: sk.name,
        casterPos,
        targetPos: { x: victim.x, y: 0, z: victim.z },
        vfxVariant: basicMeta.vfxVariant,
        colorHex: def.palette.primaryHex,
        radius: 1.4,
        durationSec: 0.65,
      });
    } else {
      const sk = SKILL_DATABASE[def.skillIds.skill1];
      const info = this.castSkill1Tactical(hero, targetHero, aimCell);
      this.emit({
        type: 'CINEMATIC_SKILL',
        heroId: hero.id,
        templateId: hero.templateId,
        skillSlot: 'SKILL_1',
        skillName: sk.name,
        casterPos: { x: hero.x, y: 0, z: hero.z },
        targetPos: { x: info.vfxX, y: 0, z: info.vfxZ },
        secondaryPos: info.secondaryPos,
        vfxVariant: info.vfxVariant,
        colorHex: def.palette.primaryHex,
        isBeam: info.isBeam,
        radius: info.vfxRadius,
        range: info.vfxRange,
        durationSec: 1.2,
      });
    }

    this.checkWinCondition();
    return true;
  }

  public endActiveTurn(): CombatHero | null {
    if (this.phase !== 'COMBAT' || !this.isBattleActive) return null;
    const current = this.getActiveHero();
    if (current) {
      current.state = 'Idle';
      current.hasMovedThisTurn = false;
      current.hasActedThisTurn = false;
      current.skill1CooldownTurns = Math.max(0, (current.skill1CooldownTurns ?? 0) - 1);
      current.passiveIcdTurns = Math.max(0, (current.passiveIcdTurns ?? 0) - 1);
      current.statuses = current.statuses
        .map((s) => ({ ...s, remainingTurns: (s.remainingTurns ?? 1) - 1 }))
        .filter((s) => (s.remainingTurns ?? 0) > 0);
    }

    this.dynamicObstacles = this.dynamicObstacles
      .map((o) => ({ ...o, remainingTurns: (o.remainingTurns ?? 2) - 1 }))
      .filter((o) => (o.remainingTurns ?? 0) > 0);

    return this.advanceToNextTurn();
  }

  public executeAiTurn(): { movedTo: MovePreview | null; actionSlot: 'BASIC' | 'SKILL_1' | 'NONE' } {
    const hero = this.getActiveHero();
    if (this.phase !== 'COMBAT' || !this.isBattleActive || !hero) return { movedTo: null, actionSlot: 'NONE' };

    if (this.matchFormat === 'TRAINING' && hero.teamId === 'TEAM_B' && this.trainingDummyPassive) {
      return { movedTo: null, actionSlot: 'NONE' };
    }

    const enemies = this.heroes.filter((h) => h.teamId !== hero.teamId && h.state !== 'Defeated');
    if (enemies.length === 0) return { movedTo: null, actionSlot: 'NONE' };

    const allies = this.heroes.filter((h) => h.teamId === hero.teamId && h.state !== 'Defeated' && h.id !== hero.id);
    const injuredAlly = allies.slice().sort((a, b) => a.currentHp / a.maxHp - b.currentHp / b.maxHp)[0];

    // Ayumi Passive: Chơi Đùa (swap with critically injured ally)
    if (
      hero.templateId === 'char_ayumi' &&
      (hero.passiveIcdTurns ?? 0) <= 0 &&
      injuredAlly &&
      injuredAlly.currentHp / injuredAlly.maxHp < 0.48 &&
      hero.currentHp / hero.maxHp > 0.55
    ) {
      hero.passiveIcdTurns = 3;
      const r = hero.gridRow;
      const c = hero.gridCol;
      const prevHeroPos: Vec3 = { x: hero.x, y: 0, z: hero.z };
      const prevAllyPos: Vec3 = { x: injuredAlly.x, y: 0, z: injuredAlly.z };
      this.setHeroGridTile(hero, injuredAlly.gridRow, injuredAlly.gridCol);
      this.setHeroGridTile(injuredAlly, r, c);
      this.healHero(hero, injuredAlly, 2 * this.balance.scale.healPerUnit);
      this.emit({
        type: 'PASSIVE_TRIGGERED',
        heroId: hero.id,
        templateId: hero.templateId,
        passiveKey: 'AYUMI_SWAP',
        casterPos: prevHeroPos,
        targetPos: prevAllyPos,
        colorHex: 0xa855f7,
      });
    }

    const target = this.pickAiPriorityTarget(hero, enemies, allies);
    hero.lockedTargetId = target.id;
    const basicTiles = this.getSkillRangeTiles(hero.templateId, 'BASIC');
    const s1Tiles = this.getSkillRangeTiles(hero.templateId, 'SKILL_1');
    const bestAttackTiles = Math.max(basicTiles, (hero.skill1CooldownTurns ?? 0) === 0 ? s1Tiles : basicTiles);

    // Active Arena Badge tactical decision for AI: Star Shift when low HP
    if (
      this.gameContext === 'ARENA' &&
      hero.badgeId === 'badge_sao_doi_ngoi' &&
      !hero.badgeUsed &&
      !hero.hasMovedThisTurn &&
      !hero.hasActedThisTurn &&
      hero.currentHp / hero.maxHp <= 0.42
    ) {
      this.activateActiveBadge(hero.id);
      return { movedTo: null, actionSlot: 'NONE' };
    }

    // Evaluate staying or moving to any reachable tile on 4x10 board
    const candidates: Array<{ row: number; col: number; dist: number }> = [
      { row: hero.gridRow, col: hero.gridCol, dist: 0 },
      ...this.getReachableTiles(hero.id).map((t) => ({ row: t.row, col: t.col, dist: t.dist })),
    ];

    let bestChoice = candidates[0];
    let bestScore = -Infinity;
    const isRanged = hero.role === 'MARKSMAN' || hero.role === 'MAGE' || hero.role === 'SUPPORT';

    for (const c of candidates) {
      const dTarget = gridDistance(c, { row: target.gridRow, col: target.gridCol });
      const nearestEnemy = enemies.reduce(
        (m, e) => Math.min(m, gridDistance(c, { row: e.gridRow, col: e.gridCol })),
        Infinity
      );

      let score = 0;
      if (dTarget <= bestAttackTiles) {
        score += 80;
        if (isRanged) {
          score += nearestEnemy * 8; // Keep safe spacing when ranged
        } else {
          score -= Math.abs(dTarget - 1) * 5;
        }
      } else {
        score -= dTarget * 18;
      }

      if (c.row === 1) score += 2; // Slight preference for central lane mobility
      if (score > bestScore) {
        bestScore = score;
        bestChoice = c;
      }
    }

    let movedTo: MovePreview | null = null;
    if (bestChoice.dist > 0) {
      movedTo = this.moveActiveHeroToTile(bestChoice.row, bestChoice.col);
    }

    // Choose best combat action
    const dNow = gridDistance({ row: hero.gridRow, col: hero.gridCol }, { row: target.gridRow, col: target.gridCol });
    const s1Cd = hero.skill1CooldownTurns ?? 0;
    const anyAllyHurt =
      hero.currentHp < hero.maxHp * 0.88 || allies.some((a) => a.currentHp < a.maxHp * 0.88);

    // Active Arena Badge tactical decision for AI: Blood Rose before attacking when injured
    if (
      this.gameContext === 'ARENA' &&
      hero.badgeId === 'badge_hoa_hong_mau' &&
      !hero.badgeUsed &&
      !hero.hasActedThisTurn &&
      hero.currentHp < hero.maxHp * 0.82 &&
      (dNow <= basicTiles || (s1Cd <= 0 && dNow <= s1Tiles))
    ) {
      this.activateActiveBadge(hero.id);
    }

    let actionSlot: 'BASIC' | 'SKILL_1' | 'NONE' = 'NONE';

    if (hero.templateId === 'char_minhy' && hero.umbrellaPos && s1Cd <= 0) {
      const uc = worldToGrid(hero.umbrellaPos.x, hero.umbrellaPos.z);
      if (uc && this.executeActiveAction('SKILL_1', { aimCell: uc })) {
        actionSlot = 'SKILL_1';
      }
    } else if (
      s1Cd <= 0 &&
      (dNow <= s1Tiles ||
        ((hero.templateId === 'char_angela' || hero.templateId === 'char_babara') && anyAllyHurt))
    ) {
      if (!(hero.templateId === 'char_alan' && hero.dragonSeals < 2 && dNow <= basicTiles)) {
        let aimCell: GridCoord = { row: target.gridRow, col: target.gridCol };
        if (hero.templateId === 'char_minhy') {
          const midCol = Math.max(0, Math.min(BOARD_COLS - 1, Math.round((hero.gridCol + target.gridCol) / 2)));
          aimCell = { row: target.gridRow, col: midCol };
        }
        if (this.executeActiveAction('SKILL_1', { targetHeroId: target.id, aimCell })) {
          actionSlot = 'SKILL_1';
        }
      }
    }

    if (actionSlot === 'NONE' && dNow <= basicTiles) {
      if (this.executeActiveAction('BASIC', { targetHeroId: target.id })) {
        actionSlot = 'BASIC';
      }
    }

    return { movedTo, actionSlot };
  }

  private advanceToNextTurn(): CombatHero | null {
    if (!this.isBattleActive || this.phase !== 'COMBAT') return null;
    const living = this.heroes.filter((h) => h.state !== 'Defeated');
    if (living.length === 0) return null;

    for (let safety = 0; safety < 40; safety++) {
      let best = living[0];
      for (const h of living) {
        if ((h.actionGauge ?? 0) > (best.actionGauge ?? 0)) best = h;
      }
      if ((best.actionGauge ?? 0) < 100) {
        for (const h of living) {
          const slow = h.statuses.find((s) => s.type === 'SLOW');
          const mult = slow ? 1 - Math.min(0.5, slow.magnitude) : 1;
          h.actionGauge = (h.actionGauge ?? 0) + (h.moveSpeed * 10 + h.attackSpeed * 12) * mult;
        }
        continue;
      }

      best.actionGauge = (best.actionGauge ?? 0) - 100;
      this.turnCount += 1;
      const newRound = Math.floor((this.turnCount - 1) / 6) + 1;
      if (newRound > this.roundNumber) {
        this.roundNumber = newRound;
      }

      // 1-turn cycle active badge buffs (INVULNERABLE / IMMOBILIZED) expire as the hero's next turn arrives
      best.statuses = best.statuses.filter(
        (s) => s.type !== 'INVULNERABLE' && s.type !== 'IMMOBILIZED'
      );

      const stunIdx = best.statuses.findIndex((s) => s.type === 'STUN');
      if (stunIdx !== -1) {
        best.statuses[stunIdx].remainingTurns = (best.statuses[stunIdx].remainingTurns ?? 1) - 1;
        best.statuses = best.statuses.filter((s) => (s.remainingTurns ?? 0) > 0);
        best.state = best.statuses.some((s) => s.type === 'STUN') ? 'Stunned' : 'Idle';
        this.emit({ type: 'HERO_SKIPPED_STUN', heroId: best.id });
        continue;
      }

      best.state = 'Idle';
      best.hasMovedThisTurn = false;
      best.hasActedThisTurn = false;
      this.activeHeroId = best.id;
      this.emit({ type: 'TURN_STARTED', heroId: best.id, roundNumber: this.roundNumber });
      return best;
    }

    return null;
  }

  private performBasicAttackTactical(hero: CombatHero, target: CombatHero): { vfxVariant?: string } {
    hero.basicHitCount += 1;
    const u = this.balance.scale.damagePerUnit;
    let dmg = 1 * u;
    let dmgType: DamageType =
      hero.role === 'MAGE' || hero.role === 'SUPPORT' || hero.templateId === 'char_captain'
        ? 'MAGIC'
        : 'PHYSICAL';
    let vfxVariant: string | undefined;

    if (hero.templateId === 'char_alan') {
      hero.dragonSeals = Math.min(3, hero.dragonSeals + 1);
    } else if (hero.templateId === 'char_minhy') {
      hero.sakuraStacks += 1;
      if (hero.basicHitCount % 3 === 0) {
        dmg = 3 * u;
        dmgType = 'TRUE';
        vfxVariant = 'MINHY_TRUE_LANCE';
      } else {
        dmg = 2 * u;
      }
    }

    this.applyDamage(hero, target, dmg, dmgType);

    if (hero.templateId === 'char_babara' && (hero.passiveIcdTurns ?? 0) <= 0) {
      hero.passiveIcdTurns = 2;
      const healedAlly = this.findInjuredAllyOrSelf(hero);
      this.healHero(hero, healedAlly, 1 * this.balance.scale.healPerUnit);
      this.emit({
        type: 'PASSIVE_TRIGGERED',
        heroId: hero.id,
        templateId: hero.templateId,
        passiveKey: 'BABARA_MELODY',
        casterPos: { x: hero.x, y: 0, z: hero.z },
        targetPos: { x: healedAlly.x, y: 0, z: healedAlly.z },
        colorHex: 0xfde047,
      });
    }
    return { vfxVariant };
  }

  private castSkill1Tactical(
    hero: CombatHero,
    target: CombatHero | null,
    aim: GridCoord
  ): {
    vfxX: number;
    vfxZ: number;
    vfxRadius: number;
    vfxRange: number;
    isBeam: boolean;
    vfxVariant?: string;
    secondaryPos?: Vec3;
  } {
    const dmgU = this.balance.scale.damagePerUnit;
    const healU = this.balance.scale.healPerUnit;
    const shieldU = this.balance.scale.shieldPerUnit;
    const cd = this.getSkillCooldownTurns(hero.templateId, 'SKILL_1');
    const aimWorld = gridToWorld(aim.row, aim.col);

    let vfxX = aimWorld.x;
    let vfxZ = aimWorld.z;
    let vfxRadius = Math.max(1.5, this.getSkillAoeRadius(hero.templateId, 'SKILL_1'));
    let vfxRange = this.getSkillRange(hero.templateId, 'SKILL_1');
    let isBeam = false;
    let vfxVariant: string | undefined;
    let secondaryPos: Vec3 | undefined;

    switch (hero.templateId) {
      case 'char_akachi':
        hero.skill1CooldownTurns = cd;
        vfxX = hero.x;
        vfxZ = hero.z;
        vfxVariant = 'AKACHI_FIST_COMBO';
        for (const e of this.getEnemiesInTileRadius(hero.gridRow, hero.gridCol, 1, hero.teamId)) {
          this.applyDamage(hero, e, 3 * dmgU, 'PHYSICAL');
          this.applyStatus(e, { type: 'STUN', remainingSec: 1.0, remainingTurns: 1, magnitude: 1, sourceId: hero.id });
        }
        break;

      case 'char_alan': {
        hero.skill1CooldownTurns = cd;
        const hadFullSeals = hero.dragonSeals >= 3;
        vfxVariant = hadFullSeals ? 'ALAN_DRAGON' : 'ALAN_SLASH';
        secondaryPos = { x: hero.x, y: 0, z: hero.z };
        this.dashHeroTowardTile(hero, aim.row, aim.col, 1);
        vfxX = hero.x;
        vfxZ = hero.z;
        for (const e of this.getEnemiesInTileRadius(hero.gridRow, hero.gridCol, 1, hero.teamId)) {
          this.applyDamage(hero, e, (2 + hero.dragonSeals) * dmgU, 'PHYSICAL');
          if (hadFullSeals) {
            this.applyStatus(e, { type: 'STUN', remainingSec: 1.0, remainingTurns: 1, magnitude: 1, sourceId: hero.id });
          }
        }
        if (hadFullSeals) {
          hero.dragonSeals = 0;
          this.healHero(hero, hero, 1 * healU);
        }
        break;
      }

      case 'char_angela': {
        hero.skill1CooldownTurns = cd;
        const ally = this.findInjuredAllyOrSelf(hero);
        this.applyStatus(ally, { type: 'SHIELD', remainingSec: 4, remainingTurns: 2, magnitude: 2 * shieldU, sourceId: hero.id });
        secondaryPos = { x: hero.x, y: 0, z: hero.z };
        vfxX = ally.x;
        vfxZ = ally.z;
        vfxRadius = 2.0;
        vfxVariant = 'ANGELA_AEGIS';
        break;
      }

      case 'char_ayumi': {
        hero.skill1CooldownTurns = cd;
        const victim = target ?? this.findLivingHeroAtTile(aim.row, aim.col, hero.teamId === 'TEAM_A' ? 'TEAM_B' : 'TEAM_A');
        if (victim) {
          vfxX = victim.x;
          vfxZ = victim.z;
          this.applyDamage(hero, victim, 1 * dmgU, 'MAGIC');
          this.applyStatus(victim, { type: 'STUN', remainingSec: 1, remainingTurns: 1, magnitude: 1, sourceId: hero.id });
        }
        break;
      }

      case 'char_babara': {
        hero.skill1CooldownTurns = cd;
        const enemies = this.getEnemiesInTileRadius(aim.row, aim.col, 1, hero.teamId).slice(0, 2);
        for (const e of enemies) {
          this.applyDamage(hero, e, 1 * dmgU, 'MAGIC');
          this.applyStatus(e, { type: 'SLOW', remainingSec: 2, remainingTurns: 2, magnitude: 0.25, sourceId: hero.id });
        }
        for (const ally of this.heroes.filter((h) => h.teamId === hero.teamId && h.state !== 'Defeated')) {
          this.healHero(hero, ally, 3 * healU);
        }
        break;
      }

      case 'char_butterfly': {
        hero.skill1CooldownTurns = cd;
        const victim = target ?? this.findLivingHeroAtTile(aim.row, aim.col, hero.teamId === 'TEAM_A' ? 'TEAM_B' : 'TEAM_A');
        if (victim) {
          secondaryPos = { x: hero.x, y: 0, z: hero.z };
          this.dashHeroTowardTile(hero, victim.gridRow, victim.gridCol, 2);
          vfxX = victim.x;
          vfxZ = victim.z;
          const isFirst = !hero.butterflyFirstStrikeDone;
          vfxVariant = isFirst ? 'BUTTERFLY_FIRST' : 'BUTTERFLY_REPEAT';
          const dmg = (isFirst ? 3 : 2) * dmgU;
          hero.butterflyFirstStrikeDone = true;
          this.applyDamage(hero, victim, dmg, 'PHYSICAL');
        }
        break;
      }

      case 'char_captain': {
        hero.skill1CooldownTurns = cd;
        const fallenAllies = this.heroes.filter((h) => h.teamId === hero.teamId && h.state === 'Defeated').length;
        const dmg = (2 + fallenAllies) * dmgU;
        isBeam = true;
        vfxVariant = fallenAllies > 0 ? 'CAPTAIN_OVERDRIVE' : 'CAPTAIN_BEAM';
        vfxRange = this.getSkillRange(hero.templateId, 'SKILL_1');
        for (const e of this.getEnemiesAlongRowOrLine(hero, aim, dmgU > 0 ? 4 : 4)) {
          this.applyDamage(hero, e, dmg, 'MAGIC');
        }
        break;
      }

      case 'char_caroline':
        hero.skill1CooldownTurns = cd;
        secondaryPos = { x: hero.x, y: 0, z: hero.z };
        this.dashHeroTowardTile(hero, aim.row, aim.col, 1);
        vfxX = hero.x;
        vfxZ = hero.z;
        for (const e of this.getEnemiesInTileRadius(hero.gridRow, hero.gridCol, 1, hero.teamId)) {
          this.applyDamage(hero, e, 3 * dmgU, 'PHYSICAL');
        }
        break;

      case 'char_koichi':
        hero.skill1CooldownTurns = cd;
        if (hero.sniperAmmo > 0) {
          hero.sniperAmmo -= 1;
          isBeam = true;
          const victim = target ?? this.findLivingHeroAtTile(aim.row, aim.col, hero.teamId === 'TEAM_A' ? 'TEAM_B' : 'TEAM_A');
          if (victim) {
            vfxX = victim.x;
            vfxZ = victim.z;
            this.applyDamage(hero, victim, 4 * dmgU, 'PHYSICAL');
          }
        }
        break;

      case 'char_minhy':
        if (!hero.umbrellaPos) {
          const valid = this.findNearestFreeTile(aim.row, aim.col);
          const uw = gridToWorld(valid.row, valid.col);
          hero.umbrellaPos = { x: uw.x, z: uw.z };
          hero.skill1CooldownTurns = 1;
          this.dynamicObstacles.push({
            id: `umbrella_${++this.idCounter}`,
            x: uw.x,
            y: 0,
            z: uw.z,
            gridRow: valid.row,
            gridCol: valid.col,
            radius: 1.15,
            remainingSec: 12,
            remainingTurns: 4,
            blocksTeam: hero.teamId === 'TEAM_A' ? 'TEAM_B' : 'TEAM_A',
            ownerId: hero.id,
          });
          vfxX = uw.x;
          vfxZ = uw.z;
          vfxRadius = 1.6;
          vfxVariant = 'MINHY_PLACE';
        } else {
          secondaryPos = { x: hero.x, y: 0, z: hero.z };
          const uCell = worldToGrid(hero.umbrellaPos.x, hero.umbrellaPos.z) ?? { row: hero.gridRow, col: hero.gridCol };
          this.setHeroGridTile(hero, uCell.row, uCell.col);
          hero.umbrellaPos = null;
          this.dynamicObstacles = this.dynamicObstacles.filter((o) => o.ownerId !== hero.id);
          hero.skill1CooldownTurns = cd;
          vfxX = hero.x;
          vfxZ = hero.z;
          const isCharmTier = hero.sakuraStacks >= 3;
          vfxVariant = isCharmTier ? 'MINHY_CHARM' : 'MINHY_RECAST';
          for (const e of this.getEnemiesInTileRadius(hero.gridRow, hero.gridCol, 1, hero.teamId)) {
            this.applyDamage(hero, e, (isCharmTier ? 2 : 4) * dmgU, 'MAGIC');
            if (isCharmTier) {
              this.applyStatus(e, { type: 'CHARM_WEAKEN', remainingSec: 3, remainingTurns: 2, magnitude: 0.66, sourceId: hero.id });
            }
          }
          hero.sakuraStacks = 0;
        }
        break;
    }

    return { vfxX, vfxZ, vfxRadius, vfxRange, isBeam, vfxVariant, secondaryPos };
  }

  private applyDamage(
    source: CombatHero,
    target: CombatHero,
    rawDamage: number,
    damageType: DamageType,
    opts?: { isBadgeProc?: boolean }
  ): void {
    if (target.state === 'Defeated') return;

    // 05 Thời Khắc Sao Đổi Ngôi: Bất tử (miễn nhiễm mọi nguồn sát thương)
    if (this.gameContext === 'ARENA' && target.statuses.some((s) => s.type === 'INVULNERABLE')) {
      this.emit({
        type: 'DAMAGE_APPLIED',
        sourceId: source.id,
        targetId: target.id,
        amount: 0,
        damageType,
        blockedByShield: 0,
        invulnerableBlocked: true,
      });
      return;
    }

    const evasion = target.statuses.find((s) => s.type === 'EVASION_BUFF');
    if (evasion && this.rng() < evasion.magnitude) {
      this.emit({
        type: 'DAMAGE_APPLIED',
        sourceId: source.id,
        targetId: target.id,
        amount: 0,
        damageType,
        blockedByShield: 0,
        evaded: true,
      });
      return;
    }

    const isArena = this.gameContext === 'ARENA';
    const dmgU = this.balance.scale.damagePerUnit;
    let adjustedRaw = rawDamage;

    // 03 Máu Lạnh: +1 ST trực tiếp vào sát thương cơ bản
    if (isArena && source.badgeId === 'badge_mau_lanh' && !opts?.isBadgeProc && adjustedRaw > 0) {
      adjustedRaw += 1 * dmgU;
    }

    // 10 Cảm Giác An Toàn: 50% Chí mạng (x2 ST) khi còn đồng đội sống và chưa ai gục ngã
    let isCrit = false;
    if (
      isArena &&
      !opts?.isBadgeProc &&
      adjustedRaw > 0 &&
      this.isHeroSafetyBadgeActive(source) &&
      this.rng() < 0.5
    ) {
      adjustedRaw *= 2;
      isCrit = true;
    }

    // 12 Khiên Thép Chống Đạn: Giảm 1 ST (tối thiểu 1 ST) với Vật lý >= 2 ST
    if (isArena && target.badgeId === 'badge_khien_thep' && damageType === 'PHYSICAL' && adjustedRaw >= 2 * dmgU) {
      adjustedRaw = Math.max(1 * dmgU, adjustedRaw - 1 * dmgU);
    }

    // 13 Áo Choàng Kháng Ma: Giảm 1 ST (tối thiểu 1 ST) với Phép thuật >= 2 ST
    if (
      isArena &&
      target.badgeId === 'badge_ao_choang_khang_ma' &&
      damageType === 'MAGIC' &&
      adjustedRaw >= 2 * dmgU
    ) {
      adjustedRaw = Math.max(1 * dmgU, adjustedRaw - 1 * dmgU);
    }

    const charm = source.statuses.find((s) => s.type === 'CHARM_WEAKEN');
    let finalDmg = charm ? adjustedRaw * (1 - charm.magnitude) : adjustedRaw;

    if (damageType === 'PHYSICAL') {
      finalDmg *= this.balance.combat.armorConstant / (this.balance.combat.armorConstant + target.def);
    } else if (damageType === 'MAGIC') {
      finalDmg *= this.balance.combat.armorConstant / (this.balance.combat.armorConstant + target.mdef);
    }
    finalDmg = Math.max(1, Math.round(finalDmg));

    let remaining = finalDmg;
    let blockedByShield = 0;
    for (const s of target.statuses) {
      if (s.type === 'SHIELD' && s.magnitude > 0 && remaining > 0) {
        const absorb = Math.min(s.magnitude, remaining);
        s.magnitude -= absorb;
        remaining -= absorb;
        blockedByShield += absorb;
      }
    }
    target.statuses = target.statuses.filter((s) => s.type !== 'SHIELD' || s.magnitude > 0);

    target.currentHp = Math.max(0, target.currentHp - remaining);
    source.damageDealt += remaining;
    target.recoilTimerSec = 0.25;

    this.emit({
      type: 'DAMAGE_APPLIED',
      sourceId: source.id,
      targetId: target.id,
      amount: remaining,
      damageType,
      blockedByShield,
      isCrit,
      elevationMod: 'EVEN',
    });

    // 06 Hoa Hồng Máu: Hấp huyết x2 HP trên sát thương gây ra (1 ST = 2 HP; 2 ST = 4 HP)
    if (
      isArena &&
      remaining > 0 &&
      source.state !== 'Defeated' &&
      source.statuses.some((s) => s.type === 'LIFESTEAL_2X')
    ) {
      this.healHero(source, source, remaining * 2 * this.balance.scale.healPerUnit);
    }

    // 11 Nhật Ký Ma Pháp: Chịu đòn Chí mạng tích 1 tầng Thần Chú
    if (isArena && isCrit && target.currentHp > 0 && target.badgeId === 'badge_nhat_ky_ma_phap') {
      this.gainSpellStack(target, source);
    }

    this.triggerOnHitPassives(source, target);

    if (target.currentHp <= 0) {
      this.handleHeroDefeated(target, source);
    }
  }

  private gainSpellStack(bearer: CombatHero, fallbackEnemy?: CombatHero): void {
    if (this.gameContext !== 'ARENA' || bearer.state === 'Defeated' || bearer.badgeId !== 'badge_nhat_ky_ma_phap') {
      return;
    }
    bearer.spellStacks += 1;
    if (bearer.spellStacks < 3) return;

    bearer.spellStacks = 0;
    const locked = bearer.lockedTargetId
      ? this.heroes.find((h) => h.id === bearer.lockedTargetId && h.teamId !== bearer.teamId && h.state !== 'Defeated')
      : undefined;
    const fallbackValid =
      fallbackEnemy && fallbackEnemy.teamId !== bearer.teamId && fallbackEnemy.state !== 'Defeated'
        ? fallbackEnemy
        : undefined;
    const nearest = this.findClosestEnemyInTileRange(bearer, 99);
    const victim = locked ?? fallbackValid ?? nearest;
    if (!victim) return;

    this.emit({
      type: 'PASSIVE_TRIGGERED',
      heroId: bearer.id,
      templateId: bearer.templateId,
      passiveKey: 'BADGE_NHAT_KY_MA_PHAP',
      casterPos: { x: bearer.x, y: 0, z: bearer.z },
      targetPos: { x: victim.x, y: 0, z: victim.z },
      colorHex: 0xc084fc,
    });
    this.applyDamage(bearer, victim, 2 * this.balance.scale.damagePerUnit, 'MAGIC', { isBadgeProc: true });
  }

  private triggerOnHitPassives(attacker: CombatHero, defender: CombatHero): void {
    if (defender.currentHp <= 0 || (defender.passiveIcdTurns ?? 0) > 0) return;

    if (defender.templateId === 'char_akachi' && defender.currentHp / defender.maxHp < 0.4) {
      defender.passiveIcdTurns = 3;
      this.applyStatus(defender, { type: 'SHIELD', remainingSec: 3, remainingTurns: 2, magnitude: 1 * this.balance.scale.shieldPerUnit, sourceId: defender.id });
      this.emit({
        type: 'PASSIVE_TRIGGERED',
        heroId: defender.id,
        templateId: defender.templateId,
        passiveKey: 'AKACHI_IRON_WILL',
        casterPos: { x: defender.x, y: 0, z: defender.z },
        colorHex: 0xf59e0b,
      });
    } else if (defender.templateId === 'char_alan' && defender.dragonSeals > 0) {
      defender.passiveIcdTurns = 3;
      this.applyStatus(defender, { type: 'CC_IMMUNE', remainingSec: 2, remainingTurns: 2, magnitude: 1, sourceId: defender.id });
      this.healHero(defender, defender, 1 * this.balance.scale.healPerUnit);
      this.emit({
        type: 'PASSIVE_TRIGGERED',
        heroId: defender.id,
        templateId: defender.templateId,
        passiveKey: 'ALAN_SEAL_HEAL',
        casterPos: { x: defender.x, y: 0, z: defender.z },
        colorHex: 0xeab308,
      });
    } else if (
      defender.templateId === 'char_koichi' &&
      gridDistance({ row: attacker.gridRow, col: attacker.gridCol }, { row: defender.gridRow, col: defender.gridCol }) <= 2
    ) {
      defender.passiveIcdTurns = 2;
      this.applyDamage(defender, attacker, 2 * this.balance.scale.damagePerUnit, 'PHYSICAL');
      this.emit({
        type: 'PASSIVE_TRIGGERED',
        heroId: defender.id,
        templateId: defender.templateId,
        passiveKey: 'KOICHI_TRAP',
        casterPos: { x: defender.x, y: 0, z: defender.z },
        targetPos: { x: attacker.x, y: 0, z: attacker.z },
        colorHex: 0x3b82f6,
      });
    } else if (defender.templateId === 'char_caroline') {
      defender.passiveIcdTurns = 2;
      this.applyStatus(defender, {
        type: 'EVASION_BUFF',
        remainingSec: 2,
        remainingTurns: 2,
        magnitude: this.getEffectiveProcChance(defender, 0.35),
        sourceId: defender.id,
      });
      this.emit({
        type: 'PASSIVE_TRIGGERED',
        heroId: defender.id,
        templateId: defender.templateId,
        passiveKey: 'CAROLINE_EVADE',
        casterPos: { x: defender.x, y: 0, z: defender.z },
        colorHex: 0xf472b6,
      });
    } else if (defender.templateId === 'char_captain') {
      defender.passiveIcdTurns = 2;
      this.applyStatus(defender, { type: 'SHIELD', remainingSec: 3, remainingTurns: 2, magnitude: 1 * this.balance.scale.shieldPerUnit, sourceId: defender.id });
      this.emit({
        type: 'PASSIVE_TRIGGERED',
        heroId: defender.id,
        templateId: defender.templateId,
        passiveKey: 'CAPTAIN_SHIELD',
        casterPos: { x: defender.x, y: 0, z: defender.z },
        colorHex: 0x06b6d4,
      });
    } else if (defender.templateId === 'char_minhy' && defender.sakuraStacks > 0) {
      defender.passiveIcdTurns = 2;
      this.applyStatus(defender, {
        type: 'EVASION_BUFF',
        remainingSec: 2,
        remainingTurns: 2,
        magnitude: this.getEffectiveProcChance(defender, 0.3),
        sourceId: defender.id,
      });
      this.emit({
        type: 'PASSIVE_TRIGGERED',
        heroId: defender.id,
        templateId: defender.templateId,
        passiveKey: 'MINHY_GUARD',
        casterPos: { x: defender.x, y: 0, z: defender.z },
        colorHex: 0xfb7185,
      });
    }
  }

  private handleHeroDefeated(victim: CombatHero, killer: CombatHero): void {
    victim.state = 'Defeated';
    victim.currentHp = 0;
    killer.kills += 1;

    // 10 Cảm Giác An Toàn: Mất hiệu ứng vĩnh viễn ngay khi 1 đồng đội bị hạ gục
    if (this.gameContext === 'ARENA') {
      for (const ally of this.heroes) {
        if (ally.id !== victim.id && ally.teamId === victim.teamId && ally.badgeId === 'badge_cam_giac_an_toan') {
          ally.badgePermanentlyDisabled = true;
        }
      }
    }

    this.emit({ type: 'HERO_DEFEATED', heroId: victim.id, killerId: killer.id });

    if (killer.templateId === 'char_koichi') {
      killer.sniperAmmo = Math.min(3, killer.sniperAmmo + 1);
      this.emit({
        type: 'PASSIVE_TRIGGERED',
        heroId: killer.id,
        templateId: killer.templateId,
        passiveKey: 'KOICHI_RELOAD',
        casterPos: { x: killer.x, y: 0, z: killer.z },
        targetPos: { x: victim.x, y: 0, z: victim.z },
        colorHex: 0xfacc15,
      });
    }
    if (killer.templateId === 'char_butterfly' && (killer.passiveIcdTurns ?? 0) <= 0) {
      killer.passiveIcdTurns = 2;
      this.healHero(killer, killer, 1 * this.balance.scale.healPerUnit);
      this.emit({
        type: 'PASSIVE_TRIGGERED',
        heroId: killer.id,
        templateId: killer.templateId,
        passiveKey: 'BUTTERFLY_ASSASSIN',
        casterPos: { x: killer.x, y: 0, z: killer.z },
        colorHex: 0x38bdf8,
      });
    }
    if (victim.templateId === 'char_angela') {
      const retributionDmg = Math.max(1, Math.round((2 / 3) * this.balance.scale.damagePerUnit));
      this.emit({
        type: 'PASSIVE_TRIGGERED',
        heroId: victim.id,
        templateId: victim.templateId,
        passiveKey: 'ANGELA_RETRIBUTION',
        casterPos: { x: victim.x, y: 0, z: victim.z },
        colorHex: 0xfef08a,
      });
      for (const e of this.getEnemiesInTileRadius(victim.gridRow, victim.gridCol, 1, victim.teamId)) {
        this.applyDamage(victim, e, retributionDmg, 'MAGIC');
      }
    }
  }

  private healHero(source: CombatHero, target: CombatHero, amount: number): void {
    if (target.state === 'Defeated') return;
    let totalHeal = amount;
    // 04 Đóa Hoa Của Thiếu Nữ: +1 HP mỗi khi nhận hồi máu
    if (this.gameContext === 'ARENA' && target.badgeId === 'badge_doa_hoa_thieu_nu' && totalHeal > 0) {
      totalHeal += 1 * this.balance.scale.healPerUnit;
    }
    const prev = target.currentHp;
    target.currentHp = Math.min(target.maxHp, target.currentHp + totalHeal);
    const healed = target.currentHp - prev;
    if (healed > 0) {
      source.healingDone += healed;
      this.emit({ type: 'HEAL_APPLIED', sourceId: source.id, targetId: target.id, amount: healed });
    }
  }

  private healLowestAlly(source: CombatHero, amount: number): void {
    this.healHero(source, this.findInjuredAllyOrSelf(source), amount);
  }

  private applyStatus(target: CombatHero, status: StatusEffect): void {
    if (target.state === 'Defeated') return;
    if (status.type === 'STUN' && target.statuses.some((s) => s.type === 'CC_IMMUNE')) return;

    const isArena = this.gameContext === 'ARENA';
    const isHardCc = status.type === 'STUN' || status.type === 'CHARM_WEAKEN';
    const isNegativeCc = isHardCc || status.type === 'SLOW';

    // 07 Ngọc Băng Tinh Khiết: Miễn nhiễm 1 lần khống chế và tự tạo 1 lớp Giáp
    if (isArena && isHardCc && target.badgeId === 'badge_ngoc_bang' && !target.badgeConsumed) {
      target.badgeConsumed = true;
      this.emit({
        type: 'PASSIVE_TRIGGERED',
        heroId: target.id,
        templateId: target.templateId,
        passiveKey: 'BADGE_NGOC_BANG',
        casterPos: { x: target.x, y: 0, z: target.z },
        colorHex: 0x38bdf8,
      });
      this.applyStatus(target, {
        type: 'SHIELD',
        remainingSec: 3,
        remainingTurns: 2,
        magnitude: 1 * this.balance.scale.shieldPerUnit,
        sourceId: target.id,
      });
      return;
    }

    // 08 Thư Tình Ở Phương Xa: +1 độ bền mỗi khi nhận khiên / lá chắn
    let finalStatus = status;
    if (isArena && status.type === 'SHIELD' && target.badgeId === 'badge_thu_tinh') {
      finalStatus = {
        ...status,
        magnitude: status.magnitude + 1 * this.balance.scale.shieldPerUnit,
      };
    }

    target.statuses.push(finalStatus);
    if (finalStatus.type === 'STUN') {
      target.state = 'Stunned';
    }

    // 11 Nhật Ký Ma Pháp: Chịu hiệu ứng bất lợi tích 1 tầng Thần Chú
    if (isArena && isNegativeCc && target.badgeId === 'badge_nhat_ky_ma_phap') {
      const attacker = this.heroes.find((h) => h.id === finalStatus.sourceId);
      this.gainSpellStack(target, attacker);
    }
  }

  private applyKnockbackTiles(source: CombatHero, target: CombatHero, tiles: number): void {
    if (target.state === 'Defeated') return;
    if (target.statuses.some((s) => s.type === 'CC_IMMUNE')) return;

    const isArena = this.gameContext === 'ARENA';
    if (isArena && target.badgeId === 'badge_ngoc_bang' && !target.badgeConsumed) {
      target.badgeConsumed = true;
      this.emit({
        type: 'PASSIVE_TRIGGERED',
        heroId: target.id,
        templateId: target.templateId,
        passiveKey: 'BADGE_NGOC_BANG',
        casterPos: { x: target.x, y: 0, z: target.z },
        colorHex: 0x38bdf8,
      });
      this.applyStatus(target, {
        type: 'SHIELD',
        remainingSec: 3,
        remainingTurns: 2,
        magnitude: 1 * this.balance.scale.shieldPerUnit,
        sourceId: target.id,
      });
      return;
    }

    const dr = Math.sign(target.gridRow - source.gridRow);
    const dc = Math.sign(target.gridCol - source.gridCol);
    const nr = target.gridRow + dr * tiles;
    const nc = target.gridCol + dc * tiles;
    if (this.isTileFree(nr, nc, target.id)) {
      this.setHeroGridTile(target, nr, nc);
    }

    if (isArena && target.badgeId === 'badge_nhat_ky_ma_phap') {
      this.gainSpellStack(target, source);
    }
  }

  private checkWinCondition(): void {
    if (this.matchFormat === 'TRAINING') {
      // Auto-revive heroes in Training Arena so combo practice never terminates abruptly
      for (const h of this.heroes) {
        if (h.state === 'Defeated' || h.currentHp <= 0) {
          h.state = 'Idle';
          h.currentHp = h.maxHp;
          h.statuses = [];
          this.emit({ type: 'HEAL_APPLIED', sourceId: h.id, targetId: h.id, amount: h.maxHp });
        }
      }
      return;
    }
    const aliveA = this.heroes.some((h) => h.teamId === 'TEAM_A' && h.state !== 'Defeated');
    const aliveB = this.heroes.some((h) => h.teamId === 'TEAM_B' && h.state !== 'Defeated');
    if (!aliveA || !aliveB) {
      this.isBattleActive = false;
      this.winnerTeam = aliveA ? 'TEAM_A' : 'TEAM_B';
      this.emit({ type: 'MATCH_ENDED', winnerTeam: this.winnerTeam, durationSec: this.matchElapsedSec });
    }
  }

  private pickAiPriorityTarget(hero: CombatHero, enemies: CombatHero[], allies: CombatHero[]): CombatHero {
    if (hero.role === 'ASSASSIN') {
      const priorityBonus = 4 * this.balance.scale.hpPerUnit;
      return enemies
        .slice()
        .sort((a, b) => {
          const sa = a.currentHp - (a.role === 'MARKSMAN' || a.role === 'MAGE' || a.role === 'SUPPORT' ? priorityBonus : 0);
          const sb = b.currentHp - (b.role === 'MARKSMAN' || b.role === 'MAGE' || b.role === 'SUPPORT' ? priorityBonus : 0);
          return sa - sb;
        })[0];
    }
    if (hero.role === 'TANKER') {
      const squishy = allies.find((a) => a.role === 'MARKSMAN' || a.role === 'MAGE' || a.role === 'SUPPORT');
      if (squishy) {
        return enemies
          .slice()
          .sort(
            (a, b) =>
              gridDistance({ row: a.gridRow, col: a.gridCol }, { row: squishy.gridRow, col: squishy.gridCol }) -
              gridDistance({ row: b.gridRow, col: b.gridCol }, { row: squishy.gridRow, col: squishy.gridCol })
          )[0];
      }
    }
    return enemies
      .slice()
      .sort(
        (a, b) =>
          gridDistance({ row: a.gridRow, col: a.gridCol }, { row: hero.gridRow, col: hero.gridCol }) -
          gridDistance({ row: b.gridRow, col: b.gridCol }, { row: hero.gridRow, col: hero.gridCol })
      )[0];
  }

  private faceToward(hero: CombatHero, tx: number, tz: number): void {
    const dx = tx - hero.x;
    const dz = tz - hero.z;
    const len = Math.hypot(dx, dz) || 1;
    hero.facingX = dx / len;
    hero.facingZ = dz / len;
  }

  private setHeroGridTile(hero: CombatHero, row: number, col: number): void {
    hero.gridRow = row;
    hero.gridCol = col;
    const w = gridToWorld(row, col);
    hero.x = w.x;
    hero.y = 0;
    hero.z = w.z;
  }

  private isTileFree(row: number, col: number, ignoreHeroId?: string): boolean {
    if (!isValidGridCoord(row, col)) return false;
    if (this.map.obstacles.some((o) => o.row === row && o.col === col)) return false;
    if (this.heroes.some((h) => h.id !== ignoreHeroId && h.state !== 'Defeated' && h.gridRow === row && h.gridCol === col)) {
      return false;
    }
    return true;
  }

  private findNearestFreeTile(row: number, col: number): GridCoord {
    if (this.isTileFree(row, col)) return { row, col };
    for (let d = 1; d <= 3; d++) {
      for (let r = 0; r < BOARD_ROWS; r++) {
        for (let c = 0; c < BOARD_COLS; c++) {
          if (gridDistance({ row, col }, { row: r, col: c }) === d && this.isTileFree(r, c)) {
            return { row: r, col: c };
          }
        }
      }
    }
    return { row, col };
  }

  private getEnemiesInTileRadius(row: number, col: number, radiusTiles: number, myTeam: TeamId): CombatHero[] {
    return this.heroes.filter(
      (h) =>
        h.teamId !== myTeam &&
        h.state !== 'Defeated' &&
        Math.max(Math.abs(h.gridRow - row), Math.abs(h.gridCol - col)) <= radiusTiles
    );
  }

  private getEnemiesAlongRowOrLine(hero: CombatHero, aim: GridCoord, rangeTiles: number): CombatHero[] {
    const dr = Math.sign(aim.row - hero.gridRow);
    const dc = Math.sign(aim.col - hero.gridCol) || (hero.teamId === 'TEAM_A' ? 1 : -1);
    return this.heroes.filter((h) => {
      if (h.teamId === hero.teamId || h.state === 'Defeated') return false;
      const dist = gridDistance({ row: hero.gridRow, col: hero.gridCol }, { row: h.gridRow, col: h.gridCol });
      if (dist > rangeTiles) return false;
      if (dr === 0) {
        return h.gridRow === hero.gridRow && Math.sign(h.gridCol - hero.gridCol) === dc;
      }
      return Math.sign(h.gridCol - hero.gridCol) === dc || h.gridRow === aim.row;
    });
  }

  private findLivingHeroAtTile(row: number, col: number, teamId: TeamId): CombatHero | null {
    return (
      this.heroes.find((h) => h.teamId === teamId && h.state !== 'Defeated' && h.gridRow === row && h.gridCol === col) ??
      null
    );
  }

  private findClosestEnemyInTileRange(hero: CombatHero, rangeTiles: number): CombatHero | null {
    const enemies = this.heroes.filter(
      (h) =>
        h.teamId !== hero.teamId &&
        h.state !== 'Defeated' &&
        gridDistance({ row: hero.gridRow, col: hero.gridCol }, { row: h.gridRow, col: h.gridCol }) <= rangeTiles
    );
    return (
      enemies.sort(
        (a, b) =>
          gridDistance({ row: hero.gridRow, col: hero.gridCol }, { row: a.gridRow, col: a.gridCol }) -
          gridDistance({ row: hero.gridRow, col: hero.gridCol }, { row: b.gridRow, col: b.gridCol })
      )[0] ?? null
    );
  }

  private findInjuredAllyOrSelf(hero: CombatHero): CombatHero {
    const allies = this.heroes.filter((h) => h.teamId === hero.teamId && h.state !== 'Defeated');
    return allies.sort((a, b) => a.currentHp / a.maxHp - b.currentHp / b.maxHp)[0] ?? hero;
  }

  private dashHeroTowardTile(hero: CombatHero, targetRow: number, targetCol: number, maxSteps: number): void {
    let curRow = hero.gridRow;
    let curCol = hero.gridCol;
    for (let s = 0; s < maxSteps; s++) {
      const dr = Math.sign(targetRow - curRow);
      const dc = Math.sign(targetCol - curCol);
      const tries: Array<[number, number]> = [];
      if (dc !== 0) tries.push([curRow, curCol + dc]);
      if (dr !== 0) tries.push([curRow + dr, curCol]);
      const next = tries.find(([r, c]) => this.isTileFree(r, c, hero.id));
      if (!next) break;
      curRow = next[0];
      curCol = next[1];
    }
    this.setHeroGridTile(hero, curRow, curCol);
  }

  private dashHeroAwayFromTile(hero: CombatHero, threatRow: number, threatCol: number, steps: number): void {
    const dc = Math.sign(hero.gridCol - threatCol) || (hero.teamId === 'TEAM_A' ? -1 : 1);
    const dr = Math.sign(hero.gridRow - threatRow);
    let curRow = hero.gridRow;
    let curCol = hero.gridCol;
    for (let s = 0; s < steps; s++) {
      const tries: Array<[number, number]> = [
        [curRow, curCol + dc],
        [curRow + dr, curCol],
      ];
      const next = tries.find(([r, c]) => this.isTileFree(r, c, hero.id));
      if (!next) break;
      curRow = next[0];
      curCol = next[1];
    }
    this.setHeroGridTile(hero, curRow, curCol);
  }
}
