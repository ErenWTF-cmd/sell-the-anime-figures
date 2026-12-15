import React from 'react';
import {resolveActiveMusicTrack} from './App';
import {BgmTrackCoordinator, TrackAudioHandle} from './BgmController';
import {
  computeRoomViewport,
  getDeskGeometry,
  PET_BLACK_CAT_ACTION_CONFIGS,
  screenToRoomCoords,
  SHOPKEEPER_ACTION_CONFIGS,
} from './canvasRenderer';
import {AVAILABLE_MUSIC_TRACKS, getConfig} from './constants';
import {getGameStateDiff, mergeGameStateDiff} from './delta_compression';
import {
  FigureDetailInspector,
  InGameSocialDock,
  SettingsModal,
  SocialSection,
  StartMenuOverlay,
  UnboxRevealModal,
} from './SocialModals';
import {SpriteRenderer} from './SpriteRenderer';
import {
  getEnabledActivePlayerIds,
  reconcileRoomSlots,
} from './useTournament';

declare const describe: (name: string, fn: () => void) => void;
declare const it: (name: string, fn: () => void) => void;
declare const expect: (actual: unknown) => {
  toBe: (expected: unknown) => void;
  toEqual: (expected: unknown) => void;
  toHaveLength: (expected: number) => void;
};

function findByTestId(
  node: React.ReactNode,
  testId: string,
): React.ReactElement<Record<string, unknown>> | null {
  if (!node || typeof node !== 'object') return null;
  if (Array.isArray(node)) {
    for (const child of node) {
      const found = findByTestId(child, testId);
      if (found) return found;
    }
    return null;
  }
  if (React.isValidElement(node)) {
    const el = node as React.ReactElement<Record<string, unknown>>;
    if (el.props?.['data-testid'] === testId) {
      return el;
    }
    if (el.props?.children) {
      return findByTestId(el.props.children as React.ReactNode, testId);
    }
  }
  return null;
}
import {
  ALL_FIGURE_ASSET_KEYS,
  BOX_ASSET_KEY_BY_TYPE,
  BOX_ASSETS_MANIFEST,
  BOX_META,
  BOX_ORDER,
  calcFigureSellPrice,
  calcLikesBonusChancePct,
  calcMaxDeskBoxes,
  calcMaxShelfSlots,
  calcTruckInterval,
  connectCloudAccount,
  createDefaultSave,
  disconnectCloudAccount,
  exportSaveBackupCode,
  FIGURE_ASSETS_MANIFEST,
  FIGURE_ERA_OPTIONS,
  FIGURE_SPECIES_OPTIONS,
  FIGURES_BY_RARITY,
  FIGURES_CATALOG,
  GAME_ASSETS_MANIFEST,
  getBoxAssetAspectRatio,
  getFigureAssetAspectRatio,
  getFigureCssFilter,
  hasSaveProgress,
  importSaveBackupCode,
  isMaestroOtaku,
  loadCloudSnapshot,
  resetSingleSaveProgress,
  rollBoxType,
  rollFigureFromBox,
  syncSaveToCloud,
} from './gameData';

