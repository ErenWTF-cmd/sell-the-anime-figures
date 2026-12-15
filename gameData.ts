import {getConfig} from './constants';

export type Rarity =
  | 'common'
  | 'basic'
  | 'rare'
  | 'epic'
  | 'legendary'
  | 'mythic';

export type BoxType = 'cardboard' | Rarity;

export type FigureAssetKey =
  | 'fig_common'
  | 'fig_neko_cafe'
  | 'fig_basic'
  | 'fig_bunny_gamer'
  | 'fig_rare'
  | 'fig_elf_forest'
  | 'fig_epic'
  | 'fig_kitsune_kimono'
  | 'fig_legendary'
  | 'fig_dragon_knight'
  | 'fig_mythic'
  | 'fig_angel_fairy';

export const ALL_FIGURE_ASSET_KEYS: FigureAssetKey[] = [
  'fig_common',
  'fig_neko_cafe',
  'fig_basic',
  'fig_bunny_gamer',
  'fig_rare',
  'fig_elf_forest',
  'fig_epic',
  'fig_kitsune_kimono',
  'fig_legendary',
  'fig_dragon_knight',
  'fig_mythic',
  'fig_angel_fairy',
];

export type BoxAssetKey =
  | 'box_cardboard_hd'
  | 'box_common_hd'
  | 'box_basic_hd'
  | 'box_rare_hd'
  | 'box_epic_hd'
  | 'box_legendary_hd'
  | 'box_mythic_hd';

export type GameAssetKey =
  | FigureAssetKey
  | BoxAssetKey
  | 'room_bg_otaku_hd'
  | 'shop_bg_boutique_hd'
  | 'desk_gamer_hd'
  | 'pc_gamer_hd'
  | 'lamp_neko_hd'
  | 'truck_delivery_hd'
  | 'pet_black_cat_hd_quad_idle'
  | 'pet_black_cat_hd_quad_walk'
  | 'pet_black_cat_hd_quad_jump'
  | 'shopkeeper_hd_idle'
  | 'shopkeeper_hd_walk';

export const FIGURE_ASSETS_MANIFEST: Record<FigureAssetKey, string> = {
  fig_common: 'assets/images/fig_common.png',
  fig_neko_cafe: 'assets/images/fig_neko_cafe.png',
  fig_basic: 'assets/images/fig_basic.png',
  fig_bunny_gamer: 'assets/images/fig_bunny_gamer.png',
  fig_rare: 'assets/images/fig_rare.png',
  fig_elf_forest: 'assets/images/fig_elf_forest.png',
  fig_epic: 'assets/images/fig_epic.png',
  fig_kitsune_kimono: 'assets/images/fig_kitsune_kimono.png',
  fig_legendary: 'assets/images/fig_legendary.png',
  fig_dragon_knight: 'assets/images/fig_dragon_knight.png',
  fig_mythic: 'assets/images/fig_mythic.png',
  fig_angel_fairy: 'assets/images/fig_angel_fairy.png',
};

export const BOX_ASSETS_MANIFEST: Record<BoxType, string> = {
  cardboard: 'assets/images/box_cardboard_hd.png',
  common: 'assets/images/box_common_hd.png',
  basic: 'assets/images/box_basic_hd.png',
  rare: 'assets/images/box_rare_hd.png',
  epic: 'assets/images/box_epic_hd.png',
  legendary: 'assets/images/box_legendary_hd.png',
  mythic: 'assets/images/box_mythic_hd.png',
};

export const BOX_ASSET_KEY_BY_TYPE: Record<BoxType, BoxAssetKey> = {
  cardboard: 'box_cardboard_hd',
  common: 'box_common_hd',
  basic: 'box_basic_hd',
  rare: 'box_rare_hd',
  epic: 'box_epic_hd',
  legendary: 'box_legendary_hd',
  mythic: 'box_mythic_hd',
};

export const GAME_ASSETS_MANIFEST: Record<GameAssetKey, string> = {
  ...FIGURE_ASSETS_MANIFEST,
  room_bg_otaku_hd: 'assets/images/room_bg_otaku_hd.png',
  shop_bg_boutique_hd: 'assets/images/shop_bg_boutique_hd.png',
  desk_gamer_hd: 'assets/images/desk_gamer_hd.png',
  pc_gamer_hd: 'assets/images/pc_gamer_hd.png',
  lamp_neko_hd: 'assets/images/lamp_neko_hd.png',
  truck_delivery_hd: 'assets/images/truck_delivery_hd.png',
  box_cardboard_hd: 'assets/images/box_cardboard_hd.png',
  box_common_hd: 'assets/images/box_common_hd.png',
  box_basic_hd: 'assets/images/box_basic_hd.png',
  box_rare_hd: 'assets/images/box_rare_hd.png',
  box_epic_hd: 'assets/images/box_epic_hd.png',
  box_legendary_hd: 'assets/images/box_legendary_hd.png',
  box_mythic_hd: 'assets/images/box_mythic_hd.png',
  pet_black_cat_hd_quad_idle: 'assets/images/pet_black_cat_hd_quad_idle.png',
  pet_black_cat_hd_quad_walk: 'assets/images/pet_black_cat_hd_quad_walk.png',
  pet_black_cat_hd_quad_jump: 'assets/images/pet_black_cat_hd_quad_jump.png',
  shopkeeper_hd_idle: 'assets/images/shopkeeper_hd_idle.png',
  shopkeeper_hd_walk: 'assets/images/shopkeeper_hd_walk.png',
};

export function getFigureAssetAspectRatio(key: FigureAssetKey): number {
  switch (key) {
    case 'fig_common':
      return getConfig('assetFigCommonAspectRatio');
    case 'fig_neko_cafe':
      return getConfig('assetFigNekoCafeAspectRatio');
    case 'fig_basic':
      return getConfig('assetFigBasicAspectRatio');
    case 'fig_bunny_gamer':
      return getConfig('assetFigBunnyGamerAspectRatio');
    case 'fig_rare':
      return getConfig('assetFigRareAspectRatio');
    case 'fig_elf_forest':
      return getConfig('assetFigElfForestAspectRatio');
    case 'fig_epic':
      return getConfig('assetFigEpicAspectRatio');
    case 'fig_kitsune_kimono':
      return getConfig('assetFigKitsuneKimonoAspectRatio');
    case 'fig_legendary':
      return getConfig('assetFigLegendaryAspectRatio');
    case 'fig_dragon_knight':
      return getConfig('assetFigDragonKnightAspectRatio');
    case 'fig_mythic':
      return getConfig('assetFigMythicAspectRatio');
    case 'fig_angel_fairy':
      return getConfig('assetFigAngelFairyAspectRatio');
  }
}

export function getBoxAssetAspectRatio(boxType: BoxType): number {
  switch (boxType) {
    case 'cardboard':
      return getConfig('assetBoxCardboardHdAspectRatio');
    case 'common':
      return getConfig('assetBoxCommonHdAspectRatio');
    case 'basic':
      return getConfig('assetBoxBasicHdAspectRatio');
    case 'rare':
      return getConfig('assetBoxRareHdAspectRatio');
    case 'epic':
      return getConfig('assetBoxEpicHdAspectRatio');
    case 'legendary':
      return getConfig('assetBoxLegendaryHdAspectRatio');
    case 'mythic':
      return getConfig('assetBoxMythicHdAspectRatio');
  }
}

export interface RarityMeta {
  id: Rarity;
  label: string;
  color: string;
  bgTint: string;
  symbol: string;
  order: number;
  baseUpgradeCost: number;
}

export const RARITY_ORDER: Rarity[] = [
  'common',
  'basic',
  'rare',
  'epic',
  'legendary',
  'mythic',
];

export const RARITY_META: Record<Rarity, RarityMeta> = {
  common: {
    id: 'common',
    label: 'Común',
    color: '#94A3B8',
    bgTint: '#F1F5F9',
    symbol: '●',
    order: 0,
    baseUpgradeCost: 30,
  },
  basic: {
    id: 'basic',
    label: 'Básico',
    color: '#34D399',
    bgTint: '#ECFDF5',
    symbol: '◆',
    order: 1,
    baseUpgradeCost: 120,
  },
  rare: {
    id: 'rare',
    label: 'Raro',
    color: '#38BDF8',
    bgTint: '#F0F9FF',
    symbol: '▲',
    order: 2,
    baseUpgradeCost: 600,
  },
  epic: {
    id: 'epic',
    label: 'Épico',
    color: '#C084FC',
    bgTint: '#FAF5FF',
    symbol: '★',
    order: 3,
    baseUpgradeCost: 2800,
  },
  legendary: {
    id: 'legendary',
    label: 'Legendario',
    color: '#FBBF24',
    bgTint: '#FFFBEB',
    symbol: '♛',
    order: 4,
    baseUpgradeCost: 14000,
  },
  mythic: {
    id: 'mythic',
    label: 'Mítico',
    color: '#F472B6',
    bgTint: '#FDF2F8',
    symbol: '✦',
    order: 5,
    baseUpgradeCost: 65000,
  },
};

export interface BoxMeta {
  id: BoxType;
  label: string;
  color: string;
  ribbonColor: string;
  unlockCost: number;
  drops: Partial<Record<Rarity, number>>; // percentages summing to 100
  weightBase: number;
}

export const BOX_ORDER: BoxType[] = [
  'cardboard',
  'common',
  'basic',
  'rare',
  'epic',
  'legendary',
  'mythic',
];

