import * as THREE from 'three';

export type ChibiAnimStateName =
  | 'Idle'
  | 'Walk'
  | 'BasicAttack'
  | 'SkillCast'
  | 'SkillAnim'
  | 'HitReaction'
  | 'Victory'
  | 'Defeat';

export const ALL_CHIBI_ANIMATION_STATES: ChibiAnimStateName[] = [
  'Idle',
  'Walk',
  'BasicAttack',
  'SkillCast',
  'SkillAnim',
  'HitReaction',
  'Victory',
  'Defeat',
];

export const CHIBI_ANIM_LABELS_VI: Record<ChibiAnimStateName, string> = {
  Idle: 'Idle',
  Walk: 'Walk / Run',
  BasicAttack: 'Basic Attack',
  SkillCast: 'Skill Cast',
  SkillAnim: 'Skill Anim',
  HitReaction: 'Hit Reaction',
  Victory: 'Victory',
  Defeat: 'Defeat',
};

export interface ChibiArticulatedJoints {
  pelvis: THREE.Group;
  torso: THREE.Group;
  headPivot: THREE.Group;
  armL: THREE.Group;
  forearmL: THREE.Group;
  armR: THREE.Group;
  forearmR: THREE.Group;
  legL: THREE.Group;
  shinL: THREE.Group;
  legR: THREE.Group;
  shinR: THREE.Group;
  hairTail?: THREE.Group;
  cloakL?: THREE.Group;
  cloakR?: THREE.Group;
  wingL?: THREE.Group;
  wingR?: THREE.Group;
  pelvisRestPos: THREE.Vector3;
  basePose: Partial<Record<string, [number, number, number]>>;
}

function eulerQuatArray(keyframes: Array<[number, number, number]>): number[] {
  const q = new THREE.Quaternion();
  const e = new THREE.Euler(0, 0, 0, 'XYZ');
  const out: number[] = [];
  for (const [rx, ry, rz] of keyframes) {
    e.set(rx, ry, rz);
    q.setFromEuler(e);
    out.push(q.x, q.y, q.z, q.w);
  }
  return out;
}

function qTrack(nodeName: string, times: number[], eulerFrames: Array<[number, number, number]>): THREE.QuaternionKeyframeTrack {
  return new THREE.QuaternionKeyframeTrack(`${nodeName}.quaternion`, times, eulerQuatArray(eulerFrames));
}

function pTrack(nodeName: string, times: number[], vecFrames: Array<[number, number, number]>): THREE.VectorKeyframeTrack {
  const flat: number[] = [];
  for (const v of vecFrames) flat.push(v[0], v[1], v[2]);
  return new THREE.VectorKeyframeTrack(`${nodeName}.position`, times, flat);
}

/**
 * Builds all 8 standard AnimationClips (`Idle`, `Walk`, `BasicAttack`, `SkillCast`,
 * `SkillAnim`, `HitReaction`, `Victory`, `Defeat`) compatible with both AnimationMixer
 * and GLTFExporter.
 */