describe('Sell the Anime Figures - Core Catalog & Economy Rules', () => {
  it('contains exactly 100 unique anime figures matching the GDD rarity distribution', () => {
    expect(FIGURES_CATALOG).toHaveLength(100);
    expect(FIGURES_BY_RARITY.common).toHaveLength(25);
    expect(FIGURES_BY_RARITY.basic).toHaveLength(22);
    expect(FIGURES_BY_RARITY.rare).toHaveLength(18);
    expect(FIGURES_BY_RARITY.epic).toHaveLength(15);
    expect(FIGURES_BY_RARITY.legendary).toHaveLength(12);
    expect(FIGURES_BY_RARITY.mythic).toHaveLength(8);

    const uniqueIds = new Set(FIGURES_CATALOG.map((f) => f.id));
    expect(uniqueIds.size).toBe(100);
  });

  it('wires all 12 slender 32-bit anime girl figurine assets with exact aspect ratios and rich Spanish metadata across all 100 figures', () => {
    expect(ALL_FIGURE_ASSET_KEYS).toHaveLength(12);

    const usedArchetypes = new Set<string>();
    const flagshipSeen = new Set<string>();

    for (const key of ALL_FIGURE_ASSET_KEYS) {
      expect(Boolean(FIGURE_ASSETS_MANIFEST[key])).toBe(true);
      expect(Boolean(GAME_ASSETS_MANIFEST[key])).toBe(true);
      const ratio = getFigureAssetAspectRatio(key);
      // All 12 tall slender figurines are portrait-oriented (width/height between 0.4 and 0.8)
      expect(ratio > 0.4 && ratio < 0.8).toBe(true);
    }

    for (const fig of FIGURES_CATALOG) {
      usedArchetypes.add(fig.assetKey);
      expect(fig.era.length > 0).toBe(true);
      expect(fig.species.length > 0).toBe(true);
      expect(fig.outfit.length > 0).toBe(true);
      expect(fig.hairstyle.length > 0).toBe(true);
      expect(fig.eyeColor.length > 0).toBe(true);
      expect(fig.pose.length > 0).toBe(true);
      // Natural skin-safe hue bounds
      expect(Math.abs(fig.hueRotateDeg) <= 18).toBe(true);

      // Flagship occurrence of each archetype preserves 100% pure original pixel-art palette
      if (!flagshipSeen.has(fig.assetKey)) {
        flagshipSeen.add(fig.assetKey);
        expect(fig.hueRotateDeg).toBe(0);
        expect(getFigureCssFilter(fig, true)).toBe(undefined);
      }
    }

    expect(usedArchetypes.size).toBe(12);
    expect(FIGURE_SPECIES_OPTIONS.length >= 6).toBe(true);
    expect(FIGURE_ERA_OPTIONS.length >= 12).toBe(true);
  });

  it('has valid drop probability tables summing to 100% for all 7 box types', () => {
    expect(BOX_ORDER).toHaveLength(7);
    for (const bt of BOX_ORDER) {
      const totalPct = Object.values(BOX_META[bt].drops).reduce(
        (acc, v) => acc + (v || 0),
        0,
      );
      expect(totalPct).toBe(100);
    }
  });

  it('guarantees free cardboard box always drops 1-coin Common figures', () => {
    for (let i = 0; i < 20; i++) {
      const fig = rollFigureFromBox('cardboard', 1, () => i / 20);
      expect(fig.rarity).toBe('common');
      expect(fig.basePrice).toBe(1);
    }
    expect(rollBoxType([], 1)).toBe('cardboard');
  });

  it('calculates desk capacity, shelf slots, truck speed, and likes bonus cap properly', () => {
    expect(calcMaxDeskBoxes(1, 1)).toBe(3);
    expect(calcMaxDeskBoxes(9, 1)).toBe(3);
    expect(calcMaxDeskBoxes(9, 5)).toBe(12);
    expect(calcMaxShelfSlots(1)).toBe(1);
    expect(calcMaxShelfSlots(5)).toBe(5);

    expect(calcTruckInterval(1)).toBe(getConfig('truckBaseIntervalSec'));
    expect(calcTruckInterval(15)).toBe(getConfig('truckMinIntervalSec'));

    expect(calcLikesBonusChancePct(0)).toBe(0);
    expect(calcLikesBonusChancePct(5)).toBe(0.5);
    expect(calcLikesBonusChancePct(100)).toBe(10);
    expect(calcLikesBonusChancePct(250)).toBe(10);
  });

  it('scales figure sell price by rarity upgrade level and streak multiplier', () => {
    const sample = FIGURES_BY_RARITY.rare[0];
    const base = calcFigureSellPrice(sample, {
      common: 0,
      basic: 0,
      rare: 0,
      epic: 0,
      legendary: 0,
      mythic: 0,
    });
    expect(base).toBe(sample.basePrice);

    const boosted = calcFigureSellPrice(
      sample,
      {common: 0, basic: 0, rare: 4, epic: 0, legendary: 0, mythic: 0},
      1.5,
    );
    expect(boosted).toBe(Math.round(sample.basePrice * 2 * 1.5));
  });

  it('detects Maestro Otaku win condition and delta compression merges cleanly', () => {
    const save = createDefaultSave('tester');
    expect(isMaestroOtaku(save)).toBe(false);

    save.upgrades.unlockedBoxes.push('mythic');
    save.totalEarned = 1_000_000;
    expect(isMaestroOtaku(save)).toBe(true);

    const s1 = {tick: 1, status: 'PLAYING', scores: {p1: 100}, likeLedger: {p1: 2}};
    const s2 = {tick: 2, status: 'PLAYING', scores: {p1: 250}, likeLedger: {p1: 5}};
    const diff = getGameStateDiff(s1, s2);
    const merged = mergeGameStateDiff(s1, diff);
    expect(merged.scores.p1).toBe(250);
    expect(merged.likeLedger.p1).toBe(5);
  });

  it('supports removing and re-enabling Jugador 2 and Jugador 3 slots cleanly for 1, 2, or 3 online players', () => {
    const roster = [
      {playerId: 'host-1', displayName: 'Host', isHost: true},
      {playerId: 'guest-2', displayName: 'Amigo 2', isHost: false},
      {playerId: 'guest-3', displayName: 'Amigo 3', isHost: false},
    ];

    // All 3 slots enabled -> assigns J2 and J3
    const full = reconcileRoomSlots(
      roster,
      'host-1',
      {slot2Enabled: true, slot3Enabled: true},
      {slot2: null, slot3: null},
      [],
    );
    expect(full.slot2).toBe('guest-2');
    expect(full.slot3).toBe('guest-3');
    expect(
      getEnabledActivePlayerIds(
        'host-1',
        {slot2Enabled: true, slot3Enabled: true},
        full,
      ),
    ).toEqual(['host-1', 'guest-2', 'guest-3']);

    // Host removes Jugador 2 -> Slot 2 closes & kicks guest-2, while Slot 3 keeps guest-3 undisturbed!
    const withoutSlot2 = reconcileRoomSlots(
      roster,
      'host-1',
      {slot2Enabled: false, slot3Enabled: true},
      full,
      ['guest-2'],
    );
    expect(withoutSlot2.slot2).toBe(null);
    expect(withoutSlot2.slot3).toBe('guest-3');
    expect(
      getEnabledActivePlayerIds(
        'host-1',
        {slot2Enabled: false, slot3Enabled: true},
        withoutSlot2,
      ),
    ).toEqual(['host-1', 'guest-3']);

    // Host removes both Jugador 2 and Jugador 3 -> Solo 1-player match with zero bots/placeholders!
    const soloSlots = reconcileRoomSlots(
      roster,
      'host-1',
      {slot2Enabled: false, slot3Enabled: false},
      withoutSlot2,
      ['guest-2', 'guest-3'],
    );
    expect(soloSlots.slot2).toBe(null);
    expect(soloSlots.slot3).toBe(null);
    expect(
      getEnabledActivePlayerIds(
        'host-1',
        {slot2Enabled: false, slot3Enabled: false},
        soloSlots,
      ),
    ).toEqual(['host-1']);

    // Syncs slotConfig, kickedPlayerIds, and directChat through delta compression
    const before = {
      tick: 10,
      status: 'PLAYING',
      slotConfig: {slot2Enabled: true, slot3Enabled: true},
      kickedPlayerIds: [] as string[],
      directChat: [] as Array<{id: string; text: string}>,
    };
    const after = {
      tick: 11,
      status: 'PLAYING',
      slotConfig: {slot2Enabled: false, slot3Enabled: true},
      kickedPlayerIds: ['guest-2'],
      directChat: [{id: 'dm1', text: 'Hola desde otro dispositivo!'}],
    };
    const diff = getGameStateDiff(before, after);
    const merged = mergeGameStateDiff(before, diff);
    expect(merged.slotConfig.slot2Enabled).toBe(false);
    expect(merged.kickedPlayerIds).toEqual(['guest-2']);
    expect(merged.directChat).toHaveLength(1);
  });

  it('wires bgm_menu retro soundtrack on Start Menu and transitions cleanly between room, shop, and menu', () => {
    expect(getConfig('menuMusicUrl')).toBe('assets/audio/bgm_menu.mp3');
    const menuTrack = AVAILABLE_MUSIC_TRACKS.find((t) => t.name === 'bgm_menu');
    expect(menuTrack?.url).toBe('assets/audio/bgm_menu.mp3');

    expect(resolveActiveMusicTrack('START', 'room')).toBe(
      'assets/audio/bgm_menu.mp3',
    );
    expect(resolveActiveMusicTrack('PLAYING', 'room')).toBe(
      getConfig('backgroundMusicUrl'),
    );
    expect(resolveActiveMusicTrack('PLAYING', 'shop')).toBe(
      getConfig('shopMusicUrl'),
    );
    expect(resolveActiveMusicTrack('START', 'shop')).toBe(
      'assets/audio/bgm_menu.mp3',
    );
  });

  it('supports clean Start Menu -> PLAY -> In-Game fixed Social dock -> Settings Volver al Menú flow', () => {
    const save = createDefaultSave('menu-tester');
    let played = false;
    let openedProfile = false;
    let openedSettings = false;

    // 1. Clean Start Menu: PLAY, Profile, Settings visible; multiplayer controls hidden
    const startTree = StartMenuOverlay({
      save,
      onPlay: () => {
        played = true;
      },
      onOpenProfile: () => {
        openedProfile = true;
      },
      onOpenSettings: () => {
        openedSettings = true;
      },
    });
    const playBtn = findByTestId(startTree, 'start-button');
    const profileBtn = findByTestId(startTree, 'start-profile-button');
    const settingsBtn = findByTestId(startTree, 'start-settings-button');
    expect(Boolean(playBtn)).toBe(true);
    expect(Boolean(profileBtn)).toBe(true);
    expect(Boolean(settingsBtn)).toBe(true);
    expect(findByTestId(startTree, 'social-dock-toggle')).toBe(null);
    expect(findByTestId(startTree, 'social-btn-room')).toBe(null);

    (profileBtn?.props.onClick as () => void)?.();
    (settingsBtn?.props.onClick as () => void)?.();
    (playBtn?.props.onClick as () => void)?.();
    expect(openedProfile).toBe(true);
    expect(openedSettings).toBe(true);
    expect(played).toBe(true);

    // 2. Settings opened from Start Menu must NOT show "Volver al Menú"
    const startSettingsTree = SettingsModal({
      settings: save.settings,
      onChange: () => {},
      onClose: () => {},
    });
    expect(findByTestId(startSettingsTree, 'return-to-menu-button')).toBe(null);

    // 3. In-Game Fixed Expandable Left Social Dock: collapsed -> expanded -> opens sections
    let toggled = false;
    const selectedSections: SocialSection[] = [];
    const collapsedDock = InGameSocialDock({
      expanded: false,
      onToggle: () => {
        toggled = true;
      },
      onSelectSection: (s) => selectedSections.push(s),
      friendsCount: 2,
      roomCode: '4242',
      activePlayersCount: 2,
      enabledSlotsCount: 3,
      unreadChatCount: 3,
      pendingTradesCount: 1,
    });
    const toggleBtn = findByTestId(collapsedDock, 'social-dock-toggle');
    expect(Boolean(toggleBtn)).toBe(true);
    expect(Boolean(findByTestId(collapsedDock, 'social-unread-badge'))).toBe(
      true,
    );
    expect(findByTestId(collapsedDock, 'social-dock-menu')).toBe(null);
    (toggleBtn?.props.onClick as () => void)?.();
    expect(toggled).toBe(true);

    const expandedDock = InGameSocialDock({
      expanded: true,
      onToggle: () => {},
      onSelectSection: (s) => selectedSections.push(s),
      friendsCount: 2,
      roomCode: '4242',
      activePlayersCount: 2,
      enabledSlotsCount: 3,
      unreadChatCount: 1,
      pendingTradesCount: 0,
    });
    expect(Boolean(findByTestId(expandedDock, 'social-dock-menu'))).toBe(true);
    (
      findByTestId(expandedDock, 'social-btn-friends')?.props
        .onClick as () => void
    )?.();
    (
      findByTestId(expandedDock, 'social-btn-add')?.props.onClick as () => void
    )?.();
    (
      findByTestId(expandedDock, 'social-btn-room')?.props.onClick as () => void
    )?.();
    (
      findByTestId(expandedDock, 'social-btn-chat')?.props.onClick as () => void
    )?.();
    expect(selectedSections).toEqual(['friends', 'add', 'room', 'chat']);

    // 4. Settings opened In-Game MUST show "Volver al Menú" and invoke callback cleanly
    let returnedToMenu = false;
    const inGameSettingsTree = SettingsModal({
      settings: save.settings,
      onChange: () => {},
      onClose: () => {},
      onReturnToMenu: () => {
        returnedToMenu = true;
      },
    });
    const returnBtn = findByTestId(inGameSettingsTree, 'return-to-menu-button');
    expect(Boolean(returnBtn)).toBe(true);
    (returnBtn?.props.onClick as () => void)?.();
    expect(returnedToMenu).toBe(true);
  });

  it('prevents duplicate BGM audio when cycling menu -> play -> Volver al Menú -> play -> Volver al Menú', () => {
    const coordinator = new BgmTrackCoordinator();
    const createdHandles: TrackAudioHandle[] = [];

    const startSimulatedTrack = (url: string) => {
      const token = coordinator.transitionTo(url);
      let isPaused = false;
      let isMuted = false;
      let time = 12.5;
      const handle: TrackAudioHandle = {
        url,
        token,
        get paused() {
          return isPaused;
        },
        set paused(val: boolean) {
          isPaused = val;
        },
        get muted() {
          return isMuted;
        },
        set muted(val: boolean) {
          isMuted = val;
        },
        get currentTime() {
          return time;
        },
        set currentTime(val: number) {
          time = val;
        },
        pause: () => {
          isPaused = true;
        },
      };
      createdHandles.push(handle);
      coordinator.registerHandle(handle);
      coordinator.enforceOnPlay(handle);
      return handle;
    };

    // 1. Boot on Start Menu (`bgm_menu`)
    const hMenu1 = startSimulatedTrack(resolveActiveMusicTrack('START', 'room'));
    expect(coordinator.getPlayingCount()).toBe(1);
    expect(hMenu1.paused).toBe(false);

    // 2. Click PLAY -> enters Room (`bgm_room`)
    const hRoom1 = startSimulatedTrack(
      resolveActiveMusicTrack('PLAYING', 'room'),
    );
    expect(hMenu1.paused).toBe(true);
    expect(hMenu1.currentTime).toBe(0);
    expect(hRoom1.paused).toBe(false);
    expect(coordinator.getPlayingCount()).toBe(1);

    // 3. Click Volver al Menú -> returns to Start Menu (`bgm_menu`)
    const hMenu2 = startSimulatedTrack(resolveActiveMusicTrack('START', 'room'));
    expect(hRoom1.paused).toBe(true);
    expect(hRoom1.currentTime).toBe(0);
    expect(hMenu2.paused).toBe(false);
    expect(coordinator.getPlayingCount()).toBe(1);

    // Simulate a late-resolving play() promise from the previous room track!
    hRoom1.paused = false;
    const allowedStale = coordinator.enforceOnPlay(hRoom1);
    expect(allowedStale).toBe(false);
    expect(hRoom1.paused).toBe(true);
    expect(coordinator.getPlayingCount()).toBe(1);

    // 4. Click PLAY again -> enters Room (`bgm_room`) -> switches to Shop (`bgm_shop`)
    const hRoom2 = startSimulatedTrack(
      resolveActiveMusicTrack('PLAYING', 'room'),
    );
    const hShop1 = startSimulatedTrack(
      resolveActiveMusicTrack('PLAYING', 'shop'),
    );
    expect(hMenu2.paused).toBe(true);
    expect(hRoom2.paused).toBe(true);
    expect(hShop1.paused).toBe(false);
    expect(coordinator.getPlayingCount()).toBe(1);

    // 5. Click Volver al Menú again -> returns to Start Menu (`bgm_menu`)
    const hMenu3 = startSimulatedTrack(resolveActiveMusicTrack('START', 'room'));
    expect(hShop1.paused).toBe(true);
    expect(hMenu3.paused).toBe(false);
    expect(coordinator.getPlayingCount()).toBe(1);

    // Every previous handle across the entire cycle MUST be paused (at most 1 playing!)
    const playingTotal = createdHandles.filter((h) => !h.paused).length;
    expect(playingTotal).toBe(1);
    expect(coordinator.getActiveUrl()).toBe('assets/audio/bgm_menu.mp3');
  });

  it('renders UnboxRevealModal as a lower dock below the room and maps responsive full-bleed room coordinates accurately', () => {
    const sampleFig = FIGURES_CATALOG[0];
    let sold = false;
    let kept = false;
    let exhibited = false;

    const dockTree = UnboxRevealModal({
      items: [
        {
          figure: sampleFig,
          isNew: true,
          sellPrice: 25,
          likesBonusApplied: false,
        },
      ],
      streakMultiplier: 1.25,
      onSellOne: () => {},
      onSellAll: () => {
        sold = true;
      },
      onKeepAll: () => {
        kept = true;
      },
      onExhibitFirst: () => {
        exhibited = true;
      },
    });

    const dockEl = findByTestId(dockTree, 'unbox-reveal-dock');
    expect(Boolean(dockEl)).toBe(true);
    expect(Boolean(findByTestId(dockTree, 'unbox-figure-stage'))).toBe(true);
    expect(Boolean(findByTestId(dockTree, 'unbox-figure-specs'))).toBe(true);
    // Must NOT be a full-screen fixed overlay covering the room
    const className = String(dockEl?.props.className || '');
    expect(className.includes('fixed inset-0')).toBe(false);

    // Collector Detail Inspector renders full-body vertical view & spec sheet cleanly
    let closedInspector = false;
    const inspectorTree = FigureDetailInspector({
      figure: FIGURES_BY_RARITY.rare[0],
      count: 2,
      isFav: false,
      onShelf: true,
      price: 120,
      onClose: () => {
        closedInspector = true;
      },
      onToggleFavorite: () => {},
      onToggleShelf: () => {},
      onSellFigure: () => {},
    });
    expect(Boolean(findByTestId(inspectorTree, 'figure-detail-inspector'))).toBe(
      true,
    );
    (
      findByTestId(inspectorTree, 'inspector-back-button')?.props
        .onClick as () => void
    )?.();
    expect(closedInspector).toBe(true);

    (findByTestId(dockTree, 'unbox-sell-button')?.props.onClick as () => void)?.();
    (findByTestId(dockTree, 'unbox-keep-button')?.props.onClick as () => void)?.();
    (findByTestId(dockTree, 'unbox-exhibit-button')?.props.onClick as () => void)?.();
    expect(sold).toBe(true);
    expect(kept).toBe(true);
    expect(exhibited).toBe(true);

    // Verify full-bleed viewport scaling & screen-to-room coordinate round-trip
    for (const [vw, vh] of [
      [360, 580], // Mobile portrait
      [844, 240], // Short mobile landscape
      [1280, 720], // Desktop widescreen
    ]) {
      const vp = computeRoomViewport(vw, vh, 960, 540);
      expect(vp.scale > 0).toBe(true);
      const cssX = vp.offsetX + 480 * vp.scale;
      const cssY = vp.offsetY + 380 * vp.scale;
      const roomPt = screenToRoomCoords(cssX, cssY, vp);
      expect(Math.round(roomPt.x)).toBe(480);
      expect(Math.round(roomPt.y)).toBe(380);
    }
  });

  it('wires all 15 high-detail pixel-art assets, preserves aspect ratios, and advances cat & shopkeeper spritesheets', () => {
    // 1. All HD backgrounds, furniture, truck, 7 boxes, figurines, and spritesheets in manifest
    expect(GAME_ASSETS_MANIFEST.room_bg_otaku_hd).toBe(
      'assets/images/room_bg_otaku_hd.png',
    );
    expect(GAME_ASSETS_MANIFEST.shop_bg_boutique_hd).toBe(
      'assets/images/shop_bg_boutique_hd.png',
    );
    expect(GAME_ASSETS_MANIFEST.desk_gamer_hd).toBe(
      'assets/images/desk_gamer_hd.png',
    );
    expect(GAME_ASSETS_MANIFEST.pc_gamer_hd).toBe(
      'assets/images/pc_gamer_hd.png',
    );
    expect(GAME_ASSETS_MANIFEST.lamp_neko_hd).toBe(
      'assets/images/lamp_neko_hd.png',
    );
    expect(GAME_ASSETS_MANIFEST.truck_delivery_hd).toBe(
      'assets/images/truck_delivery_hd.png',
    );

    for (const bt of BOX_ORDER) {
      const key = BOX_ASSET_KEY_BY_TYPE[bt];
      expect(Boolean(GAME_ASSETS_MANIFEST[key])).toBe(true);
      expect(Boolean(BOX_ASSETS_MANIFEST[bt])).toBe(true);
      expect(getBoxAssetAspectRatio(bt) > 0).toBe(true);
    }

    // 2. Desk scales proportionally with natural aspect ratio across all 5 levels
    const deskRatio = getConfig('assetDeskGamerHdAspectRatio');
    for (let lvl = 1; lvl <= 5; lvl++) {
      const d = getDeskGeometry(960, 540, lvl);
      const expectedH = Math.round(d.w / deskRatio);
      expect(d.h).toBe(expectedH);
    }

    // 3. Animated spritesheets advance frames properly
    const catRenderer = new SpriteRenderer(PET_BLACK_CAT_ACTION_CONFIGS);
    let catState = {currentAction: 'QUAD_IDLE', currentFrame: 0, timer: 0};
    catState = catRenderer.getNextState(catState, 0.25); // 8fps -> 2 frames
    expect(catState.currentFrame).toBe(2);

    let jumpState = {currentAction: 'QUAD_JUMP', currentFrame: 0, timer: 0};
    jumpState = catRenderer.getNextState(jumpState, 0.25); // 16fps -> 4 frames
    expect(jumpState.currentFrame).toBe(4);

    const shopRenderer = new SpriteRenderer(SHOPKEEPER_ACTION_CONFIGS);
    let shopState = {currentAction: 'IDLE', currentFrame: 0, timer: 0};
    shopState = shopRenderer.getNextState(shopState, 0.5); // 8fps -> 4 frames
    expect(shopState.currentFrame).toBe(4);
  });

  it('connects, syncs, disconnects, and exports/imports Cuenta en la Nube progress cleanly', () => {
    const memoryStorage = new Map<string, string>();
    const prevStorage = (globalThis as {localStorage?: Storage}).localStorage;
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k: string) => memoryStorage.get(k) ?? null,
        setItem: (k: string, v: string) => {
          memoryStorage.set(k, v);
        },
        removeItem: (k: string) => {
          memoryStorage.delete(k);
        },
        clear: () => {
          memoryStorage.clear();
        },
      },
    });

    try {
      const save = createDefaultSave('cloud-tester');
      save.playerName = 'Sakura';
      save.coins = 4200;
      save.totalEarned = 8900;
      save.discoveredIds = [1, 2, 15, 77];
      save.inventory = {1: 2, 77: 1};
      save.upgrades.unlockedBoxes = ['common', 'basic', 'rare'];

      // 1. Connect Cloud Account
      const connected = connectCloudAccount(save, '');
      expect(connected.restoredFromCloud).toBe(false);
      expect(connected.save.cloudAccount.connected).toBe(true);
      expect(connected.save.cloudAccount.accountHandle).toBe(
        `Sakura${save.personalCode}`,
      );
      expect(connected.save.cloudAccount.syncCount).toBe(1);

      // 2. Manual Sync bumps syncCount and persists updated coins to cloud snapshot
      connected.save.coins = 5500;
      const synced = syncSaveToCloud(connected.save);
      expect(synced.save.cloudAccount.syncCount).toBe(2);
      const snap = loadCloudSnapshot(synced.save.cloudAccount.accountHandle);
      expect(snap?.save.coins).toBe(5500);
      expect(snap?.save.discoveredIds).toEqual([1, 2, 15, 77]);

      // 3. Connecting same handle on a fresh save restores cloud progress!
      const freshDeviceSave = createDefaultSave('new-device');
      const restored = connectCloudAccount(
        freshDeviceSave,
        synced.save.cloudAccount.accountHandle,
      );
      expect(restored.restoredFromCloud).toBe(true);
      expect(restored.save.coins).toBe(5500);
      expect(restored.save.discoveredIds).toEqual([1, 2, 15, 77]);

      // 4. Export & Import Backup Code round-trip + invalid code rejection
      const backupCode = exportSaveBackupCode(synced.save);
      expect(backupCode.startsWith('NK1-')).toBe(true);
      const imported = importSaveBackupCode(backupCode, freshDeviceSave);
      expect(imported?.coins).toBe(5500);
      expect(imported?.upgrades.unlockedBoxes).toEqual([
        'common',
        'basic',
        'rare',
      ]);
      expect(importSaveBackupCode('INVALID-CODE', freshDeviceSave)).toBe(null);

      // 5. Disconnect preserves handle but marks disconnected
      const disconnected = disconnectCloudAccount(synced.save);
      expect(disconnected.cloudAccount.connected).toBe(false);
      expect(disconnected.cloudAccount.accountHandle).toBe(
        synced.save.cloudAccount.accountHandle,
      );

      // 6. Settings UI exposes Cloud connect/sync/disconnect buttons cleanly
      let connectCalledWith = '';
      const disconnectedSettings = SettingsModal({
        settings: disconnected.settings,
        save: disconnected,
        cloudAccount: disconnected.cloudAccount,
        onChange: () => {},
        onClose: () => {},
        onConnectCloud: (h) => {
          connectCalledWith = h;
        },
      });
      const connectBtn = findByTestId(
        disconnectedSettings,
        'cloud-connect-button',
      );
      expect(Boolean(connectBtn)).toBe(true);
      (connectBtn?.props.onClick as () => void)?.();
      expect(connectCalledWith).toBe(disconnected.cloudAccount.accountHandle);

      let syncedClicked = false;
      let disconnectedClicked = false;
      const connectedSettings = SettingsModal({
        settings: synced.save.settings,
        save: synced.save,
        cloudAccount: synced.save.cloudAccount,
        onChange: () => {},
        onClose: () => {},
        onSyncCloudNow: () => {
          syncedClicked = true;
        },
        onDisconnectCloud: () => {
          disconnectedClicked = true;
        },
      });
      (
        findByTestId(connectedSettings, 'cloud-sync-button')?.props
          .onClick as () => void
      )?.();
      (
        findByTestId(connectedSettings, 'cloud-disconnect-button')?.props
          .onClick as () => void
      )?.();
      expect(syncedClicked).toBe(true);
      expect(disconnectedClicked).toBe(true);
    } finally {
      Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: prevStorage,
      });
    }
  });

  it('enforces single persistent save state (Nueva Partida / Continuar) and two-step Borrar Progreso reset', () => {
    const memoryStorage = new Map<string, string>();
    const prevStorage = (globalThis as {localStorage?: Storage}).localStorage;
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k: string) => memoryStorage.get(k) ?? null,
        setItem: (k: string, v: string) => {
          memoryStorage.set(k, v);
        },
        removeItem: (k: string) => {
          memoryStorage.delete(k);
        },
        clear: () => {
          memoryStorage.clear();
        },
      },
    });

    try {
      // 1. Fresh single save -> Start Menu displays "Nueva Partida"
      const freshSave = createDefaultSave('single-save');
      expect(hasSaveProgress(freshSave)).toBe(false);
      const freshMenu = StartMenuOverlay({
        save: freshSave,
        statusBanner: 'Progreso borrado',
        onPlay: () => {},
        onOpenProfile: () => {},
        onOpenSettings: () => {},
      });
      expect(findByTestId(freshMenu, 'play-mode-label')?.props.children).toBe(
        'Nueva Partida',
      );
      expect(Boolean(findByTestId(freshMenu, 'start-status-banner'))).toBe(
        true,
      );

      // 2. Populated save + connected cloud -> Start Menu displays "Continuar" + Cloud badge
      const progressed = connectCloudAccount(
        {
          ...freshSave,
          playerName: 'Mochi',
          coins: 9500,
          totalEarned: 15000,
          discoveredIds: [1, 5, 22, 99],
          inventory: {1: 3, 99: 1},
          shelfFigureIds: [99],
          ownedDecorIds: [...freshSave.ownedDecorIds, 'wall_tokyo', 'pet_kitsune'],
          decor: {
            ...freshSave.decor,
            wallId: 'wall_tokyo',
            petId: 'pet_kitsune',
          },
          upgrades: {
            ...freshSave.upgrades,
            unlockedBoxes: ['common', 'basic', 'rare'],
            rarityLuckLevel: 6,
            tableSizeLevel: 3,
            cutterLevel: 4,
            petAssistantLevel: 2,
          },
          settings: {
            musicVolume: 0.4,
            sfxVolume: 0.85,
            graphicsQuality: 'medium',
            screenShake: false,
            hapticsEnabled: false,
          },
        },
        'Mochi#7777',
      ).save;

      expect(hasSaveProgress(progressed)).toBe(true);
      const continueMenu = StartMenuOverlay({
        save: progressed,
        onPlay: () => {},
        onOpenProfile: () => {},
        onOpenSettings: () => {},
      });
      expect(findByTestId(continueMenu, 'play-mode-label')?.props.children).toBe(
        'Continuar',
      );
      expect(Boolean(findByTestId(continueMenu, 'start-cloud-badge'))).toBe(
        true,
      );

      // 3. Two-step "Borrar Progreso" UI in SettingsModal
      let requestedConfirm = false;
      const step1Tree = SettingsModal({
        settings: progressed.settings,
        save: progressed,
        confirmResetOpen: false,
        onOpenResetConfirm: () => {
          requestedConfirm = true;
        },
        onChange: () => {},
        onClose: () => {},
      });
      const resetBtn = findByTestId(step1Tree, 'reset-progress-button');
      expect(Boolean(resetBtn)).toBe(true);
      expect(findByTestId(step1Tree, 'reset-confirm-dialog')).toBe(null);
      (resetBtn?.props.onClick as () => void)?.();
      expect(requestedConfirm).toBe(true);

      let cancelled = false;
      let confirmed = false;
      const step2Tree = SettingsModal({
        settings: progressed.settings,
        save: progressed,
        confirmResetOpen: true,
        onCancelResetConfirm: () => {
          cancelled = true;
        },
        onConfirmResetProgress: () => {
          confirmed = true;
        },
        onChange: () => {},
        onClose: () => {},
      });
      expect(Boolean(findByTestId(step2Tree, 'reset-confirm-dialog'))).toBe(
        true,
      );
      (
        findByTestId(step2Tree, 'reset-cancel-button')?.props
          .onClick as () => void
      )?.();
      (
        findByTestId(step2Tree, 'reset-confirm-button')?.props
          .onClick as () => void
      )?.();
      expect(cancelled).toBe(true);
      expect(confirmed).toBe(true);

      // 4. Executing resetSingleSaveProgress wipes ALL gameplay progress & cloud snapshot,
      //    while preserving audio/graphics settings and immutable #1234 code!
      const wiped = resetSingleSaveProgress(progressed);
      expect(hasSaveProgress(wiped)).toBe(false);
      expect(wiped.coins).toBe(0);
      expect(wiped.totalEarned).toBe(0);
      expect(wiped.discoveredIds).toEqual([]);
      expect(wiped.inventory).toEqual({});
      expect(wiped.shelfFigureIds).toEqual([]);
      expect(wiped.upgrades.unlockedBoxes).toEqual([]);
      expect(wiped.upgrades.rarityLuckLevel).toBe(1);
      expect(wiped.upgrades.tableSizeLevel).toBe(1);
      expect(wiped.upgrades.cutterLevel).toBe(0);
      expect(wiped.upgrades.petAssistantLevel).toBe(0);
      expect(wiped.decor.wallId).toBe('wall_pink');
      expect(wiped.decor.petId).toBe('pet_black_cat');
      // Preserves comfortable preferences and immutable code
      expect(wiped.personalCode).toBe(progressed.personalCode);
      expect(wiped.playerName).toBe('Mochi');
      expect(wiped.settings.musicVolume).toBe(0.4);
      expect(wiped.settings.sfxVolume).toBe(0.85);
      expect(wiped.settings.graphicsQuality).toBe('medium');
      expect(wiped.settings.screenShake).toBe(false);
      expect(wiped.settings.hapticsEnabled).toBe(false);

      // Linked cloud snapshot MUST also be wiped so stale progress does not restore!
      const cloudAfterWipe = loadCloudSnapshot('Mochi#7777');
      expect(cloudAfterWipe?.save.coins).toBe(0);
      expect(cloudAfterWipe?.save.discoveredIds).toEqual([]);
      expect(hasSaveProgress(cloudAfterWipe!.save)).toBe(false);
    } finally {
      Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: prevStorage,
      });
    }
  });

  it('allows immediate 1-player solo entry (minPlayers=1, maxPlayers=3) while preserving optional online play with friends', () => {
    // 1. Config enforces minPlayers = 1 (solo allowed) and maxPlayers = 3 (Host + up to 2 friends)
    expect(getConfig('minPlayers')).toBe(1);
    expect(getConfig('maxPlayers')).toBe(3);
    expect(getConfig('activePlayersCount')).toBe(3);

    // 2. Solo roster (only 1 player, host-1) reconciles cleanly with zero waiting lock or bots
    const soloRoster = [
      {playerId: 'host-1', displayName: 'Anfitrión', isHost: true},
    ];
    const soloAssignments = reconcileRoomSlots(
      soloRoster,
      'host-1',
      {slot2Enabled: true, slot3Enabled: true},
      {slot2: null, slot3: null},
      [],
    );
    expect(soloAssignments.slot2).toBe(null);
    expect(soloAssignments.slot3).toBe(null);
    expect(
      getEnabledActivePlayerIds(
        'host-1',
        {slot2Enabled: true, slot3Enabled: true},
        soloAssignments,
      ),
    ).toEqual(['host-1']);

    // 3. StartMenuOverlay offers instant solo PLAY plus optional Jugar con Amigos shortcut
    const save = createDefaultSave('solo-tester');
    let startedSolo = false;
    let openedFriends = false;
    const startTree = StartMenuOverlay({
      save,
      onPlay: () => {
        startedSolo = true;
      },
      onPlayWithFriends: () => {
        openedFriends = true;
      },
      onOpenProfile: () => {},
      onOpenSettings: () => {},
    });

    const playBtn = findByTestId(startTree, 'start-button');
    const friendsBtn = findByTestId(startTree, 'start-friends-button');
    expect(Boolean(playBtn)).toBe(true);
    expect(Boolean(friendsBtn)).toBe(true);
    expect(Boolean(playBtn?.props.disabled)).toBe(false);

    (playBtn?.props.onClick as () => void)?.();
    (friendsBtn?.props.onClick as () => void)?.();
    expect(startedSolo).toBe(true);
    expect(openedFriends).toBe(true);
  });
});
