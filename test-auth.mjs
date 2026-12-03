import test from 'node:test';
import assert from 'node:assert/strict';
import { stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

test('only authenticated visitors can receive the generator page', async () => {
  const serverPath = new URL('./server.mjs', import.meta.url);
  await assert.doesNotReject(() => stat(serverPath), 'the protected server should be part of the deploy bundle');
  const { createPrivateServer } = await import('./server.mjs');
  const server = createPrivateServer({
    htmlPath: fileURLToPath(new URL('./generateur-autonome.html', import.meta.url)),
    username: 'test-user',
    password: 'a-strong-test-password-42',
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const address = server.address();
  const baseUrl = 'http://127.0.0.1:' + address.port;
  const authorization = 'Basic ' + Buffer.from('test-user:a-strong-test-password-42').toString('base64');

  try {
    const health = await fetch(baseUrl + '/healthz');
    assert.equal(health.status, 200);

    const anonymous = await fetch(baseUrl + '/');
    assert.equal(anonymous.status, 401);
    assert.equal(anonymous.headers.get('cache-control'), 'no-store');

    const denied = await fetch(baseUrl + '/', { headers: { authorization: 'Basic ' + Buffer.from('test-user:wrong-password').toString('base64') } });
    assert.equal(denied.status, 401);

    const allowed = await fetch(baseUrl + '/', { headers: { authorization } });
    assert.equal(allowed.status, 200);
    assert.match(await allowed.text(), /embedded-database-platinum/);
    assert.equal((await fetch(baseUrl + '/data/platinum-fr/data.json', { headers: { authorization } })).status, 404);
  } finally {
    server.closeAllConnections?.();
    await new Promise(resolve => server.close(resolve));
  }
});
