export type GameScreenState = 'splash' | 'title' | 'playing' | 'paused' | 'gameover';

export type TacticalMatchMode = 'PLAYER_VS_AI' | 'AI_VS_AI';
export type MatchFormat = '3V3' | 'RANKED_3V3' | '1V1' | 'TRAINING';

export function isThreeVsThreeFormat(format: MatchFormat): boolean {
  return format === '3V3' || format === 'RANKED_3V3';
}
export type LobbyBackgroundId =
  | 'fantasy_city_day'
  | 'fantasy_city_night'
  | 'royal_castle'
  | 'magic_garden'
  | 'ancient_arena'
  | 'winter_city'
  | 'live_3d_citadel';
export type HeroDisplayMode = '2D' | '3D';
export type MapTimeOfDay = 'DAY' | 'NIGHT';
export type MapTimePreference = 'DAY' | 'NIGHT' | 'REALTIME';
export type BattleMapTheme = 'CITADEL' | 'SANCTUARY' | 'ECLIPSE' | 'SAKURA';
export type CombatMode = 'AUTO_BATTLE_1V1_AI' | 'HERO_CONTROL_3V3';
export type TeamId = 'TEAM_A' | 'TEAM_B';
export type HeroRole = 'TANKER' | 'FIGHTER' | 'ASSASSIN' | 'MAGE' | 'MARKSMAN' | 'SUPPORT';
export type DamageType = 'PHYSICAL' | 'MAGIC' | 'TRUE' | 'NONE';

export type CharacterState =
  | 'Idle'
  | 'Moving'
  | 'Attacking'
  | 'Casting'
  | 'Taking Damage'
  | 'Stunned'
  | 'Knocked Back'
  | 'Defeated';

export type TacticalActionMode = 'MOVE' | 'BASIC' | 'SKILL_1' | 'PASSIVE';
export type TacticalPhase = 'DEPLOY' | 'COMBAT';

export interface GridCoord {
  row: number; // 0..3 (A..D)
  col: number; // 0..9 (1..10)
}

