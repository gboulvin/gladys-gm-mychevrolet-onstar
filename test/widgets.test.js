import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createFleet } from '../src/fleet.js';
import { VEHICLE_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { readyFleet, VIN } from './helpers.js';

const widget = WIDGETS[VEHICLE_STATUS_WIDGET];
const get = (gladys, fleet, settings = {}) => widget.get(gladys, { fleet, settings });

test('the content is rendered exactly as sent', async () => {
  const gladys = createFakeGladys();
  const { fleet } = await readyFleet(gladys);
  await fleet.refresh(VIN);
  assert.deepEqual(validateWidgetContent(await get(gladys, fleet)), []);
  assert.deepEqual(validateWidgetContent(await get(gladys, fleet, { vehicle: 'unknown' })), []);
});

test('the live tiles reference features the integration publishes', async () => {
  const gladys = createFakeGladys();
  const { fleet } = await readyFleet(gladys);
  const ids = new Set(fleet.buildDevices().flatMap((d) => d.features.map((f) => f.external_id)));
  const tiles = (await get(gladys, fleet)).components.filter((c) => c.device_feature);
  assert.ok(tiles.length > 0);
  for (const tile of tiles) assert.ok(ids.has(tile.device_feature));
});

test('without configuration the widget explains what to do', async () => {
  const gladys = createFakeGladys();
  const fleet = createFleet(gladys);
  const content = await get(gladys, fleet);
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components[0].type, 'text');
});

test('every button action is handled', async () => {
  const gladys = createFakeGladys();
  const { fleet, client } = await readyFleet(gladys);
  const buttons = (await get(gladys, fleet)).components.filter((c) => c.type === 'button');
  for (const { action } of buttons) {
    const message = await widget.action(gladys, {
      fleet,
      actionKey: action.key,
      params: action.params,
    });
    assert.ok(message.en.length <= 200);
  }
  assert.deepEqual(
    client.calls.map(([name]) => name),
    ['lockDoors', 'unlockDoors'],
  );
  await assert.rejects(widget.action(gladys, { fleet, actionKey: 'nope', params: {} }));
});

test('refreshWidgets nudges every widget', () => {
  const gladys = createFakeGladys();
  gladys.requestWidgetRefresh = (key) => (gladys.nudged ??= []).push(key);
  refreshWidgets(gladys);
  assert.deepEqual(gladys.nudged, [VEHICLE_STATUS_WIDGET]);
});
