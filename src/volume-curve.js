// Volume sliders hold a perceptual *level* (0..1); <audio>.volume takes a linear *gain*.
// Loudness is logarithmic, so wiring the slider straight to gain put almost all of the
// audible range in the bottom fifth of the slider (50% was only -6 dB). A cubic taper
// spreads it evenly, and the headroom keeps 100% about 6 dB under full scale, close to
// the loudness streaming apps normalise to, so 100% is usable at a normal system volume.
const VOLUME_MAX_GAIN = 0.5;
const VOLUME_DEFAULT_LEVEL = 0.7;

function clampVolumeLevel(level) {
  const value = Number(level);
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
}

function volumeLevelToGain(level) {
  return VOLUME_MAX_GAIN * clampVolumeLevel(level) ** 3;
}

function volumeGainToLevel(gain) {
  const value = Math.min(VOLUME_MAX_GAIN, Math.max(0, Number(gain) || 0));
  return Math.cbrt(value / VOLUME_MAX_GAIN);
}

// Reads the saved slider level. Builds before the curve stored the raw gain under
// `legacyKey`; convert it so an upgrade keeps the loudness the user had picked.
function readSavedVolumeLevel(storage, key, legacyKey) {
  try {
    const saved = storage.getItem(key);
    if (saved !== null && Number.isFinite(Number(saved))) return clampVolumeLevel(saved);
    const legacy = storage.getItem(legacyKey);
    if (legacy !== null && Number.isFinite(Number(legacy))) return volumeGainToLevel(legacy);
  } catch {}
  return VOLUME_DEFAULT_LEVEL;
}

if (typeof module !== 'undefined') {
  module.exports = { VOLUME_MAX_GAIN, VOLUME_DEFAULT_LEVEL, clampVolumeLevel, volumeLevelToGain, volumeGainToLevel, readSavedVolumeLevel };
}