export const BOX_META: Record<BoxType, BoxMeta> = {
  cardboard: {
    id: 'cardboard',
    label: 'Cartón Gratis',
    color: '#A67B5B',
    ribbonColor: '#E8CFAF',
    unlockCost: 0,
    drops: {common: 100},
    weightBase: 100,
  },
  common: {
    id: 'common',
    label: 'Caja Común',
    color: '#94A3B8',
    ribbonColor: '#CBD5E1',
    unlockCost: 25,
    drops: {common: 75, basic: 20, rare: 5},
    weightBase: 72,
  },
  basic: {
    id: 'basic',
    label: 'Caja Básica',
    color: '#34D399',
    ribbonColor: '#A7F3D0',
    unlockCost: 150,
    drops: {common: 45, basic: 38, rare: 14, epic: 3},
    weightBase: 48,
  },
  rare: {
    id: 'rare',
    label: 'Caja Rara',
    color: '#38BDF8',
    ribbonColor: '#BAE6FD',
    unlockCost: 850,
    drops: {common: 20, basic: 30, rare: 34, epic: 13, legendary: 3},
    weightBase: 28,
  },
  epic: {
    id: 'epic',
    label: 'Caja Épica',
    color: '#C084FC',
    ribbonColor: '#F0ABFC',
    unlockCost: 4500,
    drops: {common: 5, basic: 15, rare: 30, epic: 35, legendary: 12, mythic: 3},
    weightBase: 14,
  },
  legendary: {
    id: 'legendary',
    label: 'Caja Legendaria',
    color: '#FBBF24',
    ribbonColor: '#FEF08A',
    unlockCost: 25000,
    drops: {basic: 5, rare: 15, epic: 32, legendary: 38, mythic: 10},
    weightBase: 7,
  },
  mythic: {
    id: 'mythic',
    label: 'Caja Mítica',
    color: '#F472B6',
    ribbonColor: '#67E8F9',
    unlockCost: 150000,
    drops: {rare: 10, epic: 25, legendary: 40, mythic: 25},
    weightBase: 3.5,
  },
};

export interface AnimeFigure {
  id: number; // 1..100 (stable across saves)
  name: string;
  rarity: Rarity;
  era: string; // Época temática
  species: string; // Humana o Semihumana
  outfit: string; // Vestimenta detallada
  hairstyle: string; // Peinado y color de cabello
  eyeColor: string; // Color y estilo de ojos
  pose: string; // Pose elegante o dinámica
  gender: 'girl' | 'boy';
  basePrice: number;
  assetKey: FigureAssetKey;
  hueRotateDeg: number; // Curated natural range (-16..+18 deg; flagships at 0deg)
  saturatePct: number; // Subtle tasteful saturation tuning (94..112%)
  brightnessPct: number; // Subtle tasteful brightness tuning (97..104%)
  pedestalAccent: string;
}

/**
 * Returns a tasteful, skin-safe CSS/Canvas filter string for a collectible figurine.
 * Base flagship figures stay at 0deg / 100% / 100% (returns undefined = 100% original pixel art).
 */
export function getFigureCssFilter(
  fig: Pick<AnimeFigure, 'hueRotateDeg' | 'saturatePct' | 'brightnessPct'>,
  discovered = true,
): string | undefined {
  if (!discovered) {
    return 'brightness(0) opacity(0.24)';
  }
  const parts: string[] = [];
  if (fig.hueRotateDeg !== 0) {
    parts.push(`hue-rotate(${fig.hueRotateDeg}deg)`);
  }
  if (fig.saturatePct && fig.saturatePct !== 100) {
    parts.push(`saturate(${fig.saturatePct}%)`);
  }
  if (fig.brightnessPct && fig.brightnessPct !== 100) {
    parts.push(`brightness(${fig.brightnessPct}%)`);
  }
  return parts.length > 0 ? parts.join(' ') : undefined;
}

interface ArchetypeVisualSpec {
  era: string;
  species: string;
  outfits: string[];
  hairstyles: string[];
  eyeColors: string[];
  poses: string[];
}

