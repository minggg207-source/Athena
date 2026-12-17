import type {
  BattleMapTheme,
  CombatHero,
  DynamicObstacle,
  GridCoord,
  MapTimeOfDay,
  MapTimePreference,
  TeamId,
  Vec2,
  Vec3,
} from './types';

export const BOARD_ROWS = 4; // A, B, C, D
export const BOARD_COLS = 10; // 1..10
export const TILE_SIZE = 3.2;

export const ROW_LABELS = ['A', 'B', 'C', 'D'] as const;

export interface StaticCollider {
  id: string;
  x: number;
  z: number;
  row: number;
  col: number;
  radius: number;
  blocksMovement: boolean;
  blocksLinearProjectiles: boolean;
}

export interface MapDefinition {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  theme: BattleMapTheme;
  accentCss: string;
  rows: number;
  cols: number;
  tileSize: number;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  teamASpawns: [GridCoord, GridCoord, GridCoord];
  teamBSpawns: [GridCoord, GridCoord, GridCoord];
  duelSpawns: { a: GridCoord; b: GridCoord; trainingB: GridCoord };
  obstacles: GridCoord[];
  colliders: StaticCollider[];
}

export function isValidGridCoord(row: number, col: number): boolean {
  return row >= 0 && row < BOARD_ROWS && col >= 0 && col < BOARD_COLS;
}

export function gridToWorld(row: number, col: number): Vec3 {
  const x = (col - (BOARD_COLS - 1) / 2) * TILE_SIZE;
  const z = (row - (BOARD_ROWS - 1) / 2) * TILE_SIZE;
  return { x, y: 0, z };
}

export function worldToGrid(x: number, z: number): GridCoord | null {
  const halfW = (BOARD_COLS * TILE_SIZE) / 2;
  const halfD = (BOARD_ROWS * TILE_SIZE) / 2;
  if (x < -halfW || x > halfW || z < -halfD || z > halfD) return null;
  const col = Math.min(BOARD_COLS - 1, Math.max(0, Math.floor((x + halfW) / TILE_SIZE)));
  const row = Math.min(BOARD_ROWS - 1, Math.max(0, Math.floor((z + halfD) / TILE_SIZE)));
  return { row, col };
}

export function formatGridLabel(row: number, col: number): string {
  const r = ROW_LABELS[row] ?? '?';
  return `${r}${col + 1}`;
}

export function gridDistance(a: GridCoord, b: GridCoord): number {
  return Math.abs(a.row - b.row) + Math.abs(a.col - b.col);
}

export function isTeamDeployTile(teamId: TeamId, _row: number, col: number): boolean {
  if (teamId === 'TEAM_A') return col >= 0 && col <= 2; // Columns 1..3
  return col >= 7 && col <= 9; // Columns 8..10
}

export function getTerrainHeight(_x: number, _z: number): number {
  return 0;
}

export function resolveMapTimeOfDay(pref: MapTimePreference, now: Date = new Date()): MapTimeOfDay {
  if (pref === 'DAY' || pref === 'NIGHT') return pref;
  const hour = now.getHours();
  return hour >= 6 && hour < 18 ? 'DAY' : 'NIGHT';
}

