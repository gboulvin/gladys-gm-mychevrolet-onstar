import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildVehicleDevice, featureExternalId, FEATURE } from '../src/devices/vehicle.js';
import { createPoller } from '../src/devices/index.js';
import { readyFleet, fakeClient, VIN } from './helpers.js';

const vehicle = { vin: VIN, name: 'Chevrolet Bolt EV 2022' };

test('the external id is built from the VIN', () => {
  const gladys = createFakeGladys();
  assert.equal(
    buildVehicleDevice(gladys, vehicle).external_id,
    gladys.externalIds('vehicle', VIN).device,
  );
});

test('Gladys accepts the discovery payload', async () => {
  const gladys = createFakeGladys();
  const { fleet } = await readyFleet(gladys);
  await gladys.publishDiscoveredDevices(fleet.buildDevices());
  assert.equal(gladys.fake.discoveredDevices.length, 1);
});

test('every feature carries the columns Gladys needs to create it', () => {
  const gladys = createFakeGladys();
  for (const feature of buildVehicleDevice(gladys, vehicle).features) {
    assert.ok(feature.name, `${feature.external_id}: name`);
    assert.ok(Number.isFinite(feature.min) && Number.isFinite(feature.max));
    assert.ok(feature.min <= feature.max);
    assert.equal(typeof feature.read_only, 'boolean');
    assert.equal(typeof feature.has_feedback, 'boolean');
  }
});

test('the device is polled once a minute', () => {
  const device = buildVehicleDevice(createFakeGladys(), vehicle);
  assert.equal(device.poll_frequency, DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
});

test('the poller publishes the states and honours the user interval', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1_000_000 });
  const gladys = createFakeGladys();
  const { fleet } = await readyFleet(gladys);
  const poll = createPoller();
  const device = { external_id: gladys.externalIds('vehicle', VIN).device };
  const config = { poll_frequency: 300 };
  assert.equal(await poll(fleet, device, config), true);
  assert.equal(gladys.fake.lastState(featureExternalId(gladys, VIN, FEATURE.BATTERY_LEVEL)), 80);
  t.mock.timers.tick(60_000);
  assert.equal(await poll(fleet, device, config), false, 'too early');
  t.mock.timers.tick(250_000);
  assert.equal(await poll(fleet, device, config), true);
});

test('the poller ignores an unknown device', async () => {
  const gladys = createFakeGladys();
  const { fleet } = await readyFleet(gladys);
  assert.equal(await createPoller()(fleet, { external_id: 'nope' }, { poll_frequency: 60 }), false);
});

test('onSetValue style commands run the lock and climate commands', async () => {
  const gladys = createFakeGladys();
  const { fleet, client } = await readyFleet(gladys, fakeClient());
  const ids = gladys.externalIds('vehicle', VIN);
  await fleet.setValue(VIN, { external_id: ids.feature(FEATURE.LOCK) }, 1);
  await fleet.setValue(VIN, { external_id: ids.feature(FEATURE.CLIMATE) }, 0);
  assert.deepEqual(client.calls, [
    ['lockDoors', VIN],
    ['stopClimate', VIN],
  ]);
  assert.equal(gladys.fake.lastState(ids.feature(FEATURE.LOCK)), 1);
  await assert.rejects(fleet.setValue(VIN, { external_id: ids.feature(FEATURE.ODOMETER) }, 1));
});

test('an unconfigured fleet refuses to load vehicles', async () => {
  const { createFleet } = await import('../src/fleet.js');
  const fleet = createFleet(createFakeGladys());
  assert.equal(fleet.configure({ access_token: '' }), false);
  await assert.rejects(fleet.loadVehicles(), /Not configured/);
});
