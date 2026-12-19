import bgCityDay from '../assets/images/lobby_bg_city_day_1797334565046.jpg';
import bgCityNight from '../assets/images/lobby_bg_city_night_1797334565316.jpg';
import bgMagicGarden from '../assets/images/lobby_bg_magic_garden_1797334566436.jpg';
import bgRoyalCastle from '../assets/images/lobby_bg_royal_castle_1797334566101.jpg';
import cardAthenaArena from '../assets/images/mode_card_athena_arena_1797334566639.jpg';
import cardWorldBoss from '../assets/images/mode_card_world_boss_1797334566887.jpg';
import type { LobbyBackgroundId } from '../game/types';

export const SPLASH_ARTWORK_URL = '/assets/aistudio/Gemini_Generated_Image_jewlhnjewlhnjewl_70bbeb70.webp';

export const LOBBY_BACKGROUND_IMAGES: Partial<Record<LobbyBackgroundId, string>> = {
  fantasy_city_day: bgCityDay,
  fantasy_city_night: bgCityNight,
  royal_castle: bgRoyalCastle,
  magic_garden: bgMagicGarden,
  ancient_arena: SPLASH_ARTWORK_URL,
};

export const MODE_CARD_ARTWORK = {
  MODE_RANKED_3V3: cardAthenaArena,
  MODE_3V3: SPLASH_ARTWORK_URL,
  MODE_1V1: bgCityNight,
  MODE_TRAINING: bgRoyalCastle,
  WORLD_BOSS: cardWorldBoss,
  ATHENA_ARENA: cardAthenaArena,
  BANNER_DAY_CITADEL: bgCityDay,
  BANNER_GARDEN: bgMagicGarden,
};
