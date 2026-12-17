import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearAllGlbModels,
  createMemoryGlbAdapter,
  deleteGlbModel,
  loadAllGlbModels,
  saveGlbModel,
  type GlbStorageAdapter,
} from './glbStorage';

test('GLB storage persists, reloads, updates, and deletes custom hero models', async () => {
  const adapter = createMemoryGlbAdapter();
  const sampleA = new Uint8Array([0x67, 0x6c, 0x54, 0x46, 1, 2, 3, 4]).buffer;
  const sampleB = new Uint8Array([0x67, 0x6c, 0x54, 0x46, 9, 8, 7, 6]).buffer;

  const savedA = await saveGlbModel(
    {
      templateId: 'char_alan',
      fileName: 'alan_custom.glb',
      byteLength: sampleA.byteLength,
      updatedAt: 1000,
      buffer: sampleA,
    },
    adapter
  );
  assert.equal(savedA, true);

  const savedB = await saveGlbModel(
    {
      templateId: 'char_ayumi',
      fileName: 'ayumi.glb',
      byteLength: sampleB.byteLength,
      updatedAt: 2000,
      buffer: sampleB,
    },
    adapter
  );
  assert.equal(savedB, true);

  const loaded = await loadAllGlbModels(adapter);
  assert.equal(loaded.length, 2);
  const alanRec = loaded.find((r) => r.templateId === 'char_alan');
  assert.ok(alanRec);
  assert.equal(alanRec.fileName, 'alan_custom.glb');
  assert.deepEqual(Array.from(new Uint8Array(alanRec.buffer)), [0x67, 0x6c, 0x54, 0x46, 1, 2, 3, 4]);

  await deleteGlbModel('char_alan', adapter);
  const afterDelete = await loadAllGlbModels(adapter);
  assert.equal(afterDelete.length, 1);
  assert.equal(afterDelete[0].templateId, 'char_ayumi');

  await clearAllGlbModels(adapter);
  assert.equal((await loadAllGlbModels(adapter)).length, 0);
});

test('GLB storage rejects empty buffers and degrades gracefully if IndexedDB fails', async () => {
  const adapter = createMemoryGlbAdapter();
  const emptySaved = await saveGlbModel(
    {
      templateId: 'char_alan',
      fileName: 'empty.glb',
      byteLength: 0,
      updatedAt: 1000,
      buffer: new ArrayBuffer(0),
    },
    adapter
  );
  assert.equal(emptySaved, false);

  const brokenAdapter: GlbStorageAdapter = {
    async getAll() {
      throw new Error('Quota exceeded');
    },
    async put() {
      throw new Error('Quota exceeded');
    },
    async delete() {
      throw new Error('DB locked');
    },
    async clear() {
      throw new Error('DB locked');
    },
  };

  assert.equal(await saveGlbModel({ templateId: 'char_alan', fileName: 'x.glb', byteLength: 4, updatedAt: 1, buffer: new ArrayBuffer(4) }, brokenAdapter), false);
  assert.deepEqual(await loadAllGlbModels(brokenAdapter), []);
  assert.equal(await deleteGlbModel('char_alan', brokenAdapter), false);
});
