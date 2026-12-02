// The storm words and the loose syllables. Every target is a plain storm word split into
// its spoken syllables by this game (no dictionary copied), and every decoy is a syllable
// that belongs to no target on the list — catching one is a wasted slot in the rack. Golden
// syllables are the rare ones: catching one doubles the word it helps build.

// Each target: the word, its syllables in order, and a one-line clue the HUD shows.
export const TARGETS = [
  { word: 'THUNDER', parts: ['THUN', 'DER'], clue: 'The sky’s drum roll after lightning.' },
  { word: 'LIGHTNING', parts: ['LIGHT', 'NING'], clue: 'A jagged spark that splits the sky.' },
  { word: 'TEMPEST', parts: ['TEM', 'PEST'], clue: 'A storm with a temper, in one word.' },
  { word: 'WHIRLWIND', parts: ['WHIRL', 'WIND'], clue: 'Wind that spins instead of blowing.' },
  { word: 'RAINBOW', parts: ['RAIN', 'BOW'], clue: 'Colour left behind after the rain.' },
  { word: 'TORNADO', parts: ['TOR', 'NA', 'DO'], clue: 'A funnel that touches the ground.' },
  { word: 'HURRICANE', parts: ['HUR', 'RI', 'CANE'], clue: 'A storm with an eye in the middle.' },
  { word: 'BLIZZARD', parts: ['BLIZ', 'ZARD'], clue: 'Snow that blows sideways.' },
  { word: 'CYCLONE', parts: ['CY', 'CLONE'], clue: 'A spinning storm, sea or land.' },
  { word: 'GALEFORCE', parts: ['GALE', 'FORCE'], clue: 'Wind strong enough to earn a name.' },
  { word: 'THUNDERSTORM', parts: ['THUN', 'DER', 'STORM'], clue: 'Drum roll plus downpour, together.' },
  { word: 'STORMCLOUD', parts: ['STORM', 'CLOUD'], clue: 'Grey, heavy, and full of rain.' },
];

// Decoy syllables: they fly like the real ones but build nothing on the list.
export const DECOYS = ['TION', 'PRE', 'ING', 'SH', 'ZZ', 'QU', 'OX', 'EL', 'UM', 'AB', 'OR', 'EK'];

// Syllables rare enough to fly golden: catching one doubles the word it builds.
export const GOLDEN_PARTS = ['ZARD', 'CLONE', 'CANE', 'FORCE', 'STORM'];