function buildMapDefinition(cfg: {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  theme: BattleMapTheme;
  accentCss: string;
  obstacles: GridCoord[];
}): MapDefinition {
  return {
    id: cfg.id,
    name: cfg.name,
    subtitle: cfg.subtitle,
    description: cfg.description,
    theme: cfg.theme,
    accentCss: cfg.accentCss,
    rows: BOARD_ROWS,
    cols: BOARD_COLS,
    tileSize: TILE_SIZE,
    bounds: {
      minX: -(BOARD_COLS * TILE_SIZE) / 2,
      maxX: (BOARD_COLS * TILE_SIZE) / 2,
      minZ: -(BOARD_ROWS * TILE_SIZE) / 2,
      maxZ: (BOARD_ROWS * TILE_SIZE) / 2,
    },
    teamASpawns: [
      { row: 0, col: 1 }, // A2
      { row: 1, col: 1 }, // B2
      { row: 3, col: 0 }, // D1
    ],
    teamBSpawns: [
      { row: 0, col: 8 }, // A9
      { row: 2, col: 8 }, // C9
      { row: 3, col: 9 }, // D10
    ],
    duelSpawns: {
      a: { row: 1, col: 1 }, // B2
      b: { row: 1, col: 8 }, // B9
      trainingB: { row: 1, col: 5 }, // B6
    },
    obstacles: cfg.obstacles,
    colliders: cfg.obstacles.map((c, idx) => {
      const w = gridToWorld(c.row, c.col);
      return {
        id: `${cfg.id}_block_${idx + 1}`,
        x: w.x,
        z: w.z,
        row: c.row,
        col: c.col,
        radius: TILE_SIZE * 0.42,
        blocksMovement: true,
        blocksLinearProjectiles: true,
      };
    }),
  };
}

export const BATTLE_MAPS: MapDefinition[] = [
  buildMapDefinition({
    id: 'citadel_plaza',
    name: 'Quảng Trường Thành Cổ',
    subtitle: '2 Trụ B4 · C7',
    description: 'Quảng trường đá cẩm thạch hoàng gia với đài phun nước trung tâm và 2 cột đá chéo góc.',
    theme: 'CITADEL',
    accentCss: '#38BDF8',
    obstacles: [
      { row: 1, col: 3 }, // B4
      { row: 2, col: 6 }, // C7
    ],
  }),
  buildMapDefinition({
    id: 'celestial_sanctuary',
    name: 'Thánh Điện Ánh Sáng',
    subtitle: '2 Trụ A5 · D6',
    description: 'Đền đài cổ đại rực rỡ giao tranh thoáng ở hai hàng giữa B–C, chốt chặn ở hai cánh.',
    theme: 'SANCTUARY',
    accentCss: '#FBBF24',
    obstacles: [
      { row: 0, col: 4 }, // A5
      { row: 3, col: 5 }, // D6
    ],
  }),
  buildMapDefinition({
    id: 'eclipse_bastion',
    name: 'Pháo Đài Nhật Thực',
    subtitle: '4 Trụ A4 · D4 · A7 · D7',
    description: 'Thành lũy hắc thạch với 4 trụ phòng ngự tạo hành lang đột kích trung lộ kịch tính.',
    theme: 'ECLIPSE',
    accentCss: '#F97316',
    obstacles: [
      { row: 0, col: 3 }, // A4
      { row: 3, col: 3 }, // D4
      { row: 0, col: 6 }, // A7
      { row: 3, col: 6 }, // D7
    ],
  }),
  buildMapDefinition({
    id: 'sakura_courtyard',
    name: 'Vườn Anh Đào Kỳ Ảo',
    subtitle: '2 Trụ B5 · C6',
    description: 'Sân đình ngọc bích giữa rừng anh đào với hai thạch trụ tâm bàn cờ buộc xoay cánh.',
    theme: 'SAKURA',
    accentCss: '#F472B6',
    obstacles: [
      { row: 1, col: 4 }, // B5
      { row: 2, col: 5 }, // C6
    ],
  }),
];

export const MAP_01_OUTSKIRTS: MapDefinition = BATTLE_MAPS[0];

export function getBattleMapById(mapId?: string | null): MapDefinition {
  return BATTLE_MAPS.find((m) => m.id === mapId) ?? BATTLE_MAPS[0];
}

export class ArenaCollisionSystem {
  public readonly map: MapDefinition;
  public readonly agentRadius: number;

  constructor(map: MapDefinition = MAP_01_OUTSKIRTS, agentRadius = 0.6) {
    this.map = map;
    this.agentRadius = agentRadius;
  }

