import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { CHARGING_CHANGED_TRIGGER, LOW_BATTERY_TRIGGER } from '../src/fleet.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { readyFleet, VIN } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const declaration = (list, key) => manifest[list].find((entry) => entry.key === key);

test('every scene action runs its command and returns declared outputs', async () => {
  for (const key of Object.keys(SCENE_ACTIONS)) {
    const gladys = createFakeGladys();
    const { fleet, client } = await readyFleet(gladys);
    const out = await SCENE_ACTIONS[key](fleet, {
      fields: { vehicle: gladys.externalIds('vehicle', VIN).device },
    });
    const declared = declaration('scene_actions', key).outputs.map((o) => o.key);
    for (const outKey of Object.keys(out)) assert.ok(declared.includes(outKey), `${key}.${outKey}`);
    assert.equal(out.success, true);
    if (key !== 'refresh_vehicle') assert.equal(client.calls.length, 1, key);
  }
});

test('a scene action on an unknown vehicle fails', async () => {
  const gladys = createFakeGladys();
  const { fleet } = await readyFleet(gladys);
  await assert.rejects(SCENE_ACTIONS.lock_doors(fleet, { fields: { vehicle: 'nope' } }));
});

test('charging_changed fires on a transition only, with declared keys', async () => {
  const gladys = createFakeGladys();
  const { fleet, client } = await readyFleet(gladys);
  await fleet.refresh(VIN);
  assert.equal(gladys.fake.sceneEvents.length, 0, 'first read is not a transition');
  await fleet.refresh(VIN);
  assert.equal(gladys.fake.sceneEvents.length, 0, 'no change, no event');
  client.snapshot.charging = true;
  await fleet.refresh(VIN);
  assert.equal(gladys.fake.sceneEvents.length, 1);
  const [event] = gladys.fake.sceneEvents;
  assert.equal(event.key, CHARGING_CHANGED_TRIGGER);
  assert.equal(event.data.state, 'started');
  const allowed = [
    ...declaration('scene_triggers', event.key).fields,
    ...declaration('scene_triggers', event.key).variables,
  ].map((f) => f.key);
  for (const key of Object.keys(event.data)) assert.ok(allowed.includes(key), key);
});

test('low_battery fires once when the level crosses the threshold', async () => {
  const gladys = createFakeGladys();
  const { fleet, client } = await readyFleet(gladys);
  await fleet.refresh(VIN);
  client.snapshot.batteryLevel = 19;
  await fleet.refresh(VIN);
  client.snapshot.batteryLevel = 15;
  await fleet.refresh(VIN);
  const low = gladys.fake.sceneEvents.filter((e) => e.key === LOW_BATTERY_TRIGGER);
  assert.equal(low.length, 1);
  assert.equal(low[0].data.battery_level, 19);
});
