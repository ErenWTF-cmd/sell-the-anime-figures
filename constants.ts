import {MusicTrack, SpriteConfig} from './utils/helper';

/**
 * The ID of the game.
 */
export const GAME_ID = 'sell_the_anime_figures';

/**
 * Kawaii 16-bit Pixel Art Aesthetic Theme Tokens.
 */
export const THEME = {
  fontFamily: '"Silkscreen", "Press Start 2P", monospace',
  bodyFontFamily: '"Nunito", "Silkscreen", sans-serif',
  outlineDark: '#2A1135',
  panelBg: '#FFF0F6',
  panelBgAlt: '#FDE4F2',
  panelDark: '#2D1638',
  pinkPrimary: '#F472B6',
  pinkDeep: '#DB2777',
  lilacAccent: '#C084FC',
  mintAccent: '#34D399',
  skyAccent: '#38BDF8',
  goldAccent: '#FBBF24',
  creamLight: '#FFF9FB',
  borderWidth: 2,
  pixelShadow: '4px 4px 0px #2A1135',
  pixelShadowSm: '2px 2px 0px #2A1135',
  pixelBevelPanel:
    'inset 2px 2px 0px rgba(255, 255, 255, 0.92), inset -2px -2px 0px rgba(219, 39, 119, 0.24), 4px 4px 0px #2A1135',
  pixelBevelBtn:
    'inset 2px 2px 0px rgba(255, 255, 255, 0.72), inset -2px -2px 0px rgba(42, 17, 53, 0.16), 2px 2px 0px #2A1135',
  pixelBevelGold:
    'inset 2px 2px 0px rgba(255, 255, 255, 0.9), inset -2px -2px 0px rgba(180, 83, 9, 0.35), 4px 4px 0px #2A1135',
} as const;

/**
 * Configuration values for Sell the Anime Figures.
 */
