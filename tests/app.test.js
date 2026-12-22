import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../backend/src/app.js';

async function withServer(callback) {
  const server = createApp().listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address();
  try { await callback(`http://127.0.0.1:${port}`); } finally { server.close(); }
}

test('health endpoint reports a running service', async () => {
  await withServer(async (base) => {
    const response = await fetch(`${base}/api/health`);
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.ok, true);
    assert.equal(body.service, 'zelqio');
  });
});

test('public config never exposes secret values', async () => {
  await withServer(async (base) => {
    const response = await fetch(`${base}/api/config`);
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(typeof body.config.providers.gemini, 'boolean');
    assert.equal(JSON.stringify(body).includes('API_KEY'), false);
    assert.equal(JSON.stringify(body).includes('SERVICE_ROLE'), false);
  });
});
