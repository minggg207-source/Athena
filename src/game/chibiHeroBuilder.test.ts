import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { HERO_LIST } from './characterDatabase';
import { ALL_CHIBI_ANIMATION_STATES } from './chibiAnimations';
import { buildStylizedChibiHero, hasStylizedChibiUpgrade } from './chibiHeroBuilder';

test('All 15 ECLIPSE heroes have Stylized 3D Chibi Fantasy upgrades and 8 AnimationClips', () => {
  assert.equal(HERO_LIST.length, 15);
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
      if (hero.id === 'char_olivia') {
        assert.ok(rig.joints.hairTail, 'Olivia should expose chignon bun joint');
        assert.ok(meshCount >= 40, `Olivia should have full medical outfit + blaster parts, got ${meshCount}`);
      }
      if (hero.id === 'char_raiven') {
        assert.ok(rig.joints.cloakL && rig.joints.cloakR, 'Raiven should expose articulated commander cape joints');
        assert.ok(meshCount >= 45, `Raiven should have commander coat, medals, pauldrons & greatsword parts, got ${meshCount}`);
      }
      if (hero.id === 'char_omega') {
        assert.ok(meshCount >= 45, `Omega should have mecha armor, arc reactor, rail-cannon & thruster parts, got ${meshCount}`);
      }
    } finally {
      rig.dispose();
    }
  }
});
