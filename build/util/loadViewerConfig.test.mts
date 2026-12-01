import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import { pathToFileURL } from 'node:url';
import { loadViewerConfig } from './loadViewerConfig.mjs';

const config = {
  title: 'View',
  latitude: 1,
  longitude: 2,
  altitude: 3,
  northYaw: 4,
  elevation: 10,
  extra: 'preserved',
  markers: [{ pitch: 0, yaw: 1, text: 'Marker', extra: true }],
};

test('loadViewerConfig preserves extra fields and fills defaults', async () => {
  const dir = await fs.mkdtemp(`${os.tmpdir()}/viewer-config-`);
  const file = pathToFileURL(`${dir}/config.json`);
  try {
    await fs.writeFile(file, JSON.stringify(config));
    const result = await loadViewerConfig(file);
    assert.deepEqual(result, {
      ...config,
      altitude: 40,
      initPitch: 0,
      initYaw: 0,
      initHfov: 30,
      markers: [{ ...config.markers[0], id: 'hs-1' }],
    });
    assert.deepEqual(JSON.parse(await fs.readFile(file, 'utf8')), result);
    await fs.writeFile(file, JSON.stringify({ ...config, markers: undefined }));
    assert.deepEqual((await loadViewerConfig(file)).markers, []);
    for (const invalid of [
      { elevation: null },
      { initPitch: '0' },
      { markers: null },
      { markers: [{ pitch: 0, yaw: 0, text: 'x', id: 1 }] },
    ]) {
      await fs.writeFile(file, JSON.stringify({ ...config, ...invalid }));
      await assert.rejects(loadViewerConfig(file));
    }
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});
