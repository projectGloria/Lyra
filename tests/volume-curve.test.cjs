const { test } = require('node:test');
const assert = require('node:assert/strict');
const curve = require('../src/volume-curve.js');

const memoryStorage = (values = {}) => ({ getItem: (key) => (key in values ? values[key] : null) });

test('the slider is a perceptual taper with headroom under full scale', () => {
  assert.equal(curve.volumeLevelToGain(0), 0);
  assert.equal(curve.volumeLevelToGain(1), curve.VOLUME_MAX_GAIN);
  assert.ok(curve.VOLUME_MAX_GAIN < 1, '100% must not be full-scale output');
  // Halfway on the slider is well under half the gain (about -24 dB, not -6 dB).
  assert.ok(curve.volumeLevelToGain(0.5) < 0.1);
  for (let level = 0; level < 1; level += 0.05) {
    assert.ok(curve.volumeLevelToGain(level + 0.05) > curve.volumeLevelToGain(level), 'monotonic');
  }
});

test('levels and gains convert back and forth, clamped to range', () => {
  for (const level of [0, 0.1, 0.33, 0.7, 1]) {
    assert.ok(Math.abs(curve.volumeGainToLevel(curve.volumeLevelToGain(level)) - level) < 1e-9);
  }
  assert.equal(curve.volumeLevelToGain(2), curve.VOLUME_MAX_GAIN);
  assert.equal(curve.volumeLevelToGain(-1), 0);
  assert.equal(curve.volumeLevelToGain('nope'), 0);
  assert.equal(curve.volumeGainToLevel(1), 1, 'old gains above the new maximum map to 100%');
});

test('saved volume prefers the new level and migrates the old raw gain', () => {
  const { readSavedVolumeLevel, volumeLevelToGain, VOLUME_DEFAULT_LEVEL } = curve;
  assert.equal(readSavedVolumeLevel(memoryStorage({ level: '0.4', legacy: '0.9' }), 'level', 'legacy'), 0.4);
  // An upgrade keeps the loudness the user had: the old 0.25 gain becomes the level that plays at 0.25.
  const migrated = readSavedVolumeLevel(memoryStorage({ legacy: '0.25' }), 'level', 'legacy');
  assert.ok(Math.abs(volumeLevelToGain(migrated) - 0.25) < 1e-9);
  assert.equal(readSavedVolumeLevel(memoryStorage(), 'level', 'legacy'), VOLUME_DEFAULT_LEVEL);
  assert.equal(readSavedVolumeLevel(memoryStorage({ level: 'junk' }), 'level', 'legacy'), VOLUME_DEFAULT_LEVEL);
  const throwing = { getItem() { throw new Error('storage disabled'); } };
  assert.equal(readSavedVolumeLevel(throwing, 'level', 'legacy'), VOLUME_DEFAULT_LEVEL);
});