export const CONFIG = {
  // Core Game
  title: {
    value: 'Sell the Anime Figures',
    type: 'string',
    label: 'Game Title',
    group: 'GAME',
  },
  width: {
    value: 960,
    type: 'number',
    label: 'Canvas Width',
    group: 'System',
  },
  height: {
    value: 540,
    type: 'number',
    label: 'Canvas Height',
    group: 'System',
  },
  baseCanvasWidth: {
    value: 960,
    type: 'number',
    label: 'Base Canvas Width',
    group: 'GAME',
  },
  baseCanvasHeight: {
    value: 540,
    type: 'number',
    label: 'Base Canvas Height',
    group: 'GAME',
  },

  // System Constants
  targetFPS: {
    value: 60,
    type: 'number',
    label: 'Target FPS',
    group: 'SYSTEM',
  },
  stepMs: {
    value: 1000 / 60,
    type: 'number',
    label: 'Step MS',
    group: 'SYSTEM',
  },
  maxSubSteps: {
    value: 2,
    type: 'number',
    label: 'Max Sub Steps',
    group: 'SYSTEM',
  },
  syncIntervalMs: {
    value: 1000 / 30,
    type: 'number',
    label: 'Network Sync Interval MS',
    group: 'SYSTEM',
  },
  inputSyncIntervalMs: {
    value: 1000 / 30,
    type: 'number',
    label: 'Input Sync Interval MS',
    group: 'SYSTEM',
  },

  // Theme Colors & Typography
  backgroundColor: {
    value: '#FCE7F3',
    type: 'color',
    label: 'Background Color',
    group: 'THEME',
  },
  textColor: {
    value: '#2A1135',
    type: 'color',
    label: 'Text Color',
    group: 'THEME',
  },
  primaryColor: {
    value: '#F472B6',
    type: 'color',
    label: 'Primary Color',
    group: 'THEME',
  },
  secondaryColor: {
    value: '#34D399',
    type: 'color',
    label: 'Secondary Color',
    group: 'THEME',
  },
  accentColor: {
    value: '#C084FC',
    type: 'color',
    label: 'Accent Color',
    group: 'THEME',
  },
  fontFamily: {
    value: '"Silkscreen", monospace',
    type: 'string',
    label: 'Font Family',
    group: 'THEME',
  },
  playerSprite: {
    value: undefined as SpriteConfig | undefined,
    type: 'sprite',
    label: 'Player Sprite',
    group: 'Visuals',
  },

  // Audio
  menuMusicUrl: {
    value: 'assets/audio/bgm_menu.mp3',
    type: 'string',
    label: 'Menu Music URL',
    group: 'AUDIO',
  },
  backgroundMusicUrl: {
    value:
      'https://storage.googleapis.com/assets-gen-playground/musiclibrary/verdant_bloom.mp3',
    type: 'string',
    label: 'Background Music URL',
    group: 'AUDIO',
  },
  shopMusicUrl: {
    value:
      'https://storage.googleapis.com/assets-gen-playground/musiclibrary/funk_riff_emin.mp3',
    type: 'string',
    label: 'Shop Music URL',
    group: 'AUDIO',
  },
  defaultMusicVolume: {
    value: 0.25,
    type: 'number',
    label: 'Volumen Música',
    group: 'AUDIO',
    min: 0,
    max: 1,
    step: 0.05,
  },
  defaultSfxVolume: {
    value: 0.6,
    type: 'number',
    label: 'Volumen SFX',
    group: 'AUDIO',
    min: 0,
    max: 1,
    step: 0.05,
  },

  // Gameplay & Economy Rules
  truckBaseIntervalSec: {
    value: 6,
    type: 'number',
    label: 'Intervalo Camión (s)',
    group: 'Rules',
    min: 2,
    max: 10,
    step: 0.5,
  },
  truckMinIntervalSec: {
    value: 1.2,
    type: 'number',
    label: 'Intervalo Mínimo Camión (s)',
    group: 'Rules',
  },
  startingCoins: {
    value: 0,
    type: 'number',
    label: 'Monedas Iniciales',
    group: 'Rules',
    min: 0,
    max: 500,
    step: 25,
  },
  rarityValueBonusPct: {
    value: 25,
    type: 'number',
    label: 'Bono Valor/Nivel (%)',
    group: 'Rules',
    min: 10,
    max: 50,
    step: 5,
  },
  cutterBonusPctPerLevel: {
    value: 3,
    type: 'number',
    label: 'Bono Doble Figura (%)',
    group: 'Rules',
  },
  streakDurationSec: {
    value: 5,
    type: 'number',
    label: 'Duración Racha (s)',
    group: 'Rules',
    min: 2,
    max: 10,
    step: 1,
  },
  streakMaxMultiplier: {
    value: 1.5,
    type: 'number',
    label: 'Multiplicador Máx Racha',
    group: 'Rules',
  },
  likesStep: {
    value: 5,
    type: 'number',
    label: 'Likes por Bono',
    group: 'Rules',
  },
  likesBonusPerStepPct: {
    value: 0.5,
    type: 'number',
    label: 'Prob. Extra por 5 Likes (%)',
    group: 'Rules',
  },
  likesMaxBonusPct: {
    value: 10,
    type: 'number',
    label: 'Tope Prob. Extra Likes (%)',
    group: 'Rules',
  },
  likesExtraCoinPct: {
    value: 15,
    type: 'number',
    label: 'Monedas Extra por Like (%)',
    group: 'Rules',
  },
  maestroOtakuCoins: {
    value: 1000000,
    type: 'number',
    label: 'Meta Maestro Otaku',
    group: 'Rules',
  },
  roundTargetScore: {
    value: 100000,
    type: 'number',
    label: 'Meta Ronda Online',
    group: 'Rules',
    min: 5000,
    max: 1000000,
    step: 5000,
  },

  // Tournament
  tournamentRounds: {
    value: 3,
    type: 'number',
    label: 'Rondas de Torneo',
    group: 'Tournament',
    min: 1,
    max: 10,
    step: 1,
  },
  minPlayers: {
    value: 1,
    type: 'number',
    label: 'Mínimo de Jugadores',
    group: 'Tournament',
    min: 1,
    max: 3,
    step: 1,
  },
  maxPlayers: {
    value: 3,
    type: 'number',
    label: 'Máximo de Jugadores',
    group: 'Tournament',
    min: 1,
    max: 3,
    step: 1,
  },
  activePlayersCount: {
    value: 3,
    type: 'number',
    label: 'Active Players Per Match',
    group: 'Tournament',
  },

  // Assets Exact Metadata Aspect Ratios & Dimensions (from read_assets_metadata)
  assetFigCommonAspectRatio: {
    value: 428 / 895,
    type: 'number',
    label: 'Fig Common Aspect Ratio',
    group: 'ASSETS',
  },
  assetFigCommonWidth: {
    value: 428,
    type: 'number',
    label: 'Fig Common Width',
    group: 'ASSETS',
  },
  assetFigCommonHeight: {
    value: 895,
    type: 'number',
    label: 'Fig Common Height',
    group: 'ASSETS',
  },
  assetFigNekoCafeAspectRatio: {
    value: 432 / 921,
    type: 'number',
    label: 'Fig Neko Cafe Aspect Ratio',
    group: 'ASSETS',
  },
  assetFigNekoCafeWidth: {
    value: 432,
    type: 'number',
    label: 'Fig Neko Cafe Width',
    group: 'ASSETS',
  },
  assetFigNekoCafeHeight: {
    value: 921,
    type: 'number',
    label: 'Fig Neko Cafe Height',
    group: 'ASSETS',
  },
  assetFigBasicAspectRatio: {
    value: 504 / 902,
    type: 'number',
    label: 'Fig Basic Aspect Ratio',
    group: 'ASSETS',
  },
  assetFigBasicWidth: {
    value: 504,
    type: 'number',
    label: 'Fig Basic Width',
    group: 'ASSETS',
  },
  assetFigBasicHeight: {
    value: 902,
    type: 'number',
    label: 'Fig Basic Height',
    group: 'ASSETS',
  },
  assetFigBunnyGamerAspectRatio: {
    value: 437 / 972,
    type: 'number',
    label: 'Fig Bunny Gamer Aspect Ratio',
    group: 'ASSETS',
  },
  assetFigBunnyGamerWidth: {
    value: 437,
    type: 'number',
    label: 'Fig Bunny Gamer Width',
    group: 'ASSETS',
  },
  assetFigBunnyGamerHeight: {
    value: 972,
    type: 'number',
    label: 'Fig Bunny Gamer Height',
    group: 'ASSETS',
  },
  assetFigRareAspectRatio: {
    value: 490 / 953,
    type: 'number',
    label: 'Fig Rare Aspect Ratio',
    group: 'ASSETS',
  },
  assetFigRareWidth: {
    value: 490,
    type: 'number',
    label: 'Fig Rare Width',
    group: 'ASSETS',
  },
  assetFigRareHeight: {
    value: 953,
    type: 'number',
    label: 'Fig Rare Height',
    group: 'ASSETS',
  },
  assetFigElfForestAspectRatio: {
    value: 513 / 899,
    type: 'number',
    label: 'Fig Elf Forest Aspect Ratio',
    group: 'ASSETS',
  },
  assetFigElfForestWidth: {
    value: 513,
    type: 'number',
    label: 'Fig Elf Forest Width',
    group: 'ASSETS',
  },
  assetFigElfForestHeight: {
    value: 899,
    type: 'number',
    label: 'Fig Elf Forest Height',
    group: 'ASSETS',
  },
  assetFigEpicAspectRatio: {
    value: 632 / 908,
    type: 'number',
    label: 'Fig Epic Aspect Ratio',
    group: 'ASSETS',
  },
  assetFigEpicWidth: {
    value: 632,
    type: 'number',
    label: 'Fig Epic Width',
    group: 'ASSETS',
  },
  assetFigEpicHeight: {
    value: 908,
    type: 'number',
    label: 'Fig Epic Height',
    group: 'ASSETS',
  },
  assetFigKitsuneKimonoAspectRatio: {
    value: 578 / 928,
    type: 'number',
    label: 'Fig Kitsune Kimono Aspect Ratio',
    group: 'ASSETS',
  },
  assetFigKitsuneKimonoWidth: {
    value: 578,
    type: 'number',
    label: 'Fig Kitsune Kimono Width',
    group: 'ASSETS',
  },
  assetFigKitsuneKimonoHeight: {
    value: 928,
    type: 'number',
    label: 'Fig Kitsune Kimono Height',
    group: 'ASSETS',
  },
  assetFigLegendaryAspectRatio: {
    value: 665 / 940,
    type: 'number',
    label: 'Fig Legendary Aspect Ratio',
    group: 'ASSETS',
  },
  assetFigLegendaryWidth: {
    value: 665,
    type: 'number',
    label: 'Fig Legendary Width',
    group: 'ASSETS',
  },
  assetFigLegendaryHeight: {
    value: 940,
    type: 'number',
    label: 'Fig Legendary Height',
    group: 'ASSETS',
  },
  assetFigDragonKnightAspectRatio: {
    value: 485 / 915,
    type: 'number',
    label: 'Fig Dragon Knight Aspect Ratio',
    group: 'ASSETS',
  },
  assetFigDragonKnightWidth: {
    value: 485,
    type: 'number',
    label: 'Fig Dragon Knight Width',
    group: 'ASSETS',
  },
  assetFigDragonKnightHeight: {
    value: 915,
    type: 'number',
    label: 'Fig Dragon Knight Height',
    group: 'ASSETS',
  },
  assetFigMythicAspectRatio: {
    value: 514 / 929,
    type: 'number',
    label: 'Fig Mythic Aspect Ratio',
    group: 'ASSETS',
  },
  assetFigMythicWidth: {
    value: 514,
    type: 'number',
    label: 'Fig Mythic Width',
    group: 'ASSETS',
  },
  assetFigMythicHeight: {
    value: 929,
    type: 'number',
    label: 'Fig Mythic Height',
    group: 'ASSETS',
  },
  assetFigAngelFairyAspectRatio: {
    value: 583 / 934,
    type: 'number',
    label: 'Fig Angel Fairy Aspect Ratio',
    group: 'ASSETS',
  },
  assetFigAngelFairyWidth: {
    value: 583,
    type: 'number',
    label: 'Fig Angel Fairy Width',
    group: 'ASSETS',
  },
  assetFigAngelFairyHeight: {
    value: 934,
    type: 'number',
    label: 'Fig Angel Fairy Height',
    group: 'ASSETS',
  },

  // High-Detail Pixel-Art Backgrounds (1376x768)
  assetRoomBgOtakuHdAspectRatio: {
    value: 1376 / 768,
    type: 'number',
    label: 'Room BG Otaku HD Aspect Ratio',
    group: 'ASSETS',
  },
  assetRoomBgOtakuHdWidth: {
    value: 1376,
    type: 'number',
    label: 'Room BG Otaku HD Width',
    group: 'ASSETS',
  },
  assetRoomBgOtakuHdHeight: {
    value: 768,
    type: 'number',
    label: 'Room BG Otaku HD Height',
    group: 'ASSETS',
  },
  assetShopBgBoutiqueHdAspectRatio: {
    value: 1376 / 768,
    type: 'number',
    label: 'Shop BG Boutique HD Aspect Ratio',
    group: 'ASSETS',
  },
  assetShopBgBoutiqueHdWidth: {
    value: 1376,
    type: 'number',
    label: 'Shop BG Boutique HD Width',
    group: 'ASSETS',
  },
  assetShopBgBoutiqueHdHeight: {
    value: 768,
    type: 'number',
    label: 'Shop BG Boutique HD Height',
    group: 'ASSETS',
  },

  // High-Detail Pixel-Art Furniture & Delivery Van
  assetDeskGamerHdAspectRatio: {
    value: 856 / 328,
    type: 'number',
    label: 'Desk Gamer HD Aspect Ratio',
    group: 'ASSETS',
  },
  assetDeskGamerHdWidth: {
    value: 856,
    type: 'number',
    label: 'Desk Gamer HD Width',
    group: 'ASSETS',
  },
  assetDeskGamerHdHeight: {
    value: 328,
    type: 'number',
    label: 'Desk Gamer HD Height',
    group: 'ASSETS',
  },
  assetPcGamerHdAspectRatio: {
    value: 774 / 552,
    type: 'number',
    label: 'PC Gamer HD Aspect Ratio',
    group: 'ASSETS',
  },
  assetPcGamerHdWidth: {
    value: 774,
    type: 'number',
    label: 'PC Gamer HD Width',
    group: 'ASSETS',
  },
  assetPcGamerHdHeight: {
    value: 552,
    type: 'number',
    label: 'PC Gamer HD Height',
    group: 'ASSETS',
  },
  assetLampNekoHdAspectRatio: {
    value: 377 / 796,
    type: 'number',
    label: 'Lamp Neko HD Aspect Ratio',
    group: 'ASSETS',
  },
  assetLampNekoHdWidth: {
    value: 377,
    type: 'number',
    label: 'Lamp Neko HD Width',
    group: 'ASSETS',
  },
  assetLampNekoHdHeight: {
    value: 796,
    type: 'number',
    label: 'Lamp Neko HD Height',
    group: 'ASSETS',
  },
  assetTruckDeliveryHdAspectRatio: {
    value: 746 / 534,
    type: 'number',
    label: 'Truck Delivery HD Aspect Ratio',
    group: 'ASSETS',
  },
  assetTruckDeliveryHdWidth: {
    value: 746,
    type: 'number',
    label: 'Truck Delivery HD Width',
    group: 'ASSETS',
  },
  assetTruckDeliveryHdHeight: {
    value: 534,
    type: 'number',
    label: 'Truck Delivery HD Height',
    group: 'ASSETS',
  },

  // High-Detail Pixel-Art Mystery Boxes (All 7 Tiers)
  assetBoxCardboardHdAspectRatio: {
    value: 659 / 556,
    type: 'number',
    label: 'Box Cardboard HD Aspect Ratio',
    group: 'ASSETS',
  },
  assetBoxCommonHdAspectRatio: {
    value: 619 / 650,
    type: 'number',
    label: 'Box Common HD Aspect Ratio',
    group: 'ASSETS',
  },
  assetBoxBasicHdAspectRatio: {
    value: 538 / 558,
    type: 'number',
    label: 'Box Basic HD Aspect Ratio',
    group: 'ASSETS',
  },
  assetBoxRareHdAspectRatio: {
    value: 619 / 578,
    type: 'number',
    label: 'Box Rare HD Aspect Ratio',
    group: 'ASSETS',
  },
  assetBoxEpicHdAspectRatio: {
    value: 792 / 705,
    type: 'number',
    label: 'Box Epic HD Aspect Ratio',
    group: 'ASSETS',
  },
  assetBoxLegendaryHdAspectRatio: {
    value: 862 / 394,
    type: 'number',
    label: 'Box Legendary HD Aspect Ratio',
    group: 'ASSETS',
  },
  assetBoxMythicHdAspectRatio: {
    value: 660 / 594,
    type: 'number',
    label: 'Box Mythic HD Aspect Ratio',
    group: 'ASSETS',
  },

  // Animated Spritesheet Single-Frame Ratios (512x512 = 1.0)
  assetPetBlackCatHdFrameAspectRatio: {
    value: 512 / 512,
    type: 'number',
    label: 'Pet Black Cat HD Frame Aspect Ratio',
    group: 'ASSETS',
  },
  assetShopkeeperHdFrameAspectRatio: {
    value: 512 / 512,
    type: 'number',
    label: 'Shopkeeper HD Frame Aspect Ratio',
    group: 'ASSETS',
  },
};

