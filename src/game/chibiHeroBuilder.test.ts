import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { HERO_LIST } from './characterDatabase';
import { ALL_CHIBI_ANIMATION_STATES } from './chibiAnimations';
import { buildStylizedChibiHero, hasStylizedChibiUpgrade } from './chibiHeroBuilder';

test('All 12 ECLIPSE heroes have Stylized 3D Chibi Fantasy upgrades and 8 AnimationClips', () => {
  assert.equal(HERO_LIST.length, 12);
  for (const hero of HERO_LIST) {
    assert.equal(hasStylizedChibiUpgrade(hero.id), true, `${hero.id} should be upgraded`);
    const rig = buildStylizedChibiHero(hero.id);
    try {
      let meshCount = 0;
      rig.bodyRoot.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) meshCount += 1;
      });
      assert.ok(meshCount >= 18, `${hero.id} should have rich multi-part mesh count, got ${meshCount}`);

      for (const stateName of ALL_CHIBI_ANIMATION_STATES) {
        const clip = rig.clips[stateName];
        assert.ok(clip, `${hero.id} missing clip ${stateName}`);
        assert.equal(clip.name, stateName);
        assert.ok(clip.duration > 0.3, `${hero.id} clip ${stateName} duration should be > 0.3s`);
        assert.ok(clip.tracks.length >= 5, `${hero.id} clip ${stateName} should animate multiple joints`);
      }

      if (hero.id === 'char_angela') {
        assert.ok(rig.joints.wingL && rig.joints.wingR, 'Angela should expose articulated wings');
      }
    } finally {
      rig.dispose();
    }
  }
});
