import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BUILT_IN_TRACKS,
  resolveEffectiveTrackId,
} from './musicEngine';
import {
  createMemoryMusicAdapter,
  deleteMusicTrack,
  formatByteSize,
  formatTrackDuration,
  isSupportedAudioFile,
  loadAllMusicTracks,
  saveMusicTrack,
  stripAudioExtension,
} from './musicStorage';

test('Music library helpers validate audio files, strip extensions, and format durations/sizes', () => {
  assert.equal(isSupportedAudioFile({ name: 'theme.mp3', type: 'audio/mpeg', size: 1024 }), true);
  assert.equal(isSupportedAudioFile({ name: 'battle.wav', type: '', size: 2048 }), true);
  assert.equal(isSupportedAudioFile({ name: 'custom.ogg', type: 'audio/ogg', size: 4096 }), true);
  assert.equal(isSupportedAudioFile({ name: 'notes.txt', type: 'text/plain', size: 100 }), false);
  assert.equal(isSupportedAudioFile({ name: 'empty.mp3', type: 'audio/mpeg', size: 0 }), false);
  assert.equal(stripAudioExtension('Nhạc Chiến Đấu.mp3'), 'Nhạc Chiến Đấu');
  assert.equal(formatTrackDuration(125), '2:05');
  assert.equal(formatTrackDuration(0), '--:--');
  assert.equal(formatByteSize(2048), '2 KB');
  assert.equal(formatByteSize(2 * 1024 * 1024), '2.0 MB');
});

test('Built-in soundtrack resolves auto lobby vs battle tracks and preserves custom IDs', () => {
  assert.equal(BUILT_IN_TRACKS.length, 5);
  assert.equal(resolveEffectiveTrackId('bgm_auto', 'LOBBY'), 'bgm_citadel');
  assert.equal(resolveEffectiveTrackId('bgm_auto', 'BATTLE'), 'bgm_battle');
  assert.equal(resolveEffectiveTrackId('bgm_celestial', 'BATTLE'), 'bgm_celestial');
  assert.equal(resolveEffectiveTrackId('custom_123', 'LOBBY'), 'custom_123');
});

test('Custom music memory adapter saves, lists, and deletes uploaded tracks cleanly', async () => {
  const adapter = createMemoryMusicAdapter();
  const sampleBuf = new Uint8Array([1, 2, 3, 4, 5, 6]).buffer;

  assert.equal(
    await saveMusicTrack(
      {
        id: 't1',
        title: 'Chiến Ca',
        fileName: 'chien_ca.mp3',
        mimeType: 'audio/mpeg',
        byteLength: sampleBuf.byteLength,
        durationSec: 180,
        addedAt: 1000,
        buffer: sampleBuf,
      },
      adapter
    ),
    true
  );

  // Reject empty buffer
  assert.equal(
    await saveMusicTrack(
      {
        id: 't_bad',
        title: 'Bad',
        fileName: 'bad.mp3',
        mimeType: 'audio/mpeg',
        byteLength: 0,
        durationSec: 0,
        addedAt: 2000,
        buffer: new ArrayBuffer(0),
      },
      adapter
    ),
    false
  );

  const list = await loadAllMusicTracks(adapter);
  assert.equal(list.length, 1);
  assert.equal(list[0].title, 'Chiến Ca');
  assert.equal(list[0].byteLength, 6);

  assert.equal(await deleteMusicTrack('t1', adapter), true);
  assert.equal((await loadAllMusicTracks(adapter)).length, 0);
});