// Merge customized config values if present (injected by Playground)
const {playgroundConfig} = globalThis as {
  playgroundConfig?: Record<string, unknown>;
};
if (playgroundConfig) {
  for (const [key, value] of Object.entries(playgroundConfig)) {
    if (key in CONFIG) {
      Object.assign(CONFIG[key as keyof typeof CONFIG], {value});
    }
  }
}

/** Type helper for reading values in game code. */
export type ConfigKey = keyof typeof CONFIG;

/**
 * Gets a configuration value by key.
 * @param key The configuration key.
 * @return The configuration value.
 */
export function getConfig<K extends ConfigKey>(
  key: K,
): (typeof CONFIG)[K]['value'] {
  return CONFIG[key].value;
}

/**
 * Optional presets for the game.
 */
export const PRESETS = {};

/** Background music tracks available for the game to use. */
export const AVAILABLE_MUSIC_TRACKS: MusicTrack[] = [
  {
    name: 'bgm_menu',
    url: 'assets/audio/bgm_menu.mp3',
    description:
      'Retro 8-bit/16-bit kawaii chiptune soundtrack for the Start Menu.',
  },
  {
    name: 'verdant_bloom',
    url: 'https://storage.googleapis.com/assets-gen-playground/musiclibrary/verdant_bloom.mp3',
    description:
      'A relaxing, cozy pastel atmosphere track for the anime collector bedroom.',
  },
  {
    name: 'funk_riff_emin',
    url: 'https://storage.googleapis.com/assets-gen-playground/musiclibrary/funk_riff_emin.mp3',
    description:
      'Upbeat groovy track for browsing the anime collectibles shop room.',
  },
  {
    name: 'automated_dream',
    url: 'https://storage.googleapis.com/assets-gen-playground/musiclibrary/automated_dream.mp3',
    description: 'Peaceful collector vibe.',
  },
];