// Curated visual specs aligned 1:1 with the 12 regenerated tall slender 32-bit pixel-art anime girl sprites
const ARCHETYPE_SPECS: Record<FigureAssetKey, ArchetypeVisualSpec> = {
  fig_common: {
    era: 'Escolar 90s',
    species: 'Humana',
    outfits: [
      'Cárdigan crema y uniforme marinero con lazo burdeos',
      'Uniforme marinero clásico con falda a cuadros y mocasines',
      'Cárdigan de punto cálido con cuaderno atado con cinta',
      'Blusa escolar plisada con lazo carmesí y calcetas blancas',
    ],
    hairstyles: [
      'Trenzas gemelas castañas con flequillo suave',
      'Trenzas acarameladas con mechones enmarcando el rostro',
      'Doble trenza avellana con flequillo retro 90s',
      'Trenzas chocolate brillante con ondas delicadas',
    ],
    eyeColors: [
      'Ámbar miel cálido',
      'Dorado avellana dulce',
      'Caramelo luminoso',
      'Miel otoñal expresivo',
    ],
    poses: [
      'Tímida tocando una trenza con cuaderno en brazo',
      'Paso escolar suave con sonrisa serena',
      'Saludo reservado sosteniendo diario con lazo',
      'Postura grácil de fin de clases sobre pedestal crema',
    ],
  },
  fig_neko_cafe: {
    era: 'Moderna Kawaii',
    species: 'Semihumana Neko',
    outfits: [
      'Vestido pastelero rosa fresa con delantal de encaje blanco',
      'Traje maid pastelería con lazos satinados y Mary Janes',
      'Vestido volantes crema-fresa con puños de encaje',
      'Uniforme repostería kawaii con calcetas de puntilla',
    ],
    hairstyles: [
      'Ondas largas melocotón con orejas de gato negras y moños',
      'Cabello durazno ondulado con lazos pastel y cola curva',
      'Melena coral suave con orejas felinas aterciopeladas',
      'Rizos rosados sedosos con cintas de cafetería',
    ],
    eyeColors: [
      'Esmeralda brillante',
      'Jade chispeante',
      'Menta cristalina',
      'Verde bosque luminoso',
    ],
    poses: [
      'Saludando alegremente con cola felina en espiral',
      'Bienvenida de cafetería con guiño tierno',
      'Paso coqueto mostrando delantal con volantes',
      'Pose dulce ofreciendo pastelitos sobre pedestal rosa',
    ],
  },
  fig_basic: {
    era: 'Pop Contemporánea',
    species: 'Humana',
    outfits: [
      'Vestido idol menta en capas con volantes y botines blancos',
      'Traje de escenario pop con lazo estrella y guantes de encaje',
      'Minivestido pastel brillante con cintas flotantes',
      'Atuendo concierto pop con perlas y botas con lazo',
    ],
    hairstyles: [
      'Coletas gemelas largas menta-agua con lazos estelares',
      'Dos coletas turquesa brillante con ondas chispeantes',
      'Twin-tails aguamarina con moños perlados',
      'Coletas celeste menta con flequillo idol',
    ],
    eyeColors: [
      'Coral dorado en guiño alegre',
      'Ámbar rosado radiante',
      'Melocotón destellante',
      'Dorado pop expresivo',
    ],
    poses: [
      'Guiño idol sosteniendo micrófono estrella en paso de baile',
      'Giro pop en puntillas sobre escenario menta',
      'Pose estelar saludando al público con sonrisa vibrante',
      'Paso de coreografía con cintas al vuelo',
    ],
  },
  fig_bunny_gamer: {
    era: 'Urbana Y2K',
    species: 'Semihumana Coneja',
    outfits: [
      'Chaqueta crop menta, falda plisada lila y auriculares pastel',
      'Streetwear Y2K con calcetas a rayas y zapatillas chunky',
      'Sudadera bicolor neón suave con gargantilla y liga estrella',
      'Conjunto gamer urbano pastel con detalles holográficos',
    ],
    hairstyles: [
      'Bob lila-plata con broches estrella y largas orejas caídas blancas',
      'Media melena lavanda-cian con orejas de coneja esponjosas',
      'Corte bob perlado con horquillas kawaii Y2K',
      'Cabello corto plata pastel con puntas menta',
    ],
    eyeColors: [
      'Violeta brillante',
      'Amatista neón',
      'Lavanda intenso',
      'Púrpura eléctrico',
    ],
    poses: [
      'Señal de paz con actitud urbana relajada',
      'Pose gamer confiada sobre pedestal menta-lila',
      'Postura streetwear dinámica con sonrisa pícara',
      'Saludo Y2K luciendo auriculares luminosos',
    ],
  },
  fig_rare: {
    era: 'Victoriana Gótica',
    species: 'Humana',
    outfits: [
      'Vestido gótico morado medianoche con encaje blanco y lazo estrella',
      'Corsé victoriano nocturno con volantes, guantes blancos y medias cruzadas',
      'Atuendo astróloga gótica con cintas lavanda y tacones con moño',
      'Vestido de terciopelo índigo con cuello estelar y encaje fino',
    ],
    hairstyles: [
      'Ondas largas azul medianoche con gran lazo estrella lila',
      'Cascada ondulada índigo profundo con flequillo elegante',
      'Melena nocturna con reflejos violeta y broche lunar',
      'Cabello largo azul noche con lazo de satén lavanda',
    ],
    eyeColors: [
      'Lavanda soñador',
      'Violeta estelar',
      'Lila crepuscular',
      'Amatista sereno',
    ],
    poses: [
      'Elegante mano al pecho sobre pedestal gótico zafiro',
      'Pose melancólica con cintas flotando al viento',
      'Reverencia victoriana de salón nocturno',
      'Postura refinada de mirada estelar',
    ],
  },
  fig_elf_forest: {
    era: 'Fantasía Medieval',
    species: 'Semihumana Elfa',
    outfits: [
      'Túnica esmeralda bordada con corsé dorado y capa de hojas',
      'Vestido élfico verde bosque con ribetes rúnicos y botas altas',
      'Atuendo druida medieval con broche áureo y manto frondoso',
      'Túnica silvestre marfil-esmeralda con brazales bordados',
    ],
    hairstyles: [
      'Trenza larga dorada con florecillas blancas y orejas élficas',
      'Cabello rubio solar tejido con flores silvestres',
      'Trenza lateral miel brillante con mechones suaves',
      'Melena dorada de alta elfa adornada con capullos',
    ],
    eyeColors: [
      'Turquesa cristalino',
      'Aguamarina feérico',
      'Esmeralda claro',
      'Cian de manantial',
    ],
    poses: [
      'Serena sosteniendo báculo de madera y cristal sobre musgo',
      'Postura noble de guardiana del claro encantado',
      'Pose contemplativa canalizando magia natural',
      'Paso solemne entre cristales esmeralda',
    ],
  },
  fig_epic: {
    era: 'Cyberpunk 2099',
    species: 'Humana',
    outfits: [
      'Chaqueta techwear negra-lila neón, falda holográfica y visor',
      'Armadura ligera ciber-urbana con botas altas de neón cian',
      'Conjunto táctico futurista con correas luminosas y katana plasma',
      'Traje cyberpunk iridiscente con mangas abullonadas neón',
    ],
    hairstyles: [
      'Cabello largo platino plateado con puntas cian neón',
      'Melena asimétrica hielo-plata con visor en la frente',
      'Liso futurista blanco metálico con degradado turquesa',
      'Cabello suelto al viento con destellos cibernéticos',
    ],
    eyeColors: [
      'Rosa rubí decidido',
      'Magenta neón brillante',
      'Fucsia láser',
      'Carmesí cibernético',
    ],
    poses: [
      'Guardia lista empuñando katana de plasma luminosa',
      'Postura de combate elegante sobre pedestal hexagonal neón',
      'Pose desafiante con mano en cintura y sable encendido',
      'Despliegue ciber-samurái con cabello ondeando',
    ],
  },
  fig_kitsune_kimono: {
    era: 'Era Edo',
    species: 'Semihumana Kitsune',
    outfits: [
      'Kimono furisode carmesí con sakura dorada, obi lila y geta',
      'Kimono ceremonial de santuario con bordados áureos y cintas',
      'Furisode tradicional bermellón con mangas largas y faja brocada',
      'Traje festivo Era Edo con estampado floral y sandalias lacadas',
    ],
    hairstyles: [
      'Cabello blanco nieve largo con orejas de zorro coral y kanzashi',
      'Melena plateada sedosa con adorno floral y colas esponjosas',
      'Cabello níveo suelto con horquilla de cerezo y múltiples colas',
      'Liso marfil brillante con orejas kitsune ribeteadas en coral',
    ],
    eyeColors: [
      'Ámbar dorado místico',
      'Oro crepuscular',
      'Topacio hechizante',
      'Miel ardiente',
    ],
    poses: [
      'Refinada cubriendo media sonrisa con abanico plegable',
      'Danza de santuario con colas desplegadas en abanico',
      'Paso grácil sobre pedestal de laca con pétalos de sakura',
      'Saludo místico sosteniendo abanico dorado',
    ],
  },
  fig_legendary: {
    era: 'Barroca Real',
    species: 'Humana',
    outfits: [
      'Vestido-armadura marfil y oro con capa carmesí y tiara de perlas',
      'Coraza ceremonial barroca con hombreras aladas y falda en capas',
      'Traje de gala real bordado en hilo de oro y grebas doradas',
      'Armadura imperial de valquiria con brocados marfil y rubí',
    ],
    hairstyles: [
      'Tirabuzones barrocos rubio champán con tiara real',
      'Rizos imperiales dorados enmarcados por diadema de perlas',
      'Bucles cortesanos marfil-oro con flequillo pulido',
      'Peinado palaciego de bucles dobles con corona joya',
    ],
    eyeColors: [
      'Azul zafiro imperial',
      'Cobalto regio',
      'Zafiro luminoso',
      'Azul real sereno',
    ],
    poses: [
      'Majestuosa sosteniendo alabarda solar sobre pedestal alado',
      'Postura soberana con capa ondeando al viento',
      'Guardia real firme con mirada noble e inquebrantable',
      'Presentación de corte imperial con alabarda dorada',
    ],
  },
  fig_dragon_knight: {
    era: 'Imperio Antiguo',
    species: 'Semihumana Dragona',
    outfits: [
      'Armadura imperial marfil y oro con alas coral y grebas doradas',
      'Coraza dracónica ceremonial con hombreras áureas y cola escamada',
      'Traje de caballera dragona con faldón carmesí y lanza cristal',
      'Placas doradas del Imperio Antiguo con cuernos obsidiana-oro',
    ],
    hairstyles: [
      'Melena larga rosa carmesí con cuernos curvos obsidiana-oro',
      'Cabello largo rubí-coral fluyendo entre alas dracónicas',
      'Ondas encendidas granate con orejas puntiagudas y cuernos',
      'Melena carmesí indómita con destellos cálidos',
    ],
    eyeColors: [
      'Verde esmeralda dorado fiero',
      'Jade dracónico brillante',
      'Esmeralda incandescente',
      'Verde áureo indomable',
    ],
    poses: [
      'Heroica mano en cintura empuñando lanza de cristal',
      'Postura triunfal con alas coral desplegadas sobre oro',
      'Guardia imperial con cola escamada y mirada valiente',
      'Pose de campeona del Imperio Antiguo',
    ],
  },
  fig_mythic: {
    era: 'Era Celestial',
    species: 'Celestial',
    outfits: [
      'Vestido astral blanco y galaxia estrellada con cintas cósmicas',
      'Túnica de alta costura estelar con velo nebulosa y tiara lunar',
      'Gala celestial con forro de constelaciones y sandalias de estrellas',
      'Vestido etéreo perlado con aros astrolabio de luz',
    ],
    hairstyles: [
      'Cabello larguísimo iridiscente lavanda-cian con corona lunar',
      'Cascada cósmica pastel salpicada de estrellas flotantes',
      'Melena galáctica perlada con mechones turquesa y lila',
      'Cabello divino flotante en gravedad cero con media luna',
    ],
    eyeColors: [
      'Heterocromía violeta y dorado luminoso',
      'Lavanda estelar con destello áureo',
      'Amatista astral y oro cósmico',
      'Iris prismático de nebulosa',
    ],
    poses: [
      'Levitando etérea acunando una estrella sobre pedestal lunar',
      'Ascensión divina rodeada de anillos de luz estelar',
      'Bendición celestial flotando sobre cristales prismáticos',
      'Gracia cósmica suspendida entre cintas galácticas',
    ],
  },
  fig_angel_fairy: {
    era: 'Reino Mítico',
    species: 'Semihumana Hada-Ángel',
    outfits: [
      'Vestido de gala arcoíris con encaje perlado y alas de vitral',
      'Ballgown iridiscente en capas con lazo cristal y sandalias de cinta',
      'Traje real feérico con reflejos prismáticos y gargantilla floral',
      'Vestido de baile de cristal con volantes pastel y alas luminosas',
    ],
    hairstyles: [
      'Cabello lila pastel y rubio perla en trenza floral larga',
      'Ondas nacaradas con flores blancas trenzadas al vuelo',
      'Melena lavanda-perla etérea con trenza lateral encantada',
      'Cabello suave arcoíris pastel coronado con florecillas',
    ],
    eyeColors: [
      'Azul cielo y rosa radiante',
      'Celeste irisado luminoso',
      'Zafiro pastel chispeante',
      'Cielo cristalino alegre',
    ],
    poses: [
      'Giro flotante con brazos abiertos sobre loto de cristal',
      'Danza aérea desplegando alas de mariposa-ángel',
      'Salto feérico radiante sobre pedestal prismático',
      'Vuelo elegante entre destellos de arcoíris',
    ],
  },
};

// Curated skin-safe color variations per archetype:
// First occurrence (index 0) is ALWAYS 100% pure original pixel art (0deg, 100%, 100%).
const NATURAL_PALETTE_STEPS: ReadonlyArray<{
  hue: number;
  sat: number;
  bri: number;
}> = [
  {hue: 0, sat: 100, bri: 100},
  {hue: 6, sat: 104, bri: 101},
  {hue: -6, sat: 103, bri: 100},
  {hue: 12, sat: 100, bri: 102},
  {hue: -11, sat: 102, bri: 99},
  {hue: 16, sat: 98, bri: 102},
  {hue: -15, sat: 98, bri: 101},
  {hue: 4, sat: 110, bri: 103},
  {hue: -4, sat: 95, bri: 103},
  {hue: 10, sat: 106, bri: 98},
  {hue: -9, sat: 108, bri: 102},
  {hue: 14, sat: 96, bri: 104},
];

