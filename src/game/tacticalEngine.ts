import { DEFAULT_BALANCE_CONFIG, type BalanceConfig } from './balanceConfig';
import { CHARACTER_DATABASE, getBaseHpByRole, isMysticForestHero, SKILL_DATABASE } from './characterDatabase';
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
import {
  isThreeVsThreeFormat,
  type ArenaBadgeId,
  type BoardTrap,
  type CombatEvent,
  type CombatHero,
  type DamageType,
  type DynamicObstacle,
  type GameModeContext,
  type GridCoord,
  type LightPathTile,
  type MatchFormat,
  type StarfallZone,
  type StatusEffect,
  type TacticalMatchMode,
  type TacticalPhase,
  type TeamId,
  type Vec2,
  type Vec3,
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

function buildCombatHero(
  templateId: string,
  teamId: TeamId,
  idx: number,
  cell: GridCoord,
  isPlayerControlled: boolean,
  balance: BalanceConfig,
  badgeId: ArenaBadgeId | null
): CombatHero {
  const def = CHARACTER_DATABASE[templateId];
  if (!def) throw new Error(`Unknown hero templateId: ${templateId}`);
  const bonusHp = badgeId === 'badge_truong_sinh' ? 2 * balance.scale.hpPerUnit : 0;
  const maxHp = getBaseHpByRole(def.role) * balance.scale.hpPerUnit + bonusHp;
  const world = gridToWorld(cell.row, cell.col);
  const bonusMove = badgeId === 'badge_buoc_chan_than_toc' ? 1 : 0;
  const moveTiles = computeHeroMoveTiles(def.baseStats.moveSpeed) + bonusMove;
  return {
    id: `${teamId}_${idx}_${templateId}`,
    templateId,
    name: def.name,
    teamId,
    role: def.role,
    isPlayerControlled,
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
    hasUsedPassiveThisTurn: false,
    skill1CooldownTurns: 0,
    passiveIcdTurns: 0,
    actionGauge: idx * 8 + (teamId === 'TEAM_A' ? 12 : 4),
    basicHitCount: 0,
    dragonSeals: 0,
    dragonProcs: 0,
    sakuraStacks: 0,
    s1CastCount: 0,
    babaraCastCount: 0,
    butterflyPursuitStacks: 0,
    damagedEnemyIds: [],
    lastDamageTaken: 0,
    sniperAmmo: 3,
    umbrellaPos: null,
    butterflyFirstStrikeDone: false,
    prayerTurnCount: 0,
    omegaMode: 'DESTRUCTION',
    upmaxTurretPos: null,
    micoForm: 'HUMAN',
    micoSkillCount: 0,
    ravenEyeMarks: 0,
    cuongChienStacks: 0,
    cuongChienTurns: 0,
    doliaForm: 'HUMAN',
    lunalaTurnCount: 0,
    teannasStacks: 0,
    tienquanGuardianSwords: 0,
    tienquanAscensionTurns: 0,
    tienquanBichNguyetActive: false,
    tienquanHaiNhatActive: false,
    tienquanSwordsTurns: 0,
    tienquanSwordsTargetId: null,
    buddhaSealStacks: 0,
    buddhaSealSourceId: null,
    daitienScriptStacks: 0,
    daitienDoubleCastCharges: 0,
    vuonglamSwordQi: 0,
    taythiBlessedAllyIds: [],
    taythiBlessSwapCharges: 0,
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
}

export function createTacticalHeroes(
  mode: TacticalMatchMode,
  teamAIds: readonly [string, string, string],
  teamBIds: readonly [string, string, string],
  balance: BalanceConfig = DEFAULT_BALANCE_CONFIG,
  map: MapDefinition = MAP_01_OUTSKIRTS,
  badgeAssignments?: BadgeAssignmentMap,
  gameContext: GameModeContext = 'ARENA',
  playerControlSlot: 0 | 1 | 2 = 0
): CombatHero[] {
  const heroes: CombatHero[] = [];
  const buildSide = (ids: readonly string[], teamId: TeamId, spawns: MapDefinition['teamASpawns']) => {
    ids.forEach((templateId, idx) => {
      const badgeId = resolveHeroBadgeId(badgeAssignments, teamId, idx, templateId, gameContext);
      heroes.push(
        buildCombatHero(
          templateId,
          teamId,
          idx,
          spawns[idx],
          mode === 'PLAYER_VS_AI' && teamId === 'TEAM_A' && idx === playerControlSlot,
          balance,
          badgeId
        )
      );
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
  gameContext: GameModeContext = 'ARENA',
  playerControlSlot: 0 | 1 | 2 = 0
): CombatHero[] {
  if (isThreeVsThreeFormat(matchFormat)) {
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
    return createTacticalHeroes(
      mode,
      a,
      b,
      balance,
      map,
      badgeAssignments,
      gameContext,
      playerControlSlot
    );
  }

  const duelA = teamAIds[0] ?? 'char_alan';
  const duelB = teamBIds[0] ?? 'char_akachi';
  const spawnA = map.duelSpawns.a;
  const spawnB = matchFormat === 'TRAINING' ? map.duelSpawns.trainingB : map.duelSpawns.b;

  return [
    buildCombatHero(
      duelA,
      'TEAM_A',
      0,
      spawnA,
      matchFormat === 'TRAINING' ? true : mode === 'PLAYER_VS_AI',
      balance,
      resolveHeroBadgeId(badgeAssignments, 'TEAM_A', 0, duelA, gameContext)
    ),
    buildCombatHero(
      duelB,
      'TEAM_B',
      0,
      spawnB,
      false,
      balance,
      resolveHeroBadgeId(badgeAssignments, 'TEAM_B', 0, duelB, gameContext)
    ),
  ];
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
  public boardTraps: BoardTrap[] = [];
  public lightPathTiles: LightPathTile[] = [];
  public starfallZones: StarfallZone[] = [];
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
  private freshSkill1CdHeroIds = new Set<string>();
  private freshPassiveCdHeroIds = new Set<string>();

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

    if (isThreeVsThreeFormat(matchFormat) && heroes.length !== 6) {
      throw new Error('ECLIPSE Tactical 3v3 requires exactly 6 heroes.');
    }
    if ((matchFormat === '1V1' || matchFormat === 'TRAINING') && heroes.length !== 2) {
      throw new Error('ECLIPSE 1v1 / Training requires exactly 2 heroes.');
    }

    this.phase = startInCombat || mode === 'AI_VS_AI' || matchFormat === 'TRAINING' ? 'COMBAT' : 'DEPLOY';
    this.emit({ type: 'MATCH_STARTED', mode: mode === 'AI_VS_AI' ? 'AUTO_BATTLE_1V1_AI' : 'HERO_CONTROL_3V3' });
    if (this.phase === 'COMBAT') {
      this.initializeBattlefieldPassives();
      this.advanceToNextTurn();
    } else {
      this.activeHeroId =
        heroes.find((h) => h.teamId === 'TEAM_A' && h.isPlayerControlled)?.id ??
        heroes.find((h) => h.teamId === 'TEAM_A')?.id ??
        null;
    }
  }

  private initializeBattlefieldPassives(): void {
    this.lightPathTiles = [];
    this.starfallZones = [];
    for (const h of this.heroes) {
      h.prayerTurnCount = 0;
      h.lunalaTurnCount = 0;
      h.teannasStacks = 0;
      h.tienquanGuardianSwords = 0;
      h.tienquanAscensionTurns = 0;
      h.tienquanBichNguyetActive = false;
      h.tienquanHaiNhatActive = false;
      h.tienquanSwordsTurns = 0;
      h.tienquanSwordsTargetId = null;
      h.buddhaSealStacks = 0;
      h.buddhaSealSourceId = null;
      h.daitienScriptStacks = 0;
      h.daitienDoubleCastCharges = 0;
      h.vuonglamSwordQi = 0;
      if (h.taythiBlessedAllyIds && h.taythiBlessedAllyIds.length > 0) {
        for (const blessedId of h.taythiBlessedAllyIds) {
          const prevBlessed = this.heroes.find((x) => x.id === blessedId);
          if (prevBlessed) {
            prevBlessed.maxHp = Math.max(1, prevBlessed.maxHp - 2 * this.balance.scale.healPerUnit);
            prevBlessed.currentHp = Math.min(prevBlessed.currentHp, prevBlessed.maxHp);
          }
        }
      }
      h.taythiBlessedAllyIds = [];
      h.taythiBlessSwapCharges = 0;
      if (h.state === 'Defeated') continue;
      if (h.templateId === 'char_angela') {
        this.createAngelaLightPath(h);
      }
      if (h.templateId === 'char_captain' && this.isCaptainNearLivingAlly(h)) {
        this.applyStatus(h, {
          type: 'SHIELD',
          remainingSec: 6,
          remainingTurns: 3,
          magnitude: 3 * this.balance.scale.shieldPerUnit,
          sourceId: h.id,
        });
      }
    }
    // Apply Tây Thi's Chúc Phúc Mỹ Nhân (+2 max HP & +2 current HP to 2 allies, or self + 1 ally) after all resets
    for (const h of this.heroes) {
      if (h.templateId === 'char_taythi' && h.state !== 'Defeated') {
        const otherAllies = this.heroes.filter(
          (x) => x.teamId === h.teamId && x.id !== h.id && x.state !== 'Defeated'
        );
        const initialTargets: CombatHero[] = [];
        for (const ally of otherAllies) {
          if (initialTargets.length < 2) initialTargets.push(ally);
        }
        if (initialTargets.length < 2) {
          initialTargets.push(h);
        }
        const bonusHp = 2 * this.balance.scale.healPerUnit;
        for (const ally of initialTargets) {
          ally.maxHp += bonusHp;
          ally.currentHp = Math.min(ally.maxHp, ally.currentHp + bonusHp);
        }
        h.taythiBlessedAllyIds = initialTargets.map((a) => a.id);
        h.taythiBlessSwapCharges = otherAllies.length >= 1 ? 2 : 0;
        const primaryTarget = initialTargets[0];
        if (primaryTarget) {
          this.emit({
            type: 'PASSIVE_TRIGGERED',
            heroId: h.id,
            templateId: h.templateId,
            passiveKey: 'TAYTHI_BEAUTY_BLESSING',
            casterPos: { x: h.x, y: 0, z: h.z },
            targetPos: { x: primaryTarget.x, y: 0, z: primaryTarget.z },
            colorHex: 0x5eead4,
          });
        }
      }
    }
  }

  private createAngelaLightPath(angela: CombatHero): void {
    const dir = angela.teamId === 'TEAM_A' ? 1 : -1;
    for (let step = 1; step <= 3; step++) {
      const r = angela.gridRow;
      const c = angela.gridCol + dir * step;
      this.addLightPathTile(angela, r, c);
    }
  }

  private addLightPathTile(angela: CombatHero, row: number, col: number): void {
    if (!isValidGridCoord(row, col)) return;
    if (this.map.obstacles.some((o) => o.row === row && o.col === col)) return;
    if (this.lightPathTiles.some((t) => t.ownerId === angela.id && t.row === row && t.col === col)) return;
    const w = gridToWorld(row, col);
    this.lightPathTiles.push({
      id: `light_${angela.id}_${row}_${col}`,
      ownerId: angela.id,
      teamId: angela.teamId,
      row,
      col,
      x: w.x,
      z: w.z,
      healedHeroIds: [],
    });
  }

  private extendAngelaLightPathTo(angela: CombatHero, target: CombatHero): void {
    let r = angela.gridRow;
    let c = angela.gridCol;
    for (let i = 0; i < BOARD_COLS; i++) {
      if (r === target.gridRow && c === target.gridCol) break;
      if (c !== target.gridCol) c += Math.sign(target.gridCol - c);
      else if (r !== target.gridRow) r += Math.sign(target.gridRow - r);
      this.addLightPathTile(angela, r, c);
    }
  }

  public resetTrainingCombat(): void {
    if (this.matchFormat !== 'TRAINING') return;
    this.dynamicObstacles = [];
    this.boardTraps = [];
    this.lightPathTiles = [];
    this.starfallZones = [];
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
      h.hasUsedPassiveThisTurn = false;
      h.skill1CooldownTurns = 0;
      h.passiveIcdTurns = 0;
      this.freshSkill1CdHeroIds.delete(h.id);
      this.freshPassiveCdHeroIds.delete(h.id);
      h.statuses = [];
      h.basicHitCount = 0;
      h.dragonSeals = 0;
      h.dragonProcs = 0;
      h.sakuraStacks = 0;
      h.s1CastCount = 0;
      h.babaraCastCount = 0;
      h.butterflyPursuitStacks = 0;
      h.damagedEnemyIds = [];
      h.lastDamageTaken = 0;
      h.sniperAmmo = 3;
      h.umbrellaPos = null;
      h.butterflyFirstStrikeDone = false;
      h.prayerTurnCount = 0;
      h.lunalaTurnCount = 0;
      h.teannasStacks = 0;
      h.tienquanGuardianSwords = 0;
      h.tienquanAscensionTurns = 0;
      h.tienquanBichNguyetActive = false;
      h.tienquanHaiNhatActive = false;
      h.tienquanSwordsTurns = 0;
      h.tienquanSwordsTargetId = null;
      h.buddhaSealStacks = 0;
      h.buddhaSealSourceId = null;
      h.daitienScriptStacks = 0;
      h.daitienDoubleCastCharges = 0;
      h.vuonglamSwordQi = 0;
      h.badgeUsed = false;
      h.badgeConsumed = false;
      h.badgePermanentlyDisabled = false;
      h.spellStacks = 0;
      h.actionGauge = h.teamId === 'TEAM_A' ? 100 : 10;
    });

    this.initializeBattlefieldPassives();
    const playerHero = this.heroes.find((h) => h.teamId === 'TEAM_A') ?? this.heroes[0];
    if (playerHero.templateId === 'char_nahida') {
      playerHero.prayerTurnCount = 1;
    }
    if (playerHero.templateId === 'char_lunala') {
      playerHero.lunalaTurnCount = 1;
    }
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
    this.initializeBattlefieldPassives();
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

  private isCaptainNearLivingAlly(hero: CombatHero): boolean {
    if (hero.templateId !== 'char_captain') return false;
    return this.heroes.some(
      (a) =>
        a.id !== hero.id &&
        a.teamId === hero.teamId &&
        a.state !== 'Defeated' &&
        gridDistance({ row: hero.gridRow, col: hero.gridCol }, { row: a.gridRow, col: a.gridCol }) <= 2
    );
  }

  private getFallenAlliesCount(hero: CombatHero): number {
    return this.heroes.filter((h) => h.teamId === hero.teamId && h.state === 'Defeated').length;
  }

  public getEffectiveMoveTiles(hero: CombatHero): number {
    let base = hero.moveTiles ?? computeHeroMoveTiles(hero.moveSpeed);
    if (hero.templateId === 'char_butterfly' && (hero.butterflyPursuitStacks ?? 0) > 0) {
      base += Math.min(2, hero.butterflyPursuitStacks ?? 0);
    }
    if (hero.templateId === 'char_captain') {
      const fallen = this.getFallenAlliesCount(hero);
      if (fallen > 0) {
        base += fallen;
      } else if (this.isCaptainNearLivingAlly(hero)) {
        base = Math.max(2, base - 1);
      }
    }
    const speedBuff = hero.statuses.find((s) => s.type === 'MOVE_SPEED_BUFF');
    if (speedBuff) {
      base += Math.max(1, Math.round(speedBuff.magnitude));
    }
    if (hero.statuses.some((s) => s.type === 'MARCHING')) {
      base += 1;
    }
    if (this.isReceivingWindyTailwind(hero)) {
      base += 1;
    }
    if (hero.templateId === 'char_omega' && hero.omegaMode === 'DEFENSE') {
      base = Math.max(1, base - 1);
    }
    if (hero.templateId === 'char_tienquan' && (hero.tienquanAscensionTurns ?? 0) > 0) {
      base += 2;
    }
    const hasSlow = hero.statuses.some((s) => s.type === 'SLOW');
    return hasSlow ? Math.max(1, base - 1) : base;
  }

  public isReceivingWindyTailwind(hero: CombatHero): boolean {
    if (hero.state === 'Defeated') return false;
    return this.heroes.some(
      (ally) =>
        ally.id !== hero.id &&
        ally.teamId === hero.teamId &&
        ally.state !== 'Defeated' &&
        ally.templateId === 'char_windy' &&
        gridDistance({ row: ally.gridRow, col: ally.gridCol }, { row: hero.gridRow, col: hero.gridCol }) <= 3
    );
  }

  public getEffectiveMoveRange(hero: CombatHero): number {
    return this.getEffectiveMoveTiles(hero) * this.map.tileSize;
  }

  private getHeroGaugeSpeed(hero: CombatHero): number {
    let moveSpd = hero.moveSpeed;
    let atkSpd = hero.attackSpeed;
    if (hero.templateId === 'char_captain') {
      const fallen = this.getFallenAlliesCount(hero);
      if (fallen > 0) {
        moveSpd += fallen * 1.2;
        atkSpd += fallen * 0.45;
      } else if (this.isCaptainNearLivingAlly(hero)) {
        moveSpd *= 0.8;
        atkSpd *= 0.78;
      }
    }
    if (hero.templateId === 'char_butterfly' && (hero.butterflyPursuitStacks ?? 0) > 0) {
      moveSpd += (hero.butterflyPursuitStacks ?? 0) * 0.9;
      atkSpd += (hero.butterflyPursuitStacks ?? 0) * 0.35;
    }
    if (hero.statuses.some((s) => s.type === 'MOVE_SPEED_BUFF')) {
      moveSpd += 1.0;
    }
    if (hero.statuses.some((s) => s.type === 'MARCHING')) {
      moveSpd += 1.2;
      atkSpd += 0.25;
    }
    if (this.isReceivingWindyTailwind(hero)) {
      moveSpd += 1.0;
    }
    const slow = hero.statuses.find((s) => s.type === 'SLOW');
    const paralyze = hero.statuses.find((s) => s.type === 'PARALYZE');
    let mult = slow ? 1 - Math.min(0.5, slow.magnitude) : 1;
    if (paralyze) {
      mult *= 1 - Math.min(0.4, paralyze.magnitude || 0.35);
    }
    return (moveSpd * 10 + atkSpd * 12) * mult;
  }

  public hasActivePassive(templateId: string): boolean {
    const def = CHARACTER_DATABASE[templateId];
    if (!def) return false;
    return Boolean(SKILL_DATABASE[def.skillIds.passive]?.isActivePassive);
  }

  public getSkillCooldownTurns(templateId: string, slot: 'SKILL_1' | 'PASSIVE' = 'SKILL_1'): number {
    const def = CHARACTER_DATABASE[templateId];
    const sk = SKILL_DATABASE[slot === 'PASSIVE' ? def.skillIds.passive : def.skillIds.skill1];
    if (typeof sk.cooldownTurns === 'number') {
      return sk.cooldownTurns;
    }
    if (sk.cooldownSec <= 0) return 0;
    return Math.max(1, Math.round(sk.cooldownSec / 3.2));
  }

  public getSkillRangeTiles(templateId: string, slot: 'BASIC' | 'SKILL_1' | 'PASSIVE'): number {
    const def = CHARACTER_DATABASE[templateId];
    const meters =
      slot === 'BASIC'
        ? def.baseStats.attackRange
        : slot === 'PASSIVE'
          ? SKILL_DATABASE[def.skillIds.passive].rangeMeters
          : SKILL_DATABASE[def.skillIds.skill1].rangeMeters;

    if (meters <= 2.5) return 1;
    if (meters <= 4.8) return 2;
    if (meters <= 7.2) return 3;
    if (meters <= 9.2) return 4;
    return 5;
  }

  public getHeroSkillRangeTiles(hero: CombatHero, slot: 'BASIC' | 'SKILL_1' | 'PASSIVE'): number {
    if (hero.templateId === 'char_omega') {
      if (slot === 'BASIC') {
        return hero.omegaMode === 'DEFENSE' ? 3 : 1;
      }
      if (slot === 'SKILL_1') {
        return 3;
      }
      return 99;
    }
    if (hero.templateId === 'char_mico') {
      const isFox = hero.micoForm === 'FOX';
      if (slot === 'BASIC') {
        return isFox ? 1 : 3;
      }
      if (slot === 'SKILL_1') {
        return isFox ? 3 : 4;
      }
      return 0;
    }
    if (hero.templateId === 'char_fishal') {
      if (slot === 'BASIC') return 3;
      if (slot === 'SKILL_1') return 2;
      return 5;
    }
    if (hero.templateId === 'char_anna') {
      if (slot === 'BASIC') return 3;
      if (slot === 'SKILL_1') return 3;
      return 3;
    }
    if (hero.templateId === 'char_dolia') {
      const isMermaid = hero.doliaForm === 'MERMAID';
      if (slot === 'BASIC') return isMermaid ? 3 : 1;
      if (slot === 'SKILL_1') return isMermaid ? 10 : 2;
      return 0;
    }
    if (hero.templateId === 'char_azuzu') {
      if (slot === 'BASIC') return 2;
      if (slot === 'SKILL_1') return 4;
      return 2;
    }
    if (hero.templateId === 'char_lunala') {
      if (slot === 'BASIC') return 3;
      if (slot === 'SKILL_1') return 4;
      return 0;
    }
    if (hero.templateId === 'char_teannas') {
      if (slot === 'BASIC') return (hero.teannasStacks ?? 0) >= 3 ? 10 : 4;
      if (slot === 'SKILL_1') return (hero.teannasStacks ?? 0) >= 3 ? 10 : 5;
      return 10;
    }
    if (hero.templateId === 'char_tienquan') {
      if (slot === 'BASIC') return 2;
      if (slot === 'SKILL_1') return 4;
      return 10;
    }
    if (hero.templateId === 'char_daitruc') {
      if (slot === 'BASIC') return 2;
      if (slot === 'SKILL_1') return 3;
      return 0;
    }
    if (hero.templateId === 'char_daitien') {
      if (slot === 'BASIC') return 3;
      if (slot === 'SKILL_1') return 4;
      return 0;
    }
    if (hero.templateId === 'char_vuonglam') {
      if (slot === 'BASIC') return 2;
      if (slot === 'SKILL_1') return 3;
      return 0;
    }
    if (hero.templateId === 'char_taythi') {
      if (slot === 'BASIC') return 3;
      if (slot === 'SKILL_1') return 4;
      return 10;
    }
    return this.getSkillRangeTiles(hero.templateId, slot);
  }

  public getSkillRange(templateId: string, slot: 'BASIC' | 'SKILL_1' | 'PASSIVE'): number {
    return this.getSkillRangeTiles(templateId, slot) * this.map.tileSize;
  }

  public getSkillAoeTiles(templateId: string, slot: 'BASIC' | 'SKILL_1' | 'PASSIVE'): number {
    if (slot === 'BASIC') return 0;
    if (slot === 'PASSIVE') {
      return templateId === 'char_minhy' ? 1 : 0;
    }
    if (
      templateId === 'char_akachi' ||
      templateId === 'char_alan' ||
      templateId === 'char_babara' ||
      templateId === 'char_caroline' ||
      templateId === 'char_musa' ||
      templateId === 'char_omega' ||
      templateId === 'char_sakura'
    ) {
      return 1;
    }
    return 0;
  }

  public getSkillAoeRadius(templateId: string, slot: 'SKILL_1' | 'PASSIVE'): number {
    return this.getSkillAoeTiles(templateId, slot) * this.map.tileSize;
  }

  public getReachableTiles(heroId: string): ReachableTile[] {
    const hero = this.heroes.find((h) => h.id === heroId && h.state !== 'Defeated');
    if (!hero) return [];
    if (
      hero.statuses.some(
        (s) => s.type === 'IMMOBILIZED' || s.type === 'PARALYZE' || s.type === 'SHADOW_CAGE'
      )
    ) {
      return [];
    }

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

  public getTargetableTiles(heroId: string, slot: 'BASIC' | 'SKILL_1' | 'PASSIVE'): GridCoord[] {
    const hero = this.heroes.find((h) => h.id === heroId && h.state !== 'Defeated');
    if (!hero) return [];

    if (slot === 'PASSIVE' && hero.templateId === 'char_ayumi') {
      return this.heroes
        .filter((h) => h.id !== hero.id && h.teamId === hero.teamId && h.state !== 'Defeated')
        .map((h) => ({ row: h.gridRow, col: h.gridCol }));
    }

    if (slot === 'PASSIVE' && hero.templateId === 'char_minhy' && hero.umbrellaPos) {
      const uc = worldToGrid(hero.umbrellaPos.x, hero.umbrellaPos.z);
      return uc ? [uc] : [];
    }

    if (slot === 'PASSIVE' && hero.templateId === 'char_omega') {
      const out: GridCoord[] = [];
      for (let r = 0; r < BOARD_ROWS; r++) {
        for (let c = 0; c < BOARD_COLS; c++) {
          if (!this.map.obstacles.some((o) => o.row === r && o.col === c)) {
            out.push({ row: r, col: c });
          }
        }
      }
      return out;
    }

    if (slot === 'PASSIVE' && hero.templateId === 'char_upmax') {
      const range = this.getHeroSkillRangeTiles(hero, 'PASSIVE');
      const out: GridCoord[] = [];
      for (let r = 0; r < BOARD_ROWS; r++) {
        for (let c = 0; c < BOARD_COLS; c++) {
          if (r === hero.gridRow && c === hero.gridCol) continue;
          if (!this.isTileFree(r, c, hero.id)) continue;
          const withinSelf = gridDistance({ row: hero.gridRow, col: hero.gridCol }, { row: r, col: c }) <= range;
          const withinTurret =
            Boolean(hero.upmaxTurretPos) && gridDistance(hero.upmaxTurretPos!, { row: r, col: c }) <= 2;
          if (withinSelf || withinTurret) {
            out.push({ row: r, col: c });
          }
        }
      }
      return out;
    }

    const range = this.getHeroSkillRangeTiles(hero, slot);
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
      speed: this.getHeroGaugeSpeed(h),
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
      hero.statuses.some(
        (s) => s.type === 'IMMOBILIZED' || s.type === 'PARALYZE' || s.type === 'SHADOW_CAGE'
      )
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

    this.resolveTileTransitEffects(hero, preview.path);

    // Skai Nội tại — Bắn Đôi Linh Hoạt: duy trì nhịp xả đạn liên tục khi di chuyển
    if (hero.templateId === 'char_skai' && hero.currentHp > 0) {
      const basicRange = this.getHeroSkillRangeTiles(hero, 'BASIC');
      const snapTarget = this.findClosestEnemyInTileRange(hero, basicRange);
      if (snapTarget) {
        this.faceToward(hero, snapTarget.x, snapTarget.z);
        hero.actionGauge = Math.min(100, (hero.actionGauge ?? 0) + 15);
        this.emit({
          type: 'PASSIVE_TRIGGERED',
          heroId: hero.id,
          templateId: hero.templateId,
          passiveKey: 'SKAI_RUN_AND_GUN',
          casterPos: { x: hero.x, y: 0, z: hero.z },
          targetPos: { x: snapTarget.x, y: 0, z: snapTarget.z },
          colorHex: 0x38bdf8,
        });
        this.applyDamage(hero, snapTarget, 1 * this.balance.scale.damagePerUnit, 'PHYSICAL');
      }
    }

    this.checkWinCondition();

    return preview;
  }

  public moveActiveHero(targetX: number, targetZ: number): MovePreview | null {
    const cell = worldToGrid(targetX, targetZ);
    if (!cell) return null;
    return this.moveActiveHeroToTile(cell.row, cell.col);
  }

  private resolveTileTransitEffects(mover: CombatHero, path: GridCoord[]): void {
    if (mover.state === 'Defeated') return;
    const steps = path.length > 1 ? path.slice(1) : path;

    for (const step of steps) {
      if (mover.currentHp <= 0) break;

      // 1. Koichi Tactical Bomb Traps
      const trapIdx = this.boardTraps.findIndex(
        (t) => t.teamId !== mover.teamId && t.row === step.row && t.col === step.col
      );
      if (trapIdx !== -1) {
        const [trap] = this.boardTraps.splice(trapIdx, 1);
        const owner = this.heroes.find((h) => h.id === trap.ownerId) ?? mover;
        this.emit({
          type: 'PASSIVE_TRIGGERED',
          heroId: owner.id,
          templateId: owner.templateId,
          passiveKey: 'KOICHI_TRAP',
          casterPos: { x: trap.x, y: 0, z: trap.z },
          targetPos: { x: mover.x, y: 0, z: mover.z },
          colorHex: 0x3b82f6,
        });
        this.applyDamage(owner, mover, trap.damage, 'PHYSICAL');
      }

      if (mover.currentHp <= 0) break;

      // 2. Angela Con Đường Ánh Sáng (ally 1-time +2 HP heal)
      const allyLight = this.lightPathTiles.find(
        (lp) => lp.teamId === mover.teamId && lp.row === step.row && lp.col === step.col
      );
      if (allyLight && !allyLight.healedHeroIds.includes(mover.id)) {
        const ownerTiles = this.lightPathTiles.filter((lp) => lp.ownerId === allyLight.ownerId);
        for (const t of ownerTiles) {
          if (!t.healedHeroIds.includes(mover.id)) {
            t.healedHeroIds.push(mover.id);
          }
        }
        const angela = this.heroes.find((h) => h.id === allyLight.ownerId) ?? mover;
        this.healHero(angela, mover, 2 * this.balance.scale.healPerUnit);
      }
    }

    // Enemy ending movement on Angela Light Path takes 1 ST continuous damage
    if (mover.currentHp > 0) {
      const endCell = steps[steps.length - 1];
      if (endCell) {
        const enemyLight = this.lightPathTiles.find(
          (lp) => lp.teamId !== mover.teamId && lp.row === endCell.row && lp.col === endCell.col
        );
        if (enemyLight) {
          const angela = this.heroes.find((h) => h.id === enemyLight.ownerId) ?? mover;
          this.applyDamage(angela, mover, 1 * this.balance.scale.damagePerUnit, 'MAGIC');
        }
      }
    }
  }

  public executeActiveAction(
    slot: 'BASIC' | 'SKILL_1' | 'PASSIVE',
    target: { targetHeroId?: string; aimCell?: GridCoord; aimPos?: Vec2 }
  ): boolean {
    const hero = this.getActiveHero();
    if (
      this.phase !== 'COMBAT' ||
      !this.isBattleActive ||
      !hero ||
      hero.statuses.some((s) => s.type === 'IMMOBILIZED')
    ) {
      return false;
    }

    if (slot === 'PASSIVE') {
      return this.executeActivePassive(hero, target);
    }

    if (hero.hasActedThisTurn) return false;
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
    const rangeTiles = this.getHeroSkillRangeTiles(hero, slot);
    const tileDist = gridDistance({ row: hero.gridRow, col: hero.gridCol }, aimCell);

    const isSelfOrTeamSkill =
      slot === 'SKILL_1' &&
      (hero.templateId === 'char_akachi' ||
        hero.templateId === 'char_sakura' ||
        hero.templateId === 'char_angela' ||
        hero.templateId === 'char_babara' ||
        hero.templateId === 'char_daitien' ||
        (hero.templateId === 'char_omega' && hero.omegaMode === 'DEFENSE'));

    const checkDist =
      slot === 'SKILL_1' && hero.templateId === 'char_taythi' && targetHero
        ? gridDistance({ row: hero.gridRow, col: hero.gridCol }, { row: targetHero.gridRow, col: targetHero.gridCol })
        : tileDist;

    if (!isSelfOrTeamSkill && checkDist > rangeTiles) {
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
        targetHero && targetHero.teamId !== hero.teamId
          ? targetHero
          : this.findLivingHeroAtTile(aimCell.row, aimCell.col, hero.teamId === 'TEAM_A' ? 'TEAM_B' : 'TEAM_A') ??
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
      const hadDoubleCast = (hero.daitienDoubleCastCharges ?? 0) > 0;
      const sk = SKILL_DATABASE[def.skillIds.skill1];
      const info = this.castSkill1Tactical(hero, targetHero, aimCell);
      if (info.aborted) {
        hero.hasActedThisTurn = false;
        hero.state = 'Idle';
        return false;
      }
      if (hadDoubleCast) {
        hero.daitienDoubleCastCharges = Math.max(0, (hero.daitienDoubleCastCharges ?? 0) - 1);
        hero.hasActedThisTurn = false;
        hero.skill1CooldownTurns = 0;
        this.freshSkill1CdHeroIds.delete(hero.id);
        this.emit({
          type: 'PASSIVE_TRIGGERED',
          heroId: hero.id,
          templateId: hero.templateId,
          passiveKey: 'DAITIEN_DOUBLE_CAST_READY',
          casterPos: { x: hero.x, y: 0, z: hero.z },
          colorHex: 0xfde047,
        });
      } else if ((hero.skill1CooldownTurns ?? 0) > 0) {
        this.freshSkill1CdHeroIds.add(hero.id);
      } else {
        this.freshSkill1CdHeroIds.delete(hero.id);
      }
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

  private executeActivePassive(
    hero: CombatHero,
    target: { targetHeroId?: string; aimCell?: GridCoord; aimPos?: Vec2 }
  ): boolean {
    if (!this.hasActivePassive(hero.templateId)) return false;
    if (hero.hasUsedPassiveThisTurn || (hero.passiveIcdTurns ?? 0) > 0) return false;

    const def = CHARACTER_DATABASE[hero.templateId];
    const pas = SKILL_DATABASE[def.skillIds.passive];
    const dmgU = this.balance.scale.damagePerUnit;
    const healU = this.balance.scale.healPerUnit;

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

    if (hero.templateId === 'char_ayumi') {
      const ally =
        (targetHero && targetHero.teamId === hero.teamId && targetHero.id !== hero.id ? targetHero : null) ??
        this.findLivingHeroAtTile(aimCell.row, aimCell.col, hero.teamId);
      if (!ally || ally.id === hero.id || ally.teamId !== hero.teamId) return false;

      hero.hasUsedPassiveThisTurn = true;
      hero.passiveIcdTurns = this.getSkillCooldownTurns(hero.templateId, 'PASSIVE');
      if ((hero.passiveIcdTurns ?? 0) > 0) this.freshPassiveCdHeroIds.add(hero.id);
      const oldRow = hero.gridRow;
      const oldCol = hero.gridCol;
      const prevHeroPos: Vec3 = { x: hero.x, y: 0, z: hero.z };
      const prevAllyPos: Vec3 = { x: ally.x, y: 0, z: ally.z };
      this.setHeroGridTile(hero, ally.gridRow, ally.gridCol);
      this.setHeroGridTile(ally, oldRow, oldCol);
      this.healHero(hero, ally, 2 * healU);

      this.emit({
        type: 'PASSIVE_TRIGGERED',
        heroId: hero.id,
        templateId: hero.templateId,
        passiveKey: 'AYUMI_SWAP',
        casterPos: prevHeroPos,
        targetPos: prevAllyPos,
        colorHex: def.palette.primaryHex,
      });
      this.emit({
        type: 'CINEMATIC_SKILL',
        heroId: hero.id,
        templateId: hero.templateId,
        skillSlot: 'PASSIVE',
        skillName: pas.name,
        casterPos: prevHeroPos,
        targetPos: prevAllyPos,
        colorHex: def.palette.primaryHex,
        radius: 1.5,
        durationSec: 0.85,
      });
      this.checkWinCondition();
      return true;
    }

    if (hero.templateId === 'char_koichi') {
      const rangeTiles = this.getSkillRangeTiles(hero.templateId, 'PASSIVE');
      if (gridDistance({ row: hero.gridRow, col: hero.gridCol }, aimCell) > rangeTiles) {
        return false;
      }
      const valid = this.isTileFree(aimCell.row, aimCell.col)
        ? aimCell
        : this.findNearestFreeTile(aimCell.row, aimCell.col);
      if (!this.isTileFree(valid.row, valid.col)) return false;

      const ownTraps = this.boardTraps.filter((t) => t.ownerId === hero.id);
      if (ownTraps.length >= 2) {
        const oldest = ownTraps[0];
        this.boardTraps = this.boardTraps.filter((t) => t.id !== oldest.id);
      }

      const w = gridToWorld(valid.row, valid.col);
      this.boardTraps.push({
        id: `trap_${++this.idCounter}`,
        ownerId: hero.id,
        teamId: hero.teamId,
        row: valid.row,
        col: valid.col,
        x: w.x,
        z: w.z,
        damage: 2 * dmgU,
      });

      hero.hasUsedPassiveThisTurn = true;
      hero.passiveIcdTurns = this.getSkillCooldownTurns(hero.templateId, 'PASSIVE');
      if ((hero.passiveIcdTurns ?? 0) > 0) this.freshPassiveCdHeroIds.add(hero.id);
      this.faceToward(hero, w.x, w.z);
      this.emit({
        type: 'PASSIVE_TRIGGERED',
        heroId: hero.id,
        templateId: hero.templateId,
        passiveKey: 'KOICHI_TRAP_PLANT',
        casterPos: { x: hero.x, y: 0, z: hero.z },
        targetPos: { x: w.x, y: 0, z: w.z },
        colorHex: def.palette.primaryHex,
      });
      this.emit({
        type: 'CINEMATIC_SKILL',
        heroId: hero.id,
        templateId: hero.templateId,
        skillSlot: 'PASSIVE',
        skillName: pas.name,
        casterPos: { x: hero.x, y: 0, z: hero.z },
        targetPos: { x: w.x, y: 0, z: w.z },
        colorHex: def.palette.primaryHex,
        radius: 1.2,
        durationSec: 0.7,
      });
      return true;
    }

    if (hero.templateId === 'char_minhy') {
      if (!hero.umbrellaPos) {
        const rangeTiles = this.getSkillRangeTiles(hero.templateId, 'PASSIVE');
        if (gridDistance({ row: hero.gridRow, col: hero.gridCol }, aimCell) > rangeTiles) {
          return false;
        }
        const valid = this.findNearestFreeTile(aimCell.row, aimCell.col);
        const uw = gridToWorld(valid.row, valid.col);
        hero.umbrellaPos = { x: uw.x, z: uw.z };
        hero.hasUsedPassiveThisTurn = true;
        hero.passiveIcdTurns = 0; // allows recast on next turn cleanly
        this.dynamicObstacles.push({
          id: `umbrella_${++this.idCounter}`,
          x: uw.x,
          y: 0,
          z: uw.z,
          gridRow: valid.row,
          gridCol: valid.col,
          radius: 1.15,
          remainingSec: 999,
          remainingTurns: 999,
          permanent: true,
          blocksTeam: hero.teamId === 'TEAM_A' ? 'TEAM_B' : 'TEAM_A',
          ownerId: hero.id,
        });
        this.faceToward(hero, uw.x, uw.z);
        this.emit({
          type: 'CINEMATIC_SKILL',
          heroId: hero.id,
          templateId: hero.templateId,
          skillSlot: 'PASSIVE',
          skillName: pas.name,
          casterPos: { x: hero.x, y: 0, z: hero.z },
          targetPos: { x: uw.x, y: 0, z: uw.z },
          vfxVariant: 'MINHY_PLACE',
          colorHex: def.palette.primaryHex,
          radius: 1.6,
          durationSec: 0.85,
        });
        return true;
      } else {
        const prevPos: Vec3 = { x: hero.x, y: 0, z: hero.z };
        const uCell = worldToGrid(hero.umbrellaPos.x, hero.umbrellaPos.z) ?? {
          row: hero.gridRow,
          col: hero.gridCol,
        };
        this.setHeroGridTile(hero, uCell.row, uCell.col);
        hero.umbrellaPos = null;
        this.dynamicObstacles = this.dynamicObstacles.filter((o) => o.ownerId !== hero.id);
        hero.hasUsedPassiveThisTurn = true;
        hero.passiveIcdTurns = this.getSkillCooldownTurns(hero.templateId, 'PASSIVE');
        if ((hero.passiveIcdTurns ?? 0) > 0) this.freshPassiveCdHeroIds.add(hero.id);

        const stacks = hero.sakuraStacks;
        const isCharmTier = stacks >= 3;
        const vfxVariant = isCharmTier ? 'MINHY_CHARM' : 'MINHY_RECAST';

        if (stacks > 0) {
          const baseBurst = stacks * dmgU;
          const bonusCrit = stacks < 3 ? 0.5 : 0;
          for (const e of this.getEnemiesInTileRadius(hero.gridRow, hero.gridCol, 1, hero.teamId)) {
            this.applyDamage(hero, e, baseBurst, 'MAGIC', { bonusCritChance: bonusCrit });
            if (isCharmTier) {
              this.applyStatus(e, {
                type: 'CHARM_WEAKEN',
                remainingSec: 3,
                remainingTurns: 2,
                magnitude: 2 / 3,
                sourceId: hero.id,
              });
            }
          }
          hero.sakuraStacks = 0;
        }

        this.emit({
          type: 'CINEMATIC_SKILL',
          heroId: hero.id,
          templateId: hero.templateId,
          skillSlot: 'PASSIVE',
          skillName: pas.name,
          casterPos: prevPos,
          targetPos: { x: hero.x, y: 0, z: hero.z },
          secondaryPos: prevPos,
          vfxVariant,
          colorHex: def.palette.primaryHex,
          radius: 2.0,
          durationSec: 1.05,
        });
        this.checkWinCondition();
        return true;
      }
    }

    if (hero.templateId === 'char_omega') {
      const nextMode: 'DESTRUCTION' | 'DEFENSE' = hero.omegaMode === 'DEFENSE' ? 'DESTRUCTION' : 'DEFENSE';
      hero.omegaMode = nextMode;
      hero.hasUsedPassiveThisTurn = true;
      hero.passiveIcdTurns = this.getSkillCooldownTurns(hero.templateId, 'PASSIVE');
      if ((hero.passiveIcdTurns ?? 0) > 0) this.freshPassiveCdHeroIds.add(hero.id);
      const passiveKey =
        nextMode === 'DEFENSE' ? 'OMEGA_TRANSFORM_DEFENSE' : 'OMEGA_TRANSFORM_DESTRUCTION';

      this.emit({
        type: 'PASSIVE_TRIGGERED',
        heroId: hero.id,
        templateId: hero.templateId,
        passiveKey,
        casterPos: { x: hero.x, y: 0, z: hero.z },
        colorHex: def.palette.primaryHex,
      });
      this.emit({
        type: 'CINEMATIC_SKILL',
        heroId: hero.id,
        templateId: hero.templateId,
        skillSlot: 'PASSIVE',
        skillName: `${pas.name}: ${nextMode === 'DEFENSE' ? 'Chế độ Phòng Thủ' : 'Chế độ Hủy Diệt'}`,
        casterPos: { x: hero.x, y: 0, z: hero.z },
        targetPos: { x: hero.x, y: 0, z: hero.z },
        vfxVariant: passiveKey,
        colorHex: def.palette.primaryHex,
        radius: 1.8,
        durationSec: 0.72,
      });
      return true;
    }

    if (hero.templateId === 'char_upmax') {
      if (aimCell.row === hero.gridRow && aimCell.col === hero.gridCol) return false;
      if (!this.isTileFree(aimCell.row, aimCell.col, hero.id)) return false;
      const rangeTiles = this.getSkillRangeTiles(hero.templateId, 'PASSIVE');
      const withinSelf = gridDistance({ row: hero.gridRow, col: hero.gridCol }, aimCell) <= rangeTiles;
      const withinTurret =
        Boolean(hero.upmaxTurretPos) && gridDistance(hero.upmaxTurretPos!, aimCell) <= 2;
      if (!withinSelf && !withinTurret) return false;

      const prevPos: Vec3 = { x: hero.x, y: 0, z: hero.z };
      const prevTile: GridCoord = { row: hero.gridRow, col: hero.gridCol };
      this.setHeroGridTile(hero, aimCell.row, aimCell.col);
      hero.upmaxTurretPos = prevTile;
      hero.hasUsedPassiveThisTurn = true;
      hero.passiveIcdTurns = this.getSkillCooldownTurns(hero.templateId, 'PASSIVE');
      if ((hero.passiveIcdTurns ?? 0) > 0) this.freshPassiveCdHeroIds.add(hero.id);

      hero.statuses = hero.statuses.filter(
        (s) => s.type !== 'MOVE_SPEED_BUFF' && s.type !== 'EVASION_BUFF'
      );
      this.applyStatus(hero, {
        type: 'MOVE_SPEED_BUFF',
        remainingSec: 2.5,
        remainingTurns: 1,
        magnitude: 1,
        sourceId: hero.id,
      });
      this.applyStatus(hero, {
        type: 'EVASION_BUFF',
        remainingSec: 2.5,
        remainingTurns: 1,
        magnitude: 0.4,
        sourceId: hero.id,
      });

      const newPos: Vec3 = { x: hero.x, y: 0, z: hero.z };
      this.emit({
        type: 'PASSIVE_TRIGGERED',
        heroId: hero.id,
        templateId: hero.templateId,
        passiveKey: 'UPMAX_GENIUS_LEAP',
        casterPos: prevPos,
        targetPos: newPos,
        colorHex: def.palette.primaryHex,
      });
      this.emit({
        type: 'CINEMATIC_SKILL',
        heroId: hero.id,
        templateId: hero.templateId,
        skillSlot: 'PASSIVE',
        skillName: pas.name,
        casterPos: prevPos,
        targetPos: newPos,
        secondaryPos: prevPos,
        vfxVariant: 'UPMAX_GENIUS_LEAP',
        colorHex: def.palette.primaryHex,
        radius: 1.8,
        durationSec: 0.78,
      });
      return true;
    }

    if (hero.templateId === 'char_fishal') {
      if (aimCell.row === hero.gridRow && aimCell.col === hero.gridCol) return false;
      const rangeTiles = this.getHeroSkillRangeTiles(hero, 'PASSIVE');
      if (gridDistance({ row: hero.gridRow, col: hero.gridCol }, aimCell) > rangeTiles) return false;

      const dRow = aimCell.row - hero.gridRow;
      const dCol = aimCell.col - hero.gridCol;
      const dirLen = Math.hypot(dRow, dCol) || 1;
      const ur = dRow / dirLen;
      const uc = dCol / dirLen;
      const maxLen = Math.min(rangeTiles, Math.max(rangeTiles, dirLen));
      const endRow = Math.max(0, Math.min(BOARD_ROWS - 1, Math.round(hero.gridRow + ur * maxLen)));
      const endCol = Math.max(0, Math.min(BOARD_COLS - 1, Math.round(hero.gridCol + uc * maxLen)));
      const endWorld = gridToWorld(endRow, endCol);

      this.faceToward(hero, endWorld.x, endWorld.z);
      hero.hasUsedPassiveThisTurn = true;
      hero.passiveIcdTurns = this.getSkillCooldownTurns(hero.templateId, 'PASSIVE');
      if ((hero.passiveIcdTurns ?? 0) > 0) this.freshPassiveCdHeroIds.add(hero.id);

      const dmgU = this.balance.scale.damagePerUnit;
      const livingEnemies = this.heroes.filter(
        (h) => h.teamId !== hero.teamId && h.state !== 'Defeated'
      );
      const hitEnemies = livingEnemies.filter((e) => {
        const er = e.gridRow - hero.gridRow;
        const ec = e.gridCol - hero.gridCol;
        const proj = er * ur + ec * uc;
        const perp = Math.abs(er * uc - ec * ur);
        return proj >= -0.25 && proj <= maxLen + 0.35 && perp <= 1.25;
      });

      this.emit({
        type: 'PASSIVE_TRIGGERED',
        heroId: hero.id,
        templateId: hero.templateId,
        passiveKey: 'FISHAL_RAVEN_SOUL',
        casterPos: { x: hero.x, y: 0, z: hero.z },
        targetPos: { x: endWorld.x, y: 0, z: endWorld.z },
        colorHex: def.palette.primaryHex,
      });
      this.emit({
        type: 'CINEMATIC_SKILL',
        heroId: hero.id,
        templateId: hero.templateId,
        skillSlot: 'PASSIVE',
        skillName: pas.name,
        casterPos: { x: hero.x, y: 0, z: hero.z },
        targetPos: { x: endWorld.x, y: 0, z: endWorld.z },
        vfxVariant: 'FISHAL_RAVEN_SOUL',
        colorHex: def.palette.primaryHex,
        radius: 2.2,
        durationSec: 0.92,
      });

      for (const victim of hitEnemies) {
        this.applyDamage(hero, victim, 3 * dmgU, 'MAGIC');
        if (victim.state !== 'Defeated') {
          this.applyRavenEyeMark(hero, victim);
        }
      }
      this.checkWinCondition();
      return true;
    }

    if (hero.templateId === 'char_anna') {
      hero.hasUsedPassiveThisTurn = true;
      hero.passiveIcdTurns = this.getSkillCooldownTurns(hero.templateId, 'PASSIVE');
      if ((hero.passiveIcdTurns ?? 0) > 0) this.freshPassiveCdHeroIds.add(hero.id);

      const radiusTiles = 3;
      // 1. Rewind all living heroes (allies & enemies) within 3 tiles to full HP & clean negative CC
      const affected = this.heroes.filter(
        (h) =>
          h.state !== 'Defeated' &&
          gridDistance({ row: hero.gridRow, col: hero.gridCol }, { row: h.gridRow, col: h.gridCol }) <= radiusTiles
      );
      for (const h of affected) {
        const missing = h.maxHp - h.currentHp;
        if (missing > 0) {
          h.currentHp = h.maxHp;
          this.emit({
            type: 'HEAL_APPLIED',
            sourceId: hero.id,
            targetId: h.id,
            amount: missing,
          });
          this.syncDoliaForm(h);
        }
        h.statuses = h.statuses.filter(
          (s) =>
            s.type !== 'STUN' &&
            s.type !== 'SLOW' &&
            s.type !== 'PARALYZE' &&
            s.type !== 'CHARM_WEAKEN' &&
            s.type !== 'SHADOW_CAGE'
        );
        if (h.state === 'Stunned') h.state = 'Idle';
        // Enemies inside time bubble immediately suffer ×2 damage & +35% CC chance for 2 turns
        if (h.teamId !== hero.teamId) {
          this.applyStatus(h, {
            type: 'TIME_REVERSAL_MARK',
            remainingSec: 5.0,
            remainingTurns: 2,
            magnitude: 1.0,
            sourceId: hero.id,
          });
        }
      }

      // 2. Restore/refresh dynamic obstacles inside the rewind zone
      for (const obs of this.dynamicObstacles) {
        if (
          typeof obs.gridRow === 'number' &&
          typeof obs.gridCol === 'number' &&
          gridDistance({ row: hero.gridRow, col: hero.gridCol }, { row: obs.gridRow, col: obs.gridCol }) <= radiusTiles
        ) {
          if (!obs.permanent) {
            obs.remainingTurns = Math.max(obs.remainingTurns ?? 2, 2);
            obs.remainingSec = Math.max(obs.remainingSec, 6.0);
          }
        }
      }

      this.emit({
        type: 'PASSIVE_TRIGGERED',
        heroId: hero.id,
        templateId: hero.templateId,
        passiveKey: 'ANNA_TIME_REVERSAL',
        casterPos: { x: hero.x, y: 0, z: hero.z },
        colorHex: 0xfde047,
      });
      this.emit({
        type: 'CINEMATIC_SKILL',
        heroId: hero.id,
        templateId: hero.templateId,
        skillSlot: 'PASSIVE',
        skillName: pas.name,
        casterPos: { x: hero.x, y: 0, z: hero.z },
        targetPos: { x: hero.x, y: 0, z: hero.z },
        vfxVariant: 'ANNA_TIME_REVERSAL',
        colorHex: 0xfde047,
        radius: radiusTiles * this.map.tileSize,
        durationSec: 1.05,
      });
      return true;
    }

    if (hero.templateId === 'char_azuzu') {
      // Bão Lá: Launch target (2 ST PHYSICAL + STUN 1 turn), then auto-throw boomerang follow-up (+1 ST PHYSICAL)
      const rangeTiles = this.getHeroSkillRangeTiles(hero, 'PASSIVE');
      const livingEnemies = this.heroes.filter(
        (h) => h.teamId !== hero.teamId && h.state !== 'Defeated'
      );
      const picked =
        livingEnemies.find((e) => e.gridRow === aimCell.row && e.gridCol === aimCell.col) ??
        this.findClosestEnemyInTileRange(hero, rangeTiles);
      if (!picked || gridDistance({ row: hero.gridRow, col: hero.gridCol }, { row: picked.gridRow, col: picked.gridCol }) > rangeTiles) {
        return false;
      }

      this.faceToward(hero, picked.x, picked.z);
      hero.hasUsedPassiveThisTurn = true;
      hero.passiveIcdTurns = this.getSkillCooldownTurns(hero.templateId, 'PASSIVE');
      if ((hero.passiveIcdTurns ?? 0) > 0) this.freshPassiveCdHeroIds.add(hero.id);

      const dmgU = this.balance.scale.damagePerUnit;
      this.emit({
        type: 'CINEMATIC_SKILL',
        heroId: hero.id,
        templateId: hero.templateId,
        skillSlot: 'PASSIVE',
        skillName: pas.name,
        casterPos: { x: hero.x, y: 0, z: hero.z },
        targetPos: { x: picked.x, y: 0, z: picked.z },
        vfxVariant: 'AZUZU_LEAF_STORM',
        colorHex: def.palette.primaryHex,
        radius: 2.0,
        durationSec: 0.72,
      });

      // Step 1: Launch kick (2 ST PHYSICAL + STUN)
      this.applyDamage(hero, picked, 2 * dmgU, 'PHYSICAL');
      if (picked.currentHp > 0) {
        this.applyStatus(picked, {
          type: 'STUN',
          remainingSec: 2.4,
          remainingTurns: 1,
          magnitude: 1,
          sourceId: hero.id,
        });
        // Step 2: Automatic World Tree Leaf Boomerang follow-up (+1 ST PHYSICAL into airborne target)
        this.emit({
          type: 'PASSIVE_TRIGGERED',
          heroId: hero.id,
          templateId: hero.templateId,
          passiveKey: 'AZUZU_BOOMERANG_FOLLOWUP',
          casterPos: { x: hero.x, y: 0, z: hero.z },
          targetPos: { x: picked.x, y: 0, z: picked.z },
          colorHex: 0x4ade80,
        });
        this.applyDamage(hero, picked, 1 * dmgU, 'PHYSICAL');
      }
      this.checkWinCondition();
      return true;
    }

    if (hero.templateId === 'char_taythi') {
      // Chúc Phúc Mỹ Nhân: allow up to 2 picks to bless 2 allies OR self + 1 ally (+2 max HP each)
      if ((hero.taythiBlessSwapCharges ?? 0) <= 0) return false;
      const chosen =
        (targetHero && targetHero.teamId === hero.teamId ? targetHero : null) ??
        this.findLivingHeroAtTile(aimCell.row, aimCell.col, hero.teamId);
      if (!chosen || chosen.teamId !== hero.teamId) return false;
      const bonusHp = 2 * healU;
      const blessedIds = [...(hero.taythiBlessedAllyIds ?? [])];
      if (!blessedIds.includes(chosen.id)) {
        if (blessedIds.length >= 2) {
          const evictedId = blessedIds.shift();
          const evicted = evictedId ? this.heroes.find((x) => x.id === evictedId) : undefined;
          if (evicted) {
            evicted.maxHp = Math.max(1, evicted.maxHp - bonusHp);
            evicted.currentHp = Math.min(evicted.currentHp, evicted.maxHp);
          }
        }
        blessedIds.push(chosen.id);
        chosen.maxHp += bonusHp;
        chosen.currentHp = Math.min(chosen.maxHp, chosen.currentHp + bonusHp);
      }
      hero.taythiBlessedAllyIds = blessedIds;
      hero.taythiBlessSwapCharges = Math.max(0, (hero.taythiBlessSwapCharges ?? 1) - 1);
      hero.hasUsedPassiveThisTurn = hero.taythiBlessSwapCharges <= 0;
      this.emit({
        type: 'PASSIVE_TRIGGERED',
        heroId: hero.id,
        templateId: hero.templateId,
        passiveKey: 'TAYTHI_BEAUTY_BLESSING',
        casterPos: { x: hero.x, y: 0, z: hero.z },
        targetPos: { x: chosen.x, y: 0, z: chosen.z },
        colorHex: 0x5eead4,
      });
      this.emit({
        type: 'CINEMATIC_SKILL',
        heroId: hero.id,
        templateId: hero.templateId,
        skillSlot: 'PASSIVE',
        skillName: pas.name,
        casterPos: { x: hero.x, y: 0, z: hero.z },
        targetPos: { x: chosen.x, y: 0, z: chosen.z },
        colorHex: 0x5eead4,
        radius: 1.6,
        durationSec: 0.72,
      });
      return true;
    }

    return false;
  }

  public endActiveTurn(): CombatHero | null {
    if (this.phase !== 'COMBAT' || !this.isBattleActive) return null;
    const current = this.getActiveHero();
    if (current) {
      // Continuous 1 ST damage if hero ends turn standing on Angela's Con Đường Ánh Sáng
      const standingLight = this.lightPathTiles.find(
        (lp) => lp.teamId !== current.teamId && lp.row === current.gridRow && lp.col === current.gridCol
      );
      if (standingLight && current.state !== 'Defeated') {
        const angela = this.heroes.find((h) => h.id === standingLight.ownerId) ?? current;
        this.applyDamage(angela, current, 1 * this.balance.scale.damagePerUnit, 'MAGIC');
      }

      if (current.state !== 'Defeated') {
        current.state = 'Idle';
      }
      current.hasMovedThisTurn = false;
      current.hasActedThisTurn = false;
      current.hasUsedPassiveThisTurn = false;
      if (this.freshSkill1CdHeroIds.has(current.id)) {
        this.freshSkill1CdHeroIds.delete(current.id);
      } else {
        current.skill1CooldownTurns = Math.max(0, (current.skill1CooldownTurns ?? 0) - 1);
      }
      if (this.freshPassiveCdHeroIds.has(current.id)) {
        this.freshPassiveCdHeroIds.delete(current.id);
      } else {
        current.passiveIcdTurns = Math.max(0, (current.passiveIcdTurns ?? 0) - 1);
      }
      if ((current.cuongChienTurns ?? 0) > 0) {
        current.cuongChienTurns = (current.cuongChienTurns ?? 0) - 1;
        if (current.cuongChienTurns <= 0) {
          current.cuongChienStacks = 0;
        }
      }
      if ((current.tienquanAscensionTurns ?? 0) > 0) {
        current.tienquanAscensionTurns = (current.tienquanAscensionTurns ?? 0) - 1;
      }
      const expiredCages = current.statuses.filter(
        (s) => s.type === 'SHADOW_CAGE' && (s.remainingTurns ?? 1) - 1 <= 0
      );
      current.statuses = current.statuses
        .map((s) =>
          (s.remainingTurns ?? 0) >= 999
            ? s
            : { ...s, remainingTurns: (s.remainingTurns ?? 1) - 1 }
        )
        .filter((s) => (s.remainingTurns ?? 0) > 0);
      for (const cage of expiredCages) {
        if (current.state === 'Defeated') break;
        const cageOwner = this.heroes.find((h) => h.id === cage.sourceId) ?? current;
        this.emit({
          type: 'PASSIVE_TRIGGERED',
          heroId: cageOwner.id,
          templateId: cageOwner.templateId,
          passiveKey: 'FISHAL_CAGE_EXPLODE',
          casterPos: { x: cageOwner.x, y: 0, z: cageOwner.z },
          targetPos: { x: current.x, y: 0, z: current.z },
          colorHex: 0xa855f7,
        });
        this.applyDamage(cageOwner, current, 1 * this.balance.scale.damagePerUnit, 'MAGIC', {
          isCageBacklash: true,
        });
      }
      // Đại Trúc Ấn Phật Quang continuous DoT: 1 ST TRUE per stack at end of affected enemy's turn
      const sealStacks = current.buddhaSealStacks ?? 0;
      if (sealStacks > 0 && current.state !== 'Defeated') {
        const sealOwner = this.heroes.find((h) => h.id === current.buddhaSealSourceId) ?? current;
        this.emit({
          type: 'PASSIVE_TRIGGERED',
          heroId: sealOwner.id,
          templateId: sealOwner.templateId,
          passiveKey: 'DAITRUC_BUDDHA_SEAL_TICK',
          casterPos: { x: sealOwner.x, y: 0, z: sealOwner.z },
          targetPos: { x: current.x, y: 0, z: current.z },
          colorHex: 0xf59e0b,
        });
        this.applyDamage(sealOwner, current, sealStacks * this.balance.scale.damagePerUnit, 'TRUE', {
          isReflect: true,
        });
      }
    }

    this.dynamicObstacles = this.dynamicObstacles
      .map((o) => (o.permanent ? o : { ...o, remainingTurns: (o.remainingTurns ?? 2) - 1 }))
      .filter((o) => o.permanent || (o.remainingTurns ?? 0) > 0);

    this.checkWinCondition();
    if (!this.isBattleActive) return null;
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
    const injuredAlly = allies
      .slice()
      .sort((a, b) => a.currentHp / Math.max(1, a.maxHp) - b.currentHp / Math.max(1, b.maxHp))[0];

    // 1. Smart Active Passive evaluation before movement
    if (
      hero.templateId === 'char_ayumi' &&
      !hero.hasUsedPassiveThisTurn &&
      (hero.passiveIcdTurns ?? 0) <= 0
    ) {
      const endangeredAlly = allies
        .filter((a) => a.currentHp / Math.max(1, a.maxHp) < 0.6)
        .sort((a, b) => a.currentHp / Math.max(1, a.maxHp) - b.currentHp / Math.max(1, b.maxHp))[0];
      const safeFrontliner = allies
        .filter((a) => (a.role === 'TANKER' || a.role === 'FIGHTER') && a.currentHp / Math.max(1, a.maxHp) > 0.55)
        .sort((a, b) => b.currentHp - a.currentHp)[0];
      if (endangeredAlly && hero.currentHp / Math.max(1, hero.maxHp) > 0.48) {
        this.executeActivePassive(hero, { targetHeroId: endangeredAlly.id });
      } else if (hero.currentHp / Math.max(1, hero.maxHp) < 0.38 && safeFrontliner) {
        this.executeActivePassive(hero, { targetHeroId: safeFrontliner.id });
      }
    }

    // Omega smart transformation between Destruction (cluster knockup + stun) & Defense (turret poke + 2x armor)
    if (
      hero.templateId === 'char_omega' &&
      !hero.hasUsedPassiveThisTurn &&
      (hero.passiveIcdTurns ?? 0) <= 0
    ) {
      const nearestEnemy = this.pickAiPriorityTarget(hero, enemies, allies);
      const distNearest = gridDistance(
        { row: hero.gridRow, col: hero.gridCol },
        { row: nearestEnemy.gridRow, col: nearestEnemy.gridCol }
      );
      const hpRatio = hero.currentHp / Math.max(1, hero.maxHp);
      const clusterMax = enemies.reduce(
        (maxC, e) => Math.max(maxC, this.getEnemiesInTileRadius(e.gridRow, e.gridCol, 1, hero.teamId).length),
        0
      );
      const shouldDefense =
        hpRatio < 0.58 ||
        (distNearest >= 2 && distNearest <= 3 && (hero.skill1CooldownTurns ?? 0) > 0);
      const shouldDestruction =
        (clusterMax >= 2 || distNearest <= 3) &&
        hpRatio >= 0.65 &&
        (hero.skill1CooldownTurns ?? 0) <= 0;

      if (hero.omegaMode !== 'DEFENSE' && shouldDefense && !shouldDestruction) {
        this.executeActivePassive(hero, {});
      } else if (hero.omegaMode === 'DEFENSE' && shouldDestruction) {
        this.executeActivePassive(hero, {});
      }
    }

    // Upmax smart Genius Leap: evade adjacent melee divers or close into 3-tile turret range
    if (
      hero.templateId === 'char_upmax' &&
      !hero.hasUsedPassiveThisTurn &&
      (hero.passiveIcdTurns ?? 0) <= 0
    ) {
      const adjacentThreat = this.getEnemiesInTileRadius(hero.gridRow, hero.gridCol, 1, hero.teamId).length > 0;
      const inRangeNow = enemies.some(
        (e) => gridDistance({ row: hero.gridRow, col: hero.gridCol }, { row: e.gridRow, col: e.gridCol }) <= 3
      );
      if (adjacentThreat || !inRangeNow) {
        const leapTiles = this.getTargetableTiles(hero.id, 'PASSIVE');
        const focus = this.pickAiPriorityTarget(hero, enemies, allies);
        let bestLeap: GridCoord | null = null;
        let bestLeapScore = -Infinity;
        for (const t of leapTiles) {
          const distFocus = gridDistance(t, { row: focus.gridRow, col: focus.gridCol });
          const enemiesInFireRange = enemies.filter(
            (e) => gridDistance(t, { row: e.gridRow, col: e.gridCol }) <= 3
          ).length;
          const s =
            this.scoreAiTilePosition(hero, t, focus, enemies, allies) +
            (enemiesInFireRange > 0 ? 35 : 0) +
            (distFocus >= 2 && distFocus <= 3 ? 25 : 0);
          if (s > bestLeapScore) {
            bestLeapScore = s;
            bestLeap = t;
          }
        }
        if (bestLeap) {
          this.executeActivePassive(hero, { aimCell: bestLeap });
        }
      }
    }

    // Fishal smart Nương Hồn Thuật active passive: launch raven soul down a high-value line
    if (
      hero.templateId === 'char_fishal' &&
      !hero.hasUsedPassiveThisTurn &&
      (hero.passiveIcdTurns ?? 0) <= 0
    ) {
      const targetInLine = enemies.find(
        (e) =>
          gridDistance({ row: hero.gridRow, col: hero.gridCol }, { row: e.gridRow, col: e.gridCol }) <= 5
      );
      if (targetInLine) {
        this.executeActivePassive(hero, {
          aimCell: { row: targetInLine.gridRow, col: targetInLine.gridCol },
        });
      }
    }

    // Anna smart Can Thiệp Thời Gian: rewind when any nearby ally falls below 50% HP
    if (
      hero.templateId === 'char_anna' &&
      !hero.hasUsedPassiveThisTurn &&
      (hero.passiveIcdTurns ?? 0) <= 0
    ) {
      const endangeredAlly = this.heroes.find(
        (h) =>
          h.teamId === hero.teamId &&
          h.state !== 'Defeated' &&
          h.currentHp <= h.maxHp * 0.5 &&
          gridDistance({ row: hero.gridRow, col: hero.gridCol }, { row: h.gridRow, col: h.gridCol }) <= 3
      );
      if (endangeredAlly) {
        this.executeActivePassive(hero, {
          aimCell: { row: hero.gridRow, col: hero.gridCol },
        });
      }
    }

    // Azuzu smart Bão Lá: launch + boomerang follow-up when an enemy is within 2 tiles
    if (
      hero.templateId === 'char_azuzu' &&
      !hero.hasUsedPassiveThisTurn &&
      (hero.passiveIcdTurns ?? 0) <= 0
    ) {
      const victim = this.findClosestEnemyInTileRange(hero, 2);
      if (victim) {
        this.executeActivePassive(hero, {
          aimCell: { row: victim.gridRow, col: victim.gridCol },
        });
      }
    }

    // 2. Evaluate all candidate (Tile × Order × Action × Target) tactical plans
    const candidates: Array<{ row: number; col: number; dist: number }> = [
      { row: hero.gridRow, col: hero.gridCol, dist: 0 },
      ...(hero.hasMovedThisTurn
        ? []
        : this.getReachableTiles(hero.id).map((t) => ({ row: t.row, col: t.col, dist: t.dist }))),
    ];

    interface AiActionPlan {
      slot: 'BASIC' | 'SKILL_1' | 'NONE';
      targetHero: CombatHero | null;
      aimCell: GridCoord;
      actionScore: number;
      isKillPlan: boolean;
    }

    interface AiFullPlan {
      order: 'MOVE_THEN_ACT' | 'ACT_FIRST';
      tile: { row: number; col: number; dist: number };
      action: AiActionPlan;
      totalScore: number;
    }

    const evaluateBestActionFromTile = (fromTile: GridCoord): AiActionPlan => {
      const s1Ready =
        (hero.skill1CooldownTurns ?? 0) <= 0 &&
        !(hero.templateId === 'char_koichi' && hero.sniperAmmo <= 0);
      const basicRange = this.getHeroSkillRangeTiles(hero, 'BASIC');
      const s1Range = this.getHeroSkillRangeTiles(hero, 'SKILL_1');

      let best: AiActionPlan = {
        slot: 'NONE',
        targetHero: null,
        aimCell: fromTile,
        actionScore: 0,
        isKillPlan: false,
      };

      // Helper to check if a slot outperforms current best
      const consider = (cand: AiActionPlan) => {
        if (cand.actionScore > best.actionScore) {
          best = cand;
        }
      };

      // Consider BASIC against each reachable enemy from `fromTile`
      for (const enemy of enemies) {
        if (gridDistance(fromTile, { row: enemy.gridRow, col: enemy.gridCol }) > basicRange) continue;
        const evalRes = this.scoreAiAttackPlan(hero, fromTile, 'BASIC', enemy, {
          row: enemy.gridRow,
          col: enemy.gridCol,
        });
        consider({
          slot: 'BASIC',
          targetHero: enemy,
          aimCell: { row: enemy.gridRow, col: enemy.gridCol },
          actionScore: evalRes.score,
          isKillPlan: evalRes.hasKill,
        });
      }

      // Consider SKILL_1 if off cooldown
      if (s1Ready) {
        if (hero.templateId === 'char_angela' || hero.templateId === 'char_babara') {
          const teamTargets = [hero, ...allies];
          const injuredCount = teamTargets.filter((a) => a.currentHp < a.maxHp * 0.92).length;
          const lowestAlly = teamTargets
            .slice()
            .sort((a, b) => a.currentHp / Math.max(1, a.maxHp) - b.currentHp / Math.max(1, b.maxHp))[0];
          const missingRatio = 1 - lowestAlly.currentHp / Math.max(1, lowestAlly.maxHp);

          if (hero.templateId === 'char_angela') {
            const enemyOnLowAlly = enemies.some(
              (e) => gridDistance({ row: e.gridRow, col: e.gridCol }, { row: lowestAlly.gridRow, col: lowestAlly.gridCol }) <= 2
            );
            const supportScore =
              62 +
              missingRatio * 145 +
              (enemyOnLowAlly ? 40 : 0) +
              (lowestAlly.role === 'MARKSMAN' || lowestAlly.role === 'MAGE' ? 18 : 0);
            consider({
              slot: 'SKILL_1',
              targetHero: lowestAlly,
              aimCell: { row: lowestAlly.gridRow, col: lowestAlly.gridCol },
              actionScore: supportScore,
              isKillPlan: false,
            });
          } else {
            // Babara: Skill 1 AoE damage + slow + massive heal wave
            for (const enemy of enemies) {
              const evalRes = this.scoreAiAttackPlan(hero, fromTile, 'SKILL_1', enemy, {
                row: enemy.gridRow,
                col: enemy.gridCol,
              });
              const healBonus = 48 + injuredCount * 34 + missingRatio * 120;
              consider({
                slot: 'SKILL_1',
                targetHero: enemy,
                aimCell: { row: enemy.gridRow, col: enemy.gridCol },
                actionScore: evalRes.score + healBonus,
                isKillPlan: evalRes.hasKill,
              });
            }
          }
        } else if (hero.templateId === 'char_akachi') {
          const adjEnemies = enemies.filter(
            (e) => Math.max(Math.abs(e.gridRow - fromTile.row), Math.abs(e.gridCol - fromTile.col)) <= 1
          );
          if (adjEnemies.length > 0) {
            const evalRes = this.scoreAiAttackPlan(hero, fromTile, 'SKILL_1', adjEnemies[0], fromTile);
            consider({
              slot: 'SKILL_1',
              targetHero: adjEnemies[0],
              aimCell: fromTile,
              actionScore: evalRes.score,
              isKillPlan: evalRes.hasKill,
            });
          }
        } else if (hero.templateId === 'char_omega' && hero.omegaMode === 'DEFENSE') {
          const inRangeEnemies = enemies.filter(
            (e) => gridDistance(fromTile, { row: e.gridRow, col: e.gridCol }) <= s1Range
          );
          if (inRangeEnemies.length > 0) {
            for (const enemy of inRangeEnemies) {
              const evalRes = this.scoreAiAttackPlan(hero, fromTile, 'SKILL_1', enemy, {
                row: enemy.gridRow,
                col: enemy.gridCol,
              });
              const fortressBonus = 52 + (1 - hero.currentHp / Math.max(1, hero.maxHp)) * 75;
              consider({
                slot: 'SKILL_1',
                targetHero: enemy,
                aimCell: { row: enemy.gridRow, col: enemy.gridCol },
                actionScore: evalRes.score + fortressBonus,
                isKillPlan: evalRes.hasKill,
              });
            }
          } else if (hero.currentHp / Math.max(1, hero.maxHp) < 0.72) {
            consider({
              slot: 'SKILL_1',
              targetHero: null,
              aimCell: fromTile,
              actionScore: 45 + (1 - hero.currentHp / Math.max(1, hero.maxHp)) * 70,
              isKillPlan: false,
            });
          }
        } else {
          for (const enemy of enemies) {
            if (gridDistance(fromTile, { row: enemy.gridRow, col: enemy.gridCol }) > s1Range) continue;
            const evalRes = this.scoreAiAttackPlan(hero, fromTile, 'SKILL_1', enemy, {
              row: enemy.gridRow,
              col: enemy.gridCol,
            });
            // Don't waste an expensive Skill 1 if BASIC from the same position already secures a lethal kill
            const wastePenalty =
              best.slot === 'BASIC' && best.isKillPlan && evalRes.hitCount <= 1 ? 45 : 6;
            consider({
              slot: 'SKILL_1',
              targetHero: enemy,
              aimCell: { row: enemy.gridRow, col: enemy.gridCol },
              actionScore: evalRes.score - wastePenalty,
              isKillPlan: evalRes.hasKill,
            });
          }
        }
      }

      return best;
    };

    const currentTile: GridCoord = { row: hero.gridRow, col: hero.gridCol };
    const priorityTarget = this.pickAiPriorityTarget(hero, enemies, allies);
    const currentAction = evaluateBestActionFromTile(currentTile);

    let bestPlan: AiFullPlan = {
      order: 'MOVE_THEN_ACT',
      tile: candidates[0],
      action: currentAction,
      totalScore: currentAction.actionScore + this.scoreAiTilePosition(hero, currentTile, priorityTarget, enemies, allies),
    };

    // Option A: Move to candidate tile -> then Act
    for (const c of candidates) {
      const act = c.dist === 0 ? currentAction : evaluateBestActionFromTile(c);
      const posScore = this.scoreAiTilePosition(hero, c, act.targetHero ?? priorityTarget, enemies, allies);
      const total = act.actionScore + posScore;
      if (total > bestPlan.totalScore) {
        bestPlan = {
          order: 'MOVE_THEN_ACT',
          tile: c,
          action: act,
          totalScore: total,
        };
      }
    }

    // Option B: Act from current tile first -> then kite/reposition to safest tile (great for ranged & finishers!)
    if (currentAction.slot !== 'NONE' && !hero.hasMovedThisTurn) {
      let bestKiteTile = candidates[0];
      let bestKitePosScore = -Infinity;
      for (const c of candidates) {
        const s = this.scoreAiTilePosition(hero, c, currentAction.targetHero ?? priorityTarget, enemies, allies);
        if (s > bestKitePosScore) {
          bestKitePosScore = s;
          bestKiteTile = c;
        }
      }
      const actFirstTotal = currentAction.actionScore + bestKitePosScore + (currentAction.isKillPlan ? 8 : 0);
      if (actFirstTotal > bestPlan.totalScore) {
        bestPlan = {
          order: 'ACT_FIRST',
          tile: bestKiteTile,
          action: currentAction,
          totalScore: actFirstTotal,
        };
      }
    }

    const focusEnemy = bestPlan.action.targetHero ?? priorityTarget;
    hero.lockedTargetId = focusEnemy.id;

    // 3. Emergency Star Shift Badge (if no lethal kill available & critically low HP)
    if (
      this.gameContext === 'ARENA' &&
      hero.badgeId === 'badge_sao_doi_ngoi' &&
      !hero.badgeUsed &&
      !hero.hasMovedThisTurn &&
      !hero.hasActedThisTurn &&
      !bestPlan.action.isKillPlan &&
      hero.currentHp / Math.max(1, hero.maxHp) <= 0.36
    ) {
      this.activateActiveBadge(hero.id);
      return { movedTo: null, actionSlot: 'NONE' };
    }

    // Helper for executing chosen combat skill + Blood Rose badge
    const runChosenAction = (planAction: AiActionPlan): 'BASIC' | 'SKILL_1' | 'NONE' => {
      if (planAction.slot === 'NONE' || hero.state === 'Defeated' || !this.isBattleActive) {
        return 'NONE';
      }
      if (
        this.gameContext === 'ARENA' &&
        hero.badgeId === 'badge_hoa_hong_mau' &&
        !hero.badgeUsed &&
        !hero.hasActedThisTurn &&
        hero.currentHp < hero.maxHp * 0.84
      ) {
        this.activateActiveBadge(hero.id);
      }
      const ok = this.executeActiveAction(planAction.slot, {
        targetHeroId: planAction.targetHero?.id,
        aimCell: planAction.aimCell,
      });
      return ok ? planAction.slot : 'NONE';
    };

    const runMidTurnPassives = (targetForPassive: CombatHero) => {
      if (!this.isBattleActive || hero.state === 'Defeated') return;
      if (
        hero.templateId === 'char_koichi' &&
        !hero.hasUsedPassiveThisTurn &&
        (hero.passiveIcdTurns ?? 0) <= 0
      ) {
        // Place bomb on choke tile in front of target or threatening melee diver
        const trapCol = Math.max(
          0,
          Math.min(BOARD_COLS - 1, targetForPassive.gridCol + Math.sign(hero.gridCol - targetForPassive.gridCol))
        );
        this.executeActivePassive(hero, { aimCell: { row: targetForPassive.gridRow, col: trapCol } });
      }
      if (hero.templateId === 'char_minhy' && !hero.hasUsedPassiveThisTurn && (hero.passiveIcdTurns ?? 0) <= 0) {
        if (!hero.umbrellaPos) {
          const midCol = Math.max(
            0,
            Math.min(BOARD_COLS - 1, Math.round((hero.gridCol + targetForPassive.gridCol) / 2))
          );
          this.executeActivePassive(hero, { aimCell: { row: targetForPassive.gridRow, col: midCol } });
        } else if (hero.sakuraStacks >= 2) {
          const uc = worldToGrid(hero.umbrellaPos.x, hero.umbrellaPos.z);
          if (uc && this.getEnemiesInTileRadius(uc.row, uc.col, 1, hero.teamId).length > 0) {
            this.executeActivePassive(hero, { aimCell: uc });
          }
        }
      }
    };

    let movedTo: MovePreview | null = null;
    let actionSlot: 'BASIC' | 'SKILL_1' | 'NONE' = 'NONE';

    if (bestPlan.order === 'ACT_FIRST') {
      actionSlot = runChosenAction(bestPlan.action);
      if (this.isBattleActive && hero.state !== 'Defeated' && bestPlan.tile.dist > 0 && !hero.hasMovedThisTurn) {
        movedTo = this.moveActiveHeroToTile(bestPlan.tile.row, bestPlan.tile.col);
      }
      runMidTurnPassives(focusEnemy);
    } else {
      if (bestPlan.tile.dist > 0 && !hero.hasMovedThisTurn) {
        movedTo = this.moveActiveHeroToTile(bestPlan.tile.row, bestPlan.tile.col);
      }
      runMidTurnPassives(focusEnemy);
      if (this.isBattleActive && hero.state !== 'Defeated' && !hero.hasActedThisTurn) {
        actionSlot = runChosenAction(bestPlan.action);
        if (actionSlot === 'NONE') {
          const fallback = evaluateBestActionFromTile({ row: hero.gridRow, col: hero.gridCol });
          actionSlot = runChosenAction(fallback);
        }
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
          h.actionGauge = (h.actionGauge ?? 0) + this.getHeroGaugeSpeed(h);
        }
        continue;
      }

      best.actionGauge = (best.actionGauge ?? 0) - 100;
      this.turnCount += 1;
      const newRound = Math.floor((this.turnCount - 1) / 6) + 1;
      if (newRound > this.roundNumber) {
        this.roundNumber = newRound;
      }

      // Tick Musa's Khúc Hát Sao Trời & Payna's Cú Ma Pháp active waves on subsequent turns
      const ownerZones = this.starfallZones.filter((z) => z.ownerId === best.id && z.remainingWaves > 0);
      if (ownerZones.length > 0) {
        for (const z of ownerZones) {
          if (z.kind === 'OWL_STORM') {
            this.triggerOwlStormWave(best, z, true);
          } else {
            this.triggerStarfallWave(best, z, true);
          }
        }
        this.starfallZones = this.starfallZones.filter((z) => z.remainingWaves > 0);
        this.checkWinCondition();
        if (!this.isBattleActive) return null;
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
      best.hasUsedPassiveThisTurn = false;
      this.activeHeroId = best.id;

      // Nahida Passive: Cầu Nguyện Trước Ánh Sáng triggers on every even personal turn (2, 4, 6...)
      if (best.templateId === 'char_nahida') {
        best.prayerTurnCount = (best.prayerTurnCount ?? 0) + 1;
        if (best.prayerTurnCount % 2 === 0) {
          this.triggerNahidaPrayer(best);
        }
      }

      // Lunala Passive: Ánh Trăng Chúc Phúc grants 2 permanent shields to Mystic Forest allies every 2 turns
      if (best.templateId === 'char_lunala') {
        best.lunalaTurnCount = (best.lunalaTurnCount ?? 0) + 1;
        if (best.lunalaTurnCount % 2 === 0) {
          this.triggerLunalaForestShields(best);
        }
      }

      // Tiên Quân Skill 1 follow-up: deployed Bích Nguyệt / Hải Nhật swords keep pursuing on turn start
      if (best.templateId === 'char_tienquan') {
        this.triggerTienQuanSwordPursuit(best);
      }

      this.emit({ type: 'TURN_STARTED', heroId: best.id, roundNumber: this.roundNumber });
      return best;
    }

    return null;
  }

  private getAkachiIronWillBonus(hero: CombatHero): number {
    if (hero.templateId !== 'char_akachi' && hero.templateId !== 'char_sakura') return 0;
    const missingRatio = (hero.maxHp - hero.currentHp) / Math.max(1, hero.maxHp);
    if (missingRatio >= 0.55) return 2;
    if (missingRatio >= 0.25) return 1;
    return 0;
  }

  private getCaptainFallenBonus(hero: CombatHero): number {
    if (hero.templateId !== 'char_captain') return 0;
    return this.getFallenAlliesCount(hero);
  }

  private grantAlanDragonSeal(hero: CombatHero, center: GridCoord): boolean {
    if (hero.templateId !== 'char_alan') return false;
    hero.dragonSeals = (hero.dragonSeals ?? 0) + 1;
    if (hero.dragonSeals < 3) return false;

    hero.dragonSeals = 0;
    hero.dragonProcs = (hero.dragonProcs ?? 0) + 1;
    const dmgU = this.balance.scale.damagePerUnit;
    const healU = this.balance.scale.healPerUnit;

    for (const e of this.getEnemiesInTileRadius(center.row, center.col, 1, hero.teamId)) {
      this.applyDamage(hero, e, 2 * dmgU, 'PHYSICAL');
      this.applyStatus(e, { type: 'STUN', remainingSec: 1.0, remainingTurns: 1, magnitude: 1, sourceId: hero.id });
    }
    this.applyStatus(hero, { type: 'CC_IMMUNE', remainingSec: 2.0, remainingTurns: 2, magnitude: 1, sourceId: hero.id });
    this.healHero(hero, hero, 2 * healU);
    this.emit({
      type: 'PASSIVE_TRIGGERED',
      heroId: hero.id,
      templateId: hero.templateId,
      passiveKey: 'ALAN_SEAL_HEAL',
      casterPos: { x: hero.x, y: 0, z: hero.z },
      colorHex: 0xeab308,
    });
    return true;
  }

  private triggerBabaraHealingWave(babara: CombatHero, healAmount: number): void {
    const allies = this.heroes.filter(
      (h) =>
        h.teamId === babara.teamId &&
        h.state !== 'Defeated' &&
        (h.id === babara.id ||
          gridDistance({ row: babara.gridRow, col: babara.gridCol }, { row: h.gridRow, col: h.gridCol }) <= 3)
    );
    for (const ally of allies) {
      this.healHero(babara, ally, healAmount);
    }
    const targetAlly = allies.find((a) => a.id !== babara.id) ?? babara;
    this.emit({
      type: 'PASSIVE_TRIGGERED',
      heroId: babara.id,
      templateId: babara.templateId,
      passiveKey: 'BABARA_MELODY',
      casterPos: { x: babara.x, y: 0, z: babara.z },
      targetPos: { x: targetAlly.x, y: 0, z: targetAlly.z },
      colorHex: 0xfde047,
    });
  }

  private triggerBabaraDancingNote(babara: CombatHero, center: GridCoord): void {
    const dmgU = this.balance.scale.damagePerUnit;
    const healU = this.balance.scale.healPerUnit;
    let enemies = this.getEnemiesInTileRadius(center.row, center.col, 1, babara.teamId).slice(0, 2);
    if (enemies.length === 0) {
      enemies = this.heroes.filter((h) => h.teamId !== babara.teamId && h.state !== 'Defeated').slice(0, 2);
    } else if (enemies.length === 1) {
      const extra = this.heroes.find(
        (h) => h.teamId !== babara.teamId && h.state !== 'Defeated' && h.id !== enemies[0].id
      );
      if (extra) enemies.push(extra);
    }

    for (const e of enemies) {
      this.applyDamage(babara, e, 1 * dmgU, 'MAGIC');
      this.applyStatus(e, { type: 'SLOW', remainingSec: 2, remainingTurns: 2, magnitude: 0.25, sourceId: babara.id });
    }
    this.triggerBabaraHealingWave(babara, 3 * healU);
  }

  private triggerTienQuanSwordPursuit(hero: CombatHero): void {
    if (hero.templateId !== 'char_tienquan' || hero.state === 'Defeated') return;
    if ((hero.tienquanSwordsTurns ?? 0) <= 0) return;
    if (!hero.tienquanBichNguyetActive && !hero.tienquanHaiNhatActive) {
      hero.tienquanSwordsTurns = 0;
      return;
    }

    const dmgU = this.balance.scale.damagePerUnit;
    let target = hero.tienquanSwordsTargetId
      ? this.heroes.find((h) => h.id === hero.tienquanSwordsTargetId && h.teamId !== hero.teamId && h.state !== 'Defeated')
      : undefined;
    if (!target) {
      target = this.heroes
        .filter((h) => h.teamId !== hero.teamId && h.state !== 'Defeated')
        .sort(
          (a, b) =>
            gridDistance({ row: hero.gridRow, col: hero.gridCol }, { row: a.gridRow, col: a.gridCol }) -
            gridDistance({ row: hero.gridRow, col: hero.gridCol }, { row: b.gridRow, col: b.gridCol })
        )[0];
    }

    if (target) {
      hero.tienquanSwordsTargetId = target.id;
      if (hero.tienquanBichNguyetActive && target.currentHp > 0) {
        this.applyDamage(hero, target, 2 * dmgU, 'PHYSICAL', { bonusCritChance: 0.35 });
      }
      if (hero.tienquanHaiNhatActive && target.currentHp > 0) {
        this.applyDamage(hero, target, 1 * dmgU, 'MAGIC');
      }
      this.emit({
        type: 'PASSIVE_TRIGGERED',
        heroId: hero.id,
        templateId: hero.templateId,
        passiveKey: 'TIENQUAN_SWORD_PURSUIT',
        casterPos: { x: hero.x, y: 0, z: hero.z },
        targetPos: { x: target.x, y: 0, z: target.z },
        colorHex: 0x38bdf8,
      });
    }

    hero.tienquanSwordsTurns = Math.max(0, (hero.tienquanSwordsTurns ?? 1) - 1);
    if (hero.tienquanSwordsTurns <= 0) {
      hero.tienquanBichNguyetActive = false;
      hero.tienquanHaiNhatActive = false;
      hero.tienquanSwordsTargetId = null;
    }
  }

  private applyBuddhaSeal(source: CombatHero, target: CombatHero): void {
    if (target.teamId === source.teamId || target.state === 'Defeated') return;
    target.buddhaSealStacks = Math.min(5, (target.buddhaSealStacks ?? 0) + 1);
    target.buddhaSealSourceId = source.id;
  }

  private fireTeannasPiercingHeart(hero: CombatHero, target: CombatHero | null, aim: GridCoord): void {
    const dmgU = this.balance.scale.damagePerUnit;
    hero.teannasStacks = 0;
    const dest = target ? { row: target.gridRow, col: target.gridCol } : aim;
    const dRow = dest.row - hero.gridRow;
    const dCol = dest.col - hero.gridCol;
    const dirLen = Math.hypot(dRow, dCol) || 1;
    const ur = dRow / dirLen;
    const uc = dCol / dirLen;
    const maxLen = 10;

    const hitSet = new Set<string>();
    const victims: CombatHero[] = [];
    for (const enemy of this.heroes) {
      if (enemy.teamId === hero.teamId || enemy.state === 'Defeated') continue;
      const inAoE = gridDistance(dest, { row: enemy.gridRow, col: enemy.gridCol }) <= 1;
      const er = enemy.gridRow - hero.gridRow;
      const ec = enemy.gridCol - hero.gridCol;
      const proj = er * ur + ec * uc;
      const perp = Math.abs(er * uc - ec * ur);
      const inLine = proj >= 0 && proj <= maxLen + 0.5 && perp <= 1.2;
      if ((target && enemy.id === target.id) || inAoE || inLine) {
        if (!hitSet.has(enemy.id)) {
          hitSet.add(enemy.id);
          victims.push(enemy);
        }
      }
    }

    for (const victim of victims) {
      this.applyDamage(hero, victim, 6 * dmgU, 'TRUE');
      if (victim.currentHp > 0 && victim.state !== 'Defeated') {
        this.applyStatus(victim, {
          type: 'STUN',
          remainingSec: 2,
          remainingTurns: 1,
          magnitude: 1,
          sourceId: hero.id,
        });
        this.knockbackHeroAwayFrom(hero, victim);
      }
    }

    const destWorld = target ? { x: target.x, y: 0, z: target.z } : gridToWorld(dest.row, dest.col);
    this.emit({
      type: 'PASSIVE_TRIGGERED',
      heroId: hero.id,
      templateId: hero.templateId,
      passiveKey: 'TEANNAS_PIERCING_HEART',
      casterPos: { x: hero.x, y: 0, z: hero.z },
      targetPos: { x: destWorld.x, y: 0, z: destWorld.z },
      colorHex: 0x34d399,
    });
  }

  private performBasicAttackTactical(hero: CombatHero, target: CombatHero): { vfxVariant?: string } {
    hero.basicHitCount += 1;
    if (hero.templateId === 'char_teannas' && (hero.teannasStacks ?? 0) >= 3) {
      this.fireTeannasPiercingHeart(hero, target, { row: target.gridRow, col: target.gridCol });
      return { vfxVariant: 'TEANNAS_PIERCING_HEART' };
    }
    const u = this.balance.scale.damagePerUnit;
    let dmg = 1 * u;
    const dmgType: DamageType =
      hero.templateId === 'char_nahida' || (hero.templateId === 'char_mico' && hero.micoForm === 'FOX')
        ? 'PHYSICAL'
        : hero.role === 'MAGE' || hero.role === 'SUPPORT' || hero.templateId === 'char_captain'
          ? 'MAGIC'
          : 'PHYSICAL';
    let vfxVariant: string | undefined;

    if (hero.templateId === 'char_akachi' || hero.templateId === 'char_sakura') {
      const bonus = this.getAkachiIronWillBonus(hero);
      dmg += bonus * u;
      if (hero.templateId === 'char_sakura') {
        vfxVariant = 'SAKURA_FIST_STRIKE';
      }
      if (bonus > 0) {
        this.emit({
          type: 'PASSIVE_TRIGGERED',
          heroId: hero.id,
          templateId: hero.templateId,
          passiveKey: hero.templateId === 'char_sakura' ? 'SAKURA_IRON_WILL' : 'AKACHI_IRON_WILL',
          casterPos: { x: hero.x, y: 0, z: hero.z },
          colorHex: hero.templateId === 'char_sakura' ? 0xfb7185 : 0xf59e0b,
        });
      }
    } else if (hero.templateId === 'char_captain') {
      dmg += this.getCaptainFallenBonus(hero) * u;
    } else if (hero.templateId === 'char_butterfly') {
      dmg += (hero.butterflyPursuitStacks ?? 0) * u;
    } else if (hero.templateId === 'char_taraa') {
      const berserkBonus = this.getTaraaBerserkBonus(hero);
      if (berserkBonus > 0) {
        dmg += berserkBonus * u;
      }
      vfxVariant = 'TARAA_HAMMER_SMASH';
    }

    this.applyDamage(hero, target, dmg, dmgType);

    if (hero.templateId === 'char_alan' && hero.state !== 'Defeated') {
      const dragonTriggered = this.grantAlanDragonSeal(hero, { row: target.gridRow, col: target.gridCol });
      if (dragonTriggered) vfxVariant = 'ALAN_DRAGON';
    }

    if (hero.templateId === 'char_babara' && hero.state !== 'Defeated') {
      hero.babaraCastCount = (hero.babaraCastCount ?? 0) + 1;
      if (hero.babaraCastCount % 3 === 0) {
        this.triggerBabaraDancingNote(hero, { row: target.gridRow, col: target.gridCol });
      } else {
        this.triggerBabaraHealingWave(hero, 1 * this.balance.scale.healPerUnit);
      }
    }

    if (hero.templateId === 'char_omega' && hero.omegaMode === 'DEFENSE') {
      vfxVariant = 'OMEGA_TURRET_SHOT';
    }

    if (hero.templateId === 'char_skai') {
      vfxVariant = 'SKAI_DUAL_SHOT';
      if (hero.hasMovedThisTurn && hero.state !== 'Defeated') {
        hero.actionGauge = Math.min(100, (hero.actionGauge ?? 0) + 15);
      }
    }

    if (hero.templateId === 'char_upmax') {
      vfxVariant = 'UPMAX_BLASTER';
    }

    if (hero.templateId === 'char_violet') {
      vfxVariant = 'VIOLET_SINGLE_SHOT';
    }

    if (hero.templateId === 'char_windy') {
      vfxVariant = 'WINDY_WIND_BLADE';
    }

    if (hero.templateId === 'char_mico') {
      vfxVariant = hero.micoForm === 'FOX' ? 'MICO_FOX_CLAW' : 'MICO_ORB_SHOT';
    }

    if (hero.templateId === 'char_fishal') {
      vfxVariant = 'FISHAL_FEATHER_SHOT';
    }

    if (hero.templateId === 'char_payna') {
      vfxVariant = 'PAYNA_LEAF_BOLT';
    }

    if (hero.templateId === 'char_anna') {
      vfxVariant = 'ANNA_FAIRY_DUST';
    }

    if (hero.templateId === 'char_dolia') {
      vfxVariant = hero.doliaForm === 'MERMAID' ? 'DOLIA_MERMAID_BOLT' : 'DOLIA_WATER_SLASH_BASIC';
    }

    if (hero.templateId === 'char_azuzu') {
      vfxVariant = 'AZUZU_BOOMERANG_SNAP';
    }

    if (hero.templateId === 'char_lunala') {
      vfxVariant = 'LUNALA_MOON_BOLT';
    }

    if (hero.templateId === 'char_teannas' && hero.state !== 'Defeated') {
      hero.teannasStacks = Math.min(3, (hero.teannasStacks ?? 0) + 1);
      vfxVariant = 'TEANNAS_BASIC_ARROW';
    }

    if (hero.templateId === 'char_tienquan') {
      vfxVariant = 'TIENQUAN_DUAL_SLASH';
    }

    if (hero.templateId === 'char_daitruc') {
      this.applyBuddhaSeal(hero, target);
      vfxVariant = 'DAITRUC_PALM_STRIKE';
    }

    if (hero.templateId === 'char_daitien') {
      vfxVariant = 'DAITIEN_INK_BOLT';
    }

    if (hero.templateId === 'char_vuonglam') {
      vfxVariant = 'VUONGLAM_BASIC_SLASH';
      this.grantVuongLamSwordQi(hero, { row: target.gridRow, col: target.gridCol });
    }

    if (hero.templateId === 'char_taythi') {
      vfxVariant = 'TAYTHI_LOTUS_BOLT';
    }

    if (hero.templateId === 'char_musa' && hero.state !== 'Defeated') {
      this.triggerMusaHarmonyPulse(hero, target);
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
    aborted?: boolean;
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
      case 'char_sakura': {
        hero.skill1CooldownTurns = cd;
        vfxX = hero.x;
        vfxZ = hero.z;
        const isSakura = hero.templateId === 'char_sakura';
        vfxVariant = isSakura ? 'SAKURA_FIST_COMBO' : 'AKACHI_FIST_COMBO';
        const ironBonus = this.getAkachiIronWillBonus(hero);
        if (ironBonus > 0) {
          this.emit({
            type: 'PASSIVE_TRIGGERED',
            heroId: hero.id,
            templateId: hero.templateId,
            passiveKey: isSakura ? 'SAKURA_IRON_WILL' : 'AKACHI_IRON_WILL',
            casterPos: { x: hero.x, y: 0, z: hero.z },
            colorHex: isSakura ? 0xfb7185 : 0xf59e0b,
          });
        }
        const enemies = this.getEnemiesInTileRadius(hero.gridRow, hero.gridCol, 1, hero.teamId);
        for (const e of enemies) {
          this.applyDamage(hero, e, (3 + ironBonus) * dmgU, 'PHYSICAL');
          this.applyStatus(e, { type: 'STUN', remainingSec: 1.0, remainingTurns: 1, magnitude: 1, sourceId: hero.id });
        }
        break;
      }

      case 'char_alan': {
        hero.skill1CooldownTurns = cd;
        secondaryPos = { x: hero.x, y: 0, z: hero.z };
        this.dashHeroTowardTile(hero, aim.row, aim.col, 1);
        vfxX = hero.x;
        vfxZ = hero.z;
        const dashDmg = (2 + (hero.dragonProcs ?? 0)) * dmgU;
        for (const e of this.getEnemiesInTileRadius(hero.gridRow, hero.gridCol, 1, hero.teamId)) {
          this.applyDamage(hero, e, dashDmg, 'PHYSICAL');
        }
        const triggeredDragon = this.grantAlanDragonSeal(hero, { row: hero.gridRow, col: hero.gridCol });
        vfxVariant = triggeredDragon ? 'ALAN_DRAGON' : 'ALAN_SLASH';
        break;
      }

      case 'char_angela': {
        hero.skill1CooldownTurns = cd;
        const explicitAlly =
          target && target.teamId === hero.teamId && target.id !== hero.id ? target : null;
        const otherAllies = this.heroes.filter(
          (h) => h.teamId === hero.teamId && h.state !== 'Defeated' && h.id !== hero.id
        );
        const ally =
          explicitAlly ??
          otherAllies.sort((a, b) => a.currentHp / a.maxHp - b.currentHp / b.maxHp)[0] ??
          hero;

        this.applyStatus(hero, {
          type: 'SHIELD',
          remainingSec: 4,
          remainingTurns: 2,
          magnitude: 2 * shieldU,
          sourceId: hero.id,
        });
        if (ally.id !== hero.id) {
          this.applyStatus(ally, {
            type: 'SHIELD',
            remainingSec: 4,
            remainingTurns: 2,
            magnitude: 2 * shieldU,
            sourceId: hero.id,
          });
          this.extendAngelaLightPathTo(hero, ally);
        } else {
          this.createAngelaLightPath(hero);
        }
        secondaryPos = { x: hero.x, y: 0, z: hero.z };
        vfxX = ally.x;
        vfxZ = ally.z;
        vfxRadius = 2.0;
        vfxVariant = 'ANGELA_AEGIS';
        break;
      }

      case 'char_ayumi': {
        hero.skill1CooldownTurns = cd;
        const victim =
          target ?? this.findLivingHeroAtTile(aim.row, aim.col, hero.teamId === 'TEAM_A' ? 'TEAM_B' : 'TEAM_A');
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
        hero.babaraCastCount = (hero.babaraCastCount ?? 0) + 1;
        this.triggerBabaraDancingNote(hero, aim);
        break;
      }

      case 'char_butterfly': {
        hero.skill1CooldownTurns = cd;
        const victim =
          target ?? this.findLivingHeroAtTile(aim.row, aim.col, hero.teamId === 'TEAM_A' ? 'TEAM_B' : 'TEAM_A');
        if (victim) {
          secondaryPos = { x: hero.x, y: 0, z: hero.z };
          this.dashHeroTowardTile(hero, victim.gridRow, victim.gridCol, 2);
          vfxX = victim.x;
          vfxZ = victim.z;
          const isFirst = !hero.butterflyFirstStrikeDone;
          vfxVariant = isFirst ? 'BUTTERFLY_FIRST' : 'BUTTERFLY_REPEAT';
          const dmg = ((isFirst ? 3 : 2) + (hero.butterflyPursuitStacks ?? 0)) * dmgU;
          hero.butterflyFirstStrikeDone = true;
          this.applyDamage(hero, victim, dmg, 'PHYSICAL');
        }
        break;
      }

      case 'char_captain': {
        hero.skill1CooldownTurns = cd;
        const fallenAllies = this.getCaptainFallenBonus(hero);
        const dmg = (2 + fallenAllies) * dmgU;
        isBeam = true;
        vfxVariant = fallenAllies > 0 ? 'CAPTAIN_OVERDRIVE' : 'CAPTAIN_BEAM';
        vfxRange = this.getSkillRange(hero.templateId, 'SKILL_1');
        for (const e of this.getEnemiesAlongRowOrLine(hero, aim, 4)) {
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
          const victim =
            target ?? this.findLivingHeroAtTile(aim.row, aim.col, hero.teamId === 'TEAM_A' ? 'TEAM_B' : 'TEAM_A');
          if (victim) {
            vfxX = victim.x;
            vfxZ = victim.z;
            this.applyDamage(hero, victim, 4 * dmgU, 'PHYSICAL');
          }
        }
        break;

      case 'char_minhy': {
        const rangeTiles = this.getSkillRangeTiles(hero.templateId, 'SKILL_1');
        const victim =
          (target && target.teamId !== hero.teamId ? target : null) ??
          this.findLivingHeroAtTile(aim.row, aim.col, hero.teamId === 'TEAM_A' ? 'TEAM_B' : 'TEAM_A') ??
          this.findClosestEnemyInTileRange(hero, rangeTiles);
        if (!victim) {
          return { vfxX, vfxZ, vfxRadius, vfxRange, isBeam, aborted: true };
        }
        hero.skill1CooldownTurns = cd;
        hero.s1CastCount = (hero.s1CastCount ?? 0) + 1;
        hero.sakuraStacks += 1;
        const isTrueHit = hero.s1CastCount % 3 === 0;
        const dmg = (isTrueHit ? 3 : 2) * dmgU;
        vfxX = victim.x;
        vfxZ = victim.z;
        vfxVariant = isTrueHit ? 'MINHY_TRUE_LANCE' : 'MINHY_SAKURA_BOLT';
        this.applyDamage(hero, victim, dmg, isTrueHit ? 'TRUE' : 'MAGIC');
        break;
      }

      case 'char_musa': {
        hero.skill1CooldownTurns = cd;
        this.starfallZones = this.starfallZones.filter((z) => z.ownerId !== hero.id);
        const zone: StarfallZone = {
          id: `starfall_${++this.idCounter}`,
          ownerId: hero.id,
          teamId: hero.teamId,
          centerRow: aim.row,
          centerCol: aim.col,
          radiusTiles: 1,
          remainingWaves: 3,
          totalWaves: 3,
          damagePerWave: 2 * dmgU,
          x: aimWorld.x,
          z: aimWorld.z,
        };
        vfxX = aimWorld.x;
        vfxZ = aimWorld.z;
        vfxRadius = 2.6;
        vfxVariant = 'MUSA_STARFALL';
        this.triggerStarfallWave(hero, zone, false);
        if (zone.remainingWaves > 0) {
          this.starfallZones.push(zone);
        }
        this.triggerMusaHarmonyPulse(hero, target ?? undefined);
        break;
      }

      case 'char_nahida': {
        const rangeTiles = this.getSkillRangeTiles(hero.templateId, 'SKILL_1');
        const enemyTeam = hero.teamId === 'TEAM_A' ? 'TEAM_B' : 'TEAM_A';
        const victim =
          (target && target.teamId !== hero.teamId ? target : null) ??
          this.findLivingHeroAtTile(aim.row, aim.col, enemyTeam) ??
          this.findClosestEnemyInTileRange(hero, rangeTiles);
        if (!victim) {
          return { vfxX, vfxZ, vfxRadius, vfxRange, isBeam, aborted: true };
        }
        hero.skill1CooldownTurns = cd;
        secondaryPos = { x: hero.x, y: 0, z: hero.z };
        if (gridDistance({ row: hero.gridRow, col: hero.gridCol }, { row: victim.gridRow, col: victim.gridCol }) > 1) {
          this.dashHeroTowardTile(hero, victim.gridRow, victim.gridCol, 1);
        }
        this.faceToward(hero, victim.x, victim.z);
        vfxX = victim.x;
        vfxZ = victim.z;
        vfxRadius = 1.8;
        vfxVariant = 'NAHIDA_LIGHT_SLASH';
        this.applyDamage(hero, victim, 2 * dmgU, 'PHYSICAL');
        break;
      }

      case 'char_olivia': {
        const rangeTiles = this.getSkillRangeTiles(hero.templateId, 'SKILL_1');
        const enemyTeam = hero.teamId === 'TEAM_A' ? 'TEAM_B' : 'TEAM_A';
        const victim =
          (target && target.teamId !== hero.teamId ? target : null) ??
          this.findLivingHeroAtTile(aim.row, aim.col, enemyTeam) ??
          this.findClosestEnemyInTileRange(hero, rangeTiles);
        if (!victim) {
          return { vfxX, vfxZ, vfxRadius, vfxRange, isBeam, aborted: true };
        }
        hero.skill1CooldownTurns = cd;
        this.faceToward(hero, victim.x, victim.z);
        vfxX = victim.x;
        vfxZ = victim.z;
        vfxRadius = 1.6;
        const roll = Math.min(2, Math.floor(this.rng() * 3));
        vfxVariant =
          roll === 0
            ? 'OLIVIA_LUCKY_STUN'
            : roll === 1
              ? 'OLIVIA_LUCKY_PARALYZE'
              : 'OLIVIA_LUCKY_SLOW';
        this.applyDamage(hero, victim, 1 * dmgU, 'MAGIC');
        if (victim.state !== 'Defeated') {
          if (roll === 0) {
            this.applyStatus(victim, {
              type: 'STUN',
              remainingSec: 1.5,
              remainingTurns: 1,
              magnitude: 1,
              sourceId: hero.id,
            });
          } else if (roll === 1) {
            this.applyStatus(victim, {
              type: 'PARALYZE',
              remainingSec: 2.0,
              remainingTurns: 1,
              magnitude: 0.35,
              sourceId: hero.id,
            });
          } else {
            this.applyStatus(victim, {
              type: 'SLOW',
              remainingSec: 2.5,
              remainingTurns: 2,
              magnitude: 0.3,
              sourceId: hero.id,
            });
          }
        }
        break;
      }

      case 'char_raiven': {
        const rangeTiles = this.getSkillRangeTiles(hero.templateId, 'SKILL_1');
        const enemyTeam = hero.teamId === 'TEAM_A' ? 'TEAM_B' : 'TEAM_A';
        const victim =
          (target && target.teamId !== hero.teamId ? target : null) ??
          this.findLivingHeroAtTile(aim.row, aim.col, enemyTeam) ??
          this.findClosestEnemyInTileRange(hero, rangeTiles);
        if (!victim) {
          return { vfxX, vfxZ, vfxRadius, vfxRange, isBeam, aborted: true };
        }

        hero.skill1CooldownTurns = cd;
        secondaryPos = { x: hero.x, y: 0, z: hero.z };

        // Enter Trạng thái Hành Quân (+speed) & trigger Nội tại Tập Trung (damage reduction + CC immunity)
        hero.statuses = hero.statuses.filter((s) => s.type !== 'MARCHING' && s.type !== 'CC_IMMUNE');
        this.applyStatus(hero, {
          type: 'MARCHING',
          remainingSec: 4.0,
          remainingTurns: 2,
          magnitude: 1,
          sourceId: hero.id,
        });
        this.applyStatus(hero, {
          type: 'CC_IMMUNE',
          remainingSec: 4.0,
          remainingTurns: 2,
          magnitude: 1,
          sourceId: hero.id,
        });
        this.emit({
          type: 'PASSIVE_TRIGGERED',
          heroId: hero.id,
          templateId: hero.templateId,
          passiveKey: 'RAIVEN_CONCENTRATION',
          casterPos: { x: hero.x, y: 0, z: hero.z },
          colorHex: 0x38bdf8,
        });

        if (gridDistance({ row: hero.gridRow, col: hero.gridCol }, { row: victim.gridRow, col: victim.gridCol }) > 1) {
          this.dashHeroTowardTile(hero, victim.gridRow, victim.gridCol, rangeTiles);
        }
        this.faceToward(hero, victim.x, victim.z);

        vfxX = victim.x;
        vfxZ = victim.z;
        vfxRadius = 2.1;
        vfxVariant = 'RAIVEN_JUDGEMENT';

        // Nhát Chém Phán Quyết: 3 Sát thương chuẩn (xuyên qua mọi lớp giáp và lá chắn thông thường) + Choáng
        this.applyDamage(hero, victim, 3 * dmgU, 'TRUE');
        if (victim.state !== 'Defeated') {
          this.applyStatus(victim, {
            type: 'STUN',
            remainingSec: 1.5,
            remainingTurns: 1,
            magnitude: 1,
            sourceId: hero.id,
          });
        }
        break;
      }

      case 'char_omega': {
        const rangeTiles = this.getHeroSkillRangeTiles(hero, 'SKILL_1');
        const enemyTeam = hero.teamId === 'TEAM_A' ? 'TEAM_B' : 'TEAM_A';
        const victim =
          (target && target.teamId !== hero.teamId ? target : null) ??
          this.findLivingHeroAtTile(aim.row, aim.col, enemyTeam) ??
          this.findClosestEnemyInTileRange(hero, rangeTiles);

        if (hero.omegaMode === 'DEFENSE') {
          // Chế độ Phòng Thủ: Biến hình thành trụ súng thủ thành kiên cố (bắn 1 ST/lần), tăng vượt trội giáp & lá chắn
          hero.skill1CooldownTurns = cd;
          secondaryPos = { x: hero.x, y: 0, z: hero.z };
          hero.statuses = hero.statuses.filter((s) => s.type !== 'OMEGA_DEFENSE');
          this.applyStatus(hero, {
            type: 'OMEGA_DEFENSE',
            remainingSec: 4.5,
            remainingTurns: 2,
            magnitude: 0.45,
            sourceId: hero.id,
          });
          this.applyStatus(hero, {
            type: 'SHIELD',
            remainingSec: 4.5,
            remainingTurns: 2,
            magnitude: 2 * shieldU,
            sourceId: hero.id,
          });
          if (victim) {
            this.faceToward(hero, victim.x, victim.z);
            vfxX = victim.x;
            vfxZ = victim.z;
            this.applyDamage(hero, victim, 1 * dmgU, 'PHYSICAL');
          } else {
            vfxX = hero.x;
            vfxZ = hero.z;
          }
          vfxRadius = 2.2;
          vfxVariant = 'OMEGA_DEFENSE_TURRET';
          break;
        }

        // Chế độ Hủy Diệt: Càn quét trực diện vào giao tranh, đánh hất tung (1 ST) & khống chế diện rộng
        if (!victim) {
          return { vfxX, vfxZ, vfxRadius, vfxRange, isBeam, aborted: true };
        }
        hero.skill1CooldownTurns = cd;
        secondaryPos = { x: hero.x, y: 0, z: hero.z };
        if (gridDistance({ row: hero.gridRow, col: hero.gridCol }, { row: victim.gridRow, col: victim.gridCol }) > 1) {
          this.dashHeroTowardTile(hero, victim.gridRow, victim.gridCol, rangeTiles);
        }
        this.faceToward(hero, victim.x, victim.z);

        const impactCenter: GridCoord = { row: victim.gridRow, col: victim.gridCol };
        vfxX = victim.x;
        vfxZ = victim.z;
        vfxRadius = 2.4;
        vfxVariant = 'OMEGA_DESTRUCTION_SLAM';

        const aoeEnemies = this.getEnemiesInTileRadius(impactCenter.row, impactCenter.col, 1, hero.teamId);
        if (!aoeEnemies.some((e) => e.id === victim.id)) {
          aoeEnemies.unshift(victim);
        }
        for (const e of aoeEnemies) {
          this.applyDamage(hero, e, 1 * dmgU, 'PHYSICAL');
          if (e.state !== 'Defeated') {
            this.knockbackHeroAwayFrom(hero, e);
            this.applyStatus(e, {
              type: 'STUN',
              remainingSec: 1.5,
              remainingTurns: 1,
              magnitude: 1,
              sourceId: hero.id,
            });
            this.applyStatus(e, {
              type: 'SLOW',
              remainingSec: 2.0,
              remainingTurns: 2,
              magnitude: 0.35,
              sourceId: hero.id,
            });
          }
        }
        break;
      }

      case 'char_skai': {
        const rangeTiles = this.getHeroSkillRangeTiles(hero, 'SKILL_1');
        const enemyTeam = hero.teamId === 'TEAM_A' ? 'TEAM_B' : 'TEAM_A';
        const victim =
          (target && target.teamId !== hero.teamId ? target : null) ??
          this.findLivingHeroAtTile(aim.row, aim.col, enemyTeam) ??
          this.findClosestEnemyInTileRange(hero, rangeTiles);
        if (!victim) {
          return { vfxX, vfxZ, vfxRadius, vfxRange, isBeam, aborted: true };
        }

        hero.skill1CooldownTurns = cd;
        secondaryPos = { x: hero.x, y: 0, z: hero.z };

        // Acrobatic tumble-evade: gain +40% evasion buff for 2 turns & flip 1 tile back if threatened in melee
        hero.statuses = hero.statuses.filter((s) => s.type !== 'EVASION_BUFF');
        this.applyStatus(hero, {
          type: 'EVASION_BUFF',
          remainingSec: 4.0,
          remainingTurns: 2,
          magnitude: 0.4,
          sourceId: hero.id,
        });

        const adjacentThreat = this.getEnemiesInTileRadius(hero.gridRow, hero.gridCol, 1, hero.teamId).length > 0;
        if (adjacentThreat) {
          const candidates: Array<{ row: number; col: number; score: number }> = [];
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              if (dr === 0 && dc === 0) continue;
              const nr = hero.gridRow + dr;
              const nc = hero.gridCol + dc;
              if (!this.isTileFree(nr, nc, hero.id)) continue;
              const distVictim = gridDistance({ row: nr, col: nc }, { row: victim.gridRow, col: victim.gridCol });
              if (distVictim > rangeTiles || distVictim === 0) continue;
              const enemiesAround = this.getEnemiesInTileRadius(nr, nc, 1, hero.teamId).length;
              const minEnemyDist = this.heroes
                .filter((h) => h.teamId !== hero.teamId && h.state !== 'Defeated')
                .reduce(
                  (best, e) => Math.min(best, gridDistance({ row: nr, col: nc }, { row: e.gridRow, col: e.gridCol })),
                  99
                );
              candidates.push({ row: nr, col: nc, score: minEnemyDist * 10 - enemiesAround * 20 });
            }
          }
          candidates.sort((a, b) => b.score - a.score);
          if (candidates[0] && candidates[0].score > 0) {
            this.setHeroGridTile(hero, candidates[0].row, candidates[0].col);
          }
        }

        this.faceToward(hero, victim.x, victim.z);

        // Mưa Đạn Nhào Lộn: chu kỳ lặp lại 1 -> 2 -> 3 -> 1 ST vật lý
        hero.s1CastCount = (hero.s1CastCount ?? 0) + 1;
        const cycleStep = ((hero.s1CastCount - 1) % 3) + 1;
        vfxX = victim.x;
        vfxZ = victim.z;
        vfxRadius = cycleStep === 3 ? 2.2 : 1.7;
        vfxVariant =
          cycleStep === 1
            ? 'SKAI_TUMBLE_BARRAGE_1'
            : cycleStep === 2
              ? 'SKAI_TUMBLE_BARRAGE_2'
              : 'SKAI_TUMBLE_BARRAGE_3';

        this.applyDamage(hero, victim, cycleStep * dmgU, 'PHYSICAL');
        break;
      }

      case 'char_upmax': {
        const rangeTiles = this.getHeroSkillRangeTiles(hero, 'SKILL_1');
        const enemyTeam = hero.teamId === 'TEAM_A' ? 'TEAM_B' : 'TEAM_A';
        const victim =
          (target && target.teamId !== hero.teamId ? target : null) ??
          this.findLivingHeroAtTile(aim.row, aim.col, enemyTeam) ??
          this.findClosestEnemyInTileRange(hero, rangeTiles);
        if (!victim) {
          return { vfxX, vfxZ, vfxRadius, vfxRange, isBeam, aborted: true };
        }

        hero.skill1CooldownTurns = cd;
        secondaryPos = { x: hero.x, y: 0, z: hero.z };
        hero.upmaxTurretPos = { row: hero.gridRow, col: hero.gridCol };
        this.faceToward(hero, victim.x, victim.z);

        vfxX = victim.x;
        vfxZ = victim.z;
        vfxRadius = 2.2;
        vfxVariant = 'UPMAX_TURRET_BARRAGE';

        // 1. Triển khai robot trụ súng tự động tấn công (2 ST phép)
        this.applyDamage(hero, victim, 2 * dmgU, 'MAGIC');
        // 2. Upmax bắn bồi thêm đạn từ vũ khí cá nhân (+1 ST vật lý)
        if (victim.state !== 'Defeated') {
          this.applyDamage(hero, victim, 1 * dmgU, 'PHYSICAL');
        }
        break;
      }

      case 'char_violet': {
        const rangeTiles = this.getHeroSkillRangeTiles(hero, 'SKILL_1');
        const enemyTeam = hero.teamId === 'TEAM_A' ? 'TEAM_B' : 'TEAM_A';
        const victim =
          (target && target.teamId !== hero.teamId ? target : null) ??
          this.findLivingHeroAtTile(aim.row, aim.col, enemyTeam) ??
          this.findClosestEnemyInTileRange(hero, rangeTiles);
        if (!victim) {
          return { vfxX, vfxZ, vfxRadius, vfxRange, isBeam, aborted: true };
        }

        hero.skill1CooldownTurns = cd;
        secondaryPos = { x: hero.x, y: 0, z: hero.z };

        // Nhào lộn né tránh linh hoạt: +40% né tránh trong 2 lượt & lộn lùi 1 ô nếu bị áp sát
        hero.statuses = hero.statuses.filter((s) => s.type !== 'EVASION_BUFF');
        this.applyStatus(hero, {
          type: 'EVASION_BUFF',
          remainingSec: 4.0,
          remainingTurns: 2,
          magnitude: 0.4,
          sourceId: hero.id,
        });

        const adjacentThreat = this.getEnemiesInTileRadius(hero.gridRow, hero.gridCol, 1, hero.teamId).length > 0;
        if (adjacentThreat) {
          const candidates: Array<{ row: number; col: number; score: number }> = [];
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              if (dr === 0 && dc === 0) continue;
              const nr = hero.gridRow + dr;
              const nc = hero.gridCol + dc;
              if (!this.isTileFree(nr, nc, hero.id)) continue;
              const distVictim = gridDistance({ row: nr, col: nc }, { row: victim.gridRow, col: victim.gridCol });
              if (distVictim > rangeTiles || distVictim === 0) continue;
              const enemiesAround = this.getEnemiesInTileRadius(nr, nc, 1, hero.teamId).length;
              const minEnemyDist = this.heroes
                .filter((h) => h.teamId !== hero.teamId && h.state !== 'Defeated')
                .reduce(
                  (best, e) => Math.min(best, gridDistance({ row: nr, col: nc }, { row: e.gridRow, col: e.gridCol })),
                  99
                );
              candidates.push({ row: nr, col: nc, score: minEnemyDist * 10 - enemiesAround * 20 });
            }
          }
          candidates.sort((a, b) => b.score - a.score);
          if (candidates[0] && candidates[0].score > 0) {
            this.setHeroGridTile(hero, candidates[0].row, candidates[0].col);
          }
        }

        this.faceToward(hero, victim.x, victim.z);

        // Bí Kíp Luyện Súng: chu kỳ lặp lại 1 -> 2 -> 3 -> 1 ST vật lý
        hero.s1CastCount = (hero.s1CastCount ?? 0) + 1;
        const cycleStep = ((hero.s1CastCount - 1) % 3) + 1;
        vfxX = victim.x;
        vfxZ = victim.z;
        vfxRadius = cycleStep === 3 ? 2.3 : 1.8;
        vfxVariant =
          cycleStep === 1
            ? 'VIOLET_PISTOL_BARRAGE_1'
            : cycleStep === 2
              ? 'VIOLET_PISTOL_BARRAGE_2'
              : 'VIOLET_PISTOL_BARRAGE_3';

        this.applyDamage(hero, victim, cycleStep * dmgU, 'PHYSICAL');
        break;
      }

      case 'char_windy': {
        const rangeTiles = this.getHeroSkillRangeTiles(hero, 'SKILL_1');
        const enemyTeam = hero.teamId === 'TEAM_A' ? 'TEAM_B' : 'TEAM_A';
        const victim =
          (target && target.teamId !== hero.teamId ? target : null) ??
          this.findLivingHeroAtTile(aim.row, aim.col, enemyTeam) ??
          this.findClosestEnemyInTileRange(hero, rangeTiles);
        if (!victim) {
          return { vfxX, vfxZ, vfxRadius, vfxRange, isBeam, aborted: true };
        }

        hero.skill1CooldownTurns = cd;
        this.faceToward(hero, victim.x, victim.z);
        const dist = gridDistance(
          { row: hero.gridRow, col: hero.gridCol },
          { row: victim.gridRow, col: victim.gridCol }
        );
        secondaryPos = { x: victim.x, y: 0, z: victim.z };

        // Gần (<=2 ô): đẩy lùi ra xa 1 ô. Xa (>=3 ô): kéo lại gần 1 ô. Fallback hướng ngược nếu bị chặn.
        const preferPull = dist >= 3;
        let moved = false;
        if (preferPull) {
          moved = this.pullHeroToward(hero, victim);
          if (moved) {
            vfxVariant = 'WINDY_GALE_PULL';
          } else if (this.knockbackHeroAwayFrom(hero, victim)) {
            vfxVariant = 'WINDY_GALE_PUSH';
            moved = true;
          } else {
            vfxVariant = 'WINDY_GALE_PULL';
          }
        } else {
          moved = this.knockbackHeroAwayFrom(hero, victim);
          if (moved) {
            vfxVariant = 'WINDY_GALE_PUSH';
          } else if (this.pullHeroToward(hero, victim)) {
            vfxVariant = 'WINDY_GALE_PULL';
            moved = true;
          } else {
            vfxVariant = 'WINDY_GALE_PUSH';
          }
        }

        vfxX = victim.x;
        vfxZ = victim.z;
        vfxRadius = 2.0;
        this.applyDamage(hero, victim, 1 * dmgU, 'MAGIC');
        break;
      }

      case 'char_mico': {
        const isFox = hero.micoForm === 'FOX';
        const rangeTiles = this.getHeroSkillRangeTiles(hero, 'SKILL_1');
        const enemyTeam = hero.teamId === 'TEAM_A' ? 'TEAM_B' : 'TEAM_A';
        const victim =
          (target && target.teamId !== hero.teamId ? target : null) ??
          this.findLivingHeroAtTile(aim.row, aim.col, enemyTeam) ??
          this.findClosestEnemyInTileRange(hero, rangeTiles);
        if (!victim) {
          return { vfxX, vfxZ, vfxRadius, vfxRange, isBeam, aborted: true };
        }

        hero.skill1CooldownTurns = cd;
        const origCasterPos: Vec3 = { x: hero.x, y: 0, z: hero.z };
        const origVictimPos: Vec3 = { x: victim.x, y: 0, z: victim.z };

        if (!isFox) {
          // DẠNG NGƯỜI — Tinh Cầu Sương Mai: 2 ST phép + kéo địch lại gần 2 bước
          this.faceToward(hero, victim.x, victim.z);
          this.applyDamage(hero, victim, 2 * dmgU, 'MAGIC');

          if (victim.state !== 'Defeated') {
            this.pullHeroToward(hero, victim);
            this.pullHeroToward(hero, victim);
          }

          // Hiệu ứng bổ sung — Thuật Hút Hồn khi kẻ địch chạm sát người Mị Cơ (<= 1 ô)
          const postDist = gridDistance(
            { row: hero.gridRow, col: hero.gridCol },
            { row: victim.gridRow, col: victim.gridCol }
          );
          const soulSiphon = victim.state !== 'Defeated' && postDist <= 1;
          if (soulSiphon) {
            this.applyDamage(hero, victim, 2 * dmgU, 'MAGIC');
            this.applyMicoHealWithOverflowShield(hero, 2 * healU);
          }

          secondaryPos = origVictimPos;
          vfxX = victim.x;
          vfxZ = victim.z;
          vfxRadius = 2.4;
          vfxVariant = soulSiphon ? 'MICO_HUMAN_PULL_SIPHON' : 'MICO_HUMAN_PULL';
        } else {
          // DẠNG CÁO — Hồ Ảnh Táp Kích: Lao vút áp sát + cào xé 2 ST + hồi 1 HP + Làm chậm 1 lượt
          const curDist = gridDistance(
            { row: hero.gridRow, col: hero.gridCol },
            { row: victim.gridRow, col: victim.gridCol }
          );
          if (curDist > 1) {
            const adjOffsets: Array<[number, number]> = [
              [-1, 0],
              [1, 0],
              [0, -1],
              [0, 1],
              [-1, -1],
              [-1, 1],
              [1, -1],
              [1, 1],
            ];
            const bestTile = adjOffsets
              .map(([dr, dc]) => ({ row: victim.gridRow + dr, col: victim.gridCol + dc }))
              .filter(({ row, col }) => this.isTileFree(row, col, hero.id))
              .sort(
                (a, b) =>
                  gridDistance({ row: hero.gridRow, col: hero.gridCol }, a) -
                  gridDistance({ row: hero.gridRow, col: hero.gridCol }, b)
              )[0];
            if (bestTile) {
              this.setHeroGridTile(hero, bestTile.row, bestTile.col);
            }
          }

          this.faceToward(hero, victim.x, victim.z);
          this.applyDamage(hero, victim, 2 * dmgU, 'PHYSICAL');
          this.healHero(hero, hero, 1 * healU);
          if (victim.state !== 'Defeated') {
            this.applyStatus(victim, {
              type: 'SLOW',
              remainingSec: 2,
              remainingTurns: 1,
              magnitude: 0.35,
              sourceId: hero.id,
            });
          }

          secondaryPos = origCasterPos;
          vfxX = victim.x;
          vfxZ = victim.z;
          vfxRadius = 2.2;
          vfxVariant = 'MICO_FOX_POUNCE';
        }

        // Nội tại — Cửu Vĩ Hóa Hình: cứ sau 3 lần tung kỹ năng lập tức chuyển đổi hình dạng!
        hero.micoSkillCount = (hero.micoSkillCount ?? 0) + 1;
        if (hero.micoSkillCount >= 3 && hero.state !== 'Defeated') {
          hero.micoSkillCount = 0;
          if (hero.micoForm !== 'FOX') {
            // Dạng Người -> Dạng Cáo: Bắn 3 linh đạn gây 3 ST chuẩn lên đơn mục tiêu
            hero.micoForm = 'FOX';
            const transformTarget =
              victim.state !== 'Defeated'
                ? victim
                : this.findClosestEnemyInTileRange(hero, 12);
            if (transformTarget) {
              this.applyDamage(hero, transformTarget, 3 * dmgU, 'TRUE');
            }
            this.emit({
              type: 'PASSIVE_TRIGGERED',
              heroId: hero.id,
              templateId: hero.templateId,
              passiveKey: 'MICO_TRANSFORM_FOX',
              casterPos: { x: hero.x, y: 0, z: hero.z },
              targetPos: transformTarget
                ? { x: transformTarget.x, y: 0, z: transformTarget.z }
                : { x: vfxX, y: 0, z: vfxZ },
              colorHex: 0xf472b6,
            });
          } else {
            // Dạng Cáo -> Dạng Người: Lập tức hồi 2 HP + nhận 1 lớp Giáp ảo (1 ST)
            hero.micoForm = 'HUMAN';
            this.healHero(hero, hero, 2 * healU);
            const shieldAmt = 1 * this.balance.scale.shieldPerUnit;
            const existingShield = hero.statuses.find((s) => s.type === 'SHIELD');
            if (existingShield) {
              existingShield.magnitude += shieldAmt;
              existingShield.remainingTurns = Math.max(existingShield.remainingTurns ?? 2, 2);
            } else {
              this.applyStatus(hero, {
                type: 'SHIELD',
                remainingSec: 4,
                remainingTurns: 2,
                magnitude: shieldAmt,
                sourceId: hero.id,
              });
            }
            this.emit({
              type: 'PASSIVE_TRIGGERED',
              heroId: hero.id,
              templateId: hero.templateId,
              passiveKey: 'MICO_TRANSFORM_HUMAN',
              casterPos: { x: hero.x, y: 0, z: hero.z },
              colorHex: 0xfde047,
            });
          }
        }
        break;
      }

      case 'char_fishal': {
        // Chú Thuật Bóng Tối: Tầm gần gây 2 ST phép + khắc 1 dấu ấn Mắt Quạ
        const victim =
          target && target.teamId !== hero.teamId
            ? target
            : this.findLivingHeroAtTile(aim.row, aim.col, hero.teamId === 'TEAM_A' ? 'TEAM_B' : 'TEAM_A') ??
              this.findClosestEnemyInTileRange(hero, 2);
        if (!victim) break;
        this.faceToward(hero, victim.x, victim.z);
        this.applyDamage(hero, victim, 2 * dmgU, 'MAGIC');
        if (victim.state !== 'Defeated') {
          this.applyRavenEyeMark(hero, victim);
        }
        vfxX = victim.x;
        vfxZ = victim.z;
        vfxRadius = 2.0;
        vfxVariant = 'FISHAL_SHADOW_CURSE';
        break;
      }

      case 'char_taraa': {
        // Công Kích Búa Chiến: Tích lực nện trực diện gây 3 ST (+ Cuồng Chiến) + lan 1 ST xung quanh
        const victim =
          target && target.teamId !== hero.teamId
            ? target
            : this.findLivingHeroAtTile(aim.row, aim.col, hero.teamId === 'TEAM_A' ? 'TEAM_B' : 'TEAM_A') ??
              this.findClosestEnemyInTileRange(hero, 1);
        if (!victim) break;
        this.faceToward(hero, victim.x, victim.z);
        const berserkBonus = this.getTaraaBerserkBonus(hero);
        this.applyDamage(hero, victim, (3 + berserkBonus) * dmgU, 'PHYSICAL');
        const splashEnemies = this.getEnemiesInTileRadius(victim.gridRow, victim.gridCol, 1, hero.teamId).filter(
          (e) => e.id !== victim.id && e.state !== 'Defeated'
        );
        for (const se of splashEnemies) {
          this.applyDamage(hero, se, 1 * dmgU, 'PHYSICAL');
        }
        vfxX = victim.x;
        vfxZ = victim.z;
        vfxRadius = 2.4;
        vfxVariant = 'TARAA_HAMMER_SLAM';
        break;
      }

      case 'char_payna': {
        // Cú Ma Pháp: Triệu hồi Cú Linh Hồn tạo pháp trận bão lá 3 đợt (1 ST/đợt + Tê liệt xen kẽ đợt 1 & 3, hồi +1 HP/đợt cho đồng đội)
        hero.skill1CooldownTurns = cd;
        this.starfallZones = this.starfallZones.filter((z) => !(z.ownerId === hero.id && z.kind === 'OWL_STORM'));
        const zone: StarfallZone = {
          id: `owlstorm_${++this.idCounter}`,
          ownerId: hero.id,
          teamId: hero.teamId,
          centerRow: aim.row,
          centerCol: aim.col,
          radiusTiles: 1,
          remainingWaves: 3,
          totalWaves: 3,
          damagePerWave: 1 * dmgU,
          healPerWave: 1 * healU,
          waveIndex: 0,
          kind: 'OWL_STORM',
          x: aimWorld.x,
          z: aimWorld.z,
        };
        vfxX = aimWorld.x;
        vfxZ = aimWorld.z;
        vfxRadius = 2.8;
        vfxVariant = 'PAYNA_OWL_STORM';
        this.triggerOwlStormWave(hero, zone, false);
        if (zone.remainingWaves > 0) {
          this.starfallZones.push(zone);
        }
        break;
      }

      case 'char_anna': {
        // Gió Mùa Xuân: Thổi luồng gió xuân mang bụi tiên gây 2 ST (50% Trói chân; +35% nếu có Can Thiệp Thời Gian) lên địch và hồi +3 HP cho đồng đội
        hero.skill1CooldownTurns = cd;
        const rangeTiles = this.getHeroSkillRangeTiles(hero, 'SKILL_1');
        const dest = target ? { row: target.gridRow, col: target.gridCol } : aim;
        const dRow = dest.row - hero.gridRow;
        const dCol = dest.col - hero.gridCol;
        const dirLen = Math.hypot(dRow, dCol) || 1;
        const ur = dRow / dirLen;
        const uc = dCol / dirLen;
        const maxLen = Math.min(rangeTiles, Math.max(1, dirLen));
        const destWorld = gridToWorld(dest.row, dest.col);
        this.faceToward(hero, destWorld.x, destWorld.z);

        const touched = this.heroes.filter((h) => {
          if (h.state === 'Defeated') return false;
          if (target && h.id === target.id) return true;
          if (h.id === hero.id) return false;
          const er = h.gridRow - hero.gridRow;
          const ec = h.gridCol - hero.gridCol;
          const proj = er * ur + ec * uc;
          const perp = Math.abs(er * uc - ec * ur);
          return proj >= -0.1 && proj <= maxLen + 0.5 && perp <= 0.9;
        });

        for (const h of touched) {
          if (h.teamId === hero.teamId) {
            this.healHero(hero, h, 3 * healU);
          } else {
            this.applyDamage(hero, h, 2 * dmgU, 'MAGIC');
            if (h.state !== 'Defeated') {
              const hasTimeMark = h.statuses.some((s) => s.type === 'TIME_REVERSAL_MARK');
              const rootChance = Math.min(1, 0.5 + (hasTimeMark ? 0.35 : 0));
              if (this.rng() < rootChance) {
                this.applyStatus(h, {
                  type: 'PARALYZE',
                  remainingSec: 2.2,
                  remainingTurns: 1,
                  magnitude: 1,
                  sourceId: hero.id,
                });
              }
            }
          }
        }
        vfxX = destWorld.x;
        vfxZ = destWorld.z;
        vfxRadius = 2.4;
        vfxVariant = 'ANNA_SPRING_WIND';
        break;
      }

      case 'char_dolia': {
        hero.skill1CooldownTurns = cd;
        if (hero.doliaForm === 'MERMAID') {
          // Dạng Cá — Sóng Thần Cuồng Nộ: 1 ST MAGIC to ALL living enemies, then heal ALL living allies based on hits
          const enemies = this.heroes.filter((h) => h.teamId !== hero.teamId && h.state !== 'Defeated');
          let hitCount = 0;
          for (const enemy of enemies) {
            hitCount += 1;
            this.applyDamage(hero, enemy, 1 * dmgU, 'MAGIC');
          }
          const healAmount = Math.max(1, Math.min(4, hitCount)) * healU;
          const allies = this.heroes.filter((h) => h.teamId === hero.teamId && h.state !== 'Defeated');
          for (const ally of allies) {
            this.healHero(hero, ally, healAmount);
          }
          vfxX = hero.x;
          vfxZ = hero.z;
          vfxRadius = 7.5;
          vfxVariant = 'DOLIA_TSUNAMI';
        } else {
          // Dạng Người — Sóng Nước Sắc Bén: 2 ST MAGIC + high chance (70%) to apply PARALYZE
          const primary = target ?? this.findClosestEnemyInTileRange(hero, 2);
          if (primary && primary.teamId !== hero.teamId && primary.state !== 'Defeated') {
            this.applyDamage(hero, primary, 2 * dmgU, 'MAGIC');
            if (primary.currentHp > 0) {
              const hasTimeMark = primary.statuses.some((s) => s.type === 'TIME_REVERSAL_MARK');
              const paraChance = Math.min(1, 0.7 + (hasTimeMark ? 0.25 : 0));
              if (this.rng() < paraChance) {
                this.applyStatus(primary, {
                  type: 'PARALYZE',
                  remainingSec: 2.2,
                  remainingTurns: 1,
                  magnitude: 1,
                  sourceId: hero.id,
                });
              }
            }
            vfxX = primary.x;
            vfxZ = primary.z;
          } else {
            vfxX = aimWorld.x;
            vfxZ = aimWorld.z;
          }
          vfxRadius = 2.1;
          vfxVariant = 'DOLIA_WATER_SLASH';
        }
        break;
      }

      case 'char_azuzu': {
        // Phi Đao Lá Cây: Throw boomerang piercing all enemies along line (2 ST PHYSICAL), then return to heal Azuzu (+1 HP)
        hero.skill1CooldownTurns = cd;
        const rangeTiles = this.getHeroSkillRangeTiles(hero, 'SKILL_1');
        const dest = target ? { row: target.gridRow, col: target.gridCol } : aim;
        const dRow = dest.row - hero.gridRow;
        const dCol = dest.col - hero.gridCol;
        const dirLen = Math.hypot(dRow, dCol) || 1;
        const ur = dRow / dirLen;
        const uc = dCol / dirLen;
        const maxLen = Math.min(rangeTiles, Math.max(dirLen, rangeTiles));
        const endRow = Math.max(0, Math.min(BOARD_ROWS - 1, Math.round(hero.gridRow + ur * maxLen)));
        const endCol = Math.max(0, Math.min(BOARD_COLS - 1, Math.round(hero.gridCol + uc * maxLen)));
        const endWorld = gridToWorld(endRow, endCol);

        const hitEnemies = this.heroes.filter((h) => {
          if (h.teamId === hero.teamId || h.state === 'Defeated') return false;
          if (target && h.id === target.id) return true;
          const er = h.gridRow - hero.gridRow;
          const ec = h.gridCol - hero.gridCol;
          const proj = er * ur + ec * uc;
          const perp = Math.abs(er * uc - ec * ur);
          return proj >= -0.1 && proj <= maxLen + 0.5 && perp <= 0.95;
        });

        for (const enemy of hitEnemies) {
          this.applyDamage(hero, enemy, 2 * dmgU, 'PHYSICAL');
        }
        // Boomerang returns to Azuzu's hand and restores a small amount of HP (+1 HP)
        if (hero.currentHp > 0) {
          this.healHero(hero, hero, 1 * healU);
        }

        vfxX = endWorld.x;
        vfxZ = endWorld.z;
        vfxRadius = 2.2;
        vfxVariant = 'AZUZU_BOOMERANG_LINE';
        break;
      }

      case 'char_lunala': {
        // Vầng Trăng Sáng: Draws a crescent moon and shoots light beams dealing 1 ST MAGIC to up to 2 enemies
        hero.skill1CooldownTurns = cd;
        const rangeTiles = this.getHeroSkillRangeTiles(hero, 'SKILL_1');
        const candidates = this.heroes
          .filter(
            (h) =>
              h.teamId !== hero.teamId &&
              h.state !== 'Defeated' &&
              gridDistance({ row: hero.gridRow, col: hero.gridCol }, { row: h.gridRow, col: h.gridCol }) <= rangeTiles
          )
          .sort((a, b) => {
            if (target && a.id === target.id) return -1;
            if (target && b.id === target.id) return 1;
            return (
              gridDistance(aim, { row: a.gridRow, col: a.gridCol }) -
              gridDistance(aim, { row: b.gridRow, col: b.gridCol })
            );
          })
          .slice(0, 2);

        for (const victim of candidates) {
          this.applyDamage(hero, victim, 1 * dmgU, 'MAGIC');
        }
        vfxX = candidates[0]?.x ?? aimWorld.x;
        vfxZ = candidates[0]?.z ?? aimWorld.z;
        if (candidates[1]) {
          secondaryPos = { x: candidates[1].x, y: 0, z: candidates[1].z };
        }
        vfxRadius = 2.0;
        vfxVariant = 'LUNALA_CRESCENT_MOON';
        break;
      }

      case 'char_teannas': {
        // Phát Bắn Sao Trời (2 ST PHYSICAL) — or if 3 stacks charged, unleashes Nhất Tiễn Xuyên Tâm!
        hero.skill1CooldownTurns = cd;
        if ((hero.teannasStacks ?? 0) >= 3) {
          this.fireTeannasPiercingHeart(hero, target, aim);
          const destWorld = target ? { x: target.x, z: target.z } : aimWorld;
          vfxX = destWorld.x;
          vfxZ = destWorld.z;
          vfxRadius = 3.2;
          vfxRange = 10 * this.map.tileSize;
          isBeam = true;
          vfxVariant = 'TEANNAS_PIERCING_HEART';
        } else {
          if (target && target.teamId !== hero.teamId && target.state !== 'Defeated') {
            this.applyDamage(hero, target, 2 * dmgU, 'PHYSICAL');
            vfxX = target.x;
            vfxZ = target.z;
          } else {
            const firstHit = this.heroes.find(
              (h) =>
                h.teamId !== hero.teamId &&
                h.state !== 'Defeated' &&
                gridDistance(aim, { row: h.gridRow, col: h.gridCol }) <= 0
            );
            if (firstHit) {
              this.applyDamage(hero, firstHit, 2 * dmgU, 'PHYSICAL');
              vfxX = firstHit.x;
              vfxZ = firstHit.z;
            } else {
              vfxX = aimWorld.x;
              vfxZ = aimWorld.z;
            }
          }
          hero.teannasStacks = Math.min(3, (hero.teannasStacks ?? 0) + 1);
          vfxRadius = 1.6;
          vfxVariant = 'TEANNAS_STARLIGHT_ARROW';
        }
        break;
      }

      case 'char_tienquan': {
        // Nguyệt Nhật Song Kiếm: launches Bích Nguyệt (2 ST, 35% crit x2) & Hải Nhật (1 ST, returns to halve dmg)
        hero.skill1CooldownTurns = cd;
        const primary =
          (target && target.teamId !== hero.teamId && target.state !== 'Defeated' ? target : null) ??
          this.heroes
            .filter(
              (h) =>
                h.teamId !== hero.teamId &&
                h.state !== 'Defeated' &&
                gridDistance({ row: hero.gridRow, col: hero.gridCol }, { row: h.gridRow, col: h.gridCol }) <=
                  this.getHeroSkillRangeTiles(hero, 'SKILL_1')
            )
            .sort(
              (a, b) =>
                gridDistance(aim, { row: a.gridRow, col: a.gridCol }) -
                gridDistance(aim, { row: b.gridRow, col: b.gridCol })
            )[0] ??
          null;

        hero.tienquanBichNguyetActive = true;
        hero.tienquanHaiNhatActive = true;
        hero.tienquanSwordsTurns = 2;
        hero.tienquanSwordsTargetId = primary?.id ?? null;

        if (primary) {
          this.applyDamage(hero, primary, 2 * dmgU, 'PHYSICAL', { bonusCritChance: 0.35 });
          if (primary.currentHp > 0 && primary.state !== 'Defeated') {
            this.applyDamage(hero, primary, 1 * dmgU, 'MAGIC');
          }
          vfxX = primary.x;
          vfxZ = primary.z;
        } else {
          vfxX = aimWorld.x;
          vfxZ = aimWorld.z;
        }
        vfxRadius = 2.0;
        vfxVariant = 'TIENQUAN_TWIN_SWORDS';
        break;
      }

      case 'char_daitruc': {
        // Khai Quang Ấn: direct 2 ST MAGIC palm wave + engraves +1 tầng Ấn Phật Quang
        hero.skill1CooldownTurns = cd;
        const primary =
          (target && target.teamId !== hero.teamId && target.state !== 'Defeated' ? target : null) ??
          this.heroes
            .filter(
              (h) =>
                h.teamId !== hero.teamId &&
                h.state !== 'Defeated' &&
                gridDistance({ row: hero.gridRow, col: hero.gridCol }, { row: h.gridRow, col: h.gridCol }) <=
                  this.getHeroSkillRangeTiles(hero, 'SKILL_1')
            )
            .sort(
              (a, b) =>
                gridDistance(aim, { row: a.gridRow, col: a.gridCol }) -
                gridDistance(aim, { row: b.gridRow, col: b.gridCol })
            )[0] ??
          null;

        if (primary) {
          this.applyDamage(hero, primary, 2 * dmgU, 'MAGIC');
          this.applyBuddhaSeal(hero, primary);
          vfxX = primary.x;
          vfxZ = primary.z;
        } else {
          vfxX = aimWorld.x;
          vfxZ = aimWorld.z;
        }
        vfxRadius = 1.8;
        vfxVariant = 'DAITRUC_KHAI_QUANG_AN';
        break;
      }

      case 'char_daitien': {
        // Nét Cọ Ban Phúc: blesses ally (or self) for 2 consecutive Skill casts & builds Chữ Cổ stacks (3 -> 3 ST burst)
        hero.skill1CooldownTurns = cd;
        const blessed =
          target &&
          target.teamId === hero.teamId &&
          target.state !== 'Defeated' &&
          gridDistance({ row: hero.gridRow, col: hero.gridCol }, { row: target.gridRow, col: target.gridCol }) <=
            this.getHeroSkillRangeTiles(hero, 'SKILL_1')
            ? target
            : hero;

        blessed.daitienDoubleCastCharges = 1;
        vfxX = blessed.x;
        vfxZ = blessed.z;
        vfxRadius = 1.6;
        vfxVariant = 'DAITIEN_BLESSING';

        hero.daitienScriptStacks = (hero.daitienScriptStacks ?? 0) + 1;
        if (hero.daitienScriptStacks >= 3) {
          hero.daitienScriptStacks = 0;
          const burstTarget =
            (target && target.teamId !== hero.teamId && target.state !== 'Defeated' ? target : null) ??
            this.heroes
              .filter((h) => h.teamId !== hero.teamId && h.state !== 'Defeated')
              .sort(
                (a, b) =>
                  gridDistance({ row: hero.gridRow, col: hero.gridCol }, { row: a.gridRow, col: a.gridCol }) -
                  gridDistance({ row: hero.gridRow, col: hero.gridCol }, { row: b.gridRow, col: b.gridCol })
              )[0] ??
            null;
          if (burstTarget) {
            this.emit({
              type: 'PASSIVE_TRIGGERED',
              heroId: hero.id,
              templateId: hero.templateId,
              passiveKey: 'DAITIEN_ANCIENT_SCRIPT_BURST',
              casterPos: { x: hero.x, y: 0, z: hero.z },
              targetPos: { x: burstTarget.x, y: 0, z: burstTarget.z },
              colorHex: 0xfde047,
            });
            this.applyDamage(hero, burstTarget, 3 * dmgU, 'MAGIC');
          }
        }
        break;
      }

      case 'char_vuonglam': {
        // Kiếm Tiên Thuật: deals 2 ST PHYSICAL & builds +1 Kiếm Khí (3 -> Tru Tiên Kiếm 4 ST AoE + HEAL_BLOCK)
        hero.skill1CooldownTurns = cd;
        const primary =
          (target && target.teamId !== hero.teamId && target.state !== 'Defeated' ? target : null) ??
          this.heroes
            .filter(
              (h) =>
                h.teamId !== hero.teamId &&
                h.state !== 'Defeated' &&
                gridDistance({ row: hero.gridRow, col: hero.gridCol }, { row: h.gridRow, col: h.gridCol }) <=
                  this.getHeroSkillRangeTiles(hero, 'SKILL_1')
            )
            .sort(
              (a, b) =>
                gridDistance(aim, { row: a.gridRow, col: a.gridCol }) -
                gridDistance(aim, { row: b.gridRow, col: b.gridCol })
            )[0] ??
          null;

        if (primary) {
          this.applyDamage(hero, primary, 2 * dmgU, 'PHYSICAL');
          this.grantVuongLamSwordQi(hero, { row: primary.gridRow, col: primary.gridCol });
          vfxX = primary.x;
          vfxZ = primary.z;
        } else {
          vfxX = aimWorld.x;
          vfxZ = aimWorld.z;
        }
        vfxRadius = 2.0;
        vfxVariant = 'VUONGLAM_SWORD_ART';
        break;
      }

      case 'char_taythi': {
        // Tuyệt Tình Mỹ Nhân Thủ: 1 ST MAGIC + 50% PARALYZE (1 turn) + forces enemy to move up to 2 tiles in the explicitly specified direction (never pulls like Mị Cơ)
        const rangeTiles = this.getHeroSkillRangeTiles(hero, 'SKILL_1');
        const enemyTeam = hero.teamId === 'TEAM_A' ? 'TEAM_B' : 'TEAM_A';
        const victim =
          (target && target.teamId !== hero.teamId && target.state !== 'Defeated' ? target : null) ??
          this.findLivingHeroAtTile(aim.row, aim.col, enemyTeam) ??
          this.findClosestEnemyInTileRange(hero, rangeTiles);
        if (!victim) {
          return { vfxX, vfxZ, vfxRadius, vfxRange, isBeam, aborted: true };
        }
        hero.skill1CooldownTurns = cd;
        this.faceToward(hero, victim.x, victim.z);
        this.applyDamage(hero, victim, 1 * dmgU, 'MAGIC');
        if (victim.state !== 'Defeated') {
          if (this.rng() < this.getEffectiveProcChance(hero, 0.5)) {
            this.applyStatus(victim, {
              type: 'PARALYZE',
              remainingSec: 2.2,
              remainingTurns: 1,
              magnitude: 1,
              sourceId: hero.id,
            });
          }
          this.controlMoveEnemy(hero, victim, aim, 2);
        }
        vfxX = victim.x;
        vfxZ = victim.z;
        vfxRadius = 1.9;
        vfxVariant = 'TAYTHI_CONTROL_LOTUS';
        break;
      }
    }

    return { vfxX, vfxZ, vfxRadius, vfxRange, isBeam, vfxVariant, secondaryPos };
  }

  private applyDamage(
    source: CombatHero,
    target: CombatHero,
    rawDamage: number,
    damageType: DamageType,
    opts?: { isBadgeProc?: boolean; bonusCritChance?: number; isCageBacklash?: boolean; isReflect?: boolean }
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

    // Caroline Dẻo Dai innate evasion + EVASION_BUFF status
    const evasionStatus = target.statuses.find((s) => s.type === 'EVASION_BUFF');
    const innateCarolineDodge =
      target.templateId === 'char_caroline' ? this.getEffectiveProcChance(target, 0.25) : 0;
    const dodgeChance = Math.max(evasionStatus?.magnitude ?? 0, innateCarolineDodge);
    if (dodgeChance > 0 && this.rng() < dodgeChance) {
      if (target.templateId === 'char_caroline') {
        this.emit({
          type: 'PASSIVE_TRIGGERED',
          heroId: target.id,
          templateId: target.templateId,
          passiveKey: 'CAROLINE_EVADE',
          casterPos: { x: target.x, y: 0, z: target.z },
          colorHex: 0xf472b6,
        });
      }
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

    // Can Thiệp Thời Gian (Anna): kẻ địch chịu dấu ấn thời gian gánh ×2 Sát thương!
    if (adjustedRaw > 0 && target.statuses.some((s) => s.type === 'TIME_REVERSAL_MARK')) {
      adjustedRaw *= 2;
    }

    // 03 Máu Lạnh: +1 ST trực tiếp vào sát thương cơ bản
    if (isArena && source.badgeId === 'badge_mau_lanh' && !opts?.isBadgeProc && adjustedRaw > 0) {
      adjustedRaw += 1 * dmgU;
    }

    // 10 Cảm Giác An Toàn (50%) + Optional skill crit bonus (e.g. Minh Ý 1-2 stacks +50%)
    let isCrit = false;
    const safetyCrit =
      isArena && !opts?.isBadgeProc && adjustedRaw > 0 && this.isHeroSafetyBadgeActive(source) ? 0.5 : 0;
    const critChance = Math.min(1, safetyCrit + (opts?.bonusCritChance ?? 0));
    if (adjustedRaw > 0 && critChance > 0 && this.rng() < critChance) {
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

    const isOmegaDefenseMode = target.templateId === 'char_omega' && target.omegaMode === 'DEFENSE';
    const effectiveDef = isOmegaDefenseMode ? target.def * 2 : target.def;
    const effectiveMdef = isOmegaDefenseMode ? target.mdef * 2 : target.mdef;

    if (damageType === 'PHYSICAL') {
      finalDmg *= this.balance.combat.armorConstant / (this.balance.combat.armorConstant + effectiveDef);
    } else if (damageType === 'MAGIC') {
      finalDmg *= this.balance.combat.armorConstant / (this.balance.combat.armorConstant + effectiveMdef);
    }
    finalDmg = Math.max(1, Math.round(finalDmg));

    // Nội tại Tập Trung (Raiven) hoặc Trụ Súng Phòng Thủ (Omega): Miễn giảm sát thương (không áp dụng cho phản phệ Quả Cầu Bóng Đêm)
    if (!opts?.isCageBacklash) {
      if (target.statuses.some((s) => s.type === 'MARCHING')) {
        finalDmg = Math.max(1, Math.round(finalDmg * 0.6));
      } else if (target.statuses.some((s) => s.type === 'OMEGA_DEFENSE')) {
        finalDmg = Math.max(1, Math.round(finalDmg * 0.55));
      }
    }

    // Nội tại Thanh Cao (Payna): khi máu thấp (<= 35%) hoặc trúng đòn chí tử, hóa giải và phản ngược toàn bộ sát thương lại kẻ tấn công
    if (
      target.templateId === 'char_payna' &&
      !opts?.isReflect &&
      source.id !== target.id &&
      finalDmg > 0 &&
      (target.passiveIcdTurns ?? 0) <= 0
    ) {
      const lowHpThreshold = Math.ceil(target.maxHp * 0.35);
      const isLethalOrLowHp = finalDmg >= target.currentHp || target.currentHp <= lowHpThreshold;
      if (isLethalOrLowHp) {
        target.passiveIcdTurns = 2;
        this.applyStatus(target, {
          type: 'SHIELD',
          remainingSec: 3.0,
          remainingTurns: 1,
          magnitude: 2 * this.balance.scale.shieldPerUnit,
          sourceId: target.id,
        });
        this.emit({
          type: 'DAMAGE_APPLIED',
          sourceId: source.id,
          targetId: target.id,
          amount: 0,
          damageType,
          blockedByShield: finalDmg,
          elevationMod: 'EVEN',
        });
        this.emit({
          type: 'PASSIVE_TRIGGERED',
          heroId: target.id,
          templateId: target.templateId,
          passiveKey: 'PAYNA_NOBLE_REFLECT',
          casterPos: { x: target.x, y: 0, z: target.z },
          targetPos: { x: source.x, y: 0, z: source.z },
          colorHex: 0x34d399,
        });
        if (source.state !== 'Defeated') {
          this.applyDamage(target, source, finalDmg, 'TRUE', { isReflect: true });
        }
        return;
      }
    }

    // Tiên Quân Hải Nhật return: halves incoming damage & recalls the golden sword back to its master
    if (
      target.templateId === 'char_tienquan' &&
      !opts?.isReflect &&
      target.tienquanHaiNhatActive &&
      source.id !== target.id &&
      finalDmg > 0
    ) {
      target.tienquanHaiNhatActive = false;
      finalDmg = Math.max(1, Math.ceil(finalDmg / 2));
      this.emit({
        type: 'PASSIVE_TRIGGERED',
        heroId: target.id,
        templateId: target.templateId,
        passiveKey: 'TIENQUAN_HAINHAT_RETURN',
        casterPos: { x: target.x, y: 0, z: target.z },
        targetPos: { x: source.x, y: 0, z: source.z },
        colorHex: 0xfbbf24,
      });
    }

    let remaining = finalDmg;
    let blockedByShield = 0;

    // TRUE damage pierces standard shields ("xuyên qua mọi lớp giáp và lá chắn thông thường")
    if (damageType !== 'TRUE') {
      for (const s of target.statuses) {
        if (s.type === 'SHIELD' && s.magnitude > 0 && remaining > 0) {
          const absorb = Math.min(s.magnitude, remaining);
          s.magnitude -= absorb;
          remaining -= absorb;
          blockedByShield += absorb;
        }
      }
      target.statuses = target.statuses.filter((s) => s.type !== 'SHIELD' || s.magnitude > 0);
    }

    target.lastDamageTaken = finalDmg;
    target.currentHp = Math.max(0, target.currentHp - remaining);
    source.damageDealt += remaining;
    if (source.id !== target.id && source.teamId !== target.teamId) {
      source.damagedEnemyIds = source.damagedEnemyIds ?? [];
      if (!source.damagedEnemyIds.includes(target.id)) {
        source.damagedEnemyIds.push(target.id);
      }
    }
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

    // 06 Hoa Hồng Máu (x2 HP) & Violet Súng Dây / Truy Kích (Hút máu)
    if (remaining > 0 && source.state !== 'Defeated') {
      if (isArena && source.statuses.some((s) => s.type === 'LIFESTEAL_2X')) {
        this.healHero(source, source, remaining * 2 * this.balance.scale.healPerUnit);
      }
      const lsBuff = source.statuses.find((s) => s.type === 'LIFESTEAL_BUFF');
      if (lsBuff) {
        this.healHero(source, source, remaining * (lsBuff.magnitude || 1) * this.balance.scale.healPerUnit);
      }
    }

    // 11 Nhật Ký Ma Pháp: Chịu đòn Chí mạng tích 1 tầng Thần Chú
    if (isArena && isCrit && target.currentHp > 0 && target.badgeId === 'badge_nhat_ky_ma_phap') {
      this.gainSpellStack(target, source);
    }

    if (!opts?.isReflect) {
      this.triggerOnHitPassives(source, target);
    }

    // Cơ chế phá ngục — Quả Cầu Bóng Đêm: Kẻ địch bên trong tung chiêu > 2 ST sẽ phá vỡ ngục ngay lập tức nhưng chịu 2 ST phản phệ
    if (
      !opts?.isCageBacklash &&
      !opts?.isBadgeProc &&
      source.state !== 'Defeated' &&
      source.id !== target.id &&
      (rawDamage > 2 * dmgU || finalDmg > 2 * dmgU)
    ) {
      const cageIdx = source.statuses.findIndex((s) => s.type === 'SHADOW_CAGE');
      if (cageIdx !== -1) {
        const cage = source.statuses[cageIdx];
        source.statuses.splice(cageIdx, 1);
        const cageOwner = this.heroes.find((h) => h.id === cage.sourceId) ?? target;
        this.emit({
          type: 'PASSIVE_TRIGGERED',
          heroId: cageOwner.id,
          templateId: cageOwner.templateId,
          passiveKey: 'FISHAL_CAGE_SHATTER',
          casterPos: { x: cageOwner.x, y: 0, z: cageOwner.z },
          targetPos: { x: source.x, y: 0, z: source.z },
          colorHex: 0xe879f9,
        });
        this.applyDamage(cageOwner, source, 2 * dmgU, 'TRUE', { isCageBacklash: true });
      }
    }

    if (target.currentHp > 0) {
      this.syncDoliaForm(target);
    } else {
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

    if (
      defender.templateId === 'char_koichi' &&
      attacker.id !== defender.id &&
      attacker.teamId !== defender.teamId &&
      gridDistance({ row: attacker.gridRow, col: attacker.gridCol }, { row: defender.gridRow, col: defender.gridCol }) <= 2
    ) {
      defender.passiveIcdTurns = this.getSkillCooldownTurns(defender.templateId, 'PASSIVE') || 1;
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
    } else if (defender.templateId === 'char_captain' && this.isCaptainNearLivingAlly(defender)) {
      defender.passiveIcdTurns = 2;
      this.applyStatus(defender, {
        type: 'SHIELD',
        remainingSec: 3,
        remainingTurns: 2,
        magnitude: 3 * this.balance.scale.shieldPerUnit,
        sourceId: defender.id,
      });
      this.emit({
        type: 'PASSIVE_TRIGGERED',
        heroId: defender.id,
        templateId: defender.templateId,
        passiveKey: 'CAPTAIN_SHIELD',
        casterPos: { x: defender.x, y: 0, z: defender.z },
        colorHex: 0x06b6d4,
      });
    } else if (
      defender.templateId === 'char_musa' &&
      attacker.id !== defender.id &&
      attacker.teamId !== defender.teamId &&
      gridDistance({ row: attacker.gridRow, col: attacker.gridCol }, { row: defender.gridRow, col: defender.gridCol }) <= 3
    ) {
      this.triggerMusaHarmonyPulse(defender, attacker);
    }
    if (
      defender.templateId === 'char_tienquan' &&
      attacker.id !== defender.id &&
      attacker.teamId !== defender.teamId &&
      (defender.tienquanGuardianSwords ?? 0) > 0 &&
      attacker.state !== 'Defeated'
    ) {
      defender.tienquanGuardianSwords = Math.max(0, (defender.tienquanGuardianSwords ?? 0) - 1);
      defender.tienquanAscensionTurns = Math.max(defender.tienquanAscensionTurns ?? 0, 2);
      this.applyDamage(defender, attacker, 2 * this.balance.scale.damagePerUnit, 'PHYSICAL', {
        isReflect: true,
      });
      this.emit({
        type: 'PASSIVE_TRIGGERED',
        heroId: defender.id,
        templateId: defender.templateId,
        passiveKey: 'TIENQUAN_GUARDIAN_COUNTER',
        casterPos: { x: defender.x, y: 0, z: defender.z },
        targetPos: { x: attacker.x, y: 0, z: attacker.z },
        colorHex: 0xfde047,
      });
    }
  }

  private knockbackHeroAwayFrom(source: CombatHero, target: CombatHero): boolean {
    if (target.state === 'Defeated') return false;
    if (target.statuses.some((s) => s.type === 'CC_IMMUNE')) return false;

    const curDist = gridDistance(
      { row: source.gridRow, col: source.gridCol },
      { row: target.gridRow, col: target.gridCol }
    );
    const dr = Math.sign(target.gridRow - source.gridRow);
    const dc =
      Math.sign(target.gridCol - source.gridCol) || (dr === 0 ? (source.teamId === 'TEAM_A' ? 1 : -1) : 0);

    const candidates: Array<[number, number]> = [];
    if (dr !== 0 || dc !== 0) candidates.push([target.gridRow + dr, target.gridCol + dc]);
    if (dc !== 0) candidates.push([target.gridRow, target.gridCol + dc]);
    if (dr !== 0) candidates.push([target.gridRow + dr, target.gridCol]);

    const ortho = (
      [
        [target.gridRow - 1, target.gridCol],
        [target.gridRow + 1, target.gridCol],
        [target.gridRow, target.gridCol - 1],
        [target.gridRow, target.gridCol + 1],
      ] as Array<[number, number]>
    )
      .filter(([r, c]) => gridDistance({ row: source.gridRow, col: source.gridCol }, { row: r, col: c }) > curDist)
      .sort(
        (a, b) =>
          gridDistance({ row: source.gridRow, col: source.gridCol }, { row: b[0], col: b[1] }) -
          gridDistance({ row: source.gridRow, col: source.gridCol }, { row: a[0], col: a[1] })
      );
    for (const o of ortho) {
      if (!candidates.some(([r, c]) => r === o[0] && c === o[1])) {
        candidates.push(o);
      }
    }

    const dest = candidates.find(([r, c]) => this.isTileFree(r, c, target.id));
    if (!dest) return false;

    const from: Vec3 = { x: target.x, y: 0, z: target.z };
    this.setHeroGridTile(target, dest[0], dest[1]);
    if (target.state !== 'Stunned') {
      target.state = 'Knocked Back';
      target.stateTimerSec = 0.35;
    }
    this.emit({
      type: 'HERO_MOVE_ANIM',
      heroId: target.id,
      from,
      to: { x: target.x, y: 0, z: target.z },
      durationSec: 0.28,
    });
    return true;
  }

  private pullHeroToward(source: CombatHero, target: CombatHero): boolean {
    if (target.state === 'Defeated') return false;
    if (target.statuses.some((s) => s.type === 'CC_IMMUNE')) return false;

    const curDist = gridDistance(
      { row: source.gridRow, col: source.gridCol },
      { row: target.gridRow, col: target.gridCol }
    );
    if (curDist <= 1) return false;

    const dr = Math.sign(source.gridRow - target.gridRow);
    const dc = Math.sign(source.gridCol - target.gridCol);
    const candidates: Array<[number, number]> = [];
    if (dr !== 0 || dc !== 0) candidates.push([target.gridRow + dr, target.gridCol + dc]);
    if (dc !== 0) candidates.push([target.gridRow, target.gridCol + dc]);
    if (dr !== 0) candidates.push([target.gridRow + dr, target.gridCol]);

    const ortho = (
      [
        [target.gridRow - 1, target.gridCol],
        [target.gridRow + 1, target.gridCol],
        [target.gridRow, target.gridCol - 1],
        [target.gridRow, target.gridCol + 1],
      ] as Array<[number, number]>
    )
      .filter(([r, c]) => {
        const d = gridDistance({ row: source.gridRow, col: source.gridCol }, { row: r, col: c });
        return d >= 1 && d < curDist;
      })
      .sort(
        (a, b) =>
          gridDistance({ row: source.gridRow, col: source.gridCol }, { row: a[0], col: a[1] }) -
          gridDistance({ row: source.gridRow, col: source.gridCol }, { row: b[0], col: b[1] })
      );
    for (const o of ortho) {
      if (!candidates.some(([r, c]) => r === o[0] && c === o[1])) {
        candidates.push(o);
      }
    }

    const dest = candidates.find(([r, c]) => this.isTileFree(r, c, target.id));
    if (!dest) return false;

    const from: Vec3 = { x: target.x, y: 0, z: target.z };
    this.setHeroGridTile(target, dest[0], dest[1]);
    if (target.state !== 'Stunned') {
      target.state = 'Knocked Back';
      target.stateTimerSec = 0.35;
    }
    this.emit({
      type: 'HERO_MOVE_ANIM',
      heroId: target.id,
      from,
      to: { x: target.x, y: 0, z: target.z },
      durationSec: 0.28,
    });
    return true;
  }

  private controlMoveEnemy(source: CombatHero, target: CombatHero, aim: GridCoord, maxSteps = 2): boolean {
    if (target.state === 'Defeated') return false;
    if (target.statuses.some((s) => s.type === 'CC_IMMUNE')) return false;

    const useAimDir = aim.row !== target.gridRow || aim.col !== target.gridCol;
    let stepDirR = 0;
    let stepDirC = 0;
    let goalRow = target.gridRow;
    let goalCol = target.gridCol;

    if (useAimDir) {
      // Strictly follow the player's explicitly specified direction/tile
      goalRow = aim.row;
      goalCol = aim.col;
      stepDirR = Math.sign(aim.row - target.gridRow);
      stepDirC = Math.sign(aim.col - target.gridCol);
    } else {
      // When AI casts without an explicit direction, drive the enemy AWAY / laterally (distinct from Mị Cơ's pull)
      const awayR = Math.sign(target.gridRow - source.gridRow);
      const awayC = Math.sign(target.gridCol - source.gridCol);
      stepDirR = awayR !== 0 ? awayR : target.gridRow <= 1 ? 1 : -1;
      stepDirC = awayC !== 0 ? awayC : 1;
      goalRow = Math.max(0, Math.min(this.map.rows - 1, target.gridRow + stepDirR * maxSteps));
      goalCol = Math.max(0, Math.min(this.map.cols - 1, target.gridCol + stepDirC * maxSteps));
    }

    const from: Vec3 = { x: target.x, y: 0, z: target.z };
    let curRow = target.gridRow;
    let curCol = target.gridCol;
    let movedAny = false;

    for (let step = 0; step < maxSteps; step++) {
      const dr = Math.sign(goalRow - curRow);
      const dc = Math.sign(goalCol - curCol);
      if (dr === 0 && dc === 0) break;

      const candidates: Array<[number, number]> = [];
      if (dr !== 0 && dc !== 0) candidates.push([curRow + dr, curCol + dc]);
      if (dc !== 0) candidates.push([curRow, curCol + dc]);
      if (dr !== 0) candidates.push([curRow + dr, curCol]);

      const next = candidates.find(
        ([r, c]) => isValidGridCoord(r, c) && this.isTileFree(r, c, target.id)
      );
      if (!next) break;
      curRow = next[0];
      curCol = next[1];
      movedAny = true;
    }

    if (!movedAny) return false;
    this.setHeroGridTile(target, curRow, curCol);
    if (target.state !== 'Stunned') {
      target.state = 'Knocked Back';
      target.stateTimerSec = 0.35;
    }
    this.emit({
      type: 'HERO_MOVE_ANIM',
      heroId: target.id,
      from,
      to: { x: target.x, y: 0, z: target.z },
      durationSec: 0.32,
    });
    return true;
  }

  private triggerMusaHarmonyPulse(musa: CombatHero, focusTarget?: CombatHero): void {
    if (musa.templateId !== 'char_musa' || musa.state === 'Defeated' || (musa.passiveIcdTurns ?? 0) > 0) {
      return;
    }
    const targets = this.heroes.filter(
      (h) =>
        h.teamId !== musa.teamId &&
        h.state !== 'Defeated' &&
        gridDistance({ row: musa.gridRow, col: musa.gridCol }, { row: h.gridRow, col: h.gridCol }) <= 3
    );
    if (targets.length === 0) return;

    musa.passiveIcdTurns = this.getSkillCooldownTurns(musa.templateId, 'PASSIVE') || 1;
    if (musa.id === this.activeHeroId && (musa.passiveIcdTurns ?? 0) > 0) {
      this.freshPassiveCdHeroIds.add(musa.id);
    }
    const dmg = 2 * this.balance.scale.damagePerUnit;
    const vfxTarget = focusTarget && focusTarget.state !== 'Defeated' ? focusTarget : targets[0];

    this.emit({
      type: 'PASSIVE_TRIGGERED',
      heroId: musa.id,
      templateId: musa.templateId,
      passiveKey: 'MUSA_HARMONY',
      casterPos: { x: musa.x, y: 0, z: musa.z },
      targetPos: { x: vfxTarget.x, y: 0, z: vfxTarget.z },
      colorHex: 0x38bdf8,
    });

    for (const enemy of targets) {
      this.applyDamage(musa, enemy, dmg, 'MAGIC');
      if (enemy.state !== 'Defeated') {
        this.knockbackHeroAwayFrom(musa, enemy);
      }
    }
  }

  private triggerStarfallWave(musa: CombatHero, zone: StarfallZone, emitWaveEvent: boolean): void {
    if (zone.remainingWaves <= 0) return;
    zone.remainingWaves -= 1;

    if (emitWaveEvent) {
      this.emit({
        type: 'PASSIVE_TRIGGERED',
        heroId: musa.id,
        templateId: musa.templateId,
        passiveKey: 'MUSA_STARFALL_WAVE',
        casterPos: { x: musa.x, y: 0, z: musa.z },
        targetPos: { x: zone.x, y: 0, z: zone.z },
        colorHex: 0xfacc15,
      });
    }

    const victims = this.getEnemiesInTileRadius(zone.centerRow, zone.centerCol, zone.radiusTiles, zone.teamId);
    for (const enemy of victims) {
      this.applyDamage(musa, enemy, zone.damagePerWave, 'MAGIC');
    }
  }

  private triggerOwlStormWave(payna: CombatHero, zone: StarfallZone, emitWaveEvent: boolean): void {
    if (zone.remainingWaves <= 0) return;
    zone.remainingWaves -= 1;
    zone.waveIndex = (zone.waveIndex ?? 0) + 1;
    const isParalyzeWave = zone.waveIndex % 2 === 1; // Xen kẽ: Đợt 1 & 3 gây Tê liệt, Đợt 2 không

    if (emitWaveEvent) {
      this.emit({
        type: 'PASSIVE_TRIGGERED',
        heroId: payna.id,
        templateId: payna.templateId,
        passiveKey: 'PAYNA_OWL_WAVE',
        casterPos: { x: payna.x, y: 0, z: payna.z },
        targetPos: { x: zone.x, y: 0, z: zone.z },
        colorHex: 0x34d399,
      });
    }

    // 1. Gây 1 ST phép (+ Tê liệt xen kẽ) lên kẻ địch trong pháp trận bão lá
    const victims = this.getEnemiesInTileRadius(zone.centerRow, zone.centerCol, zone.radiusTiles, zone.teamId);
    for (const enemy of victims) {
      this.applyDamage(payna, enemy, zone.damagePerWave, 'MAGIC');
      if (isParalyzeWave && enemy.state !== 'Defeated') {
        this.applyStatus(enemy, {
          type: 'PARALYZE',
          remainingSec: 2.0,
          remainingTurns: 1,
          magnitude: 1,
          sourceId: payna.id,
        });
      }
    }

    // 2. Liên tục hồi phục +1 HP/đợt cho đồng đội đứng trong phạm vi pháp trận
    const healAmt = zone.healPerWave ?? 1 * this.balance.scale.healPerUnit;
    const alliesInZone = this.heroes.filter(
      (h) =>
        h.teamId === zone.teamId &&
        h.state !== 'Defeated' &&
        Math.max(Math.abs(h.gridRow - zone.centerRow), Math.abs(h.gridCol - zone.centerCol)) <= zone.radiusTiles
    );
    for (const ally of alliesInZone) {
      this.healHero(payna, ally, healAmt);
    }
  }

  private triggerNahidaPrayer(nahida: CombatHero): void {
    if (nahida.templateId !== 'char_nahida' || nahida.state === 'Defeated') return;
    const shieldU = this.balance.scale.shieldPerUnit;
    const allies = this.heroes.filter(
      (h) => h.teamId === nahida.teamId && h.state !== 'Defeated' && h.id !== nahida.id
    );
    const chosenAlly =
      allies
        .slice()
        .sort((a, b) => {
          const hpDiff = a.currentHp / Math.max(1, a.maxHp) - b.currentHp / Math.max(1, b.maxHp);
          if (Math.abs(hpDiff) > 0.01) return hpDiff;
          const aShield = a.statuses.some((s) => s.type === 'SHIELD') ? 1 : 0;
          const bShield = b.statuses.some((s) => s.type === 'SHIELD') ? 1 : 0;
          return bShield - aShield;
        })[0] ?? null;

    const recipients = chosenAlly ? [nahida, chosenAlly] : [nahida];
    for (const recipient of recipients) {
      recipient.statuses = recipient.statuses.filter((s) => s.type !== 'MOVE_SPEED_BUFF');
      this.applyStatus(recipient, {
        type: 'MOVE_SPEED_BUFF',
        remainingSec: 3,
        remainingTurns: 1,
        magnitude: 1,
        sourceId: nahida.id,
      });

      const existingShield = recipient.statuses.find((s) => s.type === 'SHIELD');
      if (existingShield) {
        existingShield.remainingTurns = (existingShield.remainingTurns ?? 1) + 1;
        existingShield.remainingSec += 2;
        existingShield.magnitude += 1 * shieldU;
      } else {
        this.applyStatus(recipient, {
          type: 'SHIELD',
          remainingSec: 4,
          remainingTurns: 2,
          magnitude: 1 * shieldU,
          sourceId: nahida.id,
        });
      }
    }

    this.emit({
      type: 'PASSIVE_TRIGGERED',
      heroId: nahida.id,
      templateId: nahida.templateId,
      passiveKey: 'NAHIDA_PRAYER',
      casterPos: { x: nahida.x, y: 0, z: nahida.z },
      targetPos: chosenAlly ? { x: chosenAlly.x, y: 0, z: chosenAlly.z } : undefined,
      colorHex: 0xfbbf24,
    });
  }

  private handleHeroDefeated(victim: CombatHero, killer: CombatHero): void {
    victim.state = 'Defeated';
    victim.currentHp = 0;
    killer.kills += 1;
    this.starfallZones = this.starfallZones.filter((z) => z.ownerId !== victim.id);

    // 10 Cảm Giác An Toàn: Mất hiệu ứng vĩnh viễn ngay khi 1 đồng đội bị hạ gục
    if (this.gameContext === 'ARENA') {
      for (const ally of this.heroes) {
        if (ally.id !== victim.id && ally.teamId === victim.teamId && ally.badgeId === 'badge_cam_giac_an_toan') {
          ally.badgePermanentlyDisabled = true;
        }
      }
    }

    this.emit({ type: 'HERO_DEFEATED', heroId: victim.id, killerId: killer.id });

    // Koichi: Thiện Xạ reload +1 ammo on kill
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

    // Violet: Súng Dây / Truy Kích — grapple-dash toward next enemy & gain lifesteal on kill
    if (killer.templateId === 'char_violet' && killer.state !== 'Defeated') {
      const prevPos = { x: killer.x, y: 0, z: killer.z };
      const nextTarget = this.findClosestEnemyInTileRange(killer, 99);
      if (nextTarget) {
        const dist = gridDistance(
          { row: killer.gridRow, col: killer.gridCol },
          { row: nextTarget.gridRow, col: nextTarget.gridCol }
        );
        if (dist > 1) {
          this.dashHeroTowardTile(killer, nextTarget.gridRow, nextTarget.gridCol, 3);
        }
        this.faceToward(killer, nextTarget.x, nextTarget.z);
        if (killer.x !== prevPos.x || killer.z !== prevPos.z) {
          this.emit({
            type: 'HERO_MOVE_ANIM',
            heroId: killer.id,
            from: prevPos,
            to: { x: killer.x, y: 0, z: killer.z },
            path: [prevPos, { x: killer.x, y: 0, z: killer.z }],
            durationSec: 0.3,
          });
        }
      }
      killer.statuses = killer.statuses.filter((s) => s.type !== 'LIFESTEAL_BUFF');
      this.applyStatus(killer, {
        type: 'LIFESTEAL_BUFF',
        remainingSec: 4.0,
        remainingTurns: 2,
        magnitude: 1,
        sourceId: killer.id,
      });
      this.emit({
        type: 'PASSIVE_TRIGGERED',
        heroId: killer.id,
        templateId: killer.templateId,
        passiveKey: 'VIOLET_GRAPPLE_PURSUIT',
        casterPos: prevPos,
        targetPos: { x: killer.x, y: 0, z: killer.z },
        colorHex: 0xc084fc,
      });
    }

    // Butterfly: Ám Sát Liên Hoàn on kill OR assist (damaged victim earlier)
    for (const bf of this.heroes) {
      if (bf.teamId !== victim.teamId && bf.state !== 'Defeated' && bf.templateId === 'char_butterfly') {
        const isKillOrAssist = bf.id === killer.id || Boolean(bf.damagedEnemyIds?.includes(victim.id));
        if (isKillOrAssist) {
          bf.skill1CooldownTurns = 0;
          if (bf.id === this.activeHeroId) {
            bf.hasActedThisTurn = false;
          }
          bf.butterflyPursuitStacks = Math.min(3, (bf.butterflyPursuitStacks ?? 0) + 1);
          bf.actionGauge = (bf.actionGauge ?? 0) + 30;
          this.emit({
            type: 'PASSIVE_TRIGGERED',
            heroId: bf.id,
            templateId: bf.templateId,
            passiveKey: 'BUTTERFLY_ASSASSIN',
            casterPos: { x: bf.x, y: 0, z: bf.z },
            colorHex: 0x38bdf8,
          });
        }
      }
    }

    // Angela Hidden Passive: Phán Quyết Cuối Cùng / Đáp Trả (2/3 of killing damage taken)
    if (victim.templateId === 'char_angela') {
      const baseTaken = Math.max(1, victim.lastDamageTaken ?? 1);
      const retributionDmg = Math.max(1, Math.round((2 / 3) * baseTaken));
      this.emit({
        type: 'PASSIVE_TRIGGERED',
        heroId: victim.id,
        templateId: victim.templateId,
        passiveKey: 'ANGELA_RETRIBUTION',
        casterPos: { x: victim.x, y: 0, z: victim.z },
        targetPos: { x: killer.x, y: 0, z: killer.z },
        colorHex: 0xfef08a,
      });
      if (killer.teamId !== victim.teamId && killer.state !== 'Defeated') {
        this.applyDamage(victim, killer, retributionDmg, 'MAGIC');
      } else {
        const fallback = this.findClosestEnemyInTileRange(victim, 99);
        if (fallback) {
          this.applyDamage(victim, fallback, retributionDmg, 'MAGIC');
        }
      }
    }
  }

  private grantVuongLamSwordQi(hero: CombatHero, center: GridCoord): void {
    if (hero.state === 'Defeated') return;
    hero.vuonglamSwordQi = (hero.vuonglamSwordQi ?? 0) + 1;
    if (hero.vuonglamSwordQi < 3) return;

    hero.vuonglamSwordQi = 0;
    const dmgU = this.balance.scale.damagePerUnit;
    const span = 4;
    const rowStart = Math.max(0, Math.min(this.map.rows - span, center.row - 1));
    const rowEnd = Math.min(this.map.rows - 1, rowStart + span - 1);
    const colStart = Math.max(0, Math.min(this.map.cols - span, center.col - 1));
    const colEnd = Math.min(this.map.cols - 1, colStart + span - 1);
    const centerWorld = gridToWorld((rowStart + rowEnd) / 2, (colStart + colEnd) / 2);
    this.emit({
      type: 'PASSIVE_TRIGGERED',
      heroId: hero.id,
      templateId: hero.templateId,
      passiveKey: 'VUONGLAM_TRU_TIEN_SWORD_FORMATION',
      casterPos: { x: hero.x, y: 0, z: hero.z },
      targetPos: { x: centerWorld.x, y: 0, z: centerWorld.z },
      colorHex: 0xfde047,
    });

    const targets = this.heroes.filter(
      (h) =>
        h.teamId !== hero.teamId &&
        h.state !== 'Defeated' &&
        h.gridRow >= rowStart &&
        h.gridRow <= rowEnd &&
        h.gridCol >= colStart &&
        h.gridCol <= colEnd
    );
    for (const enemy of targets) {
      this.applyDamage(hero, enemy, 4 * dmgU, 'PHYSICAL');
      if (enemy.state !== 'Defeated') {
        this.applyStatus(enemy, {
          type: 'HEAL_BLOCK',
          remainingSec: 6,
          remainingTurns: 2,
          magnitude: 1,
          sourceId: hero.id,
        });
      }
    }
  }

  private healHero(source: CombatHero, target: CombatHero, amount: number): void {
    if (target.state === 'Defeated') return;
    if (target.statuses.some((s) => s.type === 'HEAL_BLOCK')) return;
    let totalHeal = amount;
    // Olivia Passive (Y Đức / Chăm sóc): +50% heal efficiency (min +1 HP) for allies while Olivia lives
    const olivia =
      totalHeal > 0
        ? this.heroes.find(
            (h) =>
              h.teamId === target.teamId &&
              h.state !== 'Defeated' &&
              h.templateId === 'char_olivia' &&
              h.id !== target.id
          )
        : undefined;
    if (olivia) {
      const yDucBonus = Math.max(1 * this.balance.scale.healPerUnit, Math.round(totalHeal * 0.5));
      totalHeal += yDucBonus;
    }
    // 04 Đóa Hoa Của Thiếu Nữ: +1 HP mỗi khi nhận hồi máu
    if (this.gameContext === 'ARENA' && target.badgeId === 'badge_doa_hoa_thieu_nu' && totalHeal > 0) {
      totalHeal += 1 * this.balance.scale.healPerUnit;
    }
    // Lunala Passive (Ánh Trăng Chúc Phúc — non-Mystic Forest factions): double healing received (×2)
    const lunalaHealBlessing =
      totalHeal > 0 && !isMysticForestHero(target.templateId)
        ? this.heroes.find(
            (h) =>
              h.teamId === target.teamId &&
              h.state !== 'Defeated' &&
              h.templateId === 'char_lunala'
          )
        : undefined;
    if (lunalaHealBlessing) {
      totalHeal *= 2;
    }
    const prev = target.currentHp;
    target.currentHp = Math.min(target.maxHp, target.currentHp + totalHeal);
    const healed = target.currentHp - prev;
    if (healed > 0) {
      source.healingDone += healed;
      this.emit({ type: 'HEAL_APPLIED', sourceId: source.id, targetId: target.id, amount: healed });
      if (olivia) {
        this.emit({
          type: 'PASSIVE_TRIGGERED',
          heroId: olivia.id,
          templateId: olivia.templateId,
          passiveKey: 'OLIVIA_MEDIC_CARE',
          casterPos: { x: olivia.x, y: 0, z: olivia.z },
          targetPos: { x: target.x, y: 0, z: target.z },
          colorHex: 0x34d399,
        });
      }
      if (lunalaHealBlessing) {
        this.emit({
          type: 'PASSIVE_TRIGGERED',
          heroId: lunalaHealBlessing.id,
          templateId: lunalaHealBlessing.templateId,
          passiveKey: 'LUNALA_HEAL_BLESSING',
          casterPos: { x: lunalaHealBlessing.x, y: 0, z: lunalaHealBlessing.z },
          targetPos: { x: target.x, y: 0, z: target.z },
          colorHex: 0xc4b5fd,
        });
      }
      this.syncDoliaForm(target);
    }
  }

  /**
   * Lunala's Ánh Trăng Chúc Phúc (Mystic Forest faction):
   * Grants +2 permanent shield (only removed when broken by damage) to all living Mystic Forest allies.
   */
  private triggerLunalaForestShields(lunala: CombatHero): void {
    if (lunala.templateId !== 'char_lunala' || lunala.state === 'Defeated') return;
    const shieldAmt = 2 * this.balance.scale.shieldPerUnit;
    const forestAllies = this.heroes.filter(
      (h) => h.teamId === lunala.teamId && h.state !== 'Defeated' && isMysticForestHero(h.templateId)
    );
    for (const ally of forestAllies) {
      const existing = ally.statuses.find((s) => s.type === 'SHIELD');
      if (existing) {
        existing.magnitude += shieldAmt;
        existing.remainingTurns = Math.max(existing.remainingTurns ?? 999, 999);
        existing.remainingSec = Math.max(existing.remainingSec, 999);
      } else {
        ally.statuses.push({
          type: 'SHIELD',
          remainingSec: 999,
          remainingTurns: 999,
          magnitude: shieldAmt,
          sourceId: lunala.id,
        });
      }
      this.emit({
        type: 'PASSIVE_TRIGGERED',
        heroId: lunala.id,
        templateId: lunala.templateId,
        passiveKey: 'LUNALA_FOREST_SHIELD',
        casterPos: { x: lunala.x, y: 0, z: lunala.z },
        targetPos: { x: ally.x, y: 0, z: ally.z },
        colorHex: 0xbfdbfe,
      });
    }
  }

  /**
   * Dolia's Người Cá automatic form switch:
   * - currentHp >= 50% maxHp -> HUMAN (melee water slash + paralyze)
   * - currentHp < 50% maxHp  -> MERMAID (ranged tsunami AoE + team heal)
   */
  private syncDoliaForm(hero: CombatHero): void {
    if (hero.templateId !== 'char_dolia' || hero.state === 'Defeated') return;
    const nextForm: 'HUMAN' | 'MERMAID' = hero.currentHp < hero.maxHp * 0.5 ? 'MERMAID' : 'HUMAN';
    if (hero.doliaForm !== nextForm) {
      hero.doliaForm = nextForm;
      this.emit({
        type: 'PASSIVE_TRIGGERED',
        heroId: hero.id,
        templateId: hero.templateId,
        passiveKey: nextForm === 'MERMAID' ? 'DOLIA_FORM_MERMAID' : 'DOLIA_FORM_HUMAN',
        casterPos: { x: hero.x, y: 0, z: hero.z },
        colorHex: nextForm === 'MERMAID' ? 0x38bdf8 : 0xfdba74,
      });
    }
  }

  /**
   * Mị Cơ's Thuật Hút Hồn heal: heals missing HP first, then converts any overflow into Giáp ảo (SHIELD).
   */
  private applyMicoHealWithOverflowShield(hero: CombatHero, rawAmount: number): void {
    if (hero.state === 'Defeated' || rawAmount <= 0) return;
    const missingHp = Math.max(0, hero.maxHp - hero.currentHp);
    const healPart = Math.min(rawAmount, missingHp);
    const overflow = Math.max(0, rawAmount - healPart);
    if (healPart > 0) {
      this.healHero(hero, hero, healPart);
    }
    if (overflow > 0) {
      const existingShield = hero.statuses.find((s) => s.type === 'SHIELD');
      if (existingShield) {
        existingShield.magnitude += overflow;
        existingShield.remainingTurns = Math.max(existingShield.remainingTurns ?? 2, 2);
      } else {
        this.applyStatus(hero, {
          type: 'SHIELD',
          remainingSec: 4,
          remainingTurns: 2,
          magnitude: overflow,
          sourceId: hero.id,
        });
      }
    }
  }

  /**
   * Fishal's Mắt Quạ stacking passive: at 2 marks, traps enemy inside Quả Cầu Bóng Đêm for 1 turn.
   */
  private applyRavenEyeMark(source: CombatHero, target: CombatHero): void {
    if (target.state === 'Defeated') return;
    target.ravenEyeMarks = (target.ravenEyeMarks ?? 0) + 1;
    if (target.ravenEyeMarks >= 2) {
      target.ravenEyeMarks = 0;
      const hadImmune = target.statuses.some((s) => s.type === 'CC_IMMUNE');
      if (!hadImmune) {
        target.statuses = target.statuses.filter((s) => s.type !== 'SHADOW_CAGE');
        this.applyStatus(target, {
          type: 'SHADOW_CAGE',
          remainingSec: 4,
          remainingTurns: 1,
          magnitude: 1,
          sourceId: source.id,
        });
      }
      this.emit({
        type: 'PASSIVE_TRIGGERED',
        heroId: source.id,
        templateId: source.templateId,
        passiveKey: 'FISHAL_SHADOW_CAGE',
        casterPos: { x: source.x, y: 0, z: source.z },
        targetPos: { x: target.x, y: 0, z: target.z },
        colorHex: 0xa855f7,
      });
    } else {
      this.emit({
        type: 'PASSIVE_TRIGGERED',
        heroId: source.id,
        templateId: source.templateId,
        passiveKey: 'FISHAL_RAVEN_EYE_MARK',
        casterPos: { x: source.x, y: 0, z: source.z },
        targetPos: { x: target.x, y: 0, z: target.z },
        colorHex: 0xd8b4fe,
      });
    }
  }

  private applyStatus(target: CombatHero, status: StatusEffect): void {
    if (target.state === 'Defeated') return;

    const isArena = this.gameContext === 'ARENA';
    const isHardCc = status.type === 'STUN' || status.type === 'CHARM_WEAKEN';
    const isNegativeCc =
      isHardCc || status.type === 'SLOW' || status.type === 'PARALYZE' || status.type === 'SHADOW_CAGE';
    if (isNegativeCc && target.statuses.some((s) => s.type === 'CC_IMMUNE')) return;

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

    // Taraa Nội tại — Cuồng Chiến: Mỗi khi bị dính CC từ đối phương -> +tầng sát thương (+2/+3/+4 ST), +2 ST Giáp ảo, giảm 1 lượt CC
    if (
      target.templateId === 'char_taraa' &&
      isNegativeCc &&
      finalStatus.sourceId !== target.id
    ) {
      if ((finalStatus.remainingTurns ?? 1) > 1) {
        finalStatus.remainingTurns = (finalStatus.remainingTurns ?? 2) - 1;
      }
      target.cuongChienStacks = Math.min(3, (target.cuongChienStacks ?? 0) + 1);
      target.cuongChienTurns = 2;

      const shieldAmt = 2 * this.balance.scale.shieldPerUnit;
      const existingShield = target.statuses.find((s) => s.type === 'SHIELD');
      if (existingShield) {
        existingShield.magnitude += shieldAmt;
        existingShield.remainingTurns = Math.max(existingShield.remainingTurns ?? 2, 2);
      } else {
        target.statuses.push({
          type: 'SHIELD',
          remainingSec: 4,
          remainingTurns: 2,
          magnitude: shieldAmt,
          sourceId: target.id,
        });
      }

      this.emit({
        type: 'PASSIVE_TRIGGERED',
        heroId: target.id,
        templateId: target.templateId,
        passiveKey: 'TARAA_BERSERK',
        casterPos: { x: target.x, y: 0, z: target.z },
        colorHex: 0x34d399,
      });
    }

    // Tiên Quân Nội tại — Kiếm Tiên Thủ Hộ: Chịu khống chế -> triệu hồi 3 Kiếm Tiên hộ thể + kích hoạt Phi Thăng Kiếm
    if (
      target.templateId === 'char_tienquan' &&
      isNegativeCc &&
      finalStatus.sourceId !== target.id
    ) {
      target.tienquanGuardianSwords = 3;
      target.tienquanAscensionTurns = 2;
      this.emit({
        type: 'PASSIVE_TRIGGERED',
        heroId: target.id,
        templateId: target.templateId,
        passiveKey: 'TIENQUAN_GUARDIAN_SUMMON',
        casterPos: { x: target.x, y: 0, z: target.z },
        colorHex: 0xfde047,
      });
    }

    // 11 Nhật Ký Ma Pháp: Chịu hiệu ứng bất lợi tích 1 tầng Thần Chú
    if (isArena && isNegativeCc && target.badgeId === 'badge_nhat_ky_ma_phap') {
      const attacker = this.heroes.find((h) => h.id === finalStatus.sourceId);
      this.gainSpellStack(target, attacker);
    }
  }

  private getTaraaBerserkBonus(hero: CombatHero): number {
    const stacks = hero.cuongChienStacks ?? 0;
    if (stacks <= 0 || (hero.cuongChienTurns ?? 0) <= 0) return 0;
    return Math.min(4, stacks + 1);
  }

  private checkWinCondition(): void {
    if (this.matchFormat === 'TRAINING') {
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

  private estimateAiDamage(
    source: CombatHero,
    target: CombatHero,
    slot: 'BASIC' | 'SKILL_1'
  ): { totalDmg: number; hpDmg: number; isLethal: boolean; damageType: DamageType } {
    if (target.state === 'Defeated') {
      return { totalDmg: 0, hpDmg: 0, isLethal: false, damageType: 'NONE' };
    }
    if (this.gameContext === 'ARENA' && target.statuses.some((s) => s.type === 'INVULNERABLE')) {
      return { totalDmg: 0, hpDmg: 0, isLethal: false, damageType: 'NONE' };
    }

    const dmgU = this.balance.scale.damagePerUnit;
    let raw = 1 * dmgU;
    let damageType: DamageType =
      source.templateId === 'char_nahida'
        ? 'PHYSICAL'
        : source.role === 'MAGE' || source.role === 'SUPPORT' || source.templateId === 'char_captain'
          ? 'MAGIC'
          : 'PHYSICAL';

    if (slot === 'BASIC') {
      if (source.templateId === 'char_akachi' || source.templateId === 'char_sakura') {
        raw += this.getAkachiIronWillBonus(source) * dmgU;
      } else if (source.templateId === 'char_captain') raw += this.getCaptainFallenBonus(source) * dmgU;
      else if (source.templateId === 'char_butterfly') raw += (source.butterflyPursuitStacks ?? 0) * dmgU;
      if (source.templateId === 'char_alan' && (source.dragonSeals ?? 0) >= 2) {
        raw += 2 * dmgU;
      }
    } else {
      switch (source.templateId) {
        case 'char_akachi':
        case 'char_sakura':
          raw = (3 + this.getAkachiIronWillBonus(source)) * dmgU;
          damageType = 'PHYSICAL';
          break;
        case 'char_alan':
          raw = (2 + (source.dragonProcs ?? 0) + ((source.dragonSeals ?? 0) >= 2 ? 2 : 0)) * dmgU;
          damageType = 'PHYSICAL';
          break;
        case 'char_ayumi':
          raw = 1 * dmgU;
          damageType = 'MAGIC';
          break;
        case 'char_babara':
          raw = ((source.babaraCastCount ?? 0) + 1) % 3 === 0 ? 1 * dmgU : 0;
          damageType = 'MAGIC';
          break;
        case 'char_butterfly':
          raw = ((!source.butterflyFirstStrikeDone ? 3 : 2) + (source.butterflyPursuitStacks ?? 0)) * dmgU;
          damageType = 'PHYSICAL';
          break;
        case 'char_captain':
          raw = (2 + this.getCaptainFallenBonus(source)) * dmgU;
          damageType = 'MAGIC';
          break;
        case 'char_caroline':
          raw = 3 * dmgU;
          damageType = 'PHYSICAL';
          break;
        case 'char_koichi':
          raw = 4 * dmgU;
          damageType = 'PHYSICAL';
          break;
        case 'char_minhy': {
          const isTrue = ((source.s1CastCount ?? 0) + 1) % 3 === 0;
          raw = (isTrue ? 3 : 2) * dmgU;
          damageType = isTrue ? 'TRUE' : 'MAGIC';
          break;
        }
        case 'char_musa':
          raw = 2 * dmgU;
          damageType = 'MAGIC';
          break;
        case 'char_nahida':
          raw = 2 * dmgU;
          damageType = 'PHYSICAL';
          break;
        case 'char_olivia':
          raw = 1 * dmgU;
          damageType = 'MAGIC';
          break;
        case 'char_raiven':
          raw = 3 * dmgU;
          damageType = 'TRUE';
          break;
        case 'char_omega':
          raw = 1 * dmgU;
          damageType = 'PHYSICAL';
          break;
        case 'char_skai':
          raw = (((source.s1CastCount ?? 0) % 3) + 1) * dmgU;
          damageType = 'PHYSICAL';
          break;
        case 'char_upmax':
          raw = 3 * dmgU;
          damageType = 'MAGIC';
          break;
        case 'char_violet':
          raw = (((source.s1CastCount ?? 0) % 3) + 1) * dmgU;
          damageType = 'PHYSICAL';
          break;
        case 'char_windy':
          raw = 1 * dmgU;
          damageType = 'MAGIC';
          break;
        case 'char_mico':
          raw = 2 * dmgU;
          damageType = source.micoForm === 'FOX' ? 'PHYSICAL' : 'MAGIC';
          break;
        case 'char_fishal':
          raw = 2 * dmgU;
          damageType = 'MAGIC';
          break;
        case 'char_taraa':
          raw = (3 + this.getTaraaBerserkBonus(source)) * dmgU;
          damageType = 'PHYSICAL';
          break;
        case 'char_payna':
          raw = 1 * dmgU;
          damageType = 'MAGIC';
          break;
        case 'char_anna':
          raw = 2 * dmgU;
          damageType = 'MAGIC';
          break;
        case 'char_dolia':
          raw = (source.doliaForm === 'MERMAID' ? 1 : 2) * dmgU;
          damageType = 'MAGIC';
          break;
        case 'char_azuzu':
          raw = 2 * dmgU;
          damageType = 'PHYSICAL';
          break;
        case 'char_lunala':
          raw = 1 * dmgU;
          damageType = 'MAGIC';
          break;
        case 'char_teannas':
          if ((source.teannasStacks ?? 0) >= 3) {
            raw = 6 * dmgU;
            damageType = 'TRUE';
          } else {
            raw = 2 * dmgU;
            damageType = 'PHYSICAL';
          }
          break;
        case 'char_tienquan':
          raw = 3 * dmgU;
          damageType = 'PHYSICAL';
          break;
        case 'char_daitruc':
          raw = 2 * dmgU;
          damageType = 'MAGIC';
          break;
        case 'char_daitien':
          raw = (source.daitienScriptStacks ?? 0) >= 2 ? 3 * dmgU : 0;
          damageType = 'MAGIC';
          break;
        case 'char_vuonglam':
          raw = ((source.vuonglamSwordQi ?? 0) >= 2 ? 6 : 2) * dmgU;
          damageType = 'PHYSICAL';
          break;
        case 'char_taythi':
          raw = 1 * dmgU;
          damageType = 'MAGIC';
          break;
        default:
          raw = 0;
      }
    }

    if (raw <= 0) {
      return { totalDmg: 0, hpDmg: 0, isLethal: false, damageType };
    }

    if (this.gameContext === 'ARENA' && source.badgeId === 'badge_mau_lanh') {
      raw += 1 * dmgU;
    }

    const charm = source.statuses.find((s) => s.type === 'CHARM_WEAKEN');
    let finalDmg = charm ? raw * (1 - charm.magnitude) : raw;
    const isOmegaDefenseMode = target.templateId === 'char_omega' && target.omegaMode === 'DEFENSE';
    const effDef = isOmegaDefenseMode ? target.def * 2 : target.def;
    const effMdef = isOmegaDefenseMode ? target.mdef * 2 : target.mdef;

    if (damageType === 'PHYSICAL') {
      finalDmg *= this.balance.combat.armorConstant / (this.balance.combat.armorConstant + effDef);
    } else if (damageType === 'MAGIC') {
      finalDmg *= this.balance.combat.armorConstant / (this.balance.combat.armorConstant + effMdef);
    }
    finalDmg = Math.max(1, Math.round(finalDmg));

    if (target.statuses.some((s) => s.type === 'MARCHING')) {
      finalDmg = Math.max(1, Math.round(finalDmg * 0.6));
    } else if (target.statuses.some((s) => s.type === 'OMEGA_DEFENSE')) {
      finalDmg = Math.max(1, Math.round(finalDmg * 0.55));
    }

    const shieldPool =
      damageType === 'TRUE'
        ? 0
        : target.statuses.filter((s) => s.type === 'SHIELD').reduce((sum, s) => sum + s.magnitude, 0);
    const hpDmg = Math.max(0, finalDmg - shieldPool);

    return {
      totalDmg: finalDmg,
      hpDmg,
      isLethal: hpDmg >= target.currentHp,
      damageType,
    };
  }

  private getAiTargetThreatWeight(enemy: CombatHero): number {
    const roleWeight =
      enemy.role === 'MARKSMAN' || enemy.role === 'MAGE'
        ? 26
        : enemy.role === 'ASSASSIN'
          ? 24
          : enemy.role === 'SUPPORT'
            ? 20
            : enemy.role === 'FIGHTER'
              ? 14
              : 6;
    const lowHpBonus = (1 - enemy.currentHp / Math.max(1, enemy.maxHp)) * 28;
    return roleWeight + lowHpBonus;
  }

  private scoreAiAttackPlan(
    hero: CombatHero,
    fromTile: GridCoord,
    slot: 'BASIC' | 'SKILL_1',
    primary: CombatHero,
    aimCell: GridCoord
  ): { score: number; hasKill: boolean; hitCount: number } {
    let affected: CombatHero[] = [primary];

    if (slot === 'SKILL_1') {
      if (hero.templateId === 'char_akachi' || hero.templateId === 'char_sakura') {
        affected = this.getEnemiesInTileRadius(fromTile.row, fromTile.col, 1, hero.teamId);
      } else if (hero.templateId === 'char_alan' || hero.templateId === 'char_caroline') {
        // Approximate dash impact center around aimCell
        affected = this.getEnemiesInTileRadius(aimCell.row, aimCell.col, 1, hero.teamId);
        if (!affected.some((e) => e.id === primary.id)) affected = [primary, ...affected];
      } else if (hero.templateId === 'char_omega' && hero.omegaMode !== 'DEFENSE') {
        affected = this.getEnemiesInTileRadius(primary.gridRow, primary.gridCol, 1, hero.teamId);
        if (!affected.some((e) => e.id === primary.id)) affected = [primary, ...affected];
      } else if (
        hero.templateId === 'char_musa' ||
        hero.templateId === 'char_babara'
      ) {
        affected = this.getEnemiesInTileRadius(aimCell.row, aimCell.col, 1, hero.teamId);
        if (!affected.some((e) => e.id === primary.id)) affected = [primary, ...affected];
      } else if (hero.templateId === 'char_captain') {
        const fakeHero: CombatHero = { ...hero, gridRow: fromTile.row, gridCol: fromTile.col };
        affected = this.getEnemiesAlongRowOrLine(fakeHero, aimCell, 4);
        if (affected.length === 0) affected = [primary];
      }
    }

    let score = 0;
    let hasKill = false;
    const isStunSkill =
      slot === 'SKILL_1' &&
      (hero.templateId === 'char_akachi' ||
        hero.templateId === 'char_sakura' ||
        hero.templateId === 'char_ayumi' ||
        hero.templateId === 'char_raiven' ||
        hero.templateId === 'char_olivia' ||
        (hero.templateId === 'char_omega' && hero.omegaMode !== 'DEFENSE') ||
        (hero.templateId === 'char_alan' && (hero.dragonSeals ?? 0) >= 2));

    for (const enemy of affected) {
      const est = this.estimateAiDamage(hero, enemy, slot);
      if (est.isLethal) {
        hasKill = true;
        score += 240 + this.getAiTargetThreatWeight(enemy);
        if (hero.templateId === 'char_koichi' || hero.templateId === 'char_butterfly') {
          score += 48;
        }
      } else {
        score += est.hpDmg * 30 + (est.totalDmg - est.hpDmg) * 14 + this.getAiTargetThreatWeight(enemy) * 0.45;
      }

      if (
        est.damageType === 'TRUE' &&
        enemy.statuses.some((s) => s.type === 'SHIELD' && s.magnitude > 0)
      ) {
        score += 36;
      }

      if (isStunSkill && enemy.state !== 'Stunned' && !enemy.statuses.some((s) => s.type === 'CC_IMMUNE')) {
        score += hero.templateId === 'char_olivia' ? 26 : 44;
      }
      if (hero.templateId === 'char_musa' && slot === 'SKILL_1') {
        score += 24; // Starfall multi-wave zone value
      }
    }

    if (affected.length >= 2) {
      score += (affected.length - 1) * 28;
    }

    return { score, hasKill, hitCount: affected.length };
  }

  private scoreAiTilePosition(
    hero: CombatHero,
    tile: GridCoord,
    focusEnemy: CombatHero,
    enemies: CombatHero[],
    allies: CombatHero[]
  ): number {
    let score = 0;
    const isRanged =
      hero.role === 'MARKSMAN' ||
      hero.role === 'MAGE' ||
      (hero.role === 'SUPPORT' && hero.templateId !== 'char_nahida') ||
      (hero.templateId === 'char_omega' && hero.omegaMode === 'DEFENSE');

    // Terrain hazards & beneficial Light Path zones
    if (this.lightPathTiles.some((lp) => lp.teamId !== hero.teamId && lp.row === tile.row && lp.col === tile.col)) {
      score -= 18;
    }
    if (
      this.starfallZones.some(
        (z) =>
          z.teamId !== hero.teamId &&
          z.remainingWaves > 0 &&
          Math.max(Math.abs(z.centerRow - tile.row), Math.abs(z.centerCol - tile.col)) <= z.radiusTiles
      )
    ) {
      score -= 38;
    }
    const allyLight = this.lightPathTiles.find(
      (lp) => lp.teamId === hero.teamId && lp.row === tile.row && lp.col === tile.col
    );
    if (allyLight && !allyLight.healedHeroIds.includes(hero.id) && hero.currentHp < hero.maxHp) {
      score += 18;
    }

    // Incoming enemy threat count on candidate tile
    let threateningEnemies = 0;
    let nearestEnemyDist = Infinity;
    for (const e of enemies) {
      if (e.state === 'Stunned') continue;
      const d = gridDistance(tile, { row: e.gridRow, col: e.gridCol });
      nearestEnemyDist = Math.min(nearestEnemyDist, d);
      const eReach =
        this.getEffectiveMoveTiles(e) +
        Math.max(this.getHeroSkillRangeTiles(e, 'BASIC'), (e.skill1CooldownTurns ?? 0) === 0 ? this.getHeroSkillRangeTiles(e, 'SKILL_1') : 1);
      if (d <= eReach) threateningEnemies += 1;
    }

    const dFocus = gridDistance(tile, { row: focusEnemy.gridRow, col: focusEnemy.gridCol });
    const hpRatio = hero.currentHp / Math.max(1, hero.maxHp);

    if (isRanged) {
      score += Math.min(4, nearestEnemyDist) * 10;
      score -= threateningEnemies * (hpRatio < 0.5 ? 28 : 16);
      if (nearestEnemyDist <= 1) score -= 24;
      score -= Math.max(0, dFocus - 3) * 10;
    } else if (hero.role === 'TANKER' || hero.role === 'FIGHTER') {
      // Peel between enemies & allied squishy carries
      const alliedCarry = allies.find((a) => a.role === 'MARKSMAN' || a.role === 'MAGE' || a.role === 'SUPPORT');
      if (alliedCarry) {
        const dCarryToEnemy = gridDistance(
          { row: alliedCarry.gridRow, col: alliedCarry.gridCol },
          { row: focusEnemy.gridRow, col: focusEnemy.gridCol }
        );
        const dTileToCarry = gridDistance(tile, { row: alliedCarry.gridRow, col: alliedCarry.gridCol });
        if (dFocus < dCarryToEnemy && dTileToCarry <= 2) {
          score += 18;
        }
      }
      score -= dFocus * 9;
      if (hpRatio < 0.35) score -= threateningEnemies * 14;
    } else {
      // Assassin / melee burst
      score -= dFocus * 12;
      if (hpRatio < 0.45) score -= threateningEnemies * 16;
    }

    // Center lanes slightly favored for flexible pathing
    if (tile.row === 1 || tile.row === 2) score += 2;
    return score;
  }

  private pickAiPriorityTarget(hero: CombatHero, enemies: CombatHero[], allies: CombatHero[]): CombatHero {
    const basicRange = this.getHeroSkillRangeTiles(hero, 'BASIC');
    const s1Range = (hero.skill1CooldownTurns ?? 0) <= 0 ? this.getHeroSkillRangeTiles(hero, 'SKILL_1') : basicRange;
    const bestRange = Math.max(basicRange, s1Range);
    const maxReach = bestRange + (hero.hasMovedThisTurn ? 0 : this.getEffectiveMoveTiles(hero));

    return enemies
      .slice()
      .sort((a, b) => {
        const estA = this.estimateAiDamage(hero, a, (hero.skill1CooldownTurns ?? 0) <= 0 ? 'SKILL_1' : 'BASIC');
        const estB = this.estimateAiDamage(hero, b, (hero.skill1CooldownTurns ?? 0) <= 0 ? 'SKILL_1' : 'BASIC');
        const dA = gridDistance({ row: hero.gridRow, col: hero.gridCol }, { row: a.gridRow, col: a.gridCol });
        const dB = gridDistance({ row: hero.gridRow, col: hero.gridCol }, { row: b.gridRow, col: b.gridCol });

        const scoreEnemy = (e: CombatHero, d: number, est: ReturnType<EclipseTacticalEngine['estimateAiDamage']>): number => {
          let s = this.getAiTargetThreatWeight(e) - d * 12;
          if (d <= maxReach && est.isLethal) s += 200;
          if (hero.role === 'ASSASSIN' && (e.role === 'MARKSMAN' || e.role === 'MAGE' || e.role === 'SUPPORT')) {
            s += 45;
          }
          if (hero.role === 'TANKER') {
            const allyCarry = allies.find((al) => al.role === 'MARKSMAN' || al.role === 'MAGE');
            if (allyCarry) {
              const dCarry = gridDistance({ row: e.gridRow, col: e.gridCol }, { row: allyCarry.gridRow, col: allyCarry.gridCol });
              s += Math.max(0, 5 - dCarry) * 10;
            }
          }
          return s;
        };

        return scoreEnemy(b, dB, estB) - scoreEnemy(a, dA, estA);
      })[0];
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
}