export interface Vec2 {
  x: number;
  z: number;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export type WeaponVisualType =
  | 'FIST'
  | 'DUAL_BLADE'
  | 'WINGS'
  | 'BROOM'
  | 'BOOK'
  | 'SWORD'
  | 'CANNON'
  | 'SHOTGUN'
  | 'SNIPER'
  | 'PARASOL'
  | 'MUSIC_BADGE'
  | 'MEDICAL_KIT'
  | 'GREATSWORD'
  | 'MECH_TRANSFORM'
  | 'DUAL_PISTOLS'
  | 'TECH_MECH_BIKES'
  | 'SINGLE_PISTOL'
  | 'WIND_CHIME'
  | 'FOX_ORB'
  | 'DARK_GRIMOIRE'
  | 'WARHAMMER'
  | 'FOREST_STAFF'
  | 'TIME_HOURGLASS'
  | 'LOTUS_LANTERN'
  | 'LEAF_BOOMERANG'
  | 'MOON_STAFF'
  | 'DIVINE_BOW'
  | 'TWIN_CELESTIAL_SWORDS'
  | 'BUDDHA_CYMBALS'
  | 'CALLIGRAPHY_SCROLL'
  | 'IMMORTAL_SWORD'
  | 'GLAZED_LOTUS';

export interface SkillDefinition {
  id: string;
  name: string;
  slot: 'BASIC_ATTACK' | 'PASSIVE' | 'SKILL_1';
  isActivePassive?: boolean;
  damageType: DamageType;
  baseDamageUnits: number;
  baseHealUnits?: number;
  baseShieldUnits?: number;
  rangeMeters: number;
  aoeRadiusMeters?: number;
  castTimeSec: number;
  cooldownSec: number;
  cooldownTurns?: number;
  internalCooldownSec?: number;
  crowdControl?: 'STUN' | 'SLOW' | 'KNOCKBACK' | 'CHARM_REDUCE_DMG' | 'OBSTACLE';
  description: string;
}

export interface CharacterDefinition {
  id: string;
  name: string;
  role: HeroRole;
  roleLabelVi: string;
  weapon: WeaponVisualType;
  weaponLabelVi?: string;
  bioVi?: string;
  hiddenPassive?: {
    name: string;
    description: string;
  };
  portraitUrl?: string;
  portraitBgLight?: boolean;
  portraitThumbPos?: string;
  palette: {
    primaryHex: number;
    outfitHex: number;
    hairHex: number;
    skinCss: string;
    eyeCss: string;
    lash: boolean;
    cat: boolean;
  };
  baseStats: {
    hpUnits: number;
    def: number;
    mdef: number;
    moveSpeed: number;
    attackSpeed: number;
    attackRange: number;
  };
  skillIds: {
    basicAttack: string;
    passive: string;
    skill1: string;
  };
}

export type GameModeContext = 'ARENA' | 'STORY';

export type ArenaBadgeTriggerType = 'PASSIVE' | 'ACTIVE';

export type ArenaBadgeId =
  | 'badge_truong_sinh'
  | 'badge_khuc_ca_ngay_cu'
  | 'badge_mau_lanh'
  | 'badge_doa_hoa_thieu_nu'
  | 'badge_sao_doi_ngoi'
  | 'badge_hoa_hong_mau'
  | 'badge_ngoc_bang'
  | 'badge_thu_tinh'
  | 'badge_buoc_chan_than_toc'
  | 'badge_cam_giac_an_toan'
  | 'badge_nhat_ky_ma_phap'
  | 'badge_khien_thep'
  | 'badge_ao_choang_khang_ma';

export type StatusEffectType =
  | 'STUN'
  | 'SLOW'
  | 'SHIELD'
  | 'CC_IMMUNE'
  | 'EVASION_BUFF'
  | 'CHARM_WEAKEN'
  | 'INVULNERABLE'
  | 'IMMOBILIZED'
  | 'LIFESTEAL_2X'
  | 'LIFESTEAL_BUFF'
  | 'MOVE_SPEED_BUFF'
  | 'PARALYZE'
  | 'MARCHING'
  | 'OMEGA_DEFENSE'
  | 'SHADOW_CAGE'
  | 'TIME_REVERSAL_MARK'
  | 'HEAL_BLOCK';

export interface StatusEffect {
  type: StatusEffectType;
  remainingSec: number;
  remainingTurns?: number;
  magnitude: number;
  sourceId: string;
}

export interface DynamicObstacle {
  id: string;
  x: number;
  y?: number;
  z: number;
  gridRow?: number;
  gridCol?: number;
  radius: number;
  remainingSec: number;
  remainingTurns?: number;
  permanent?: boolean;
  blocksTeam: TeamId;
  ownerId: string;
}

export interface BoardTrap {
  id: string;
  ownerId: string;
  teamId: TeamId;
  row: number;
  col: number;
  x: number;
  z: number;
  damage: number;
}

export interface LightPathTile {
  id: string;
  ownerId: string;
  teamId: TeamId;
  row: number;
  col: number;
  x: number;
  z: number;
  healedHeroIds: string[];
}

export interface StarfallZone {
  id: string;
  ownerId: string;
  teamId: TeamId;
  centerRow: number;
  centerCol: number;
  radiusTiles: number;
  remainingWaves: number;
  totalWaves: number;
  damagePerWave: number;
  healPerWave?: number;
  waveIndex?: number;
  kind?: 'STARFALL' | 'OWL_STORM';
  x: number;
  z: number;
}

export interface Projectile {
  id: string;
  ownerId: string;
  teamId: TeamId;
  x: number;
  z: number;
  dirX: number;
  dirZ: number;
  speed: number;
  remainingRange: number;
  radius: number;
  damage: number;
  damageType: DamageType;
  colorHex: number;
  stunSec: number;
  slowSec: number;
  slowRatio: number;
  piercing: boolean;
  hitIds: Set<string>;
}

export interface CombatHero {
  id: string;
  templateId: string;
  name: string;
  teamId: TeamId;
  role: HeroRole;
  isPlayerControlled: boolean;

  x: number;
  y?: number;
  z: number;
  gridRow: number;
  gridCol: number;
  moveTiles: number;
  facingX: number;
  facingZ: number;

  initialBaseHp: number;
  maxHp: number;
  currentHp: number;
  def: number;
  mdef: number;
  moveSpeed: number;
  moveRange?: number;
  attackSpeed: number;
  attackRange: number;

  state: CharacterState;
  stateTimerSec: number;
  recoilTimerSec: number;
  knockbackVelX: number;
  knockbackVelZ: number;
  basicAttackTimer: number;
  skill1Cooldown: number;
  passiveIcdTimer: number;