// Deterministic builder for exactly 100 unique tall slender 32-bit pixel-art anime girl figurines:
// 25 Common (1-5), 22 Basic (12-25), 18 Rare (60-120), 15 Epic (300-650),
// 12 Legendary (1500-3500), 8 Mythic (10000-50000).
// Covers ALL 12 regenerated archetypes cleanly while preserving stable IDs 1..100 for existing saves!
function buildCatalog100(): AnimeFigure[] {
  const catalog: AnimeFigure[] = [];
  let nextId = 1;

  // [name, assetKey, basePrice]
  const commonSpecs: Array<[string, FigureAssetKey, number]> = [
    ['Momo Pastel', 'fig_neko_cafe', 1],
    ['Yuki Escolar 90s', 'fig_common', 1],
    ['Hana Crema', 'fig_common', 1],
    ['Kuro Neko-Chan', 'fig_neko_cafe', 2],
    ['Mikan Dulce', 'fig_neko_cafe', 2],
    ['Aoi Cuaderno', 'fig_common', 2],
    ['Sora Té Verde', 'fig_neko_cafe', 2],
    ['Nana Panadera', 'fig_neko_cafe', 2],
    ['Riko Cárdigan', 'fig_common', 3],
    ['Peko Conejita', 'fig_bunny_gamer', 3],
    ['Tama Gatita', 'fig_neko_cafe', 3],
    ['Haruka Aula', 'fig_common', 3],
    ['Koko Frutilla', 'fig_neko_cafe', 3],
    ['Miu Heladera', 'fig_neko_cafe', 3],
    ['Chika Lectora', 'fig_common', 4],
    ['Lulu Florista', 'fig_elf_forest', 4],
    ['Yume Caramelo', 'fig_common', 4],
    ['Fuyu Trenzas', 'fig_common', 4],
    ['Nori Dibujante', 'fig_common', 4],
    ['Pipi Pastelera', 'fig_neko_cafe', 4],
    ['Mina Campanilla', 'fig_neko_cafe', 5],
    ['Ruru Receso', 'fig_common', 5],
    ['Saki Primavera', 'fig_common', 5],
    ['Miel Pop-Debut', 'fig_basic', 5],
    ['Kana Nube', 'fig_bunny_gamer', 5],
  ];

  const basicSpecs: Array<[string, FigureAssetKey, number]> = [
    ['Menta Idol Estelar', 'fig_basic', 12],
    ['Usagi Arcade Y2K', 'fig_bunny_gamer', 13],
    ['Kira Streamer', 'fig_bunny_gamer', 13],
    ['Neko Matcha', 'fig_neko_cafe', 14],
    ['Hoshi Cantante', 'fig_basic', 14],
    ['Lina Patinadora', 'fig_bunny_gamer', 15],
    ['Mei Cosplay Edo', 'fig_kitsune_kimono', 15],
    ['Kana Ritmo Pop', 'fig_basic', 16],
    ['Rina Consola', 'fig_bunny_gamer', 16],
    ['Bera Bosquecito', 'fig_elf_forest', 17],
    ['Yuzu Melodía', 'fig_basic', 18],
    ['Mochi Bailarina', 'fig_basic', 18],
    ['Chloé Escolar Retro', 'fig_common', 19],
    ['Nemu Tecladista', 'fig_bunny_gamer', 20],
    ['Fio Herbolaria', 'fig_elf_forest', 20],
    ['Akari Karaoke', 'fig_basic', 21],
    ['Tsubomi Festival', 'fig_kitsune_kimono', 22],
    ['Vivi Chicle Y2K', 'fig_bunny_gamer', 22],
    ['Rumi Popstar', 'fig_basic', 23],
    ['Suzu Merienda', 'fig_neko_cafe', 24],
    ['Noemi Escenario', 'fig_basic', 24],
    ['Sera Auriculares', 'fig_bunny_gamer', 25],
  ];

  const rareSpecs: Array<[string, FigureAssetKey, number]> = [
    ['Noctis Gótica Estelar', 'fig_rare', 60],
    ['Sylphie Alta Elfa', 'fig_elf_forest', 65],
    ['Luna Astróloga', 'fig_rare', 68],
    ['Nyx Ciber-Coneja', 'fig_bunny_gamer', 72],
    ['Aerin Hoja Dorada', 'fig_elf_forest', 75],
    ['Faye Flor de Bosque', 'fig_elf_forest', 78],
    ['Vela Terciopelo', 'fig_rare', 82],
    ['Emi Encaje Lunar', 'fig_rare', 85],
    ['Konomi Santuario', 'fig_kitsune_kimono', 88],
    ['Iris Cristal', 'fig_angel_fairy', 92],
    ['Lyra Guardabosques', 'fig_elf_forest', 95],
    ['Celia Hada Rocío', 'fig_elf_forest', 98],
    ['Selene Victoriana', 'fig_rare', 102],
    ['Mirei Pastelería Real', 'fig_neko_cafe', 106],
    ['Talia Arco Lunar', 'fig_elf_forest', 110],
    ['Noa Gamer Pro', 'fig_bunny_gamer', 114],
    ['Yoko Linterna', 'fig_kitsune_kimono', 118],
    ['Sera Bruja Zafiro', 'fig_rare', 120],
  ];

  const epicSpecs: Array<[string, FigureAssetKey, number]> = [
    ['Rei Katana Neón', 'fig_epic', 300],
    ['Tamamo Sakura Edo', 'fig_kitsune_kimono', 325],
    ['Ayame Nieve', 'fig_kitsune_kimono', 350],
    ['Nova Cibernética', 'fig_epic', 375],
    ['Kaguya Linterna', 'fig_kitsune_kimono', 400],
    ['Himeko Abanico', 'fig_kitsune_kimono', 425],
    ['Cyber-Mika 2099', 'fig_epic', 450],
    ['Satsuki Pétalo', 'fig_kitsune_kimono', 475],
    ['Violeta Mística', 'fig_rare', 500],
    ['Eris Esmeralda', 'fig_elf_forest', 525],
    ['Miyu Siete Colas', 'fig_kitsune_kimono', 550],
    ['Kira Plasma', 'fig_epic', 575],
    ['Kuroha Oráculo', 'fig_kitsune_kimono', 600],
    ['Aurelia Encantada', 'fig_angel_fairy', 625],
    ['Vespera Neón', 'fig_epic', 650],
  ];

  const legendarySpecs: Array<[string, FigureAssetKey, number]> = [
    ['Valeria Valquiria Real', 'fig_legendary', 1500],
    ['Draconia Lanza Cristal', 'fig_dragon_knight', 1700],
    ['Ignis Dragona Imperial', 'fig_dragon_knight', 1900],
    ['Aurelia Barroca', 'fig_legendary', 2100],
    ['Crimson Soberana', 'fig_dragon_knight', 2250],
    ['Sora Emperatriz Edo', 'fig_kitsune_kimono', 2450],
    ['Freya Alas Coral', 'fig_dragon_knight', 2650],
    ['Hikari Ciber-Reina', 'fig_epic', 2850],
    ['Beatrice Alabarda Solar', 'fig_legendary', 3000],
    ['Amaterasu Nueve Colas', 'fig_kitsune_kimono', 3200],
    ['Elara Reina Elfa', 'fig_elf_forest', 3350],
    ['Rubea Guardiana Áurea', 'fig_legendary', 3500],
  ];

  const mythicSpecs: Array<[string, FigureAssetKey, number]> = [
    ['Celestia Diosa Estelar', 'fig_mythic', 10000],
    ['Serafina Reina Hada', 'fig_angel_fairy', 14000],
    ['Aurora Galáctica', 'fig_mythic', 18000],
    ['Astrid Dragona Astral', 'fig_dragon_knight', 24000],
    ['Lumia Loto de Cristal', 'fig_angel_fairy', 30000],
    ['Kitsune Divina', 'fig_kitsune_kimono', 36000],
    ['Valkiria Sol Eterno', 'fig_legendary', 42000],
    ['Eternia Diosa Otaku', 'fig_mythic', 50000],
  ];

  const groups: Array<[Rarity, typeof commonSpecs]> = [
    ['common', commonSpecs],
    ['basic', basicSpecs],
    ['rare', rareSpecs],
    ['epic', epicSpecs],
    ['legendary', legendarySpecs],
    ['mythic', mythicSpecs],
  ];

  const pedestalAccents: Record<Rarity, string[]> = {
    common: ['#F3E8D2', '#FBCFE8', '#E2E8F0', '#DDD6FE'],
    basic: ['#6EE7B7', '#A7F3D0', '#5EEAD4', '#C4B5FD'],
    rare: ['#818CF8', '#38BDF8', '#60A5FA', '#34D399'],
    epic: ['#C084FC', '#F472B6', '#FB7185', '#38BDF8'],
    legendary: ['#FBBF24', '#F59E0B', '#FCD34D', '#FB923C'],
    mythic: ['#F472B6', '#67E8F9', '#C084FC', '#FDE047'],
  };

  // Track occurrence count per archetype so the flagship (count === 0) ALWAYS keeps 0deg original colors!
  const archetypeCounter: Record<FigureAssetKey, number> = {
    fig_common: 0,
    fig_neko_cafe: 0,
    fig_basic: 0,
    fig_bunny_gamer: 0,
    fig_rare: 0,
    fig_elf_forest: 0,
    fig_epic: 0,
    fig_kitsune_kimono: 0,
    fig_legendary: 0,
    fig_dragon_knight: 0,
    fig_mythic: 0,
    fig_angel_fairy: 0,
  };

  for (const [rarity, list] of groups) {
    list.forEach(([name, assetKey, basePrice], idx) => {
      const spec = ARCHETYPE_SPECS[assetKey];
      const occ = archetypeCounter[assetKey]++;
      // Keep flagship occurrence (occ === 0) AND first card of each rarity tier crisp original palette!
      const palette =
        occ === 0 || idx === 0
          ? NATURAL_PALETTE_STEPS[0]
          : NATURAL_PALETTE_STEPS[occ % NATURAL_PALETTE_STEPS.length];
      const accents = pedestalAccents[rarity];

      catalog.push({
        id: nextId++,
        name,
        rarity,
        era: spec.era,
        species: spec.species,
        outfit: spec.outfits[occ % spec.outfits.length],
        hairstyle: spec.hairstyles[occ % spec.hairstyles.length],
        eyeColor: spec.eyeColors[occ % spec.eyeColors.length],
        pose: spec.poses[occ % spec.poses.length],
        gender: 'girl',
        basePrice,
        assetKey,
        hueRotateDeg: palette.hue,
        saturatePct: palette.sat,
        brightnessPct: palette.bri,
        pedestalAccent: accents[idx % accents.length],
      });
    });
  }

  return catalog;
}

