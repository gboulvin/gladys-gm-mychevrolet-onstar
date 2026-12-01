// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. Defaults MUST stay consistent with the manifest defaults.
// -----------------------------------------------------------------------------

export const DEFAULT_CONFIG = {
  // Bearer token of the GM account (secret) and the OnStar PIN used by the
  // lock / remote start commands (secret).
  access_token: '',
  onstar_pin: '',
  // Seconds between two reads of a vehicle. Gladys polls once a minute at
  // most: slower intervals are applied by skipping polls (see createPoller).
  poll_frequency: 300,
};

/**
 * Merge the user config with the defaults and force the types (a form can
 * deliver numbers as strings).
 */
export function normalizeConfig(raw = {}) {
  const frequency = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    access_token: String(raw.access_token ?? '').trim(),
    onstar_pin: String(raw.onstar_pin ?? '').trim(),
    poll_frequency: Number.isFinite(frequency) ? frequency : DEFAULT_CONFIG.poll_frequency,
  };
}