  // Tactical turn-based state
  hasMovedThisTurn?: boolean;
  hasActedThisTurn?: boolean;
  hasUsedPassiveThisTurn?: boolean;
  skill1CooldownTurns?: number;
  passiveIcdTurns?: number;
  actionGauge?: number;

  basicHitCount: number;
  dragonSeals: number;
  dragonProcs?: number;
  sakuraStacks: number;
  s1CastCount?: number;
  babaraCastCount?: number;
  butterflyPursuitStacks?: number;
  damagedEnemyIds?: string[];
  lastDamageTaken?: number;
  sniperAmmo: number;
  umbrellaPos: Vec2 | null;
  butterflyFirstStrikeDone: boolean;
  prayerTurnCount?: number;
  omegaMode?: 'DESTRUCTION' | 'DEFENSE';
  upmaxTurretPos?: GridCoord | null;
  micoForm?: 'HUMAN' | 'FOX';
  micoSkillCount?: number;
  ravenEyeMarks?: number;
  cuongChienStacks?: number;
  cuongChienTurns?: number;
  doliaForm?: 'HUMAN' | 'MERMAID';
  lunalaTurnCount?: number;
  teannasStacks?: number;
  tienquanGuardianSwords?: number;
  tienquanAscensionTurns?: number;
  tienquanBichNguyetActive?: boolean;
  tienquanHaiNhatActive?: boolean;
  tienquanSwordsTurns?: number;
  tienquanSwordsTargetId?: string | null;
  buddhaSealStacks?: number;
  buddhaSealSourceId?: string | null;
  daitienScriptStacks?: number;
  daitienDoubleCastCharges?: number;
  vuonglamSwordQi?: number;
  taythiBlessedAllyIds?: string[];
  taythiBlessSwapCharges?: number;

  // Arena-only Badge (max 1 per hero, disabled in STORY)
  badgeId: ArenaBadgeId | null;
  badgeUsed: boolean;
  badgeConsumed: boolean;
  badgePermanentlyDisabled: boolean;
  spellStacks: number;

  statuses: StatusEffect[];
  lockedTargetId: string | null;
  damageDealt: number;
  healingDone: number;
  kills: number;
}

export interface PlayerInputIntent {
  moveX: number;
  moveZ: number;
  basicAttackPressed: boolean;
  castSkill1: boolean;
  aimPos: Vec2 | null;
  cancelSkill: boolean;
  cycleLockTarget: boolean;
}

export type CombatEvent =
  | { type: 'MATCH_STARTED'; mode: CombatMode }
  | {
      type: 'SKILL_CAST';
      heroId: string;
      templateId: string;
      skillSlot: 'BASIC' | 'SKILL_1';
      x: number;
      z: number;
      aimX: number;
      aimZ: number;
      colorHex: number;
      isBeam?: boolean;
      radius?: number;
      range?: number;
    }
  | {
      type: 'DAMAGE_APPLIED';
      sourceId: string;
      targetId: string;
      amount: number;
      damageType: DamageType;
      blockedByShield: number;
      evaded?: boolean;
      isCrit?: boolean;
      invulnerableBlocked?: boolean;
      elevationMod?: 'HIGH_GROUND' | 'LOW_GROUND' | 'EVEN';
    }
  | { type: 'HEAL_APPLIED'; sourceId: string; targetId: string; amount: number }
  | { type: 'HERO_DEFEATED'; heroId: string; killerId: string | null }
  | { type: 'MATCH_ENDED'; winnerTeam: TeamId; durationSec: number }
  | { type: 'TURN_STARTED'; heroId: string; roundNumber: number }
  | { type: 'HERO_SKIPPED_STUN'; heroId: string }
  | {
      type: 'HERO_MOVE_ANIM';
      heroId: string;
      from: Vec3;
      to: Vec3;
      path?: Vec3[];
      durationSec: number;
    }
  | {
      type: 'CINEMATIC_SKILL';
      heroId: string;
      templateId: string;
      skillSlot: 'BASIC' | 'SKILL_1' | 'PASSIVE';
      skillName: string;
      casterPos: Vec3;
      targetPos: Vec3;
      secondaryPos?: Vec3;
      vfxVariant?: string;
      colorHex: number;
      isBeam?: boolean;
      radius?: number;
      range?: number;
      durationSec: number;
    }
  | {
      type: 'PASSIVE_TRIGGERED';
      heroId: string;
      templateId: string;
      passiveKey: string;
      casterPos: Vec3;
      targetPos?: Vec3;
      colorHex: number;
    };
