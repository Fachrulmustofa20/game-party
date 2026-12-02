import { PlatformGame } from '../sdk/GameSDK';
import { KART_CHARACTERS, getKartCharacter } from '../sdk/KartCharacters';
import { SNAKE_CHARACTERS, getSnakeCharacter } from '../sdk/SnakeColors';
import { SPACE_CHARACTERS, getSpaceCharacter } from '../sdk/SpaceCharacters';
import { STUMBLE_CHARACTERS, getStumbleCharacter } from '../sdk/StumbleCharacters';
import { BomberGame } from '../games/bomber/BomberGame';
import { SpaceDogfightGame } from '../games/dogfight/SpaceDogfightGame';
import { KartGame } from '../games/kart/KartGame';
import { LiarsDiceGame } from '../games/liars-dice/LiarsDiceGame';
import { LudoGame } from '../games/ludo/LudoGame';
import { MiniGolfGame } from '../games/minigolf/MiniGolfGame';
import { PacGame } from '../games/pacman/PacGame';
import { PokerGame } from '../games/poker/PokerGame';
import { NeonSerpentGame } from '../games/snake/NeonSerpentGame';
import { StumbleGame } from '../games/stumble/StumbleGame';

export const BOT_COLORS: ReadonlyArray<string> = [
  '#ff4d4d',
  '#38bdf8',
  '#4ade80',
  '#facc15',
  '#c084fc',
  '#fb923c',
  '#f472b6',
  '#2dd4bf',
  '#a3e635',
  '#e2e8f0',
];

export function createPlatformGames(): PlatformGame[] {
  return [
    new KartGame(),
    new SpaceDogfightGame(),
    new PacGame(),
    new NeonSerpentGame(),
    new LiarsDiceGame(),
    new PokerGame(),
    new LudoGame(),
    new BomberGame(),
    new MiniGolfGame(),
    new StumbleGame(),
  ];
}

export function getActiveRoster(gameId: string): ReadonlyArray<{ id: string; name: string }> {
  if (gameId === 'space-dogfight-2p') return SPACE_CHARACTERS;
  if (gameId === 'neon-serpent') return SNAKE_CHARACTERS;
  if (gameId === 'stumble-guys-3d') return STUMBLE_CHARACTERS;
  return KART_CHARACTERS;
}

export function getCharacterDisplayName(
  gameId: string,
  characterId: string | undefined,
  slot: number
): string {
  if (gameId === 'space-dogfight-2p') return getSpaceCharacter(characterId, slot).name;
  if (gameId === 'neon-serpent') return getSnakeCharacter(characterId, slot).name;
  if (gameId === 'stumble-guys-3d') return getStumbleCharacter(characterId, slot).name;
  return getKartCharacter(characterId, slot).name;
}