export function buildChibiAnimationClips(
  templateId: string,
  joints: ChibiArticulatedJoints
): Record<ChibiAnimStateName, THREE.AnimationClip> {
  const p0 = joints.pelvisRestPos;
  const px = p0.x;
  const py = p0.y;
  const pz = p0.z;

  const isFloater =
    templateId === 'char_angela' ||
    templateId === 'char_ayumi' ||
    templateId === 'char_babara' ||
    templateId === 'char_minhy' ||
    templateId === 'char_mico' ||
    templateId === 'char_fishal' ||
    templateId === 'char_anna' ||
    templateId === 'char_dolia' ||
    templateId === 'char_lunala' ||
    templateId === 'char_teannas' ||
    templateId === 'char_tienquan' ||
    templateId === 'char_windy';

  const baseFloat = isFloater ? 0.14 : 0;

  // Per-hero signature idle arm/leg stance
  const getIdleStance = (): {
    armL: [number, number, number];
    forearmL: [number, number, number];
    armR: [number, number, number];
    forearmR: [number, number, number];
    legL: [number, number, number];
    shinL: [number, number, number];
    legR: [number, number, number];
    shinR: [number, number, number];
    torso: [number, number, number];
  } => {
    switch (templateId) {
      case 'char_alan':
        return {
          torso: [0.06, -0.14, 0],
          armL: [-0.26, 0.14, -0.52],
          forearmL: [-0.56, 0, -0.12],
          armR: [-0.62, -0.18, 0.5],
          forearmR: [-0.64, 0.08, 0.14],
          legL: [0.16, 0.14, 0.06],
          shinL: [0.16, 0, 0],
          legR: [-0.2, -0.12, -0.06],
          shinR: [0.22, 0, 0],
        };
      case 'char_akachi':
      case 'char_sakura':
        return {
          torso: [0.08, -0.22, 0],
          armL: [-0.92, 0.24, -0.22],
          forearmL: [-1.05, 0, 0.15],
          armR: [-1.12, -0.28, 0.18],
          forearmR: [-1.15, 0, -0.12],
          legL: [0.2, 0.16, 0.08],
          shinL: [0.2, 0, 0],
          legR: [-0.22, -0.14, -0.08],
          shinR: [0.24, 0, 0],
        };
      case 'char_ayumi':
        return {
          torso: [0.1, 0.12, 0],
          armL: [-0.55, 0.2, -0.15],
          forearmL: [-0.45, 0, 0],
          armR: [-0.55, -0.2, 0.15],
          forearmR: [-0.45, 0, 0],
          legL: [-0.48, 0.08, 0.05],
          shinL: [0.65, 0, 0],
          legR: [-0.48, -0.08, -0.05],
          shinR: [0.65, 0, 0],
        };
      case 'char_babara':
        return {
          torso: [-0.03, 0.08, 0],
          armL: [-0.72, 0.24, -0.18],
          forearmL: [-0.75, 0, 0.14],
          armR: [-0.42, -0.22, 0.34],
          forearmR: [-0.48, 0, -0.15],
          legL: [-0.14, 0, 0.04],
          shinL: [0.24, 0, 0],
          legR: [0.14, 0, -0.04],
          shinR: [0.18, 0, 0],
        };
      case 'char_butterfly':
        return {
          torso: [0.06, -0.16, 0],
          armL: [0.24, 0.16, -0.34],
          forearmL: [-0.36, 0, 0.1],
          armR: [-0.42, -0.26, 0.56],
          forearmR: [-0.48, 0, 0.14],
          legL: [0.16, 0.1, 0.05],
          shinL: [0.12, 0, 0],
          legR: [-0.18, -0.1, -0.05],
          shinR: [0.18, 0, 0],
        };
      case 'char_captain':
        return {
          torso: [0.04, 0.08, 0],
          armL: [-0.3, 0.12, -0.22],
          forearmL: [-0.42, 0, 0.1],
          armR: [-0.42, -0.12, 0.24],
          forearmR: [-0.48, 0, -0.06],
          legL: [0.1, 0.08, 0.06],
          shinL: [0.08, 0, 0],
          legR: [-0.1, -0.08, -0.06],
          shinR: [0.12, 0, 0],
        };
      case 'char_caroline':
        return {
          torso: [0.03, -0.12, 0],
          armL: [-0.22, 0.14, -0.28],
          forearmL: [-0.56, 0, 0.22],
          armR: [-0.52, -0.18, 0.34],
          forearmR: [-0.54, 0, -0.08],
          legL: [0.12, 0.08, 0.05],
          shinL: [0.1, 0, 0],
          legR: [-0.14, -0.08, -0.05],
          shinR: [0.16, 0, 0],
        };
      case 'char_koichi':
        return {
          torso: [0.04, -0.18, 0],
          armL: [-0.62, 0.45, -0.16],
          forearmL: [-0.78, 0, 0.2],
          armR: [-0.5, -0.28, 0.2],
          forearmR: [-0.58, 0, -0.14],
          legL: [0.14, 0.1, 0.05],
          shinL: [0.12, 0, 0],
          legR: [-0.16, -0.1, -0.05],
          shinR: [0.16, 0, 0],
        };
    case 'char_minhy':
        return {
          torso: [-0.02, 0.1, 0],
          armL: [-0.36, 0.18, -0.26],
          forearmL: [-0.5, 0, 0.15],
          armR: [-0.58, -0.14, 0.48],
          forearmR: [-0.68, 0, -0.06],
          legL: [-0.1, 0, 0.04],
          shinL: [0.16, 0, 0],
          legR: [0.1, 0, -0.04],
          shinR: [0.14, 0, 0],
        };
      case 'char_mico':
        // Serene hovering nine-tailed fox stance raising Vĩ Hồ Đan orb on right hand
        return {
          torso: [-0.04, 0.14, 0],
          armL: [-0.46, 0.24, -0.36],
          forearmL: [-0.42, 0, 0.12],
          armR: [-1.05, -0.18, 0.42],
          forearmR: [-0.72, 0, -0.08],
          legL: [-0.14, 0.04, 0.04],
          shinL: [0.22, 0, 0],
          legR: [0.16, -0.04, -0.04],
          shinR: [0.18, 0, 0],
        };
      case 'char_fishal':
        // Poised hovering dark raven mage holding Sách Ma Pháp Ký Tự I on right, conjuring crow soul on left
        return {
          torso: [-0.03, -0.14, 0],
          armL: [-0.78, 0.22, -0.44],
          forearmL: [-0.66, 0, 0.14],
          armR: [-0.72, -0.22, 0.34],
          forearmR: [-0.88, 0.12, -0.12],
          legL: [-0.12, 0.06, 0.04],
          shinL: [0.22, 0, 0],
          legR: [0.14, -0.06, -0.04],
          shinR: [0.16, 0, 0],
        };
      case 'char_taraa':
        // Grounded wide warrior stance gripping giant Búa Chiến Cổ Đại diagonally across body
        return {
          torso: [0.1, -0.24, 0],
          armL: [-0.64, 0.48, -0.24],
          forearmL: [-0.52, 0.28, 0.14],
          armR: [-0.58, -0.34, 0.32],
          forearmR: [-0.68, -0.16, -0.12],
          legL: [0.22, 0.14, 0.09],
          shinL: [0.2, 0, 0],
          legR: [-0.22, -0.14, -0.09],
          shinR: [0.18, 0, 0],
        };
      case 'char_payna':
        // Serene regal centaur advisor holding Quyền Trượng Rừng Thiêng upright in right hand, guiding owl with left
        return {
          torso: [-0.03, -0.1, 0],
          armL: [-0.62, 0.22, -0.34],
          forearmL: [-0.55, 0.1, 0.12],
          armR: [-0.42, -0.16, 0.26],
          forearmR: [-0.64, 0.08, -0.08],
          legL: [-0.08, 0.04, 0.02],
          shinL: [0.12, 0, 0],
          legR: [0.1, -0.04, -0.02],
          shinR: [0.14, 0, 0],
        };
      case 'char_anna':
        // Playful hovering fairy princess raising Đồng Hồ Cát Thời Gian high in right hand
        return {
          torso: [-0.06, 0.12, -0.04],
          armL: [-0.36, 0.26, -0.58],
          forearmL: [-0.45, 0, 0.12],
          armR: [-1.18, -0.16, 0.42],
          forearmR: [-0.55, 0, -0.1],
          legL: [-0.22, 0.08, 0.05],
          shinL: [0.34, 0, 0],
          legR: [0.12, -0.06, -0.04],
          shinR: [0.22, 0, 0],
        };
      case 'char_dolia':
        // Graceful mermaid squad leader holding glowing lotus lantern in left hand & water blade ready in right
        return {
          torso: [-0.04, 0.14, 0],
          armL: [-0.88, 0.24, -0.44],
          forearmL: [-0.62, 0, 0.14],
          armR: [-0.48, -0.18, 0.34],
          forearmR: [-0.52, 0, -0.08],
          legL: [-0.14, 0.06, 0.04],
          shinL: [0.26, 0, 0],
          legR: [0.1, -0.04, -0.04],
          shinR: [0.2, 0, 0],
        };
      case 'char_azuzu':
        // Mischievous leaping spirit fox assassin cocking emerald leaf boomerang in right hand
        return {
          torso: [0.06, -0.18, 0.03],
          armL: [-0.62, 0.24, -0.54],
          forearmL: [-0.56, 0, 0.12],
          armR: [-0.95, -0.22, 0.56],
          forearmR: [-0.64, 0.1, -0.16],
          legL: [-0.36, 0.14, 0.08],
          shinL: [0.52, 0, 0],
          legR: [0.24, -0.12, -0.06],
          shinR: [0.28, 0, 0],
        };
      case 'char_lunala':
        // Serene hovering moon priestess holding Quyền Trượng Ánh Trăng in left hand & Gương Bạc in right
        return {
          torso: [-0.04, 0.12, 0],
          armL: [-0.52, 0.18, -0.34],
          forearmL: [-0.62, 0, 0.12],
          armR: [-0.82, -0.26, 0.34],
          forearmR: [-0.68, 0, -0.16],
          legL: [-0.14, 0.06, 0.04],
          shinL: [0.26, 0, 0],
          legR: [0.1, -0.05, -0.04],
          shinR: [0.2, 0, 0],
        };
      case 'char_teannas':
        // Regal spirit queen archer extending Cung Thần forward with left arm and drawing bowstring with right
        return {
          torso: [-0.03, -0.22, 0],
          armL: [-1.18, 0.28, -0.12],
          forearmL: [-0.18, 0, 0],
          armR: [-1.05, -0.45, 0.24],
          forearmR: [-1.18, 0, -0.18],
          legL: [-0.16, 0.08, 0.04],
          shinL: [0.28, 0, 0],
          legR: [0.12, -0.06, -0.04],
          shinR: [0.24, 0, 0],
        };
      case 'char_tienquan':
        // Sovereign celestial master wielding twin swords Bích Nguyệt (R) & Hải Nhật (L)
        return {
          torso: [-0.03, 0.08, 0],
          armL: [-0.42, 0.24, -0.48],
          forearmL: [-0.34, 0, 0.14],
          armR: [-0.48, -0.26, 0.46],
          forearmR: [-0.36, 0, -0.12],
          legL: [-0.14, 0.06, 0.05],
          shinL: [0.22, 0, 0],
          legR: [0.12, -0.06, -0.05],
          shinR: [0.18, 0, 0],
        };
      case 'char_daitruc':
        // Grounded Shaolin monk horse stance: right golden palm extended, left prayer hand
        return {
          torso: [0.04, 0.14, 0],
          armL: [-0.72, 0.34, -0.26],
          forearmL: [-1.18, 0, 0.24],
          armR: [-1.22, -0.22, 0.18],
          forearmR: [-0.18, 0, -0.06],
          legL: [-0.28, 0.18, 0.14],
          shinL: [0.42, 0, 0],
          legR: [0.26, -0.18, -0.14],
          shinR: [0.36, 0, 0],
        };
      case 'char_daitien':
        // Serene hovering Great Celestial Minister holding calligraphy brush (R) over unrolled scroll (L)
        return {
          torso: [-0.02, 0.08, 0],
          armL: [-0.76, 0.28, -0.24],
          forearmL: [-0.54, 0, 0.14],
          armR: [-0.88, -0.32, 0.26],
          forearmR: [-0.62, 0, -0.16],
          legL: [-0.12, 0.05, 0.04],
          shinL: [0.22, 0, 0],
          legR: [0.1, -0.05, -0.04],
          shinR: [0.18, 0, 0],
        };
      case 'char_vuonglam':
        // Free-spirited Immortal Swordsman poise: Tiên Kiếm drawn low (R), sword-seal gesture (L)
        return {
          torso: [0.02, -0.14, 0],
          armL: [-0.94, 0.38, -0.22],
          forearmL: [-0.98, 0, 0.18],
          armR: [-0.42, -0.24, 0.42],
          forearmR: [-0.24, 0, -0.08],
          legL: [-0.18, 0.06, 0.05],
          shinL: [0.34, 0, 0],
          legR: [0.14, -0.06, -0.04],
          shinR: [0.2, 0, 0],
        };
      case 'char_taythi':
        // Graceful glazed-lotus maiden poise: Hoa Lưu Ly raised on right palm, gentle swaying left arm
        return {
          torso: [-0.03, 0.08, 0.02],
          armR: [-0.82, -0.22, 0.32],
          forearmR: [-0.72, 0, -0.14],
          armL: [-0.28, 0.24, -0.44],
          forearmL: [-0.36, 0, 0.12],
          legL: [-0.12, 0.05, 0.04],
          shinL: [0.26, 0, 0],
          legR: [0.08, -0.04, -0.06],
          shinR: [0.14, 0, 0],
        };
      case 'char_musa':
        return {
          torso: [-0.03, 0.14, 0],
          armL: [-0.42, 0.24, -0.34],
          forearmL: [-0.52, 0, 0.18],
          armR: [-0.88, -0.26, 0.36],
          forearmR: [-0.72, 0, -0.12],
          legL: [0.14, 0.08, 0.05],
          shinL: [0.14, 0, 0],
          legR: [-0.16, -0.08, -0.05],
          shinR: [0.22, 0, 0],
        };
      case 'char_nahida':
        return {
          torso: [0.03, -0.14, 0],
          armL: [-0.34, 0.22, -0.28],
          forearmL: [-0.54, 0, 0.14],
          armR: [-0.56, -0.18, 0.42],
          forearmR: [-0.62, 0.08, -0.08],
          legL: [0.14, 0.1, 0.05],
          shinL: [0.12, 0, 0],
          legR: [-0.16, -0.1, -0.05],
          shinR: [0.18, 0, 0],
        };
      case 'char_olivia':
        return {
          torso: [0.04, -0.16, 0],
          armL: [-0.54, 0.36, -0.18],
          forearmL: [-0.82, 0, 0.18],
          armR: [-0.66, -0.22, 0.22],
          forearmR: [-0.76, 0, -0.08],
          legL: [0.14, 0.1, 0.05],
          shinL: [0.12, 0, 0],
          legR: [-0.16, -0.1, -0.05],
          shinR: [0.16, 0, 0],
        };
      case 'char_raiven':
        return {
          torso: [0.06, -0.18, 0],
          armL: [-0.56, 0.44, -0.2],
          forearmL: [-0.84, 0, 0.22],
          armR: [-0.72, -0.34, 0.24],
          forearmR: [-0.82, 0, -0.14],
          legL: [0.16, 0.12, 0.07],
          shinL: [0.14, 0, 0],
          legR: [-0.18, -0.12, -0.07],
          shinR: [0.18, 0, 0],
        };
      case 'char_omega':
        return {
          torso: [0.04, -0.12, 0],
          armL: [-0.32, 0.16, -0.28],
          forearmL: [-0.46, 0, 0.16],
          armR: [-0.62, -0.24, 0.24],
          forearmR: [-0.74, 0, -0.14],
          legL: [0.16, 0.12, 0.08],
          shinL: [0.14, 0, 0],
          legR: [-0.16, -0.12, -0.08],
          shinR: [0.18, 0, 0],
        };
      case 'char_skai':
        return {
          torso: [0.04, -0.1, 0],
          armL: [-0.64, 0.28, -0.28],
          forearmL: [-0.72, 0, 0.14],
          armR: [-0.78, -0.22, 0.24],
          forearmR: [-0.62, 0, -0.14],
          legL: [0.16, 0.1, 0.06],
          shinL: [0.14, 0, 0],
          legR: [-0.18, -0.1, -0.06],
          shinR: [0.22, 0, 0],
        };
      case 'char_upmax':
        return {
          torso: [0.04, -0.08, 0],
          armL: [-0.42, 0.26, -0.34],
          forearmL: [-0.54, 0, 0.16],
          armR: [-0.74, -0.2, 0.22],
          forearmR: [-0.64, 0, -0.12],
          legL: [0.14, 0.1, 0.08],
          shinL: [0.14, 0, 0],
          legR: [-0.16, -0.1, -0.08],
          shinR: [0.18, 0, 0],
        };
      case 'char_violet':
        return {
          torso: [0.06, -0.16, 0],
          armL: [-0.36, 0.34, -0.38],
          forearmL: [-0.58, 0, 0.16],
          armR: [-1.05, -0.12, 0.16],
          forearmR: [-0.38, 0, -0.08],
          legL: [0.18, 0.12, 0.08],
          shinL: [0.16, 0, 0],
          legR: [-0.22, -0.12, -0.08],
          shinR: [0.24, 0, 0],
        };
      case 'char_windy':
        return {
          torso: [-0.04, 0.1, 0],
          armL: [-0.88, 0.16, -0.36],
          forearmL: [-0.74, 0, 0.16],
          armR: [-0.52, -0.22, 0.42],
          forearmR: [-0.54, 0, -0.14],
          legL: [-0.14, 0.06, 0.06],
          shinL: [0.28, 0, 0],
          legR: [0.12, -0.06, -0.06],
          shinR: [0.32, 0, 0],
        };
      default: // char_angela
        return {
          torso: [-0.04, 0, 0],
          armL: [-0.26, 0.16, -0.26],
          forearmL: [-0.38, 0, 0.12],
          armR: [-0.26, -0.16, 0.26],
          forearmR: [-0.38, 0, -0.12],
          legL: [-0.12, 0, 0.04],
          shinL: [0.22, 0, 0],
          legR: [0.1, 0, -0.04],
          shinR: [0.16, 0, 0],
        };
    }
  };

  const st = getIdleStance();

  // 1. IDLE (1.6s seamless loop: breathing, subtle weight bounce, head micro-turn, hair/cloak/wing motion)
  const idleTracks: THREE.KeyframeTrack[] = [
    pTrack('chibi_pelvis', [0, 0.8, 1.6], [
      [px, py + baseFloat, pz],
      [px, py + baseFloat + (isFloater ? 0.075 : -0.022), pz],
      [px, py + baseFloat, pz],
    ]),
    qTrack('chibi_torso', [0, 0.8, 1.6], [
      st.torso,
      [st.torso[0] + 0.04, st.torso[1] + 0.03, 0.02],
      st.torso,
    ]),
    qTrack('chibi_headPivot', [0, 0.8, 1.6], [
      [0.02, 0.04, 0],
      [-0.03, -0.04, 0.025],
      [0.02, 0.04, 0],
    ]),
    qTrack('chibi_armL', [0, 0.8, 1.6], [
      st.armL,
      [st.armL[0] + 0.07, st.armL[1], st.armL[2] - 0.05],
      st.armL,
    ]),
    qTrack('chibi_forearmL', [0, 0.8, 1.6], [
      st.forearmL,
      [st.forearmL[0] - 0.06, st.forearmL[1], st.forearmL[2]],
      st.forearmL,
    ]),
    qTrack('chibi_armR', [0, 0.8, 1.6], [
      st.armR,
      [st.armR[0] - 0.07, st.armR[1], st.armR[2] + 0.05],
      st.armR,
    ]),
    qTrack('chibi_forearmR', [0, 0.8, 1.6], [
      st.forearmR,
      [st.forearmR[0] + 0.06, st.forearmR[1], st.forearmR[2]],
      st.forearmR,
    ]),
    qTrack('chibi_legL', [0, 0.8, 1.6], [
      st.legL,
      [st.legL[0] + (isFloater ? 0.05 : 0.03), st.legL[1], st.legL[2]],
      st.legL,
    ]),
    qTrack('chibi_shinL', [0, 0.8, 1.6], [
      st.shinL,
      [st.shinL[0] + 0.04, 0, 0],
      st.shinL,
    ]),
    qTrack('chibi_legR', [0, 0.8, 1.6], [
      st.legR,
      [st.legR[0] - (isFloater ? 0.05 : 0.03), st.legR[1], st.legR[2]],
      st.legR,
    ]),
    qTrack('chibi_shinR', [0, 0.8, 1.6], [
      st.shinR,
      [st.shinR[0] + 0.04, 0, 0],
      st.shinR,
    ]),
  ];
  if (joints.hairTail) {
    idleTracks.push(qTrack('chibi_hairTail', [0, 0.8, 1.6], [[0.14, 0, 0], [0.24, 0.05, 0.04], [0.14, 0, 0]]));
  }
  if (joints.cloakL) {
    idleTracks.push(qTrack('chibi_cloakL', [0, 0.8, 1.6], [[0.08, 0, -0.08], [0.16, 0, -0.14], [0.08, 0, -0.08]]));
  }
  if (joints.cloakR) {
    idleTracks.push(qTrack('chibi_cloakR', [0, 0.8, 1.6], [[0.08, 0, 0.08], [0.16, 0, 0.14], [0.08, 0, 0.08]]));
  }
  if (joints.wingL && joints.wingR) {
    idleTracks.push(qTrack('chibi_wingL', [0, 0.8, 1.6], [[0, 0.28, 0.08], [0, 0.56, 0.14], [0, 0.28, 0.08]]));
    idleTracks.push(qTrack('chibi_wingR', [0, 0.8, 1.6], [[0, -0.28, -0.08], [0, -0.56, -0.14], [0, -0.28, -0.08]]));
  }
  const idleClip = new THREE.AnimationClip('Idle', 1.6, idleTracks);

  // 2. WALK / RUN (0.64s natural double-stride cycle with grounded knee lift + counter-arm swing)
  const walkTracks: THREE.KeyframeTrack[] = [
    pTrack('chibi_pelvis', [0, 0.16, 0.32, 0.48, 0.64], [
      [px, py + baseFloat - 0.025, pz],
      [px, py + baseFloat + 0.05, pz],
      [px, py + baseFloat - 0.025, pz],
      [px, py + baseFloat + 0.05, pz],
      [px, py + baseFloat - 0.025, pz],
    ]),
    qTrack('chibi_torso', [0, 0.16, 0.32, 0.48, 0.64], [
      [0.24, -0.12, 0.04],
      [0.2, 0, 0],
      [0.24, 0.12, -0.04],
      [0.2, 0, 0],
      [0.24, -0.12, 0.04],
    ]),
    qTrack('chibi_headPivot', [0, 0.32, 0.64], [
      [-0.14, 0.06, 0],
      [-0.14, -0.06, 0],
      [-0.14, 0.06, 0],
    ]),
    qTrack('chibi_legL', [0, 0.16, 0.32, 0.48, 0.64], [
      [-0.68, 0, 0],
      [0.12, 0, 0],
      [0.64, 0, 0],
      [-0.15, 0, 0],
      [-0.68, 0, 0],
    ]),
    qTrack('chibi_shinL', [0, 0.16, 0.32, 0.48, 0.64], [
      [0.18, 0, 0],
      [0.22, 0, 0],
      [0.45, 0, 0],
      [0.88, 0, 0],
      [0.18, 0, 0],
    ]),
    qTrack('chibi_legR', [0, 0.16, 0.32, 0.48, 0.64], [
      [0.64, 0, 0],
      [-0.15, 0, 0],
      [-0.68, 0, 0],
      [0.12, 0, 0],
      [0.64, 0, 0],
    ]),
    qTrack('chibi_shinR', [0, 0.16, 0.32, 0.48, 0.64], [
      [0.45, 0, 0],
      [0.88, 0, 0],
      [0.18, 0, 0],
      [0.22, 0, 0],
      [0.45, 0, 0],
    ]),
    qTrack('chibi_armL', [0, 0.32, 0.64], [
      [0.58, 0.12, -0.22],
      [-0.62, 0.12, -0.22],
      [0.58, 0.12, -0.22],
    ]),
    qTrack('chibi_forearmL', [0, 0.32, 0.64], [
      [-0.75, 0, 0],
      [-0.95, 0, 0],
      [-0.75, 0, 0],
    ]),
    qTrack('chibi_armR', [0, 0.32, 0.64], templateId === 'char_minhy'
      ? [[-0.56, -0.14, 0.5], [-0.68, -0.14, 0.54], [-0.56, -0.14, 0.5]]
      : [
          [-0.62, -0.12, 0.22],
          [0.58, -0.12, 0.22],
          [-0.62, -0.12, 0.22],
        ]),
    qTrack('chibi_forearmR', [0, 0.32, 0.64], templateId === 'char_minhy'
      ? [[-0.68, 0, -0.06], [-0.62, 0, -0.06], [-0.68, 0, -0.06]]
      : [
          [-0.95, 0, 0],
          [-0.75, 0, 0],
          [-0.95, 0, 0],
        ]),
  ];
  if (joints.hairTail) {
    walkTracks.push(qTrack('chibi_hairTail', [0, 0.16, 0.32, 0.48, 0.64], [
      [0.55, -0.15, 0],
      [0.42, 0, 0],
      [0.55, 0.15, 0],
      [0.42, 0, 0],
      [0.55, -0.15, 0],
    ]));
  }
  if (joints.cloakL) {
    walkTracks.push(qTrack('chibi_cloakL', [0, 0.32, 0.64], [[0.45, 0, -0.16], [0.58, 0, -0.22], [0.45, 0, -0.16]]));
  }
  if (joints.cloakR) {
    walkTracks.push(qTrack('chibi_cloakR', [0, 0.32, 0.64], [[0.45, 0, 0.16], [0.58, 0, 0.22], [0.45, 0, 0.16]]));
  }
  if (joints.wingL && joints.wingR) {
    walkTracks.push(qTrack('chibi_wingL', [0, 0.32, 0.64], [[0, 0.18, 0.08], [0, 0.72, 0.22], [0, 0.18, 0.08]]));
    walkTracks.push(qTrack('chibi_wingR', [0, 0.32, 0.64], [[0, -0.18, -0.08], [0, -0.72, -0.22], [0, -0.18, -0.08]]));
  }
  const walkClip = new THREE.AnimationClip('Walk', 0.64, walkTracks);

  // 3. BASIC ATTACK (0.6s windup -> forceful strike -> crisp follow-through -> return)
  const isRanged =
    templateId === 'char_angela' ||
    templateId === 'char_ayumi' ||
    templateId === 'char_babara' ||
    templateId === 'char_caroline' ||
    templateId === 'char_koichi' ||
    templateId === 'char_minhy' ||
    templateId === 'char_musa' ||
    templateId === 'char_captain' ||
    templateId === 'char_olivia' ||
    templateId === 'char_upmax' ||
    templateId === 'char_violet' ||
    templateId === 'char_windy';

  const basicTracks: THREE.KeyframeTrack[] = [
    pTrack('chibi_pelvis', [0, 0.16, 0.32, 0.6], [
      [px, py + baseFloat, pz],
      [px, py + baseFloat - 0.05, pz - 0.06],
      [px, py + baseFloat + 0.04, pz + 0.16],
      [px, py + baseFloat, pz],
    ]),
    qTrack('chibi_torso', [0, 0.16, 0.32, 0.6], [
      st.torso,
      [-0.14, -0.45, -0.05],
      [0.34, 0.42, 0.06],
      st.torso,
    ]),
    qTrack('chibi_armR', [0, 0.16, 0.32, 0.6], templateId === 'char_minhy'
      ? [st.armR, [-0.46, -0.12, 0.44], [-0.88, -0.18, 0.58], st.armR]
      : isRanged
        ? [st.armR, [-1.05, -0.2, 0.2], [-1.42, 0.1, 0.08], st.armR]
        : [st.armR, [-2.1, -0.5, 0.55], [0.42, 0.45, -0.2], st.armR]),
    qTrack('chibi_forearmR', [0, 0.16, 0.32, 0.6], templateId === 'char_minhy'
      ? [st.forearmR, [-0.62, 0, -0.06], [-0.46, 0, -0.08], st.forearmR]
      : [
          st.forearmR,
          [-1.05, 0, 0],
          [-0.18, 0, 0],
          st.forearmR,
        ]),
    qTrack('chibi_armL', [0, 0.16, 0.32, 0.6], [
      st.armL,
      [0.32, 0.25, -0.35],
      [-0.95, 0.2, -0.28],
      st.armL,
    ]),
    qTrack('chibi_legL', [0, 0.16, 0.32, 0.6], [
      st.legL,
      [0.25, 0, 0.06],
      [-0.48, 0, 0.08],
      st.legL,
    ]),
    qTrack('chibi_legR', [0, 0.16, 0.32, 0.6], [
      st.legR,
      [-0.25, 0, -0.06],
      [0.42, 0, -0.08],
      st.legR,
    ]),
  ];
  const basicClip = new THREE.AnimationClip('BasicAttack', 0.6, basicTracks);

  // 4. SKILL CAST (0.55s anticipation / energy gather)
  const skillCastTracks: THREE.KeyframeTrack[] = [
    pTrack('chibi_pelvis', [0, 0.28, 0.55], [
      [px, py + baseFloat, pz],
      [px, py + baseFloat - 0.11, pz - 0.04],
      [px, py + baseFloat + 0.06, pz + 0.04],
    ]),
    qTrack('chibi_torso', [0, 0.28, 0.55], [
      st.torso,
      [0.22, -0.18, 0],
      [-0.18, 0, 0],
    ]),
    qTrack('chibi_headPivot', [0, 0.28, 0.55], [
      [0, 0, 0],
      [0.14, 0, 0],
      [-0.16, 0, 0],
    ]),
    qTrack('chibi_armL', [0, 0.28, 0.55], [
      st.armL,
      [-1.05, 0.4, -0.45],
      [-2.15, 0.15, -0.32],
    ]),
    qTrack('chibi_armR', [0, 0.28, 0.55], templateId === 'char_minhy'
      ? [st.armR, [-0.66, -0.18, 0.56], [-0.9, -0.22, 0.64]]
      : [
          st.armR,
          [-1.05, -0.4, 0.45],
          [-2.15, -0.15, 0.32],
        ]),
    qTrack('chibi_legL', [0, 0.28, 0.55], [st.legL, [-0.36, 0.12, 0.12], st.legL]),
    qTrack('chibi_shinL', [0, 0.28, 0.55], [st.shinL, [0.58, 0, 0], st.shinL]),
    qTrack('chibi_legR', [0, 0.28, 0.55], [st.legR, [-0.28, -0.12, -0.12], st.legR]),
    qTrack('chibi_shinR', [0, 0.28, 0.55], [st.shinR, [0.58, 0, 0], st.shinR]),
  ];
  if (templateId === 'char_minhy') {
    skillCastTracks.push(qTrack('chibi_forearmR', [0, 0.28, 0.55], [st.forearmR, [-0.62, 0, -0.06], [-0.46, 0, -0.08]]));
  }
  const skillCastClip = new THREE.AnimationClip('SkillCast', 0.55, skillCastTracks);

  // 5. SKILL ANIMATION (1.0s signature ultimate burst)
  const getSkillAnimTracks = (): THREE.KeyframeTrack[] => {
    if (templateId === 'char_alan') {
      // Alan: Dual-blade X-Cross dash -> airborne leap -> twin downward dragon slam
      return [
        pTrack('chibi_pelvis', [0, 0.2, 0.52, 0.76, 1.0], [
          [px, py, pz],
          [px, py - 0.08, pz + 0.12],
          [px, py + 0.34, pz + 0.24],
          [px, py - 0.1, pz + 0.18],
          [px, py, pz],
        ]),
        qTrack('chibi_torso', [0, 0.2, 0.52, 0.76, 1.0], [
          st.torso,
          [0.28, -0.45, 0],
          [-0.24, 0.25, 0],
          [0.48, 0, 0],
          st.torso,
        ]),
        qTrack('chibi_armL', [0, 0.2, 0.52, 0.76, 1.0], [
          st.armL,
          [-1.55, 0.68, -0.52],
          [-2.35, 0.25, -0.45],
          [0.45, 0.3, -0.25],
          st.armL,
        ]),
        qTrack('chibi_armR', [0, 0.2, 0.52, 0.76, 1.0], [
          st.armR,
          [-1.65, -0.68, 0.52],
          [-2.35, -0.25, 0.45],
          [0.45, -0.3, 0.25],
          st.armR,
        ]),
        qTrack('chibi_legL', [0, 0.2, 0.52, 0.76, 1.0], [
          st.legL,
          [-0.55, 0, 0.1],
          [0.35, 0, 0.12],
          [-0.5, 0, 0.12],
          st.legL,
        ]),
        qTrack('chibi_shinL', [0, 0.2, 0.52, 0.76, 1.0], [
          st.shinL,
          [0.65, 0, 0],
          [0.5, 0, 0],
          [0.75, 0, 0],
          st.shinL,
        ]),
        qTrack('chibi_legR', [0, 0.2, 0.52, 0.76, 1.0], [
          st.legR,
          [0.45, 0, -0.1],
          [-0.45, 0, -0.12],
          [0.42, 0, -0.12],
          st.legR,
        ]),
        qTrack('chibi_shinR', [0, 0.2, 0.52, 0.76, 1.0], [
          st.shinR,
          [0.35, 0, 0],
          [0.65, 0, 0],
          [0.35, 0, 0],
          st.shinR,
        ]),
      ];
    }
    if (templateId === 'char_akachi' || templateId === 'char_sakura') {
      // Rapid martial flurry -> high crescent kick -> heavy ground impact
      return [
        pTrack('chibi_pelvis', [0, 0.25, 0.55, 0.8, 1.0], [
          [px, py, pz],
          [px, py - 0.04, pz + 0.1],
          [px, py + 0.22, pz + 0.16],
          [px, py - 0.08, pz + 0.18],
          [px, py, pz],
        ]),
        qTrack('chibi_torso', [0, 0.25, 0.55, 0.8, 1.0], [
          st.torso,
          [0.18, 0.35, 0],
          [-0.25, -0.45, -0.18],
          [0.42, 0.2, 0],
          st.torso,
        ]),
        qTrack('chibi_armL', [0, 0.25, 0.55, 0.8, 1.0], [
          st.armL,
          [-1.5, 0, -0.1],
          [0.3, 0, -0.4],
          [0.4, 0, -0.25],
          st.armL,
        ]),
        qTrack('chibi_armR', [0, 0.25, 0.55, 0.8, 1.0], [
          st.armR,
          [-1.5, 0, 0.1],
          [-0.8, 0, 0.45],
          [-1.65, 0.12, 0.05],
          st.armR,
        ]),
        qTrack('chibi_legL', [0, 0.25, 0.55, 0.8, 1.0], [
          st.legL,
          [0.15, 0.1, 0.08],
          [0.35, 0.12, 0.1],
          [-0.28, 0.06, 0.08],
          st.legL,
        ]),
        qTrack('chibi_legR', [0, 0.25, 0.55, 0.8, 1.0], [
          st.legR,
          [0.2, 0, -0.08],
          [-1.45, -0.25, -0.35],
          [0.4, 0, -0.1],
          st.legR,
        ]),
      ];
    }
    if (templateId === 'char_raiven') {
      // Raiven: Marching sprint -> heavy two-handed overhead greatsword raise -> crushing judgement slam
      return [
        pTrack('chibi_pelvis', [0, 0.18, 0.44, 0.68, 1.0], [
          [px, py, pz],
          [px, py - 0.06, pz + 0.12],
          [px, py + 0.26, pz + 0.18],
          [px, py - 0.12, pz + 0.22],
          [px, py, pz],
        ]),
        qTrack('chibi_torso', [0, 0.18, 0.44, 0.68, 1.0], [
          st.torso,
          [0.22, -0.2, 0],
          [-0.28, -0.14, 0],
          [0.54, 0.14, 0],
          st.torso,
        ]),
        qTrack('chibi_armL', [0, 0.18, 0.44, 0.68, 1.0], [
          st.armL,
          [-1.15, 0.35, -0.25],
          [-2.35, 0.22, -0.18],
          [0.36, 0.25, -0.15],
          st.armL,
        ]),
        qTrack('chibi_armR', [0, 0.18, 0.44, 0.68, 1.0], [
          st.armR,
          [-1.25, -0.32, 0.24],
          [-2.45, -0.18, 0.16],
          [0.42, -0.18, 0.12],
          st.armR,
        ]),
        qTrack('chibi_forearmR', [0, 0.18, 0.44, 0.68, 1.0], [
          st.forearmR,
          [-1.05, 0, -0.1],
          [-0.78, 0, 0],
          [-0.14, 0, 0],
          st.forearmR,
        ]),
        qTrack('chibi_legL', [0, 0.18, 0.44, 0.68, 1.0], [
          st.legL,
          [-0.45, 0, 0.1],
          [0.26, 0, 0.1],
          [-0.56, 0, 0.12],
          st.legL,
        ]),
        qTrack('chibi_shinL', [0, 0.18, 0.44, 0.68, 1.0], [
          st.shinL,
          [0.55, 0, 0],
          [0.38, 0, 0],
          [0.72, 0, 0],
          st.shinL,
        ]),
        qTrack('chibi_legR', [0, 0.18, 0.44, 0.68, 1.0], [
          st.legR,
          [0.42, 0, -0.1],
          [-0.36, 0, -0.1],
          [0.46, 0, -0.12],
          st.legR,
        ]),
      ];
    }
    if (templateId === 'char_omega') {
      // Omega: Jet thruster surge -> airborne windup -> seismic mech slam / cannon brace
      return [
        pTrack('chibi_pelvis', [0, 0.18, 0.44, 0.7, 1.0], [
          [px, py, pz],
          [px, py - 0.08, pz + 0.14],
          [px, py + 0.24, pz + 0.18],
          [px, py - 0.16, pz + 0.22],
          [px, py, pz],
        ]),
        qTrack('chibi_torso', [0, 0.18, 0.44, 0.7, 1.0], [
          st.torso,
          [0.24, -0.18, 0],
          [-0.22, 0.18, 0],
          [0.48, -0.08, 0],
          st.torso,
        ]),
        qTrack('chibi_armL', [0, 0.18, 0.44, 0.7, 1.0], [
          st.armL,
          [-0.85, 0.25, -0.35],
          [-1.75, 0.18, -0.25],
          [0.25, 0.2, -0.32],
          st.armL,
        ]),
        qTrack('chibi_armR', [0, 0.18, 0.44, 0.7, 1.0], [
          st.armR,
          [-1.05, -0.28, 0.28],
          [-2.05, -0.16, 0.18],
          [0.32, -0.16, 0.24],
          st.armR,
        ]),
        qTrack('chibi_legL', [0, 0.18, 0.44, 0.7, 1.0], [
          st.legL,
          [-0.42, 0, 0.1],
          [0.24, 0, 0.12],
          [-0.52, 0, 0.12],
          st.legL,
        ]),
        qTrack('chibi_legR', [0, 0.18, 0.44, 0.7, 1.0], [
          st.legR,
          [0.38, 0, -0.1],
          [-0.3, 0, -0.12],
          [0.36, 0, -0.12],
          st.legR,
        ]),
      ];
    }
    if (templateId === 'char_skai') {
      // Skai: Acrobatic backflip tumble -> airborne twin-pistol barrage -> stylish landing
      return [
        pTrack('chibi_pelvis', [0, 0.18, 0.42, 0.72, 1.0], [
          [px, py, pz],
          [px, py + 0.34, pz - 0.1],
          [px, py + 0.42, pz + 0.08],
          [px, py - 0.05, pz + 0.1],
          [px, py, pz],
        ]),
        qTrack('chibi_torso', [0, 0.22, 0.45, 0.72, 1.0], [
          st.torso,
          [-0.95, 0.35, -0.25],
          [0.35, -0.25, 0.12],
          [0.18, 0.08, 0],
          st.torso,
        ]),
        qTrack('chibi_armL', [0, 0.22, 0.45, 0.72, 1.0], [
          st.armL,
          [-1.35, 0.42, -0.42],
          [-1.15, 0.15, -0.22],
          [-0.85, 0.25, -0.28],
          st.armL,
        ]),
        qTrack('chibi_armR', [0, 0.22, 0.45, 0.72, 1.0], [
          st.armR,
          [-1.25, -0.35, 0.38],
          [-1.32, -0.12, 0.18],
          [-0.92, -0.22, 0.24],
          st.armR,
        ]),
        qTrack('chibi_legL', [0, 0.22, 0.45, 0.72, 1.0], [
          st.legL,
          [-0.75, 0, 0.14],
          [0.32, 0, 0.08],
          [-0.25, 0, 0.08],
          st.legL,
        ]),
        qTrack('chibi_legR', [0, 0.22, 0.45, 0.72, 1.0], [
          st.legR,
          [-0.65, 0, -0.14],
          [-0.45, 0, -0.1],
          [0.24, 0, -0.08],
          st.legR,
        ]),
      ];
    }
    if (templateId === 'char_upmax') {
      // Upmax: Deploy turret hand command -> agile leap + personal blaster follow-up shot
      return [
        pTrack('chibi_pelvis', [0, 0.2, 0.48, 0.74, 1.0], [
          [px, py, pz],
          [px, py - 0.08, pz - 0.05],
          [px, py + 0.26, pz + 0.12],
          [px, py - 0.04, pz + 0.08],
          [px, py, pz],
        ]),
        qTrack('chibi_torso', [0, 0.2, 0.48, 0.74, 1.0], [
          st.torso,
          [0.18, 0.25, 0],
          [-0.14, -0.24, 0],
          [0.2, 0.1, 0],
          st.torso,
        ]),
        qTrack('chibi_armL', [0, 0.2, 0.48, 0.74, 1.0], [
          st.armL,
          [-1.15, 0.35, -0.45],
          [-0.55, 0.2, -0.32],
          [-0.65, 0.25, -0.3],
          st.armL,
        ]),
        qTrack('chibi_armR', [0, 0.2, 0.48, 0.74, 1.0], [
          st.armR,
          [-0.95, -0.25, 0.32],
          [-1.48, -0.08, 0.14],
          [-1.18, -0.14, 0.2],
          st.armR,
        ]),
        qTrack('chibi_legL', [0, 0.2, 0.48, 0.74, 1.0], [
          st.legL,
          [-0.36, 0, 0.1],
          [0.24, 0, 0.1],
          [-0.2, 0, 0.08],
          st.legL,
        ]),
        qTrack('chibi_legR', [0, 0.2, 0.48, 0.74, 1.0], [
          st.legR,
          [0.26, 0, -0.1],
          [-0.34, 0, -0.1],
          [0.18, 0, -0.08],
          st.legR,
        ]),
      ];
    }
    if (templateId === 'char_violet') {
      // Violet: Acrobatic tumble-evade -> crisp single-pistol follow-through shot -> poised landing
      return [
        pTrack('chibi_pelvis', [0, 0.2, 0.44, 0.72, 1.0], [
          [px, py, pz],
          [px, py + 0.36, pz - 0.1],
          [px, py + 0.3, pz + 0.08],
          [px, py - 0.06, pz + 0.08],
          [px, py, pz],
        ]),
        qTrack('chibi_torso', [0, 0.22, 0.46, 0.72, 1.0], [
          st.torso,
          [-0.85, -0.4, 0.22],
          [0.26, -0.18, -0.08],
          [0.14, -0.12, 0],
          st.torso,
        ]),
        qTrack('chibi_armL', [0, 0.22, 0.46, 0.72, 1.0], [
          st.armL,
          [-0.78, 0.42, -0.62],
          [-0.58, 0.3, -0.48],
          [-0.42, 0.32, -0.4],
          st.armL,
        ]),
        qTrack('chibi_armR', [0, 0.22, 0.46, 0.72, 1.0], [
          st.armR,
          [-1.32, -0.25, 0.3],
          [-1.56, -0.05, 0.08],
          [-1.18, -0.12, 0.14],
          st.armR,
        ]),
        qTrack('chibi_legL', [0, 0.22, 0.46, 0.72, 1.0], [
          st.legL,
          [-0.78, 0, 0.14],
          [0.34, 0, 0.1],
          [-0.2, 0, 0.08],
          st.legL,
        ]),
        qTrack('chibi_legR', [0, 0.22, 0.46, 0.72, 1.0], [
          st.legR,
          [-0.68, 0, -0.14],
          [-0.44, 0, -0.1],
          [0.22, 0, -0.08],
          st.legR,
        ]),
      ];
    }
    if (templateId === 'char_windy') {
      // Windy: Lift wind chime bell high -> sweep right hand releasing natural mint gale
      return [
        pTrack('chibi_pelvis', [0, 0.25, 0.55, 0.82, 1.0], [
          [px, py + baseFloat, pz],
          [px, py + baseFloat + 0.18, pz - 0.06],
          [px, py + baseFloat + 0.12, pz + 0.1],
          [px, py + baseFloat + 0.04, pz + 0.04],
          [px, py + baseFloat, pz],
        ]),
        qTrack('chibi_torso', [0, 0.25, 0.55, 0.82, 1.0], [
          st.torso,
          [-0.14, -0.22, 0.06],
          [0.22, 0.28, -0.06],
          [0.06, 0.1, 0],
          st.torso,
        ]),
        qTrack('chibi_armL', [0, 0.25, 0.55, 0.82, 1.0], [
          st.armL,
          [-1.58, 0.2, -0.45],
          [-1.32, 0.18, -0.38],
          [-0.96, 0.16, -0.36],
          st.armL,
        ]),
        qTrack('chibi_armR', [0, 0.25, 0.55, 0.82, 1.0], [
          st.armR,
          [-0.95, -0.5, 0.65],
          [-1.28, 0.22, 0.24],
          [-0.72, -0.1, 0.36],
          st.armR,
        ]),
        qTrack('chibi_legL', [0, 0.25, 0.55, 0.82, 1.0], [
          st.legL,
          [-0.32, 0.06, 0.08],
          [0.14, 0.04, 0.06],
          [-0.18, 0.06, 0.06],
          st.legL,
        ]),
        qTrack('chibi_legR', [0, 0.25, 0.55, 0.82, 1.0], [
          st.legR,
          [0.24, -0.06, -0.08],
          [-0.28, -0.04, -0.06],
          [0.16, -0.06, -0.06],
          st.legR,
        ]),
      ];
    }
    // Caster / Marksman / Assassin / Tanker dramatic signature unleash
    const defaultSkillTracks: THREE.KeyframeTrack[] = [
      pTrack('chibi_pelvis', [0, 0.25, 0.55, 0.82, 1.0], [
        [px, py + baseFloat, pz],
        [px, py + baseFloat + 0.18, pz - 0.05],
        [px, py + baseFloat + 0.24, pz + 0.12],
        [px, py + baseFloat + 0.06, pz + 0.06],
        [px, py + baseFloat, pz],
      ]),
      qTrack('chibi_torso', [0, 0.25, 0.55, 1.0], [
        st.torso,
        [-0.22, -0.18, 0],
        [0.24, 0.14, 0],
        st.torso,
      ]),
      qTrack('chibi_headPivot', [0, 0.25, 0.55, 1.0], [
        [0, 0, 0],
        [-0.18, 0.06, 0],
        [0.12, -0.06, 0],
        [0, 0, 0],
      ]),
      qTrack('chibi_armL', [0, 0.25, 0.55, 1.0], [
        st.armL,
        [-2.05, 0.35, -0.4],
        [-1.35, 0.2, -0.2],
        st.armL,
      ]),
      qTrack('chibi_armR', [0, 0.25, 0.55, 1.0], templateId === 'char_minhy'
        ? [st.armR, [-0.94, -0.22, 0.66], [-0.76, -0.16, 0.56], st.armR]
        : [
            st.armR,
            [-2.15, -0.35, 0.4],
            [-1.45, -0.15, 0.2],
            st.armR,
          ]),
      ...(templateId === 'char_minhy'
        ? [qTrack('chibi_forearmR', [0, 0.25, 0.55, 1.0], [st.forearmR, [-0.44, 0, -0.08], [-0.56, 0, -0.06], st.forearmR])]
        : []),
      qTrack('chibi_legL', [0, 0.25, 0.55, 1.0], [
        st.legL,
        [-0.28, 0, 0.08],
        [0.22, 0, 0.06],
        st.legL,
      ]),
      qTrack('chibi_legR', [0, 0.25, 0.55, 1.0], [
        st.legR,
        [0.26, 0, -0.08],
        [-0.22, 0, -0.06],
        st.legR,
      ]),
    ];
    if (joints.wingL && joints.wingR) {
      defaultSkillTracks.push(
        qTrack('chibi_wingL', [0, 0.25, 0.55, 1.0], [[0, 0.28, 0.08], [0, 0.92, 0.28], [0, 0.18, 0.06], [0, 0.28, 0.08]]),
        qTrack('chibi_wingR', [0, 0.25, 0.55, 1.0], [[0, -0.28, -0.08], [0, -0.92, -0.28], [0, -0.18, -0.06], [0, -0.28, -0.08]]),
      );
    }
    return defaultSkillTracks;
  };
  const skillAnimClip = new THREE.AnimationClip('SkillAnim', 1.0, getSkillAnimTracks());

  // 6. HIT REACTION (0.48s crisp stagger recoil + head snap + recovery)
  const hitClip = new THREE.AnimationClip('HitReaction', 0.48, [
    pTrack('chibi_pelvis', [0, 0.12, 0.26, 0.48], [
      [px, py + baseFloat, pz],
      [px - 0.04, py + baseFloat - 0.04, pz - 0.14],
      [px + 0.02, py + baseFloat - 0.02, pz - 0.08],
      [px, py + baseFloat, pz],
    ]),
    qTrack('chibi_torso', [0, 0.12, 0.26, 0.48], [
      st.torso,
      [-0.42, 0.16, -0.18],
      [-0.24, -0.12, 0.12],
      st.torso,
    ]),
    qTrack('chibi_headPivot', [0, 0.12, 0.28, 0.48], [
      [0, 0, 0],
      [-0.36, -0.22, -0.16],
      [-0.14, 0.12, 0.08],
      [0, 0, 0],
    ]),
    qTrack('chibi_armL', [0, 0.14, 0.48], [st.armL, [-0.6, 0.4, -0.85], st.armL]),
    qTrack('chibi_armR', [0, 0.14, 0.48], templateId === 'char_minhy'
      ? [st.armR, [-0.62, -0.24, 0.72], st.armR]
      : [st.armR, [-0.6, -0.4, 0.85], st.armR]),
  ]);

  // 7. VICTORY (1.4s celebratory jump + proud heroic/joyful raise)
  const victoryClip = new THREE.AnimationClip('Victory', 1.4, [
    pTrack('chibi_pelvis', [0, 0.22, 0.48, 0.72, 1.4], [
      [px, py + baseFloat, pz],
      [px, py + baseFloat - 0.08, pz],
      [px, py + baseFloat + 0.32, pz],
      [px, py + baseFloat, pz],
      [px, py + baseFloat + 0.04, pz],
    ]),
    qTrack('chibi_torso', [0, 0.22, 0.48, 0.72, 1.4], [
      st.torso,
      [0.14, 0, 0],
      [-0.16, 0.12, 0],
      [-0.08, -0.06, 0],
      [-0.08, 0, 0],
    ]),
    qTrack('chibi_headPivot', [0, 0.48, 1.0, 1.4], [
      [0, 0, 0],
      [-0.22, 0.08, -0.08],
      [-0.08, -0.08, 0.06],
      [-0.08, 0, 0],
    ]),
    qTrack('chibi_armR', [0, 0.22, 0.48, 1.0, 1.4], templateId === 'char_minhy'
      ? [
          st.armR,
          [-0.46, -0.14, 0.44],
          [-0.92, -0.2, 0.68],
          [-0.84, -0.18, 0.62],
          [-0.86, -0.18, 0.64],
        ]
      : [
          st.armR,
          [0.15, 0, 0.2],
          [-2.55, -0.2, 0.38],
          [-2.35, -0.15, 0.32],
          [-2.42, -0.18, 0.34],
        ]),
    qTrack('chibi_forearmR', [0, 0.48, 1.4], templateId === 'char_minhy'
      ? [st.forearmR, [-0.4, 0, -0.08], [-0.42, 0, -0.08]]
      : [
          st.forearmR,
          [-0.22, 0, 0],
          [-0.22, 0, 0],
        ]),
    qTrack('chibi_armL', [0, 0.22, 0.48, 1.0, 1.4], [
      st.armL,
      [0.15, 0, -0.2],
      [-2.25, 0.2, -0.45],
      [-1.4, 0.18, -0.35],
      [-1.45, 0.18, -0.35],
    ]),
    qTrack('chibi_legL', [0, 0.22, 0.48, 0.72, 1.4], [
      st.legL,
      [-0.28, 0, 0.08],
      [-0.18, 0, 0.1],
      [0.1, 0, 0.08],
      [0.1, 0, 0.08],
    ]),
    qTrack('chibi_shinL', [0, 0.22, 0.48, 0.72, 1.4], [
      st.shinL,
      [0.52, 0, 0],
      [0.56, 0, 0],
      [0.12, 0, 0],
      [0.12, 0, 0],
    ]),
  ]);

  // 8. DEFEAT (0.85s dramatic kneel -> collapse forward/back onto ground, resting cleanly without sinking through floor)
  const defeatClip = new THREE.AnimationClip('Defeat', 0.85, [
    pTrack('chibi_pelvis', [0, 0.25, 0.55, 0.85], [
      [px, py + baseFloat, pz],
      [px, 0.34, pz - 0.08],
      [px, 0.2, pz - 0.18],
      [px, 0.16, pz - 0.22],
    ]),
    qTrack('chibi_torso', [0, 0.25, 0.55, 0.85], [
      st.torso,
      [0.42, 0.1, 0.08],
      [-0.88, 0.12, 0.15],
      [-1.38, 0.1, 0.16],
    ]),
    qTrack('chibi_headPivot', [0, 0.25, 0.55, 0.85], [
      [0, 0, 0],
      [0.36, -0.18, 0],
      [-0.15, 0.25, 0.22],
      [-0.25, 0.35, 0.28],
    ]),
    qTrack('chibi_armL', [0, 0.25, 0.55, 0.85], [
      st.armL,
      [-0.4, 0.2, -0.6],
      [0.2, 0.3, -1.05],
      [0.35, 0.25, -1.25],
    ]),
    qTrack('chibi_armR', [0, 0.25, 0.55, 0.85], [
      st.armR,
      [-0.4, -0.2, 0.6],
      [0.25, -0.3, 1.05],
      [0.4, -0.25, 1.25],
    ]),
    qTrack('chibi_legL', [0, 0.25, 0.55, 0.85], [
      st.legL,
      [-0.65, 0, 0.14],
      [-1.25, 0, 0.16],
      [-1.42, 0, 0.18],
    ]),
    qTrack('chibi_shinL', [0, 0.25, 0.55, 0.85], [
      st.shinL,
      [1.35, 0, 0],
      [0.65, 0, 0],
      [0.22, 0, 0],
    ]),
    qTrack('chibi_legR', [0, 0.25, 0.55, 0.85], [
      st.legR,
      [-0.55, 0, -0.14],
      [-1.18, 0, -0.16],
      [-1.36, 0, -0.18],
    ]),
    qTrack('chibi_shinR', [0, 0.25, 0.55, 0.85], [
      st.shinR,
      [1.25, 0, 0],
      [0.55, 0, 0],
      [0.2, 0, 0],
    ]),
  ]);

  return {
    Idle: idleClip,
    Walk: walkClip,
    BasicAttack: basicClip,
    SkillCast: skillCastClip,
    SkillAnim: skillAnimClip,
    HitReaction: hitClip,
    Victory: victoryClip,
    Defeat: defeatClip,
  };
}
