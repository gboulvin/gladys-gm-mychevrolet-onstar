// -----------------------------------------------------------------------------
// Client of the GM (myChevrolet / OnStar) cloud API.
//
// Plain `fetch`, injectable so the tests never touch the network. The bearer
// token is the one the user pastes in the configuration (see docs): this module
// does not log in to GM, and never logs the token nor the PIN.
//
// The vehicle commands of the GM API are asynchronous: the POST answers
// "inProgress" with a status URL that is polled until the vehicle answered.
// -----------------------------------------------------------------------------

export const GM_API_BASE = 'https://api.gm.com/api/v1';

// `fetch` alone waits up to 5 minutes for a silent server: every request
// gives up after this deadline.
export const REQUEST_TIMEOUT_MS = 15_000;

const POLL_ATTEMPTS = 10;
const POLL_DELAY_MS = 2000;

// Diagnostic items asked to the vehicle (EV subset of the OnStar catalogue).
export const DIAGNOSTIC_ITEMS = [
  'EV BATTERY LEVEL',
  'EV RANGE',
  'EV CHARGE STATE',
  'EV PLUG STATE',
  'ODOMETER',
  'TIRE PRESSURE LF',
  'TIRE PRESSURE LR',
  'TIRE PRESSURE RF',
  'TIRE PRESSURE RR',
];

export class GmApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'GmApiError';
    this.status = status;
  }
}

const defaultSleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const asArray = (value) => (Array.isArray(value) ? value : value ? [value] : []);

/**
 * Flatten the diagnostic response into the values the integration publishes.
 * Missing items stay `null`: a vehicle that does not report one is not an error.
 */
export function parseDiagnostics(payload) {
  const items = new Map();
  const responses = asArray(payload?.commandResponse?.body?.diagnosticResponse);
  for (const response of responses) {
    for (const element of asArray(response.diagnosticElement)) {
      items.set(String(element.name ?? response.name).toUpperCase(), element.value);
    }
  }
  const number = (name) => {
    const value = Number(items.get(name));
    return items.has(name) && Number.isFinite(value) ? value : null;
  };
  const flag = (name, yes) =>
    items.has(name) ? yes.includes(String(items.get(name)).toLowerCase()) : null;
  return {
    batteryLevel: number('EV BATTERY LEVEL'),
    rangeKm: number('EV RANGE'),
    charging: flag('EV CHARGE STATE', ['charging']),
    plugged: flag('EV PLUG STATE', ['plugged', 'true']),
    odometerKm: number('ODOMETER'),
    tirePressure: {
      lf: number('TIRE PRESSURE LF'),
      rf: number('TIRE PRESSURE RF'),
      lr: number('TIRE PRESSURE LR'),
      rr: number('TIRE PRESSURE RR'),
    },
  };
}

export function createGmClient({ accessToken, pin, fetchImpl = fetch, sleep = defaultSleep }) {
  async function request(method, url, body) {
    const response = await fetchImpl(url.startsWith('http') ? url : `${GM_API_BASE}${url}`, {
      method,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (response.status === 401 || response.status === 403) {
      throw new GmApiError('GM refused the access token (expired or invalid)', response.status);
    }
    if (!response.ok) {
      throw new GmApiError(`GM API answered HTTP ${response.status}`, response.status);
    }
    return response.json();
  }

  // Run a vehicle command and wait for the vehicle to answer.
  async function command(vin, name, body = {}) {
    let payload = await request('POST', `/account/vehicles/${vin}/commands/${name}`, body);
    for (let attempt = 0; attempt < POLL_ATTEMPTS; attempt += 1) {
      const result = payload?.commandResponse;
      const status = String(result?.status ?? '').toLowerCase();
      if (status === 'success') {
        return payload;
      }
      if (status !== 'inprogress' || !result.url) {
        throw new GmApiError(`GM command ${name} failed (${status || 'no status'})`);
      }
      await sleep(POLL_DELAY_MS);
      payload = await request('GET', result.url);
    }
    throw new GmApiError(`GM command ${name} timed out`);
  }

  return {
    async listVehicles() {
      const payload = await request('GET', '/account/vehicles');
      const list = payload?.vehicles?.vehicle ?? payload?.vehicles ?? [];
      return asArray(list)
        .filter((vehicle) => vehicle?.vin)
        .map((vehicle) => ({
          vin: String(vehicle.vin),
          name:
            [vehicle.make, vehicle.model, vehicle.year].filter(Boolean).join(' ') || vehicle.vin,
        }));
    },
    async diagnostics(vin) {
      const payload = await command(vin, 'diagnostics', {
        diagnosticsRequest: { diagnosticItem: DIAGNOSTIC_ITEMS },
      });
      return parseDiagnostics(payload);
    },
    lockDoors: (vin) => command(vin, 'lockDoor', { lockDoorRequest: { delay: 0 }, pin }),
    unlockDoors: (vin) => command(vin, 'unlockDoor', { unlockDoorRequest: { delay: 0 }, pin }),
    startClimate: (vin) => command(vin, 'start', { pin }),
    stopClimate: (vin) => command(vin, 'cancelStart'),
    flashLights: (vin) =>
      command(vin, 'alert', {
        alertRequest: { action: ['Flash'], delay: 0, duration: 1, override: [] },
      }),
  };
}