export const FIGURES_CATALOG: AnimeFigure[] = buildCatalog100();

export const FIGURES_BY_ID: Record<number, AnimeFigure> = Object.fromEntries(
  FIGURES_CATALOG.map((f) => [f.id, f]),
);

export const FIGURES_BY_RARITY: Record<Rarity, AnimeFigure[]> = {
  common: FIGURES_CATALOG.filter((f) => f.rarity === 'common'),
  basic: FIGURES_CATALOG.filter((f) => f.rarity === 'basic'),
  rare: FIGURES_CATALOG.filter((f) => f.rarity === 'rare'),
  epic: FIGURES_CATALOG.filter((f) => f.rarity === 'epic'),
  legendary: FIGURES_CATALOG.filter((f) => f.rarity === 'legendary'),
  mythic: FIGURES_CATALOG.filter((f) => f.rarity === 'mythic'),
};

export const FIGURE_SPECIES_OPTIONS: string[] = Array.from(
  new Set(FIGURES_CATALOG.map((f) => f.species)),
);

export const FIGURE_ERA_OPTIONS: string[] = Array.from(
  new Set(FIGURES_CATALOG.map((f) => f.era)),
);

// ==========================================
// ROOM CUSTOMIZATION, PETS & PROFILE COSMETICS
// ==========================================

export interface DecorItem {
  id: string;
  name: string;
  category:
    | 'wall'
    | 'lighting'
    | 'desk'
    | 'lamp'
    | 'pc'
    | 'poster'
    | 'rug'
    | 'pet'
    | 'frame'
    | 'avatar';
  cost: number;
  primaryColor: string;
  secondaryColor: string;
  badge?: string;
  isMythical?: boolean;
}

export const WALL_ITEMS: DecorItem[] = [
  {id: 'wall_pink', name: 'Rosa Otaku', category: 'wall', cost: 0, primaryColor: '#FBCFE8', secondaryColor: '#FCE7F3'},
  {id: 'wall_lavender', name: 'Lavanda Estelar', category: 'wall', cost: 220, primaryColor: '#DDD6FE', secondaryColor: '#EDE9FE'},
  {id: 'wall_mint', name: 'Menta Pastel', category: 'wall', cost: 450, primaryColor: '#A7F3D0', secondaryColor: '#D1FAE5'},
  {id: 'wall_peach', name: 'Durazno Kawaii', category: 'wall', cost: 900, primaryColor: '#FED7AA', secondaryColor: '#FFEDD5'},
  {id: 'wall_sakura', name: 'Sakura', category: 'wall', cost: 2400, primaryColor: '#F9A8D4', secondaryColor: '#FDF2F8'},
  {id: 'wall_tokyo', name: 'Neón Tokio', category: 'wall', cost: 6500, primaryColor: '#3B1D5A', secondaryColor: '#581C87'},
];

export const LIGHTING_ITEMS: DecorItem[] = [
  {id: 'light_pink', name: 'Luz Rosa Suave', category: 'lighting', cost: 0, primaryColor: '#F9A8D4', secondaryColor: '#FDF2F8'},
  {id: 'light_rgb', name: 'Tiras LED RGB', category: 'lighting', cost: 350, primaryColor: '#38BDF8', secondaryColor: '#F472B6'},
  {id: 'light_sunset', name: 'Atardecer Dorado', category: 'lighting', cost: 1100, primaryColor: '#FBBF24', secondaryColor: '#FB7185'},
  {id: 'light_fairy', name: 'Luces de Hada', category: 'lighting', cost: 3200, primaryColor: '#FEF08A', secondaryColor: '#FBCFE8'},
  {id: 'light_galaxy', name: 'Brillo Galáctico', category: 'lighting', cost: 9500, primaryColor: '#C084FC', secondaryColor: '#22D3EE'},
];

export const DESK_STYLE_ITEMS: DecorItem[] = [
  {id: 'desk_wood', name: 'Madera Pastel', category: 'desk', cost: 0, primaryColor: '#F9A8D4', secondaryColor: '#FFF1F2'},
  {id: 'desk_rgb', name: 'Gamer Blanco RGB', category: 'desk', cost: 500, primaryColor: '#F8FAFC', secondaryColor: '#38BDF8'},
  {id: 'desk_sakura', name: 'Mesa Sakura', category: 'desk', cost: 2200, primaryColor: '#F472B6', secondaryColor: '#FCE7F3'},
  {id: 'desk_crystal', name: 'Cristal Futurista', category: 'desk', cost: 12000, primaryColor: '#67E8F9', secondaryColor: '#E0F2FE'},
];

export const LAMP_ITEMS: DecorItem[] = [
  {id: 'lamp_cat', name: 'Lámpara Gatito', category: 'lamp', cost: 0, primaryColor: '#FFF7ED', secondaryColor: '#F472B6'},
  {id: 'lamp_moon', name: 'Lámpara Luna', category: 'lamp', cost: 400, primaryColor: '#FEF08A', secondaryColor: '#C084FC'},
  {id: 'lamp_sakura', name: 'Flor Sakura', category: 'lamp', cost: 1600, primaryColor: '#F9A8D4', secondaryColor: '#F43F5E'},
  {id: 'lamp_star', name: 'Estrella Neón', category: 'lamp', cost: 5200, primaryColor: '#38BDF8', secondaryColor: '#FDE047'},
];

export const PC_ITEMS: DecorItem[] = [
  {id: 'pc_pastel', name: 'PC Pastel', category: 'pc', cost: 0, primaryColor: '#F9A8D4', secondaryColor: '#67E8F9'},
  {id: 'pc_dual', name: 'Dual Monitor RGB', category: 'pc', cost: 800, primaryColor: '#334155', secondaryColor: '#C084FC'},
  {id: 'pc_retro', name: 'Retro Kawaii', category: 'pc', cost: 2600, primaryColor: '#FEF3C7', secondaryColor: '#34D399'},
  {id: 'pc_holo', name: 'Estación Holográfica', category: 'pc', cost: 14000, primaryColor: '#22D3EE', secondaryColor: '#F472B6'},
];

export const POSTER_ITEMS: DecorItem[] = [
  {id: 'poster_idol', name: 'Póster Idol Pop', category: 'poster', cost: 0, primaryColor: '#F472B6', secondaryColor: '#FEF08A'},
  {id: 'poster_mecha', name: 'Póster Ciber-Samurái', category: 'poster', cost: 300, primaryColor: '#38BDF8', secondaryColor: '#C084FC'},
  {id: 'poster_kitsune', name: 'Póster Kitsune', category: 'poster', cost: 1400, primaryColor: '#FDA4AF', secondaryColor: '#FDE68A'},
  {id: 'poster_galaxy', name: 'Póster Ángel Estelar', category: 'poster', cost: 4500, primaryColor: '#818CF8', secondaryColor: '#F472B6'},
];

export const RUG_ITEMS: DecorItem[] = [
  {id: 'rug_heart', name: 'Alfombra Corazón', category: 'rug', cost: 0, primaryColor: '#F9A8D4', secondaryColor: '#FFF1F2'},
  {id: 'rug_cat', name: 'Alfombra Huellita', category: 'rug', cost: 280, primaryColor: '#DDD6FE', secondaryColor: '#FFFFFF'},
  {id: 'rug_mint', name: 'Alfombra Nube Menta', category: 'rug', cost: 1200, primaryColor: '#6EE7B7', secondaryColor: '#ECFDF5'},
  {id: 'rug_star', name: 'Alfombra Galaxia', category: 'rug', cost: 4200, primaryColor: '#7C3AED', secondaryColor: '#FDE047'},
];

export const PET_ITEMS: DecorItem[] = [
  {id: 'pet_black_cat', name: 'Gato Negro', category: 'pet', cost: 0, primaryColor: '#1F1B24', secondaryColor: '#FBBF24', badge: 'Inicial'},
  {id: 'pet_shiba', name: 'Shiba Inu', category: 'pet', cost: 400, primaryColor: '#F59E0B', secondaryColor: '#FEF3C7', badge: 'Normal'},
  {id: 'pet_bunny', name: 'Conejito Blanco', category: 'pet', cost: 900, primaryColor: '#FFFDFD', secondaryColor: '#F9A8D4', badge: 'Normal'},
  {id: 'pet_hamster', name: 'Hámster Dorado', category: 'pet', cost: 1600, primaryColor: '#FDBA74', secondaryColor: '#FFF7ED', badge: 'Normal'},
  {id: 'pet_sakura_dragon', name: 'Dragón Bebé Sakura', category: 'pet', cost: 6500, primaryColor: '#F472B6', secondaryColor: '#A7F3D0', badge: 'Mítica', isMythical: true},
  {id: 'pet_kitsune', name: 'Kitsune de 9 Colas', category: 'pet', cost: 16000, primaryColor: '#FFFFFF', secondaryColor: '#FB7185', badge: 'Mítica', isMythical: true},
  {id: 'pet_star_slime', name: 'Slime Estelar', category: 'pet', cost: 32000, primaryColor: '#A78BFA', secondaryColor: '#67E8F9', badge: 'Mítica', isMythical: true},
  {id: 'pet_phoenix', name: 'Fénix Miniatura', category: 'pet', cost: 75000, primaryColor: '#FB7185', secondaryColor: '#FDE047', badge: 'Mítica', isMythical: true},
];