  public isTileBlocked(
    row: number,
    col: number,
    teamId: TeamId,
    dynamicObstacles: readonly DynamicObstacle[],
    heroes: readonly Pick<CombatHero, 'id' | 'gridRow' | 'gridCol' | 'state'>[],
    selfId?: string,
    allowPassThroughHero = false
  ): boolean {
    if (!isValidGridCoord(row, col)) return true;
    for (const obs of this.map.obstacles) {
      if (obs.row === row && obs.col === col) return true;
    }
    for (const dyn of dynamicObstacles) {
      if (dyn.blocksTeam === teamId && dyn.gridRow === row && dyn.gridCol === col) {
        return true;
      }
    }
    if (!allowPassThroughHero) {
      for (const h of heroes) {
        if (h.id !== selfId && h.state !== 'Defeated' && h.gridRow === row && h.gridCol === col) {
          return true;
        }
      }
    }
    return false;
  }

  public resolveHeroPosition(
    hero: Pick<CombatHero, 'teamId'>,
    nextX: number,
    nextZ: number,
    dynamicObstacles: readonly DynamicObstacle[],
    otherHeroes: readonly Pick<CombatHero, 'id' | 'x' | 'z' | 'state'>[] = [],
    selfId?: string
  ): Vec2 {
    const r = this.agentRadius;
    let x = Math.max(this.map.bounds.minX + r, Math.min(this.map.bounds.maxX - r, nextX));
    let z = Math.max(this.map.bounds.minZ + r, Math.min(this.map.bounds.maxZ - r, nextZ));

    for (let pass = 0; pass < 2; pass++) {
      for (const col of this.map.colliders) {
        if (!col.blocksMovement) continue;
        const pushed = this.pushOutCircle(x, z, r, col.x, col.z, col.radius);
        x = pushed.x;
        z = pushed.z;
      }
      for (const obs of dynamicObstacles) {
        if (hero.teamId !== obs.blocksTeam) continue;
        const pushed = this.pushOutCircle(x, z, r, obs.x, obs.z, obs.radius);
        x = pushed.x;
        z = pushed.z;
      }
      for (const other of otherHeroes) {
        if (other.id === selfId || other.state === 'Defeated') continue;
        const pushed = this.pushOutCircle(x, z, r, other.x, other.z, r * 1.15);
        x = pushed.x;
        z = pushed.z;
      }
    }
    return { x, z };
  }

  public resolvePosition3D(
    hero: Pick<CombatHero, 'teamId'>,
    nextX: number,
    nextZ: number,
    dynamicObstacles: readonly DynamicObstacle[],
    otherHeroes: readonly Pick<CombatHero, 'id' | 'x' | 'z' | 'state'>[] = [],
    selfId?: string
  ): Vec3 {
    const p = this.resolveHeroPosition(hero, nextX, nextZ, dynamicObstacles, otherHeroes, selfId);
    return { x: p.x, y: 0, z: p.z };
  }

  public hitsBlockingCollider(x: number, z: number, radius: number): boolean {
    if (
      x < this.map.bounds.minX ||
      x > this.map.bounds.maxX ||
      z < this.map.bounds.minZ ||
      z > this.map.bounds.maxZ
    ) {
      return true;
    }
    for (const col of this.map.colliders) {
      if (!col.blocksLinearProjectiles) continue;
      const dx = x - col.x;
      const dz = z - col.z;
      const sum = radius + col.radius;
      if (dx * dx + dz * dz <= sum * sum) {
        return true;
      }
    }
    return false;
  }

  private pushOutCircle(px: number, pz: number, pr: number, cx: number, cz: number, cr: number): Vec2 {
    const dx = px - cx;
    const dz = pz - cz;
    const minDist = pr + cr;
    const distSq = dx * dx + dz * dz;
    if (distSq >= minDist * minDist) return { x: px, z: pz };
    if (distSq < 1e-8) return { x: cx + minDist, z: cz };
    const dist = Math.sqrt(distSq);
    return { x: cx + (dx / dist) * minDist, z: cz + (dz / dist) * minDist };
  }
}
