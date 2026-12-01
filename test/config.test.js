import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig trims the secrets and coerces the interval', () => {
  const config = normalizeConfig({
    access_token: ' abc ',
    onstar_pin: '1234',
    poll_frequency: '600',
  });
  assert.equal(config.access_token, 'abc');
  assert.equal(config.poll_frequency, 600);
});

test('normalizeConfig falls back to the default for a garbage interval', () => {
  assert.equal(normalizeConfig({ poll_frequency: 'x' }).poll_frequency, 300);
});