export const FRAME_ITEMS: DecorItem[] = [
  {id: 'frame_pink', name: 'Marco Rosa Pixel', category: 'frame', cost: 0, primaryColor: '#F472B6', secondaryColor: '#FCE7F3'},
  {id: 'frame_mint', name: 'Marco Menta Gamer', category: 'frame', cost: 350, primaryColor: '#34D399', secondaryColor: '#ECFDF5'},
  {id: 'frame_gold', name: 'Marco Dorado Real', category: 'frame', cost: 2800, primaryColor: '#FBBF24', secondaryColor: '#FEF9C3'},
  {id: 'frame_prism', name: 'Marco Prismático', category: 'frame', cost: 18000, primaryColor: '#C084FC', secondaryColor: '#67E8F9'},
];

export const AVATAR_ITEMS: DecorItem[] = [
  {id: 'avatar_neko', name: 'Neko Pastel', category: 'avatar', cost: 0, primaryColor: '#F9A8D4', secondaryColor: '#4C1D95'},
  {id: 'avatar_gamer', name: 'Gamer Neón', category: 'avatar', cost: 300, primaryColor: '#38BDF8', secondaryColor: '#312E81'},
  {id: 'avatar_mage', name: 'Maga Estelar', category: 'avatar', cost: 1500, primaryColor: '#C084FC', secondaryColor: '#FDE047'},
  {id: 'avatar_samurai', name: 'Samurái Sakura', category: 'avatar', cost: 4800, primaryColor: '#FB7185', secondaryColor: '#F8FAFC'},
];

export const ALL_DECOR_ITEMS: DecorItem[] = [
  ...WALL_ITEMS,
  ...LIGHTING_ITEMS,
  ...DESK_STYLE_ITEMS,
  ...LAMP_ITEMS,
  ...PC_ITEMS,
  ...POSTER_ITEMS,
  ...RUG_ITEMS,
  ...PET_ITEMS,
  ...FRAME_ITEMS,
  ...AVATAR_ITEMS,
];

export const KAWAII_EMOTES = [
  {id: 'heart', icon: '❤️', label: 'Corazón'},
  {id: 'star', icon: '⭐', label: 'Estrella'},
  {id: 'cat', icon: '🐱', label: 'Gato'},
  {id: 'sparkle', icon: '✨', label: 'Brillo'},
  {id: 'wave', icon: '👋', label: 'Saludo'},
  {id: 'ribbon', icon: '🎀', label: 'Moño'},
] as const;

// ==========================================
// UPGRADE FORMULAS & ECONOMY HELPERS
// ==========================================

export const TABLE_SIZE_COSTS = [0, 120, 600, 3000, 15000] as const;
export const TABLE_SIZE_BOX_CAPS = [3, 5, 7, 9, 12] as const;
export const TABLE_SIZE_SHELF_SLOTS = [1, 2, 3, 4, 5] as const;

export interface UpgradeState {
  unlockedBoxes: Rarity[]; // 'cardboard' is always unlocked
  rarityLuckLevel: number; // 1..20
  boxCapacityLevel: number; // 1..9
  truckSpeedLevel: number; // 1..15
  tableSizeLevel: number; // 1..5
  valueLevels: Record<Rarity, number>; // 0..20 each
  cutterLevel: number; // 0..10
  petAssistantLevel: number; // 0..10
  streakLevel: number; // 0..5
}

export function getRarityLuckCost(level: number): number {
  return Math.round(40 * Math.pow(1.55, level - 1));
}

export function getBoxCapacityCost(level: number): number {
  return Math.round(60 * Math.pow(1.65, level - 1));
}

export function getTruckSpeedCost(level: number): number {
  return Math.round(50 * Math.pow(1.5, level - 1));
}

export function getTableSizeCost(currentLevel: number): number {
  if (currentLevel >= 5) return Infinity;
  return TABLE_SIZE_COSTS[currentLevel];
}

export function getRarityValueCost(rarity: Rarity, currentLevel: number): number {
  return Math.round(RARITY_META[rarity].baseUpgradeCost * Math.pow(1.45, currentLevel));
}

export function getCutterCost(currentLevel: number): number {
  return Math.round(180 * Math.pow(1.75, currentLevel));
}

export function getPetAssistantCost(currentLevel: number): number {
  return Math.round(250 * Math.pow(1.75, currentLevel));
}

export function getStreakCost(currentLevel: number): number {
  return Math.round(200 * Math.pow(1.9, currentLevel));
}

export function calcTruckInterval(speedLevel: number): number {
  const base = getConfig('truckBaseIntervalSec');
  const minSec = getConfig('truckMinIntervalSec');
  const t = Math.max(0, Math.min(1, (speedLevel - 1) / 14));
  return Number((base - (base - minSec) * t).toFixed(2));
}

export function calcMaxDeskBoxes(
  boxCapacityLevel: number,
  tableSizeLevel: number,
): number {
  const tableCap =
    TABLE_SIZE_BOX_CAPS[Math.max(0, Math.min(4, tableSizeLevel - 1))];
  const desired = Math.min(12, 2 + boxCapacityLevel);
  return Math.min(tableCap, desired);
}

export function calcMaxShelfSlots(tableSizeLevel: number): number {
  return TABLE_SIZE_SHELF_SLOTS[Math.max(0, Math.min(4, tableSizeLevel - 1))];
}

export function calcPetAutoOpenInterval(petAssistantLevel: number): number {
  if (petAssistantLevel <= 0) return Infinity;
  const t = Math.min(1, (petAssistantLevel - 1) / 9);
  return Number((8.0 - (8.0 - 1.5) * t).toFixed(2));
}

export function calcLikesBonusChancePct(likesReceived: number): number {
  const step = Math.max(1, getConfig('likesStep'));
  const perStep = getConfig('likesBonusPerStepPct');
  const cap = getConfig('likesMaxBonusPct');
  const steps = Math.floor(Math.max(0, likesReceived) / step);
  return Math.min(cap, Number((steps * perStep).toFixed(1)));
}

export function calcStreakMultiplier(
  streakLevel: number,
  streakCount: number,
): number {
  if (streakLevel <= 0 || streakCount <= 0) return 1;
  const maxForLevel = 1 + (streakLevel / 5) * (getConfig('streakMaxMultiplier') - 1);
  const ramp = Math.min(1, streakCount / 6);
  return Number((1 + (maxForLevel - 1) * ramp).toFixed(2));
}

export function calcFigureSellPrice(
  figure: AnimeFigure,
  valueLevels: Record<Rarity, number>,
  streakMultiplier = 1,
): number {
  const lvl = valueLevels[figure.rarity] || 0;
  const bonusPct = getConfig('rarityValueBonusPct') / 100;
  const upgraded = figure.basePrice * (1 + lvl * bonusPct);
  return Math.max(1, Math.round(upgraded * streakMultiplier));
}

