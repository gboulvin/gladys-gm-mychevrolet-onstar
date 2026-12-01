// -----------------------------------------------------------------------------
// Scene actions (manifest `scene_actions`), keyed by the manifest key.
// Scene TRIGGERS are fired by the fleet (src/fleet.js) on state transitions.
// A thrown error fails this action only: the scene logs it and continues.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'scenes' });

function vinOrThrow(fleet, externalId) {
  const vin = fleet.vinOf(externalId);
  if (!vin) {
    throw new Error(`Unknown vehicle ${externalId}`);
  }
  return vin;
}

const command =
  (commandKey) =>
  async (fleet, { fields }) => {
    logger.info(`Scene action ${commandKey}`);
    await fleet.run(vinOrThrow(fleet, fields.vehicle), commandKey);
    return { success: true };
  };

export const SCENE_ACTIONS = {
  async refresh_vehicle(fleet, { fields }) {
    logger.info('Scene action refresh_vehicle');
    const snapshot = await fleet.refresh(vinOrThrow(fleet, fields.vehicle));
    return { success: true, battery_level: snapshot.batteryLevel ?? 0 };
  },
  lock_doors: command('lock_doors'),
  unlock_doors: command('unlock_doors'),
  start_climate: command('start_climate'),
  stop_climate: command('stop_climate'),
  flash_lights: command('flash_lights'),
};
