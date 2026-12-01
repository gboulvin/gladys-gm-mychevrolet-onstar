// Test doubles: a GM client that never touches the network.
import { createFleet } from '../src/fleet.js';
import { normalizeConfig } from '../src/config.js';

export const VIN = '1G1FY6S0XL4000001';

export function fakeClient(overrides = {}) {
  const calls = [];
  const snapshot = {
    batteryLevel: 80,
    rangeKm: 300,
    charging: false,
    plugged: false,
    odometerKm: 12345,
    tirePressure: { lf: 240, rf: 241, lr: 238, rr: 239 },
  };
  const client = {
    calls,
    snapshot,
    listVehicles: async () => [{ vin: VIN, name: 'Chevrolet Bolt EV 2022' }],
    diagnostics: async () => ({
      ...client.snapshot,
      tirePressure: { ...client.snapshot.tirePressure },
    }),
    ...overrides,
  };
  for (const name of ['lockDoors', 'unlockDoors', 'startClimate', 'stopClimate', 'flashLights']) {
    client[name] ??= async (vin) => {
      calls.push([name, vin]);
    };
  }
  return client;
}

export async function readyFleet(gladys, client = fakeClient()) {
  const fleet = createFleet(gladys, { clientFactory: () => client });
  fleet.configure(normalizeConfig({ access_token: 'token', onstar_pin: '1234' }));
  await fleet.loadVehicles();
  return { fleet, client };
}
