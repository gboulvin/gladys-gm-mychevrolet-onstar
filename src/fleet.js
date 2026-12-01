// -----------------------------------------------------------------------------
// The fleet: the vehicles of the GM account, the last known state of each and
// every operation on them. Devices, scene actions and widgets all go through
// here, so a command is written once.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { createGmClient } from './gm/client.js';
import {
  FEATURE,
  buildVehicleDevice,
  featureExternalId,
  snapshotStates,
  vehicleExternalId,
} from './devices/vehicle.js';

const logger = createLogger({ name: 'fleet' });

export const CHARGING_CHANGED_TRIGGER = 'charging_changed';
export const LOW_BATTERY_TRIGGER = 'low_battery';
export const LOW_BATTERY_THRESHOLD = 20;

// Scene / widget commands: what is called on the client, and the state to
// publish on the command feature once the vehicle accepted it.
export const COMMANDS = {
  lock_doors: { call: 'lockDoors', feature: FEATURE.LOCK, state: 1 },
  unlock_doors: { call: 'unlockDoors', feature: FEATURE.LOCK, state: 0 },
  start_climate: { call: 'startClimate', feature: FEATURE.CLIMATE, state: 1 },
  stop_climate: { call: 'stopClimate', feature: FEATURE.CLIMATE, state: 0 },
  flash_lights: { call: 'flashLights' },
};

export function createFleet(gladys, { clientFactory = createGmClient } = {}) {
  let client = null;
  let vehicles = [];
  const snapshots = new Map();
  const lockedState = new Map();

  const find = (vin) => vehicles.find((vehicle) => vehicle.vin === vin);

  function requireClient() {
    if (!client) {
      throw new Error('Not configured: set the GM access token first.');
    }
    return client;
  }

  async function fireTriggers(vin, previous, current) {
    if (!previous) {
      return; // first read: not a transition
    }
    const vehicle = vehicleExternalId(gladys, vin);
    if (
      previous.charging !== null &&
      current.charging !== null &&
      previous.charging !== current.charging
    ) {
      await gladys.publishSceneEvent(CHARGING_CHANGED_TRIGGER, {
        vehicle,
        state: current.charging ? 'started' : 'stopped',
        battery_level: current.batteryLevel ?? 0,
      });
    }
    // Fire on the crossing only, never on every poll below the threshold.
    if (
      current.batteryLevel !== null &&
      current.batteryLevel <= LOW_BATTERY_THRESHOLD &&
      (previous.batteryLevel === null || previous.batteryLevel > LOW_BATTERY_THRESHOLD)
    ) {
      await gladys.publishSceneEvent(LOW_BATTERY_TRIGGER, {
        vehicle,
        battery_level: current.batteryLevel,
      });
    }
  }

  return {
    // (Re)build the client from the configuration; false when not configured.
    configure(config) {
      client = config.access_token
        ? clientFactory({ accessToken: config.access_token, pin: config.onstar_pin })
        : null;
      return client !== null;
    },
    isConfigured: () => client !== null,

    async loadVehicles() {
      vehicles = await requireClient().listVehicles();
      return vehicles;
    },
    vehicles: () => vehicles,
    buildDevices: () => vehicles.map((vehicle) => buildVehicleDevice(gladys, vehicle)),
    vinOf(externalId) {
      return vehicles.find((vehicle) => vehicleExternalId(gladys, vehicle.vin) === externalId)?.vin;
    },
    snapshot: (vin) => snapshots.get(vin),
    isLocked: (vin) => lockedState.get(vin),

    async refresh(vin) {
      if (!find(vin)) {
        throw new Error(`Unknown vehicle ${vin}`);
      }
      const current = await requireClient().diagnostics(vin);
      const previous = snapshots.get(vin);
      snapshots.set(vin, current);
      const states = snapshotStates(gladys, vin, current);
      if (states.length > 0) {
        await gladys.publishStates(states);
      }
      await fireTriggers(vin, previous, current);
      return current;
    },

    async run(vin, commandKey) {
      const command = COMMANDS[commandKey];
      if (!command || !find(vin)) {
        throw new Error(`Unknown command or vehicle: ${commandKey} / ${vin}`);
      }
      logger.info(`Command ${commandKey}`);
      await requireClient()[command.call](vin);
      if (command.feature) {
        if (command.feature === FEATURE.LOCK) {
          lockedState.set(vin, command.state === 1);
        }
        await gladys.publishState(featureExternalId(gladys, vin, command.feature), command.state);
      }
    },

    // Gladys command on a feature (the user flips the lock or climate toggle).
    async setValue(vin, feature, value) {
      const ids = gladys.externalIds('vehicle', vin);
      const byFeature = {
        [ids.feature(FEATURE.LOCK)]: value ? 'lock_doors' : 'unlock_doors',
        [ids.feature(FEATURE.CLIMATE)]: value ? 'start_climate' : 'stop_climate',
      };
      const commandKey = byFeature[feature.external_id];
      if (!commandKey) {
        throw new Error(`Feature ${feature.external_id} is read-only`);
      }
      await this.run(vin, commandKey);
    },
  };
}
