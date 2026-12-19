import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { HERO_LIST } from './characterDatabase';
import { ALL_CHIBI_ANIMATION_STATES } from './chibiAnimations';
import { buildStylizedChibiHero, hasStylizedChibiUpgrade } from './chibiHeroBuilder';

test('All 19 ECLIPSE heroes have Stylized 3D Chibi Fantasy upgrades and 8 AnimationClips', () => {
  assert.equal(HERO_LIST.length, 20);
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
      if (hero.id === 'char_skai') {
        assert.ok(rig.joints.cloakL && rig.joints.cloakR, 'Skai should expose blazer coat-tail joints');
        assert.ok(meshCount >= 45, `Skai should have Norman blazer, tie, holster & dual pistol parts, got ${meshCount}`);
      }
      if (hero.id === 'char_upmax') {
        assert.ok(rig.bodyRoot.getObjectByName('upmax_bike_L'), 'Upmax should include left transforming robot bike');
        assert.ok(rig.bodyRoot.getObjectByName('upmax_bike_R'), 'Upmax should include right transforming robot bike');
        assert.ok(meshCount >= 50, `Upmax should have goggles, vest, wrench, pistol & twin cyber-bikes, got ${meshCount}`);
      }
      if (hero.id === 'char_violet') {
        assert.ok(rig.joints.hairTail, 'Violet should expose twin-tails hairTail joint');
        assert.ok(rig.joints.cloakL && rig.joints.cloakR, 'Violet should expose split coattail joints');
        assert.ok(meshCount >= 45, `Violet should have twin-tails, jacket, corset, holster, boots & single pistol, got ${meshCount}`);
      }
      if (hero.id === 'char_windy') {
        assert.ok(rig.joints.hairTail, 'Windy should expose flowing bob curls hairTail joint');
        assert.ok(rig.joints.cloakL && rig.joints.cloakR, 'Windy should expose fluttering leaf overskirt joints');
        assert.ok(meshCount >= 45, `Windy should have floral wreath, capelet, leaf skirt, wind chime & winged boots, got ${meshCount}`);
      }
      if (hero.id === 'char_sakura') {
        assert.ok(rig.joints.hairTail, 'Sakura should expose high ponytail hairTail joint');
        assert.ok(rig.joints.cloakL && rig.joints.cloakR, 'Sakura should expose side tunic flap joints');
        assert.ok(meshCount >= 45, `Sakura should have ponytail, red sash, frog-button tunic, forearm/ankle wraps & martial shoes, got ${meshCount}`);
      }
    } finally {
      rig.dispose();
    }
  }
});
