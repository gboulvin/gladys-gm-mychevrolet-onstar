import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGmClient, parseDiagnostics, GmApiError } from '../src/gm/client.js';
import { VIN } from './helpers.js';

const json = (status, body) => ({ status, ok: status < 400, json: async () => body });

const diag = (elements) => ({
  commandResponse: {
    status: 'success',
    body: { diagnosticResponse: [{ name: 'EV', diagnosticElement: elements }] },
  },
});

test('parseDiagnostics maps the items and leaves missing ones null', () => {
  const snapshot = parseDiagnostics(
    diag([
      { name: 'EV BATTERY LEVEL', value: '64' },
      { name: 'EV CHARGE STATE', value: 'charging' },
      { name: 'EV PLUG STATE', value: 'plugged' },
      { name: 'TIRE PRESSURE LF', value: '240.5' },
    ]),
  );
  assert.equal(snapshot.batteryLevel, 64);
  assert.equal(snapshot.charging, true);
  assert.equal(snapshot.plugged, true);
  assert.equal(snapshot.tirePressure.lf, 240.5);
  assert.equal(snapshot.rangeKm, null);
  assert.equal(snapshot.tirePressure.rr, null);
});

test('listVehicles sends the bearer token and normalizes the vehicles', async () => {
  let seen;
  const client = createGmClient({
    accessToken: 'secret-token',
    fetchImpl: async (url, init) => {
      seen = { url, init };
      return json(200, { vehicles: { vehicle: [{ vin: VIN, make: 'Chevrolet', model: 'Bolt' }] } });
    },
  });
  assert.deepEqual(await client.listVehicles(), [{ vin: VIN, name: 'Chevrolet Bolt' }]);
  assert.equal(seen.init.headers.Authorization, 'Bearer secret-token');
});

test('a refused token raises a GmApiError that does not leak the token', async () => {
  const client = createGmClient({
    accessToken: 'secret-token',
    fetchImpl: async () => json(401, {}),
  });
  await assert.rejects(client.listVehicles(), (err) => {
    assert.ok(err instanceof GmApiError);
    assert.ok(!err.message.includes('secret-token'));
    return true;
  });
});

test('a command polls the status URL until the vehicle answers', async () => {
  const answers = [
    json(200, { commandResponse: { status: 'inProgress', url: 'https://api.gm.com/status/1' } }),
    json(200, { commandResponse: { status: 'inProgress', url: 'https://api.gm.com/status/1' } }),
    json(200, { commandResponse: { status: 'success' } }),
  ];
  const urls = [];
  const client = createGmClient({
    accessToken: 't',
    pin: '1234',
    sleep: async () => {},
    fetchImpl: async (url) => {
      urls.push(url);
      return answers.shift();
    },
  });
  await client.lockDoors(VIN);
  assert.equal(urls.length, 3);
  assert.ok(urls[0].endsWith(`/vehicles/${VIN}/commands/lockDoor`));
});

test('a failed command rejects', async () => {
  const client = createGmClient({
    accessToken: 't',
    fetchImpl: async () => json(200, { commandResponse: { status: 'failure' } }),
  });
  await assert.rejects(client.flashLights(VIN), GmApiError);
});

test('every request to GM carries a deadline', async () => {
  const signals = [];
  const client = createGmClient({
    accessToken: 'secret-token',
    sleep: async () => {},
    fetchImpl: async (url, init) => {
      signals.push(init.signal);
      return signals.length === 1
        ? json(200, {
            commandResponse: { status: 'inProgress', url: 'https://api.gm.com/status/1' },
          })
        : json(200, diag([{ name: 'EV BATTERY LEVEL', value: '50' }]));
    },
  });
  await client.diagnostics(VIN);
  assert.equal(signals.length, 2);
  for (const signal of signals) assert.ok(signal instanceof AbortSignal);
});