export function rollBoxType(
  unlockedBoxes: Rarity[],
  rarityLuckLevel: number,
  rng: () => number = Math.random,
): BoxType {
  const pool: BoxType[] = ['cardboard', ...unlockedBoxes];
  if (pool.length === 1) return 'cardboard';

  // Higher rarityLuckLevel boosts higher unlocked boxes significantly
  const luckFactor = 1 + (rarityLuckLevel - 1) * 0.22;
  const weights = pool.map((type, idx) => {
    const meta = BOX_META[type];
    if (type === 'cardboard') {
      // Keep cardboard rarer once higher boxes are unlocked
      return Math.max(6, meta.weightBase / Math.pow(1.6, unlockedBoxes.length));
    }
    return meta.weightBase * Math.pow(luckFactor, idx * 0.55);
  });

  const total = weights.reduce((a, b) => a + b, 0);
  let r = rng() * total;
  for (let i = 0; i < pool.length; i++) {
    r -= weights[i];
    if (r <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

export function rollFigureFromBox(
  boxType: BoxType,
  rarityLuckLevel: number,
  rng: () => number = Math.random,
): AnimeFigure {
  if (boxType === 'cardboard') {
    // Free cardboard always drops a 1-coin Common figure!
    const oneCoinCommons = FIGURES_BY_RARITY.common.filter(
      (f) => f.basePrice === 1,
    );
    const list =
      oneCoinCommons.length > 0 ? oneCoinCommons : FIGURES_BY_RARITY.common;
    return list[Math.floor(rng() * list.length)];
  }

  const drops = BOX_META[boxType].drops;
  const luckPct = Math.max(0, (rarityLuckLevel - 1) * 1); // +1% luck/lvl
  const entries = (Object.entries(drops) as Array<[Rarity, number]>).map(
    ([rarity, pct]) => {
      const order = RARITY_META[rarity].order;
      const boosted = order >= 2 ? pct * (1 + luckPct * 0.015) : pct;
      return [rarity, boosted] as [Rarity, number];
    },
  );

  const total = entries.reduce((sum, [, w]) => sum + w, 0);
  let r = rng() * total;
  let chosenRarity: Rarity = entries[0][0];
  for (const [rarity, w] of entries) {
    r -= w;
    if (r <= 0) {
      chosenRarity = rarity;
      break;
    }
  }

  const candidates = FIGURES_BY_RARITY[chosenRarity];
  return candidates[Math.floor(rng() * candidates.length)];
}

export function formatCoins(n: number): string {
  if (!Number.isFinite(n)) return '0';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 10_000) return `${(n / 1_000).toFixed(1)}K`;
  return Math.floor(n).toLocaleString('es-ES');
}

// ==========================================
// PERSISTENCE, FRIENDS, CHAT & MULTIPLAYER TYPES
// ==========================================

export interface FriendEntry {
  code: string; // e.g. "#4821"
  name: string;
  playerId?: string;
  avatarId: string;
  frameId: string;
  lastSeenStatus: 'En sala' | 'Conectado' | 'Desconectado';
  likedByMe: boolean;
}

export interface ChatMessage {
  id: string;
  channel: 'room' | string; // 'room' or friend code '#1234'
  senderId: string;
  senderName: string;
  senderCode: string;
  text: string;
  emote?: string;
  ts: number;
}

export interface TradeOffer {
  id: string;
  fromPlayerId: string;
  fromName: string;
  toPlayerId: string;
  toName: string;
  offeredFigureId: number;
  requestedFigureId: number | null; // chosen by recipient before accepting
  fromConfirmed: boolean;
  toConfirmed: boolean;
  status: 'PENDING' | 'COMPLETED' | 'CANCELLED';
}

export interface RoomDecorState {
  wallId: string;
  lightingId: string;
  deskId: string;
  lampId: string;
  pcId: string;
  posterId: string;
  rugId: string;
  petId: string;
  frameId: string;
  avatarId: string;
}

export interface PlayerRoomSnapshot {
  playerId: string;
  name: string;
  code: string; // "#1234"
  coins: number;
  totalEarned: number;
  collectionValue: number;
  uniqueCount: number;
  likes: number;
  tableSizeLevel: number;
  decor: RoomDecorState;
  shelfFigureIds: number[];
  inventorySampleIds: number[]; // owned figure IDs available for trading
  lastPulledFigureId: number | null;
  maestroOtaku: boolean;
}

export interface PlayerSettings {
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  graphicsQuality: 'low' | 'medium' | 'high';
  screenShake: boolean;
  hapticsEnabled: boolean; // ALWAYS false by default per GDD
}

export interface CloudAccountState {
  connected: boolean;
  accountHandle: string; // e.g. "Jugador#1234"
  lastSyncedAt: number | null; // epoch ms
  syncCount: number;
}

export interface LocalPlayerSave {
  playerName: string;
  personalCode: string; // immutable "#1234"
  customAvatarDataUrl: string | null;
  coins: number;
  totalEarned: number;
  likesReceived: number;
  discoveredIds: number[];
  inventory: Record<number, number>; // figureId -> count
  favoriteIds: number[];
  shelfFigureIds: number[]; // up to 5 real owned figures
  upgrades: UpgradeState;
  ownedDecorIds: string[];
  decor: RoomDecorState;
  friends: FriendEntry[];
  directMessages: ChatMessage[];
  settings: PlayerSettings;
  cloudAccount: CloudAccountState;
}

export interface CloudSnapshotRecord {
  version: 1;
  accountHandle: string;
  savedAt: number;
  save: LocalPlayerSave;
}

const SAVE_STORAGE_KEY = 'sell_anime_figures_save_v1';
const CLOUD_STORAGE_PREFIX = 'sell_anime_figures_cloud_v1_';
const BACKUP_CODE_PREFIX = 'NK1-';

export function generatePersonalCode(seed?: string): string {
  if (seed) {
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
      hash = (hash * 31 + seed.charCodeAt(i)) % 9000;
    }
    return `#${1000 + Math.abs(hash)}`;
  }
  return `#${1000 + Math.floor(Math.random() * 9000)}`;
}

export function createDefaultSave(seedId?: string): LocalPlayerSave {
  return {
    playerName: 'Jugador',
    personalCode: generatePersonalCode(seedId),
    customAvatarDataUrl: null,
    coins: getConfig('startingCoins'),
    totalEarned: getConfig('startingCoins'),
    likesReceived: 0,
    discoveredIds: [],
    inventory: {},
    favoriteIds: [],
    shelfFigureIds: [],
    upgrades: {
      unlockedBoxes: [],
      rarityLuckLevel: 1,
      boxCapacityLevel: 1,
      truckSpeedLevel: 1,
      tableSizeLevel: 1,
      valueLevels: {
        common: 0,
        basic: 0,
        rare: 0,
        epic: 0,
        legendary: 0,
        mythic: 0,
      },
      cutterLevel: 0,
      petAssistantLevel: 0,
      streakLevel: 0,
    },
    ownedDecorIds: [
      'wall_pink',
      'light_pink',
      'desk_wood',
      'lamp_cat',
      'pc_pastel',
      'poster_idol',
      'rug_heart',
      'pet_black_cat',
      'frame_pink',
      'avatar_neko',
    ],
    decor: {
      wallId: 'wall_pink',
      lightingId: 'light_pink',
      deskId: 'desk_wood',
      lampId: 'lamp_cat',
      pcId: 'pc_pastel',
      posterId: 'poster_idol',
      rugId: 'rug_heart',
      petId: 'pet_black_cat',
      frameId: 'frame_pink',
      avatarId: 'avatar_neko',
    },
    friends: [],
    directMessages: [],
    settings: {
      musicVolume: getConfig('defaultMusicVolume'),
      sfxVolume: getConfig('defaultSfxVolume'),
      graphicsQuality: 'high',
      screenShake: true,
      hapticsEnabled: false,
    },
    cloudAccount: {
      connected: false,
      accountHandle: '',
      lastSyncedAt: null,
      syncCount: 0,
    },
  };
}

function sanitizeLoadedSave(
  parsed: Partial<LocalPlayerSave> | null | undefined,
  seedId?: string,
): LocalPlayerSave {
  const def = createDefaultSave(seedId);
  if (!parsed || typeof parsed !== 'object') return def;
  return {
    ...def,
    ...parsed,
    discoveredIds: Array.isArray(parsed.discoveredIds)
      ? parsed.discoveredIds
      : def.discoveredIds,
    inventory:
      parsed.inventory && typeof parsed.inventory === 'object'
        ? parsed.inventory
        : def.inventory,
    favoriteIds: Array.isArray(parsed.favoriteIds)
      ? parsed.favoriteIds
      : def.favoriteIds,
    shelfFigureIds: Array.isArray(parsed.shelfFigureIds)
      ? parsed.shelfFigureIds
      : def.shelfFigureIds,
    ownedDecorIds: Array.isArray(parsed.ownedDecorIds)
      ? parsed.ownedDecorIds
      : def.ownedDecorIds,
    friends: Array.isArray(parsed.friends) ? parsed.friends : def.friends,
    directMessages: Array.isArray(parsed.directMessages)
      ? parsed.directMessages
      : def.directMessages,
    upgrades: {
      ...def.upgrades,
      ...(parsed.upgrades || {}),
      unlockedBoxes: Array.isArray(parsed.upgrades?.unlockedBoxes)
        ? parsed.upgrades.unlockedBoxes
        : def.upgrades.unlockedBoxes,
      valueLevels: {
        ...def.upgrades.valueLevels,
        ...(parsed.upgrades?.valueLevels || {}),
      },
    },
    decor: {
      ...def.decor,
      ...(parsed.decor || {}),
    },
    settings: {
      ...def.settings,
      ...(parsed.settings || {}),
      hapticsEnabled: false, // enforce off by default
    },
    cloudAccount: {
      ...def.cloudAccount,
      ...(parsed.cloudAccount || {}),
    },
  };
}

function getSafeStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
    if (typeof globalThis !== 'undefined' && (globalThis as {localStorage?: Storage}).localStorage) {
      return (globalThis as {localStorage?: Storage}).localStorage || null;
    }
  } catch {
    return null;
  }
  return null;
}

export function loadLocalSave(playerKey?: string): LocalPlayerSave {
  const key = playerKey ? `${SAVE_STORAGE_KEY}_${playerKey}` : SAVE_STORAGE_KEY;
  try {
    const storage = getSafeStorage();
    const raw = storage?.getItem(key);
    if (!raw) return createDefaultSave(playerKey);
    const parsed = JSON.parse(raw) as Partial<LocalPlayerSave>;
    return sanitizeLoadedSave(parsed, playerKey);
  } catch {
    return createDefaultSave(playerKey);
  }
}

export function persistLocalSave(save: LocalPlayerSave, playerKey?: string): void {
  const key = playerKey ? `${SAVE_STORAGE_KEY}_${playerKey}` : SAVE_STORAGE_KEY;
  try {
    getSafeStorage()?.setItem(key, JSON.stringify(save));
  } catch {
    // Ignore storage quota errors in sandboxed iframes
  }
}

export function hasSaveProgress(save: LocalPlayerSave): boolean {
  const startCoins = getConfig('startingCoins');
  if (save.coins > startCoins || save.totalEarned > startCoins) return true;
  if (save.discoveredIds.length > 0) return true;
  if (Object.values(save.inventory).some((cnt) => cnt > 0)) return true;
  if (save.shelfFigureIds.length > 0) return true;
  const u = save.upgrades;
  if (
    u.unlockedBoxes.length > 0 ||
    u.rarityLuckLevel > 1 ||
    u.boxCapacityLevel > 1 ||
    u.truckSpeedLevel > 1 ||
    u.tableSizeLevel > 1 ||
    u.cutterLevel > 0 ||
    u.petAssistantLevel > 0 ||
    u.streakLevel > 0 ||
    Object.values(u.valueLevels).some((lvl) => lvl > 0)
  ) {
    return true;
  }
  if (save.ownedDecorIds.length > 10) return true;
  return false;
}

