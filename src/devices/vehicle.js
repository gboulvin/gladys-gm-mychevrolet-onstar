// -----------------------------------------------------------------------------
// Device type: VEHICLE (one Gladys device per vehicle of the GM account).
//
// The platform id is the VIN, the one stable identifier GM gives a vehicle.
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES as CATEGORY,
  DEVICE_FEATURE_TYPES as TYPE,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';

export const DEVICE_TYPE = 'vehicle';

// Feature keys: forever (Gladys keys history and scenes on them).
export const FEATURE = {
  BATTERY_LEVEL: 'battery-level',
  RANGE: 'range',
  CHARGING: 'charging',
  PLUGGED: 'plugged',
  ODOMETER: 'odometer',
  TIRE_LF: 'tire-pressure-lf',
  TIRE_RF: 'tire-pressure-rf',
  TIRE_LR: 'tire-pressure-lr',
  TIRE_RR: 'tire-pressure-rr',
  LOCK: 'lock',
  CLIMATE: 'climate',
};

export const vehicleExternalId = (gladys, vin) => gladys.externalIds(DEVICE_TYPE, vin).device;

export const featureExternalId = (gladys, vin, key) =>
  gladys.externalIds(DEVICE_TYPE, vin).feature(key);

const sensor = (ids, key, name, category, type, unit, min, max) => ({
  name,
  external_id: ids.feature(key),
  category,
  type,
  unit,
  min,
  max,
  read_only: true,
  has_feedback: false,
  keep_history: true,
});

const tire = (ids, key, name) =>
  sensor(
    ids,
    key,
    name,
    CATEGORY.ELECTRICAL_VEHICLE_STATE,
    TYPE.ELECTRICAL_VEHICLE_STATE.TIRE_PRESSURE,
    DEVICE_FEATURE_UNITS.KILO_PASCAL,
    0,
    600,
  );

export function buildVehicleDevice(gladys, vehicle) {
  const ids = gladys.externalIds(DEVICE_TYPE, vehicle.vin);
  const binarySensor = (key, name, category, type) =>
    sensor(ids, key, name, category, type, undefined, 0, 1);
  return {
    name: vehicle.name,
    external_id: ids.device,
    // Polled once a minute by Gladys; the user's interval is applied by the
    // poll dispatcher (see createPoller in ./index.js).
    should_poll: true,
    poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
    features: [
      sensor(
        ids,
        FEATURE.BATTERY_LEVEL,
        'Battery level',
        CATEGORY.ELECTRICAL_VEHICLE_BATTERY,
        TYPE.ELECTRICAL_VEHICLE_BATTERY.BATTERY_LEVEL,
        DEVICE_FEATURE_UNITS.PERCENT,
        0,
        100,
      ),
      sensor(
        ids,
        FEATURE.RANGE,
        'Electric range',
        CATEGORY.ELECTRICAL_VEHICLE_BATTERY,
        TYPE.ELECTRICAL_VEHICLE_BATTERY.BATTERY_RANGE_ESTIMATE,
        DEVICE_FEATURE_UNITS.KM,
        0,
        1000,
      ),
      binarySensor(
        FEATURE.CHARGING,
        'Charging',
        CATEGORY.ELECTRICAL_VEHICLE_CHARGE,
        TYPE.ELECTRICAL_VEHICLE_CHARGE.CHARGE_ON,
      ),
      binarySensor(
        FEATURE.PLUGGED,
        'Plugged in',
        CATEGORY.ELECTRICAL_VEHICLE_CHARGE,
        TYPE.ELECTRICAL_VEHICLE_CHARGE.PLUGGED,
      ),
      sensor(
        ids,
        FEATURE.ODOMETER,
        'Odometer',
        CATEGORY.ELECTRICAL_VEHICLE_STATE,
        TYPE.ELECTRICAL_VEHICLE_STATE.ODOMETER,
        DEVICE_FEATURE_UNITS.KM,
        0,
        10_000_000,
      ),
      tire(ids, FEATURE.TIRE_LF, 'Tire pressure front left'),
      tire(ids, FEATURE.TIRE_RF, 'Tire pressure front right'),
      tire(ids, FEATURE.TIRE_LR, 'Tire pressure rear left'),
      tire(ids, FEATURE.TIRE_RR, 'Tire pressure rear right'),
      // Commands: 1 = locked / climate on. The state is the last command
      // that succeeded (GM diagnostics do not report it).
      {
        name: 'Doors locked',
        external_id: ids.feature(FEATURE.LOCK),
        category: CATEGORY.ELECTRICAL_VEHICLE_COMMAND,
        type: TYPE.ELECTRICAL_VEHICLE_COMMAND.LOCK,
        min: 0,
        max: 1,
        read_only: false,
        has_feedback: true,
        keep_history: false,
      },
      {
        name: 'Remote start (climate)',
        external_id: ids.feature(FEATURE.CLIMATE),
        category: CATEGORY.ELECTRICAL_VEHICLE_CLIMATE,
        type: TYPE.ELECTRICAL_VEHICLE_CLIMATE.CLIMATE_ON,
        min: 0,
        max: 1,
        read_only: false,
        has_feedback: true,
        keep_history: false,
      },
    ],
  };
}

/**
 * States to publish from a parsed diagnostics snapshot (null values skipped).
 */
export function snapshotStates(gladys, vin, snapshot) {
  const pairs = [
    [FEATURE.BATTERY_LEVEL, snapshot.batteryLevel],
    [FEATURE.RANGE, snapshot.rangeKm],
    [FEATURE.CHARGING, snapshot.charging === null ? null : Number(snapshot.charging)],
    [FEATURE.PLUGGED, snapshot.plugged === null ? null : Number(snapshot.plugged)],
    [FEATURE.ODOMETER, snapshot.odometerKm],
    [FEATURE.TIRE_LF, snapshot.tirePressure.lf],
    [FEATURE.TIRE_RF, snapshot.tirePressure.rf],
    [FEATURE.TIRE_LR, snapshot.tirePressure.lr],
    [FEATURE.TIRE_RR, snapshot.tirePressure.rr],
  ];
  return pairs
    .filter(([, state]) => state !== null)
    .map(([key, state]) => ({
      device_feature_external_id: featureExternalId(gladys, vin, key),
      state,
    }));
}
