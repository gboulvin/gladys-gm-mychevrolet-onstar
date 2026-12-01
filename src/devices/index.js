// -----------------------------------------------------------------------------
// Device dispatch helpers: the vehicles are discovered from the GM account
// (see src/fleet.js), so there is no static device registry.
// -----------------------------------------------------------------------------

import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';

// Gladys' poll ticks drift by a few milliseconds: a read due within the next
// half-minute runs now, so a 300 s interval does not slip to 360 s.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

/**
 * Create the `onPoll` dispatcher: refresh the polled vehicle, at the interval
 * the user chose (`poll_frequency`, seconds). Gladys polls once a minute at
 * most, so slower intervals are applied by skipping the polls in between.
 * Resolves `true` when the vehicle was read, `false` when skipped.
 */
export function createPoller() {
  const lastReads = new Map();
  return async function pollDevice(fleet, device, config) {
    const vin = fleet.vinOf(device.external_id);
    if (!vin) {
      return false;
    }
    const now = Date.now();
    const lastRead = lastReads.get(vin);
    if (
      lastRead !== undefined &&
      now - lastRead < config.poll_frequency * 1000 - POLL_TOLERANCE_MS
    ) {
      return false;
    }
    await fleet.refresh(vin);
    lastReads.set(vin, now);
    return true;
  };
}
