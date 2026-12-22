import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { HERO_LIST } from './characterDatabase';
import { ALL_CHIBI_ANIMATION_STATES } from './chibiAnimations';
import { buildStylizedChibiHero, hasStylizedChibiUpgrade } from './chibiHeroBuilder';

test('All 34 ECLIPSE heroes have Stylized 3D Chibi Fantasy upgrades and 8 AnimationClips', () => {
  assert.equal(HERO_LIST.length, 34);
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
      if (hero.id === 'char_mico') {
        assert.ok(rig.bodyRoot.getObjectByName('mico_orb_pivot'), 'Mị Cơ should expose floating Vĩ Hồ Đan orb pivot');
        assert.ok(rig.bodyRoot.getObjectByName('mico_human_tails'), 'Mị Cơ should expose 9 human-form fox tails');
        assert.ok(rig.bodyRoot.getObjectByName('mico_fox_form'), 'Mị Cơ should expose toggleable Dạng Cáo spirit fox form');
        assert.ok(rig.bodyRoot.getObjectByName('mico_rune_ring'), 'Mị Cơ should expose Trận Pháp Anh Đào ground circle');
        assert.ok(meshCount >= 70, `Mị Cơ should have dual-form Human + 9-tailed Fox + Vĩ Hồ Đan parts, got ${meshCount}`);
      }
      if (hero.id === 'char_fishal') {
        assert.ok(rig.bodyRoot.getObjectByName('fishal_grimoire_pivot'), 'Fishal should expose Sách Ma Pháp Ký Tự I grimoire pivot');
        assert.ok(rig.bodyRoot.getObjectByName('fishal_raven_pivot'), 'Fishal should expose Quạ Đen Linh Hồn companion raven');
        assert.ok(rig.bodyRoot.getObjectByName('fishal_keys_pivot'), 'Fishal should expose orbiting ancient keys');
        assert.ok(rig.bodyRoot.getObjectByName('fishal_rune_ring'), 'Fishal should expose dark raven-eye ground rune ring');
        assert.ok(meshCount >= 65, `Fishal should have gothic dress, raven cloak, grimoire, raven companion & keys, got ${meshCount}`);
      }
      if (hero.id === 'char_taraa') {
        assert.ok(rig.bodyRoot.getObjectByName('taraa_hammer_pivot'), 'Taraa should expose ancient warhammer pivot');
        assert.ok(rig.bodyRoot.getObjectByName('taraa_rune_ring'), 'Taraa should expose lunar rune ground ring');
        assert.ok(rig.bodyRoot.getObjectByName('taraa_berserk_aura'), 'Taraa should expose toggleable Cuồng Chiến emerald flame aura');
        assert.ok(rig.joints.hairTail, 'Taraa should expose tribal feather braid hairTail joint');
        assert.ok(meshCount >= 55, `Taraa should have bronze armor, leather straps, tassets, warhammer & aura parts, got ${meshCount}`);
      }
      if (hero.id === 'char_payna') {
        assert.ok(rig.bodyRoot.getObjectByName('payna_centaur_body'), 'Payna should expose centaur deer hindquarters');
        assert.ok(rig.bodyRoot.getObjectByName('payna_staff_pivot'), 'Payna should expose Quyền Trượng Rừng Thiêng staff');
        assert.ok(rig.bodyRoot.getObjectByName('payna_owl_pivot'), 'Payna should expose Cú Linh Hồn companion owl');
        assert.ok(rig.bodyRoot.getObjectByName('payna_rune_ring'), 'Payna should expose sacred forest ground rune ring');
        assert.ok(rig.joints.hairTail, 'Payna should expose emerald hair tail joint');
        assert.ok(meshCount >= 65, `Payna should have centaur body, antlers, elf ears, staff, owl & rune parts, got ${meshCount}`);
      }
      if (hero.id === 'char_anna') {
        assert.ok(rig.bodyRoot.getObjectByName('anna_hourglass_pivot'), 'Anna should expose Đồng Hồ Cát Thời Gian pivot');
        assert.ok(rig.bodyRoot.getObjectByName('anna_lanterns_pivot'), 'Anna should expose orbiting golden fairy lanterns');
        assert.ok(rig.bodyRoot.getObjectByName('anna_rune_ring'), 'Anna should expose clockface rune ground ring');
        assert.ok(rig.joints.wingL && rig.joints.wingR, 'Anna should expose iridescent butterfly wings');
        assert.ok(rig.joints.hairTail, 'Anna should expose twin pigtails hairTail joint');
        assert.ok(meshCount >= 55, `Anna should have petal skirt, butterfly wings, hourglass, lanterns & clock ring parts, got ${meshCount}`);
      }
      if (hero.id === 'char_dolia') {
        assert.ok(rig.bodyRoot.getObjectByName('dolia_human_skirt'), 'Dolia should expose human-form flowing skirt');
        assert.ok(rig.bodyRoot.getObjectByName('dolia_mermaid_tail'), 'Dolia should expose toggleable mermaid tail');
        assert.ok(rig.bodyRoot.getObjectByName('dolia_water_blade'), 'Dolia should expose human-form water blade');
        assert.ok(rig.bodyRoot.getObjectByName('dolia_lotus_pivot'), 'Dolia should expose Đèn Hoa Hồ Sao Đêm lotus pivot');
        assert.ok(rig.bodyRoot.getObjectByName('dolia_water_ring'), 'Dolia should expose orbiting water ring');
        assert.ok(rig.bodyRoot.getObjectByName('dolia_rune_ring'), 'Dolia should expose starlight lake rune ring');
        assert.ok(rig.joints.hairTail, 'Dolia should expose wavy aqua hair tail joint');
        assert.ok(meshCount >= 50, `Dolia should have dual-form human/mermaid, lotus lantern, water ring & lake rune parts, got ${meshCount}`);
      }
      if (hero.id === 'char_azuzu') {
        assert.ok(rig.bodyRoot.getObjectByName('azuzu_boomerang_pivot'), 'Azuzu should expose Boomerang Lá Cây Thế Giới pivot');
        assert.ok(rig.bodyRoot.getObjectByName('azuzu_wind_ring'), 'Azuzu should expose swirling emerald leaf-wind ring');
        assert.ok(rig.bodyRoot.getObjectByName('azuzu_rune_ring'), 'Azuzu should expose forest rune ground circle');
        assert.ok(rig.joints.hairTail, 'Azuzu should expose articulated fluffy fox tail joint');
        assert.ok(meshCount >= 45, `Azuzu should have fox ears, tail, ranger vest, pouches, wraps, boomerang & wind ring parts, got ${meshCount}`);
      }
      if (hero.id === 'char_lunala') {
        assert.ok(rig.bodyRoot.getObjectByName('lunala_staff_pivot'), 'Lunala should expose Quyền Trượng Ánh Trăng staff');
        assert.ok(rig.bodyRoot.getObjectByName('lunala_mirror_pivot'), 'Lunala should expose Gương Bạc Nguyệt Ảnh mirror');
        assert.ok(rig.bodyRoot.getObjectByName('lunala_shields_pivot'), 'Lunala should expose orbiting hexagonal lunar shields');
        assert.ok(rig.bodyRoot.getObjectByName('lunala_rune_ring'), 'Lunala should expose moon rune ground circle');
        assert.ok(rig.joints.hairTail, 'Lunala should expose long silver hair tail joint');
        assert.ok(meshCount >= 45, `Lunala should have midnight gown, elf ears, crown, staff, mirror, shields & moon rune parts, got ${meshCount}`);
      }
      if (hero.id === 'char_teannas') {
        assert.ok(rig.bodyRoot.getObjectByName('teannas_bow_pivot'), 'Teannas should expose Cung Thần bow pivot');
        assert.ok(rig.bodyRoot.getObjectByName('teannas_aura_ring'), 'Teannas should expose orbiting emerald starlight aura ring');
        assert.ok(rig.bodyRoot.getObjectByName('teannas_rune_ring'), 'Teannas should expose World-Tree rune ground ring');
        assert.ok(rig.joints.wingL && rig.joints.wingR, 'Teannas should expose Spirit Queen translucent wings');
        assert.ok(rig.joints.hairTail, 'Teannas should expose long silver hair tail joint');
        assert.ok(meshCount >= 55, `Teannas should have royal emerald armor, antlers, wings, bow & rune parts, got ${meshCount}`);
      }
      if (hero.id === 'char_tienquan') {
        assert.ok(rig.bodyRoot.getObjectByName('tienquan_bich_nguyet_sword'), 'Tiên Quân should expose Bích Nguyệt Kiếm');
        assert.ok(rig.bodyRoot.getObjectByName('tienquan_hai_nhat_sword'), 'Tiên Quân should expose Hải Nhật Kiếm');
        assert.ok(rig.bodyRoot.getObjectByName('tienquan_guardian_pivot'), 'Tiên Quân should expose 3 orbiting Kiếm Tiên Hộ Thể');
        assert.ok(rig.bodyRoot.getObjectByName('tienquan_rune_ring'), 'Tiên Quân should expose celestial rune ground ring');
        assert.ok(rig.joints.cloakL && rig.joints.cloakR, 'Tiên Quân should expose flowing robe mantle joints');
        assert.ok(rig.joints.hairTail, 'Tiên Quân should expose long black hair tail joint');
        assert.ok(meshCount >= 65, `Tiên Quân should have white-gold robe, crown, twin swords, 3 guardian swords & rune ring, got ${meshCount}`);
      }
      if (hero.id === 'char_daitruc') {
        assert.ok(rig.bodyRoot.getObjectByName('daitruc_palm_ring'), 'Đại Trúc should expose golden Sanskrit palm mantra ring');
        assert.ok(rig.bodyRoot.getObjectByName('daitruc_cymbals_pivot'), 'Đại Trúc should expose orbiting brass Trập Chầu cymbals');
        assert.ok(rig.bodyRoot.getObjectByName('daitruc_rune_ring'), 'Đại Trúc should expose golden Lotus Mandala ground circle');
        assert.ok(rig.joints.cloakL && rig.joints.cloakR, 'Đại Trúc should expose flowing monk robe flaps');
        assert.ok(meshCount >= 55, `Đại Trúc should have muscular chest, saffron robe, prayer beads, palm ring, cymbals & lotus rune, got ${meshCount}`);
      }
      if (hero.id === 'char_daitien') {
        assert.ok(rig.bodyRoot.getObjectByName('daitien_brush_pivot'), 'Đại Tiên should expose Bút Thư Pháp Linh Khí');
        assert.ok(rig.bodyRoot.getObjectByName('daitien_scroll_pivot'), 'Đại Tiên should expose Dải Giấy Văn Tự Cổ');
        assert.ok(rig.bodyRoot.getObjectByName('daitien_scripts_pivot'), 'Đại Tiên should expose 3 orbiting ancient script seals');
        assert.ok(rig.bodyRoot.getObjectByName('daitien_inkstone_pivot'), 'Đại Tiên should expose floating Nghiên Mực Thiên Đạo');
        assert.ok(rig.bodyRoot.getObjectByName('daitien_rune_ring'), 'Đại Tiên should expose celestial calligraphy rune ring');
        assert.ok(rig.joints.cloakL && rig.joints.cloakR, 'Đại Tiên should expose flowing imperial scholar robe flaps');
        assert.ok(rig.joints.hairTail, 'Đại Tiên should expose long silver hair tail joint');
        assert.ok(meshCount >= 55, `Đại Tiên should have imperial white-gold robe, jade crown, goatee, brush, scroll, inkstone & script seals, got ${meshCount}`);
      }
      if (hero.id === 'char_vuonglam') {
        assert.ok(rig.bodyRoot.getObjectByName('vuonglam_main_sword'), 'Vương Lâm should expose main Tiên Kiếm');
        assert.ok(rig.bodyRoot.getObjectByName('vuonglam_flying_swords_pivot'), 'Vương Lâm should expose 3 orbiting flying spirit swords');
        assert.ok(rig.bodyRoot.getObjectByName('vuonglam_rune_ring'), 'Vương Lâm should expose hexagram Tru Tiên rune circle');
        assert.ok(rig.joints.cloakL && rig.joints.cloakR, 'Vương Lâm should expose wind-swept split coat tails');
        assert.ok(rig.joints.hairTail, 'Vương Lâm should expose high black ponytail joint');
        assert.ok(meshCount >= 55, `Vương Lâm should have immortal robe, jade gourd, main sword, 3 flying swords & rune circle, got ${meshCount}`);
      }
      if (hero.id === 'char_taythi') {
        assert.ok(rig.bodyRoot.getObjectByName('taythi_glazed_lotus'), 'Tây Thi should expose Pháp khí Hoa Lưu Ly');
        assert.ok(rig.bodyRoot.getObjectByName('taythi_water_aura_pivot'), 'Tây Thi should expose swirling water-ribbon aura');
        assert.ok(rig.bodyRoot.getObjectByName('taythi_rune_ring'), 'Tây Thi should expose glazed-lotus mandala rune ring');
        assert.ok(rig.joints.cloakL && rig.joints.cloakR, 'Tây Thi should expose flowing celestial silk ribbons');
        assert.ok(rig.joints.hairTail, 'Tây Thi should expose long flowing hair joint');
        assert.ok(meshCount >= 50, `Tây Thi should have layered aqua Hanfu, lotus crown, Hoa Lưu Ly, water aura & rune circle, got ${meshCount}`);
      }
    } finally {
      rig.dispose();
    }
  }
});
