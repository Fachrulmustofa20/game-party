export interface StumbleCharacterDef {
  id: string;
  name: string;
  subtitle: string;
  color: string;
  accentColor: string;
  capeColor?: string;
  hasCape: boolean;
  hasBatEars?: boolean;
  hasMask: boolean;
}

export const STUMBLE_CHARACTERS: ReadonlyArray<StumbleCharacterDef> = [
  {
    id: 'iron-titan',
    name: 'Iron Titan',
    subtitle: 'Arc Reactor Suit',
    color: '#ef4444',
    accentColor: '#facc15',
    hasCape: false,
    hasMask: true,
  },
  {
    id: 'volt-flash',
    name: 'Volt Flash',
    subtitle: 'Lightning Speed',
    color: '#eab308',
    accentColor: '#ef4444',
    capeColor: '#dc2626',
    hasCape: true,
    hasMask: true,
  },
  {
    id: 'aqua-shield',
    name: 'Aqua Shield',
    subtitle: 'Star Defender',
    color: '#2563eb',
    accentColor: '#e2e8f0',
    capeColor: '#1d4ed8',
    hasCape: true,
    hasMask: true,
  },
  {
    id: 'jade-smash',
    name: 'Jade Smash',
    subtitle: 'Gamma Power',
    color: '#22c55e',
    accentColor: '#a855f7',
    hasCape: false,
    hasMask: false,
  },
  {
    id: 'shadow-bat',
    name: 'Shadow Bat',
    subtitle: 'Night Vigilante',
    color: '#334155',
    accentColor: '#facc15',
    capeColor: '#0f172a',
    hasCape: true,
    hasBatEars: true,
    hasMask: true,
  },
  {
    id: 'web-striker',
    name: 'Web Striker',
    subtitle: 'Acrobat Hero',
    color: '#dc2626',
    accentColor: '#38bdf8',
    hasCape: false,
    hasMask: true,
  },
];

export function getStumbleCharacter(
  characterId: string | undefined,
  slot = 0
): StumbleCharacterDef {
  if (characterId) {
    const found = STUMBLE_CHARACTERS.find((c) => c.id === characterId);
    if (found) return found;
  }
  return STUMBLE_CHARACTERS[Math.abs(slot) % STUMBLE_CHARACTERS.length];
}