// ==========================================
// CLOUD ACCOUNT SAVE ("CUENTA EN LA NUBE") & RESET PROGRESS
// ==========================================

export function normalizeCloudHandle(
  rawHandle: string,
  fallbackName: string,
  personalCode: string,
): string {
  const cleaned = rawHandle.trim().replace(/\s+/g, '').slice(0, 28);
  if (cleaned.length > 0) return cleaned;
  const baseName = fallbackName.trim().replace(/\s+/g, '') || 'Jugador';
  return `${baseName.slice(0, 16)}${personalCode}`;
}

function getCloudStorageKey(accountHandle: string): string {
  const normalizedKey = accountHandle
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9#_-]/g, '_');
  return `${CLOUD_STORAGE_PREFIX}${normalizedKey}`;
}

export function saveCloudSnapshot(
  save: LocalPlayerSave,
  accountHandle?: string,
): CloudSnapshotRecord | null {
  const handle = (accountHandle || save.cloudAccount.accountHandle || '').trim();
  if (!handle) return null;
  const savedAt = Date.now();
  const snapshotSave: LocalPlayerSave = {
    ...save,
    cloudAccount: {
      ...save.cloudAccount,
      connected: true,
      accountHandle: handle,
      lastSyncedAt: savedAt,
    },
  };
  const record: CloudSnapshotRecord = {
    version: 1,
    accountHandle: handle,
    savedAt,
    save: snapshotSave,
  };
  try {
    getSafeStorage()?.setItem(getCloudStorageKey(handle), JSON.stringify(record));
  } catch {
    // Ignore quota errors in sandboxed iframes
  }
  return record;
}

export function loadCloudSnapshot(
  accountHandle: string,
): CloudSnapshotRecord | null {
  const handle = accountHandle.trim();
  if (!handle) return null;
  try {
    const raw = getSafeStorage()?.getItem(getCloudStorageKey(handle));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CloudSnapshotRecord>;
    if (!parsed || parsed.version !== 1 || !parsed.save) return null;
    return {
      version: 1,
      accountHandle: parsed.accountHandle || handle,
      savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : Date.now(),
      save: sanitizeLoadedSave(parsed.save),
    };
  } catch {
    return null;
  }
}

export function clearCloudSnapshot(accountHandle: string): void {
  const handle = accountHandle.trim();
  if (!handle) return;
  try {
    getSafeStorage()?.removeItem(getCloudStorageKey(handle));
  } catch {
    // Ignore storage errors
  }
}

export function connectCloudAccount(
  currentSave: LocalPlayerSave,
  rawHandle: string,
): {
  save: LocalPlayerSave;
  restoredFromCloud: boolean;
  snapshot: CloudSnapshotRecord;
} {
  const handle = normalizeCloudHandle(
    rawHandle,
    currentSave.playerName,
    currentSave.personalCode,
  );
  const existing = loadCloudSnapshot(handle);

  // If local single save is fresh and the linked cloud account already has saved progress, restore it!
  if (existing && !hasSaveProgress(currentSave) && hasSaveProgress(existing.save)) {
    const now = Date.now();
    const restored: LocalPlayerSave = {
      ...existing.save,
      settings: {
        ...currentSave.settings,
        hapticsEnabled: false,
      },
      cloudAccount: {
        connected: true,
        accountHandle: handle,
        lastSyncedAt: now,
        syncCount: Math.max(1, (existing.save.cloudAccount?.syncCount || 0) + 1),
      },
    };
    const snapshot = saveCloudSnapshot(restored, handle) || {
      version: 1,
      accountHandle: handle,
      savedAt: now,
      save: restored,
    };
    return {save: restored, restoredFromCloud: true, snapshot};
  }

  const now = Date.now();
  const linked: LocalPlayerSave = {
    ...currentSave,
    cloudAccount: {
      connected: true,
      accountHandle: handle,
      lastSyncedAt: now,
      syncCount: (currentSave.cloudAccount?.syncCount || 0) + 1,
    },
  };
  const snapshot = saveCloudSnapshot(linked, handle) || {
    version: 1,
    accountHandle: handle,
    savedAt: now,
    save: linked,
  };
  return {save: linked, restoredFromCloud: false, snapshot};
}

export function disconnectCloudAccount(
  currentSave: LocalPlayerSave,
): LocalPlayerSave {
  return {
    ...currentSave,
    cloudAccount: {
      ...currentSave.cloudAccount,
      connected: false,
    },
  };
}

export function syncSaveToCloud(currentSave: LocalPlayerSave): {
  save: LocalPlayerSave;
  snapshot: CloudSnapshotRecord | null;
} {
  if (!currentSave.cloudAccount.connected || !currentSave.cloudAccount.accountHandle) {
    return {save: currentSave, snapshot: null};
  }
  const now = Date.now();
  const nextSave: LocalPlayerSave = {
    ...currentSave,
    cloudAccount: {
      ...currentSave.cloudAccount,
      connected: true,
      lastSyncedAt: now,
      syncCount: (currentSave.cloudAccount.syncCount || 0) + 1,
    },
  };
  const snapshot = saveCloudSnapshot(nextSave, nextSave.cloudAccount.accountHandle);
  return {save: nextSave, snapshot};
}

function encodeUtf8Base64(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function decodeUtf8Base64(b64: string): string {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function exportSaveBackupCode(save: LocalPlayerSave): string {
  const compactSave: LocalPlayerSave = {
    ...save,
    // Keep backup codes compact by omitting oversized uploaded photo strings
    customAvatarDataUrl:
      save.customAvatarDataUrl && save.customAvatarDataUrl.length <= 2048
        ? save.customAvatarDataUrl
        : null,
  };
  const json = JSON.stringify({v: 1, s: compactSave});
  return `${BACKUP_CODE_PREFIX}${encodeUtf8Base64(json)}`;
}

export function importSaveBackupCode(
  rawCode: string,
  currentSave: LocalPlayerSave,
): LocalPlayerSave | null {
  const trimmed = rawCode.trim();
  if (!trimmed.startsWith(BACKUP_CODE_PREFIX)) return null;
  try {
    const encoded = trimmed.slice(BACKUP_CODE_PREFIX.length).replace(/\s+/g, '');
    const decodedJson = decodeUtf8Base64(encoded);
    const parsed = JSON.parse(decodedJson) as {
      v?: number;
      s?: Partial<LocalPlayerSave>;
    };
    if (!parsed || parsed.v !== 1 || !parsed.s || typeof parsed.s !== 'object') {
      return null;
    }
    const sanitized = sanitizeLoadedSave(parsed.s);
    const merged: LocalPlayerSave = {
      ...sanitized,
      // Preserve player's comfortable audio/graphics settings & active cloud link
      settings: {
        ...currentSave.settings,
        hapticsEnabled: false,
      },
      cloudAccount: currentSave.cloudAccount.connected
        ? {
            ...currentSave.cloudAccount,
            lastSyncedAt: Date.now(),
            syncCount: currentSave.cloudAccount.syncCount + 1,
          }
        : sanitized.cloudAccount,
    };
    return merged;
  } catch {
    return null;
  }
}

export function createResetSave(prev: LocalPlayerSave): LocalPlayerSave {
  const fresh = createDefaultSave();
  const preservedCloud: CloudAccountState = prev.cloudAccount.connected
    ? {
        connected: true,
        accountHandle: prev.cloudAccount.accountHandle,
        lastSyncedAt: Date.now(),
        syncCount: 0,
      }
    : {
        connected: false,
        accountHandle: prev.cloudAccount.accountHandle,
        lastSyncedAt: null,
        syncCount: 0,
      };
  return {
    ...fresh,
    playerName: prev.playerName,
    personalCode: prev.personalCode,
    customAvatarDataUrl: prev.customAvatarDataUrl,
    settings: {
      ...prev.settings,
      hapticsEnabled: false,
    },
    cloudAccount: preservedCloud,
  };
}

export function resetSingleSaveProgress(
  prev: LocalPlayerSave,
  playerKey?: string,
): LocalPlayerSave {
  const fresh = createResetSave(prev);
  persistLocalSave(fresh, playerKey);

  // Clear or overwrite linked Cloud Account snapshot so stale data never restores
  if (prev.cloudAccount.accountHandle) {
    clearCloudSnapshot(prev.cloudAccount.accountHandle);
    if (prev.cloudAccount.connected) {
      saveCloudSnapshot(fresh, prev.cloudAccount.accountHandle);
    }
  }
  return fresh;
}

export function formatCloudSyncTime(ts: number | null): string {
  if (!ts || !Number.isFinite(ts)) return 'Sin sincronizar';
  try {
    const d = new Date(ts);
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  } catch {
    return 'Sincronizado';
  }
}

export function computeCollectionScore(save: LocalPlayerSave): number {
  let invValue = 0;
  for (const [idStr, count] of Object.entries(save.inventory)) {
    const fig = FIGURES_BY_ID[Number(idStr)];
    if (fig && count > 0) {
      invValue += calcFigureSellPrice(fig, save.upgrades.valueLevels) * count;
    }
  }
  const uniqueBonus = save.discoveredIds.length * 150;
  return Math.floor(save.totalEarned + invValue + uniqueBonus);
}

export function isMaestroOtaku(save: LocalPlayerSave): boolean {
  return (
    save.upgrades.unlockedBoxes.includes('mythic') &&
    save.totalEarned >= getConfig('maestroOtakuCoins')
  );
}
