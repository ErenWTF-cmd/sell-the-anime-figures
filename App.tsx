// tslint:disable
/* eslint-disable */
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {SingleTrackBgm} from './BgmController';
import {
  computeRoomViewport,
  DeliveryTruckState,
  DeskBoxEntity,
  FloatingText,
  getDeskGeometry,
  getDeskSlotPosition,
  hitTestDeskBox,
  hitTestPet,
  hitTestShopkeeper,
  PET_BLACK_CAT_ACTION_CONFIGS,
  PetRenderState,
  PixelParticle,
  renderRoomScene,
  renderShopRoomScene,
  RoomViewport,
  screenToRoomCoords,
  SHOPKEEPER_ACTION_CONFIGS,
} from './canvasRenderer';
import {GAME_ID, getConfig, THEME} from './constants';
import {getGameStateDiff, mergeGameStateDiff} from './delta_compression';
import {
  BOX_META,
  BoxType,
  calcFigureSellPrice,
  calcLikesBonusChancePct,
  calcMaxDeskBoxes,
  calcMaxShelfSlots,
  calcPetAutoOpenInterval,
  calcStreakMultiplier,
  calcTruckInterval,
  ChatMessage,
  computeCollectionScore,
  connectCloudAccount,
  DecorItem,
  disconnectCloudAccount,
  FIGURES_BY_ID,
  formatCoins,
  GAME_ASSETS_MANIFEST,
  generatePersonalCode,
  getBoxCapacityCost,
  getCutterCost,
  getPetAssistantCost,
  getRarityLuckCost,
  getRarityValueCost,
  getStreakCost,
  getTableSizeCost,
  getTruckSpeedCost,
  importSaveBackupCode,
  isMaestroOtaku,
  loadLocalSave,
  LocalPlayerSave,
  normalizeCloudHandle,
  persistLocalSave,
  PlayerRoomSnapshot,
  PlayerSettings,
  RARITY_META,
  Rarity,
  resetSingleSaveProgress,
  rollBoxType,
  rollFigureFromBox,
  saveCloudSnapshot,
  syncSaveToCloud,
  TradeOffer,
} from './gameData';
import {
  MultiplayerOverlayLabels,
  MultiplayerOverlays,
} from './MultiplayerOverlays';
import {PerformanceMonitor} from './performance_monitor';
import {
  CollectionPanel,
  FriendsPanel,
  InGameSocialDock,
  PIXEL_BTN_STYLE,
  ProfilePanel,
  SettingsModal,
  ShopPanel,
  SocialSection,
  StartMenuOverlay,
  UnboxRevealItem,
  UnboxRevealModal,
} from './SocialModals';
import {SpriteAnimationState, SpriteRenderer} from './SpriteRenderer';
import {SyncEventType} from './types';
import {useMultiplayerLobby} from './useMultiplayerLobby';
import {BaseTournamentGameState, useTournament} from './useTournament';
import {
  createFixedStepper,
  gameAudio,
  prepareCanvas,
  useAssets,
  usePageVisibility,
} from './utils/helper';
import {useRpc} from './utils/usePlayground';

interface CustomWindow extends Window {
  canHandleBackKey?: boolean;
  __PLAYGROUND_DEBUG__?: (show: boolean) => void;
}

export type AppScreen = 'START' | 'BOOT' | 'LOBBY' | 'PLAYING' | 'PODIUM';
export type ActiveTab = 'room' | 'shop' | 'collection' | 'profile';

/**
 * Resolves the active soundtrack URL based on the current screen and in-game room tab.
 * - Start Menu: retro chiptune track (`bgm_menu`)
 * - Shop Room: upbeat shop track (`bgm_shop`)
 * - Main Bedroom: cozy pastel track (`bgm_room`)
 */
export function resolveActiveMusicTrack(
  screen: AppScreen,
  activeTab: ActiveTab,
): string {
  if (screen === 'START' || screen === 'BOOT' || screen === 'LOBBY') {
    return getConfig('menuMusicUrl') as string;
  }
  if (activeTab === 'shop') {
    return getConfig('shopMusicUrl') as string;
  }
  return getConfig('backgroundMusicUrl') as string;
}

interface TouchModeState {
  usingTouch: boolean;
}

const isCoarsePointer = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(pointer: coarse)').matches ?? false);

/**
 * Tracks active pointer input mode (direct touch vs mouse/keyboard) per mobile compatibility guidelines.
 * This game uses direct tap on boxes, pet, and UI buttons with zero virtual D-pad.
 */
function useTouchMode(touch: React.MutableRefObject<TouchModeState>): boolean {
  const [showTouchMode, setShowTouchMode] = useState(isCoarsePointer);
  useEffect(() => {
    touch.current.usingTouch = isCoarsePointer();
    const onPointerDown = (e: PointerEvent) => {
      const isTouch = e.pointerType === 'touch' || e.pointerType === 'pen';
      touch.current.usingTouch = isTouch;
      setShowTouchMode(isTouch);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (
        e.isComposing ||
        e.keyCode === 229 ||
        el?.isContentEditable ||
        el?.closest?.('input, textarea, select')
      ) {
        return;
      }
      touch.current.usingTouch = false;
      setShowTouchMode(false);
    };
    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [touch]);
  return showTouchMode;
}

interface PendingSocialAction {
  id: string;
  kind:
    | 'CHAT'
    | 'DIRECT_CHAT'
    | 'LIKE'
    | 'TRADE_PROPOSE'
    | 'TRADE_SELECT'
    | 'TRADE_CONFIRM'
    | 'TRADE_CANCEL';
  payload: any;
}

interface TournamentGameState extends BaseTournamentGameState {
  roomCode: string;
  playerRooms: Record<string, PlayerRoomSnapshot>;
  roomChat: ChatMessage[];
  directChat: ChatMessage[];
  trades: TradeOffer[];
  likeLedger: Record<string, number>;
  roundStartScores: Record<string, number>;
}

const SPANISH_OVERLAY_LABELS: Partial<MultiplayerOverlayLabels> = {
  gameDialogAriaLabel: 'Diálogo del juego',
  forfeit: 'Salir Ronda',
  gameMenu: 'Menú',
  multiplayerLobby: 'Sala Multijugador Anime',
  tournamentMode: 'Hasta 3 Jugadores en Sala · Colecciona e Intercambia',
  playersJoined: 'Jugadores en Sala ({count})',
  youBadge: '(Tú)',
  hostBadge: 'ANFITRIÓN',
  playerSlot: 'J{number}',
  tournamentLength: 'Rondas de Sala',
  decreaseRoundsAriaLabel: 'Reducir rondas',
  increaseRoundsAriaLabel: 'Aumentar rondas',
  formatRounds: (count: number) => `${count} ${count === 1 ? 'Ronda' : 'Rondas'}`,
  forfeitedSpectating: 'Saliste de la ronda. Espectando siguiente ronda...',
  startRound: 'Iniciar Ronda {round}',
  startTournament: 'Abrir Sala Online',
  waitingForPlayers: 'Listo para jugar en solitario o con amigos (1-3)',
  awaitingHostStartRound: 'Esperando al anfitrión (Ronda {round})...',
  awaitingHostStart: 'Esperando a que el anfitrión inicie la sala...',
  tournamentOver: '¡Sala Completada!',
  finalResults: 'Resultados Finales',
  result: 'Resultado',
  drawResult: '¡Empate Otaku!',
  grandChampion: 'Maestro Otaku',
  finalLeaderboard: 'Clasificación Final',
  formatWins: (count: number) => `${count} ${count === 1 ? 'Vic.' : 'Vics.'}`,
  restartTournament: 'Reiniciar Ronda Online',
  closeLobby: 'Cerrar Sala',
  awaitingHostRestart: 'Esperando al anfitrión...',
  matchComplete: '¡Ronda Completada!',
  winner: 'Ganador de la Ronda',
  winnerByForfeit: 'Ganador (Abandono)',
  matchForfeited: 'Ronda Abandonada',
  playerForfeited: '{player} abandonó',
  nextMatchup: 'Siguiente Ronda',
  matchupVs: '{player1} VS {player2}',
  formatPlayersActive: (count: number) => `${count} Jugadores Activos`,
  awaitingChallengers: 'Esperando jugadores ({player})',
  awaitingPlayers: 'Esperando jugadores...',
  startNextRound: 'Siguiente Ronda',
  awaitingHostAdvance: 'Esperando al anfitrión...',
  spectatingForfeited: 'Espectando (Saliste de la ronda)',
  spectatingInQueue: 'Espectando (En espera)',
  resumeGame: 'Seguir Jugando',
  hideDebugHud: 'Ocultar Debug',
  showDebugHud: 'Mostrar Debug',
  howToPlay: 'Cómo Jugar',
  forfeitMatch: 'Abandonar Ronda',
  hostControls: 'Controles de Anfitrión',
  restartMatch: 'Reiniciar Ronda',
  exitToLobby: 'Volver al Menú',
  endLobby: 'Cerrar Sala',
  close: 'Cerrar',
  forfeitMatchTitle: '¿Salir de la Ronda?',
  forfeitConfirmBody:
    'Tu colección y decoración siguen guardadas, pero cederás esta ronda competitiva.',
  cancel: 'Cancelar',
};

const HOW_TO_PLAY_RULES = [
  'Toca o haz clic en las cajas del escritorio (o pulsa Barra Espaciadora) para abrirlas y descubrir las 100 figuras anime.',
  'Acaricia a tu mascota (Gato Negro o mascotas míticas) para obtener corazones kawaii; mejórala para que abra cajas por ti.',
  'Entra a la Sala de Tienda (tecla 2) para desbloquear cajas hasta Mítica, ampliar tu mesa, subir valores y decorar tu habitación.',
  'Usa el botón lateral Social (izquierda o tecla 5) para ver tu Lista de Amigos, agregar por código #1234, unirte o gestionar tu Sala Online (J1-J3), visitar salas, chatear e intercambiar.',
  'Meta de victoria: Completa 100/100 figuras, alcanza el rango Maestro Otaku o lidera la ronda online (modo infinito siempre activo).',
];

const SHOP_GREETINGS = [
  '¡Bienvenid@ a la Tienda Anime! ✨',
  '¡Nuevas cajas raras recién llegadas!',
  '¡Tu habitación se verá súper kawaii!',
  '¡Gracias por tu compra! ♡',
  '¿Buscas una mascota mítica?',
];

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<RoomViewport>(
    computeRoomViewport(
      getConfig('width'),
      getConfig('height'),
      getConfig('width'),
      getConfig('height'),
    ),
  );
  const stepperRef = useRef<ReturnType<typeof createFixedStepper>>();
  const performanceMonitorRef = useRef(new PerformanceMonitor(30));
  const syncAccumulatorRef = useRef(0);
  const inputSyncAccumulatorRef = useRef(0);
  const pendingSyncRef = useRef(false);

  // Preload all ultra-detailed pixel-art backgrounds, furniture, boxes, figurines & spritesheets
  const {assets, isReady: assetsReady} = useAssets(GAME_ASSETS_MANIFEST);
  const assetsRef = useRef(assets);
  assetsRef.current = assets;

  // Animated spritesheet renderers (Black Cat + Boutique Shopkeeper)
  const petSpriteRendererRef = useRef<SpriteRenderer | null>(null);
  if (!petSpriteRendererRef.current) {
    petSpriteRendererRef.current = new SpriteRenderer(PET_BLACK_CAT_ACTION_CONFIGS);
  }
  const petAnimStateRef = useRef<SpriteAnimationState>({
    currentAction: 'QUAD_IDLE',
    currentFrame: 0,
    timer: 0,
  });

  const shopkeeperSpriteRendererRef = useRef<SpriteRenderer | null>(null);
  if (!shopkeeperSpriteRendererRef.current) {
    shopkeeperSpriteRendererRef.current = new SpriteRenderer(
      SHOPKEEPER_ACTION_CONFIGS,
    );
  }
  const shopkeeperAnimStateRef = useRef<SpriteAnimationState>({
    currentAction: 'IDLE',
    currentFrame: 0,
    timer: 0,
  });

  // Track active pointer input mode (direct touch vs keyboard/mouse; no virtual pad)
  const touchRef = useRef<TouchModeState>({usingTouch: isCoarsePointer()});
  const isUsingTouch = useTouchMode(touchRef);

  // Detect external room invite (?room= or ?lobbyId=) so invited players auto-enter cleanly
  const hasExternalInviteRef = useRef<boolean>(
    typeof window !== 'undefined' &&
      Boolean(
        new URLSearchParams(window.location.search).get('room')?.trim() ||
          new URLSearchParams(window.location.search).get('lobbyId')?.trim(),
      ),
  );
  const pendingAutoStartRef = useRef<boolean>(false);

  // --- MULTIPLAYER LOBBY & SDK INTEGRATION ---
  const {
    sdk,
    isSdkReady,
    lobbyId,
    lobbyIdRef,
    isHost,
    isHostRef,
    myPlayerId,
    myPlayerIdRef,
    players,
    playersRef,
    networkStatus,
    isOnlineProduction,
    joinError,
    joinLobbyByCode,
    createNewLobby,
    getPlayerName,
    onGameEventRef,
  } = useMultiplayerLobby({
    onLobbyJoined: () => {
      // Keep the Start Menu clean on normal boot; external invites auto-enter via effect below.
    },
  });
  const [exitChat] = useRpc<Record<string, unknown>, void>('ExitChat');
  const [kickedNotice, setKickedNotice] = useState<string | null>(null);

  // --- UI Routing Screen State (Always boots to the clean Start Menu) ---
  const [appScreen, setAppScreen] = useState<AppScreen>('START');
  const setTournamentScreen = useCallback((next: AppScreen) => {
    setAppScreen(next === 'LOBBY' || next === 'BOOT' ? 'START' : next);
  }, []);

  const [showDebugHud, setShowDebugHud] = useState(false);
  const [showInGameMenu, setShowInGameMenu] = useState(false);
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [showForfeitModal, setShowForfeitModal] = useState(false);
  const [showStartProfile, setShowStartProfile] = useState(false);
  const showStartProfileRef = useRef(showStartProfile);
  showStartProfileRef.current = showStartProfile;
  const showHowToPlayRef = useRef(showHowToPlay);
  showHowToPlayRef.current = showHowToPlay;
  const showForfeitModalRef = useRef(showForfeitModal);
  showForfeitModalRef.current = showForfeitModal;

  const [hudMetrics, setHudMetrics] = useState({
    fps: 0,
    lowFps: 0,
    jitter: 0,
    rtt: 0,
    packetLoss: 0,
    heapUsed: 0,
  });

  const appScreenRef = useRef<AppScreen>('START');
  useEffect(() => {
    appScreenRef.current = appScreen;
  }, [appScreen]);

  const isPageVisible = usePageVisibility();

  // --- SINGLE PERSISTENT COLLECTOR SAVE (1 canonical save slot by default) ---
  const saveKeyRef = useRef<string | undefined>(undefined);
  const [save, setSave] = useState<LocalPlayerSave>(() => loadLocalSave());
  const saveRef = useRef<LocalPlayerSave>(save);
  saveRef.current = save;

  // Keep a single persistent save slot across sessions; only isolate simulated local split-screen Guest pane
  const loadedForPlayerRef = useRef<string | null>(null);
  useEffect(() => {
    if (!myPlayerId) return;
    const isSimulatedGuestPane = !isOnlineProduction && !isHost;
    const desiredKey = isSimulatedGuestPane ? myPlayerId : undefined;
    const resolutionToken = `${desiredKey ?? 'single'}_${myPlayerId}`;
    if (loadedForPlayerRef.current !== resolutionToken) {
      loadedForPlayerRef.current = resolutionToken;
      saveKeyRef.current = desiredKey;
      const loaded = loadLocalSave(desiredKey);
      if (loaded.playerName === 'Jugador') {
        const lobbyName = getPlayerName(myPlayerId);
        if (
          lobbyName &&
          !lobbyName.includes('Waiting') &&
          lobbyName !== 'Esperando...'
        ) {
          loaded.playerName = lobbyName.slice(0, 16);
        }
      }
      saveRef.current = loaded;
      setSave(loaded);
    }
  }, [myPlayerId, isHost, isOnlineProduction, getPlayerName]);

  const updateSave = useCallback(
    (updater: (prev: LocalPlayerSave) => LocalPlayerSave) => {
      setSave((prev) => {
        let next = updater(prev);
        if (next.cloudAccount.connected && next.cloudAccount.accountHandle) {
          const snap = saveCloudSnapshot(next, next.cloudAccount.accountHandle);
          if (snap) {
            next = {
              ...next,
              cloudAccount: {
                ...next.cloudAccount,
                lastSyncedAt: snap.savedAt,
              },
            };
          }
        }
        saveRef.current = next;
        persistLocalSave(next, saveKeyRef.current);
        return next;
      });
    },
    [],
  );

  // Sync SFX volume from settings
  useEffect(() => {
    gameAudio.setVolume(save.settings.sfxVolume);
  }, [save.settings.sfxVolume]);

  // --- NAVIGATION & SOCIAL UI STATE ---
  const [activeTab, setActiveTab] = useState<ActiveTab>('room');
  const activeTabRef = useRef<ActiveTab>('room');
  activeTabRef.current = activeTab;

  const [visitingPlayerId, setVisitingPlayerId] = useState<string | null>(null);
  const visitingPlayerIdRef = useRef<string | null>(null);
  visitingPlayerIdRef.current = visitingPlayerId;

  const [showSettings, setShowSettings] = useState(false);
  const showSettingsRef = useRef(false);
  showSettingsRef.current = showSettings;
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [cloudHandleDraft, setCloudHandleDraft] = useState('');
  const [startStatusBanner, setStartStatusBanner] = useState<string | null>(
    null,
  );
  const startStatusTimerRef = useRef<number | null>(null);

  const showStartBanner = useCallback((msg: string) => {
    setStartStatusBanner(msg);
    if (startStatusTimerRef.current) {
      window.clearTimeout(startStatusTimerRef.current);
    }
    startStatusTimerRef.current = window.setTimeout(
      () => setStartStatusBanner(null),
      4500,
    );
  }, []);

  const openSettingsModal = useCallback(() => {
    setConfirmResetOpen(false);
    setCloudHandleDraft(
      normalizeCloudHandle(
        saveRef.current.cloudAccount.accountHandle || '',
        saveRef.current.playerName,
        saveRef.current.personalCode,
      ),
    );
    setShowSettings(true);
  }, []);

  const closeSettingsModal = useCallback(() => {
    setConfirmResetOpen(false);
    setShowSettings(false);
  }, []);

  // In-game-only fixed left expandable social/online dock & modal section
  const [showSocialDockMenu, setShowSocialDockMenu] = useState(false);
  const showSocialDockMenuRef = useRef(false);
  showSocialDockMenuRef.current = showSocialDockMenu;
  const [socialModalSection, setSocialModalSection] =
    useState<SocialSection | null>(null);
  const socialModalSectionRef = useRef<SocialSection | null>(null);
  socialModalSectionRef.current = socialModalSection;

  const [unboxReveal, setUnboxReveal] = useState<UnboxRevealItem[]>([]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const lastSeenChatCountRef = useRef(0);

  // Sale streak state
  const [streakCount, setStreakCount] = useState(0);
  const streakTimerRef = useRef(0);
  const streakCountRef = useRef(0);
  streakCountRef.current = streakCount;

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2600);
  }, []);

  // --- REAL-TIME CANVAS SIMULATION REFS ---
  const boxesRef = useRef<DeskBoxEntity[]>([]);
  const truckRef = useRef<DeliveryTruckState>({
    active: false,
    x: -180,
    y: getConfig('height') - 190,
    phase: 'IDLE',
    phaseTimer: 0,
    honkBubbleTimer: 0,
    wheelPhase: 0,
  });
  const truckCooldownRef = useRef<number>(0.8);
  const petRef = useRef<PetRenderState>({
    x: 146,
    y: getConfig('height') - 64,
    mood: 'idle',
    moodTimer: 0,
    idleTimer: 0,
    bouncePhase: 0,
    targetX: 146,
    facingRight: true,
    wanderTimer: 2.8,
  });
  const petAutoOpenTimerRef = useRef<number>(4);
  const particlesRef = useRef<PixelParticle[]>([]);
  const floatingTextsRef = useRef<FloatingText[]>([]);
  const shakeTimerRef = useRef<number>(0);
  const dramaticFlashRef = useRef<{color: string; alpha: number}>({
    color: '#F472B6',
    alpha: 0,
  });
  const simTimeRef = useRef<number>(0);
  const shopGreetingRef = useRef<string>(SHOP_GREETINGS[0]);
  const shopWaveTimerRef = useRef<number>(0);

  // Network input/action buffers
  const clientInputsRef = useRef<Record<string, any>>({});
  const clientInputTicksRef = useRef<Record<string, number>>({});
  const clientInputTickRef = useRef<number>(0);
  const pendingSocialActionsRef = useRef<PendingSocialAction[]>([]);
  const processedActionIdsRef = useRef<Set<string>>(new Set());
  const appliedCompletedTradesRef = useRef<Set<string>>(new Set());
  const prevOnlineLikesRef = useRef<number>(0);
  const lastPulledIdRef = useRef<number | null>(null);

  const enqueueSocialAction = useCallback(
    (kind: PendingSocialAction['kind'], payload: any) => {
      const id = `${myPlayerIdRef.current || 'loc'}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      pendingSocialActionsRef.current.push({id, kind, payload});
      if (pendingSocialActionsRef.current.length > 12) {
        pendingSocialActionsRef.current.shift();
      }
    },
    [],
  );

  // Build compact snapshot of my room for multiplayer sync
  const buildMyRoomSnapshot = useCallback((): PlayerRoomSnapshot => {
    const s = saveRef.current;
    const pid = myPlayerIdRef.current || 'local';
    const invSample = Object.entries(s.inventory)
      .filter(([, c]) => c > 0)
      .slice(0, 12)
      .map(([id]) => Number(id));
    return {
      playerId: pid,
      name: s.playerName,
      code: s.personalCode,
      coins: Math.floor(s.coins),
      totalEarned: Math.floor(s.totalEarned),
      collectionValue: computeCollectionScore(s),
      uniqueCount: s.discoveredIds.length,
      likes: s.likesReceived,
      tableSizeLevel: s.upgrades.tableSizeLevel,
      decor: {...s.decor},
      shelfFigureIds: [...s.shelfFigureIds].slice(0, 5),
      inventorySampleIds: invSample,
      lastPulledFigureId: lastPulledIdRef.current,
      maestroOtaku: isMaestroOtaku(s),
    };
  }, []);

  // --- VFX HELPERS ---
  const spawnParticles = useCallback(
    (
      x: number,
      y: number,
      color: string,
      count: number,
      shape: 'square' | 'star' | 'heart' = 'square',
    ) => {
      const q = saveRef.current.settings.graphicsQuality;
      const mult = q === 'low' ? 0.35 : q === 'medium' ? 0.65 : 1;
      const finalCount = Math.max(2, Math.round(count * mult));
      for (let i = 0; i < finalCount; i++) {
        const angle = (Math.PI * 2 * i) / finalCount + (Math.random() - 0.5) * 0.5;
        const speed = 50 + Math.random() * 145;
        particlesRef.current.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 45,
          size: shape === 'heart' ? 7 : 4 + Math.random() * 4,
          color,
          ttl: 0.45 + Math.random() * 0.45,
          maxTtl: 0.9,
          shape,
        });
      }
      if (particlesRef.current.length > 180) {
        particlesRef.current.splice(0, particlesRef.current.length - 180);
      }
    },
    [],
  );

  const spawnFloatingText = useCallback(
    (x: number, y: number, text: string, color = '#FBBF24', size = 15) => {
      floatingTextsRef.current.push({
        x,
        y,
        vy: -42,
        text,
        color,
        ttl: 1.15,
        maxTtl: 1.15,
        size,
      });
    },
    [],
  );

  // --- TOURNAMENT STATE & FLOW MACHINE ---
  const {
    gameState,
    setGameState,
    gameStateRef,
    lastSentStateRef,
    customRounds,
    setCustomRounds,
    slotConfig,
    slotAssignments,
    kickedPlayerIds,
    removePlayerSlot,
    enablePlayerSlot,
    getDefaultRounds,
    commenceTournament,
    startNextRound,
    hostEndMatch,
    restartTournament,
    endLobby,
    handleForfeit,
  } = useTournament<TournamentGameState>({
    gameId: GAME_ID,
    maxActivePlayers: (getConfig('activePlayersCount') as number) || 3,
    sdk,
    isHost,
    isHostRef,
    myPlayerId,
    myPlayerIdRef,
    players,
    playersRef,
    lobbyId,
    lobbyIdRef,
    appScreen,
    appScreenRef,
    setAppScreen: setTournamentScreen,
    onGameEventRef,
    onPlayerKicked: (kickedId) => {
      delete clientInputsRef.current[kickedId];
      delete clientInputTicksRef.current[kickedId];
      const nextRooms = {...(gameStateRef.current.playerRooms || {})};
      delete nextRooms[kickedId];
      if (visitingPlayerIdRef.current === kickedId) {
        setVisitingPlayerId(null);
      }
      return {playerRooms: nextRooms};
    },
    onKickedByHost: () => {
      setVisitingPlayerId(null);
      setActiveTab('room');
      setShowSocialDockMenu(false);
      setSocialModalSection(null);
      setUnboxReveal([]);
      setShowSettings(false);
      setShowInGameMenu(false);
      setKickedNotice(
        'El anfitrión retiró tu hueco de la sala. Tu colección y habitación siguen guardadas; puedes pulsar PLAY para volver a tu sala.',
      );
      gameAudio.playConfirmSelect();
    },
    onCustomGameEvent: (event, payload, senderId) => {
      if (event?.type === SyncEventType.WEBRTC_STATS) {
        try {
          const stats = JSON.parse(event.payload);
          setHudMetrics((prev) => ({
            ...prev,
            rtt: stats.rtt || 0,
            packetLoss: stats.packetLoss || 0,
          }));
        } catch {}
        return;
      }
      if (isHostRef.current && event?.type === SyncEventType.INPUT_SYNC && senderId) {
        const lastTick = clientInputTicksRef.current[senderId] || 0;
        if (
          payload.inputTick &&
          payload.inputTick < lastTick &&
          lastTick - payload.inputTick < 1000
        ) {
          return;
        }
        if (payload.inputTick) {
          clientInputTicksRef.current[senderId] = payload.inputTick;
        }
        clientInputsRef.current[senderId] = payload.keys;
      }
    },
    initialCustomState: {
      roomCode: '1024',
      playerRooms: {},
      roomChat: [],
      directChat: [],
      trades: [],
      likeLedger: {},
      roundStartScores: {},
    },
    onInitRound: (_isFirstRound, currentGS) => {
      const code = generatePersonalCode(lobbyIdRef.current || 'room').slice(1);
      const startScores: Record<string, number> = {};
      const activeSet = new Set(currentGS.activePlayerIds);
      const filteredRooms: Record<string, PlayerRoomSnapshot> = {};
      currentGS.activePlayerIds.forEach((id) => {
        if (currentGS.playerRooms?.[id] && activeSet.has(id)) {
          filteredRooms[id] = currentGS.playerRooms[id];
        }
        startScores[id] = currentGS.playerRooms?.[id]?.collectionValue || 0;
      });
      return {
        roomCode: code,
        playerRooms: filteredRooms,
        trades: [],
        roundStartScores: startScores,
      };
    },
    onForfeit: (forfeiterId) => {
      delete clientInputsRef.current[forfeiterId];
      return {};
    },
    onResetMatch: () => {
      clientInputsRef.current = {};
      return {
        trades: [],
        roundStartScores: {},
      };
    },
  });

  // Edge detection on synced online likes, chat unread count, and completed trades
  useEffect(() => {
    const myId = myPlayerId;
    if (!myId) return;

    // 1. Online likes received edge-detection
    const onlineLikes = gameState.likeLedger?.[myId] || 0;
    if (onlineLikes > prevOnlineLikesRef.current) {
      const delta = onlineLikes - prevOnlineLikesRef.current;
      prevOnlineLikesRef.current = onlineLikes;
      updateSave((prev) => ({
        ...prev,
        likesReceived: Math.max(prev.likesReceived + delta, onlineLikes),
      }));
      gameAudio.playPowerupChime();
      spawnParticles(getConfig('width') / 2, 160, '#F472B6', 14, 'heart');
      showToast(`❤️ ¡Recibiste +${delta} Like${delta > 1 ? 's' : ''} en tu sala!`);
    }

    // 2. Unread room & synced direct chat badge
    const myDirectIncoming = (gameState.directChat || []).filter(
      (m) => m.channel === saveRef.current.personalCode,
    );
    const totalChat = (gameState.roomChat?.length || 0) + myDirectIncoming.length;
    if (socialModalSectionRef.current === 'chat') {
      lastSeenChatCountRef.current = totalChat;
      setUnreadChatCount(0);
    } else if (totalChat > lastSeenChatCountRef.current) {
      setUnreadChatCount(totalChat - lastSeenChatCountRef.current);
    }

    // 2b. Return gracefully to own room if visited friend left or was removed
    if (
      visitingPlayerIdRef.current &&
      !gameState.activePlayerIds.includes(visitingPlayerIdRef.current)
    ) {
      setVisitingPlayerId(null);
      showToast('🏠 Volviste a tu habitación.');
    }

    // 3. Atomic bilateral trade completion
    const completed = (gameState.trades || []).filter(
      (t) =>
        t.status === 'COMPLETED' &&
        !appliedCompletedTradesRef.current.has(t.id) &&
        (t.fromPlayerId === myId || t.toPlayerId === myId),
    );
    for (const tr of completed) {
      appliedCompletedTradesRef.current.add(tr.id);
      if (!tr.requestedFigureId) continue;
      const isSender = tr.fromPlayerId === myId;
      const giveId = isSender ? tr.offeredFigureId : tr.requestedFigureId;
      const receiveId = isSender ? tr.requestedFigureId : tr.offeredFigureId;
      const recFig = FIGURES_BY_ID[receiveId];
      updateSave((prev) => {
        const inv = {...prev.inventory};
        inv[giveId] = Math.max(0, (inv[giveId] || 0) - 1);
        if (inv[giveId] === 0) delete inv[giveId];
        inv[receiveId] = (inv[receiveId] || 0) + 1;
        const discovered = prev.discoveredIds.includes(receiveId)
          ? prev.discoveredIds
          : [...prev.discoveredIds, receiveId];
        const shelf =
          inv[giveId] && inv[giveId] > 0
            ? prev.shelfFigureIds
            : prev.shelfFigureIds.filter((id) => id !== giveId);
        return {
          ...prev,
          inventory: inv,
          discoveredIds: discovered,
          shelfFigureIds: shelf,
        };
      });
      gameAudio.playLevelUpStinger();
      showToast(
        `🔄 ¡Intercambio completado! Recibiste a ${recFig?.name || 'una figura'}`,
      );
    }
  }, [
    gameState.likeLedger,
    gameState.roomChat,
    gameState.directChat,
    gameState.trades,
    gameState.activePlayerIds,
    myPlayerId,
    showToast,
    spawnParticles,
    updateSave,
  ]);

  // Victory fanfare on PODIUM
  useEffect(() => {
    if (appScreen === 'PODIUM') {
      if (gameState.isForfeit && gameState.forfeiterId === myPlayerId) {
        gameAudio.playDefeatMotif();
      } else {
        gameAudio.playVictoryFanfare();
      }
    }
  }, [appScreen, gameState.isForfeit, gameState.forfeiterId, myPlayerId]);

  // --- START MENU -> PLAY & IN-GAME SETTINGS -> "VOLVER AL MENÚ" FLOW ---
  const handlePlayFromStartMenu = useCallback(() => {
    gameAudio.resume();
    gameAudio.playConfirmSelect();
    setShowStartProfile(false);
    setShowSettings(false);
    setShowSocialDockMenu(false);
    setSocialModalSection(null);
    setActiveTab('room');
    setVisitingPlayerId(null);
    setAppScreen('PLAYING');
    if (isHostRef.current && sdk && playersRef.current.length >= 1) {
      pendingAutoStartRef.current = false;
      commenceTournament();
    } else {
      pendingAutoStartRef.current = true;
    }
  }, [commenceTournament, sdk, playersRef]);

  const handlePlayWithFriendsFromStartMenu = useCallback(() => {
    handlePlayFromStartMenu();
    setSocialModalSection('room');
  }, [handlePlayFromStartMenu]);

  // Complete deferred host initialization once SDK connects if PLAY was pressed immediately
  useEffect(() => {
    if (
      pendingAutoStartRef.current &&
      appScreen === 'PLAYING' &&
      isHost &&
      sdk &&
      players.length >= 1 &&
      gameStateRef.current.status !== 'PLAYING'
    ) {
      pendingAutoStartRef.current = false;
      commenceTournament();
    }
  }, [appScreen, isHost, sdk, players.length, commenceTournament]);

  // Auto-enter cleanly when opened via an explicit external room invite (?room= / ?lobbyId=)
  useEffect(() => {
    if (
      hasExternalInviteRef.current &&
      isSdkReady &&
      lobbyId &&
      players.length >= 1
    ) {
      hasExternalInviteRef.current = false;
      if (appScreenRef.current === 'START') {
        if (isHost) {
          commenceTournament();
        } else {
          setAppScreen('PLAYING');
        }
      }
    }
  }, [isSdkReady, lobbyId, players.length, isHost, commenceTournament]);

  const handleReturnToStartMenu = useCallback(() => {
    // 1. Persist single save immediately (and cloud snapshot if linked)
    persistLocalSave(saveRef.current, saveKeyRef.current);
    if (
      saveRef.current.cloudAccount.connected &&
      saveRef.current.cloudAccount.accountHandle
    ) {
      saveCloudSnapshot(
        saveRef.current,
        saveRef.current.cloudAccount.accountHandle,
      );
    }

    // 2. Close all open modals, drawers, and friend room visits cleanly
    pendingAutoStartRef.current = false;
    setConfirmResetOpen(false);
    setShowSettings(false);
    setShowInGameMenu(false);
    setShowHowToPlay(false);
    setShowForfeitModal(false);
    setShowSocialDockMenu(false);
    setSocialModalSection(null);
    setUnboxReveal([]);
    setVisitingPlayerId(null);
    setActiveTab('room');

    // 3. Leave / pause active room session gracefully
    if (sdk && lobbyIdRef.current) {
      if (isHostRef.current) {
        const currentGS = gameStateRef.current;
        if (currentGS.status === 'PLAYING') {
          const pausedGS: TournamentGameState = {
            ...currentGS,
            status: 'LOBBY',
            tick: currentGS.tick + 1,
          };
          gameStateRef.current = pausedGS;
          setGameState(pausedGS);
          lastSentStateRef.current = JSON.parse(JSON.stringify(pausedGS));
          if (playersRef.current.length > 1) {
            try {
              sdk.sendGameEvent({
                type: 'LOBBY_SYNC',
                gameId: GAME_ID,
                lobbyId: lobbyIdRef.current,
                payload: JSON.stringify(pausedGS),
              });
            } catch {}
          }
        }
      } else {
        try {
          sdk.updatePlayerPresence(lobbyIdRef.current, 'LEAVE');
        } catch {}
        createNewLobby();
      }
    }

    gameAudio.playCrispClick();
    setAppScreen('START');
  }, [
    sdk,
    lobbyIdRef,
    playersRef,
    setGameState,
    lastSentStateRef,
    createNewLobby,
  ]);

  // --- CLOUD ACCOUNT ("CUENTA EN LA NUBE") & RESET SINGLE SAVE ("BORRAR PROGRESO") ---
  const handleConnectCloud = useCallback(
    (rawHandle: string) => {
      const result = connectCloudAccount(saveRef.current, rawHandle);
      saveRef.current = result.save;
      setSave(result.save);
      persistLocalSave(result.save, saveKeyRef.current);
      setCloudHandleDraft(result.save.cloudAccount.accountHandle);
      if (result.restoredFromCloud) {
        boxesRef.current = [];
        truckCooldownRef.current = 0.6;
        showToast('☁️ ¡Cuenta conectada! Progreso restaurado de la Nube.');
      } else {
        showToast('☁️ ¡Cuenta en la Nube conectada y progreso guardado!');
      }
      if (sdk && typeof sdk.scoreUpdated === 'function') {
        try {
          sdk.scoreUpdated({
            value: computeCollectionScore(result.save),
            level: String(result.save.discoveredIds.length),
          });
        } catch {}
      }
      gameAudio.playPowerupChime();
    },
    [sdk, showToast],
  );

  const handleDisconnectCloud = useCallback(() => {
    const next = disconnectCloudAccount(saveRef.current);
    saveRef.current = next;
    setSave(next);
    persistLocalSave(next, saveKeyRef.current);
    gameAudio.playCrispClick();
    showToast('☁️ Cuenta en la Nube desconectada.');
  }, [showToast]);

  const handleSyncCloudNow = useCallback(() => {
    const result = syncSaveToCloud(saveRef.current);
    saveRef.current = result.save;
    setSave(result.save);
    persistLocalSave(result.save, saveKeyRef.current);
    if (sdk && typeof sdk.scoreUpdated === 'function') {
      try {
        sdk.scoreUpdated({
          value: computeCollectionScore(result.save),
          level: String(result.save.discoveredIds.length),
        });
      } catch {}
    }
    gameAudio.playConfirmSelect();
    showToast('☁️ ¡Progreso guardado en la Nube!');
  }, [sdk, showToast]);

  const handleImportBackupCode = useCallback(
    (rawCode: string): boolean => {
      const imported = importSaveBackupCode(rawCode, saveRef.current);
      if (!imported) {
        gameAudio.playErrorBuzz();
        return false;
      }
      saveRef.current = imported;
      setSave(imported);
      persistLocalSave(imported, saveKeyRef.current);
      if (imported.cloudAccount.connected && imported.cloudAccount.accountHandle) {
        saveCloudSnapshot(imported, imported.cloudAccount.accountHandle);
      }
      boxesRef.current = [];
      truckCooldownRef.current = 0.6;
      setUnboxReveal([]);
      gameAudio.playLevelUpStinger();
      showToast('☁️ ¡Respaldo restaurado con éxito!');
      return true;
    },
    [showToast],
  );

  const handleResetProgress = useCallback(() => {
    const wasInGame = appScreenRef.current !== 'START';
    const freshSave = resetSingleSaveProgress(
      saveRef.current,
      saveKeyRef.current,
    );
    saveRef.current = freshSave;
    setSave(freshSave);

    // Reset active in-memory room & desk state back to starter cardboard box
    boxesRef.current = [];
    truckRef.current = {
      active: false,
      x: -180,
      y: getConfig('height') - 190,
      phase: 'IDLE',
      phaseTimer: 0,
      honkBubbleTimer: 0,
      wheelPhase: 0,
    };
    truckCooldownRef.current = 0.6;
    particlesRef.current = [];
    floatingTextsRef.current = [];
    lastPulledIdRef.current = null;
    prevOnlineLikesRef.current = 0;
    streakTimerRef.current = 0;
    setStreakCount(0);
    setUnboxReveal([]);
    setConfirmResetOpen(false);
    setShowSettings(false);

    if (wasInGame) {
      handleReturnToStartMenu();
    } else {
      setShowStartProfile(false);
    }

    gameAudio.playConfirmSelect();
    showStartBanner('Progreso borrado');
  }, [handleReturnToStartMenu, showStartBanner]);

  // Performance monitoring
  useEffect(() => {
    if (!sdk || !isSdkReady || appScreen !== 'PLAYING' || !isPageVisible) {
      performanceMonitorRef.current.reset();
      return;
    }
    performanceMonitorRef.current.reset();
    const intervalId = setInterval(() => {
      const report = performanceMonitorRef.current.getReport();
      try {
        sdk.sendGameEvent({
          type: 'PERFORMANCE_REPORT',
          payload: JSON.stringify(report),
        });
      } catch {}
      setHudMetrics((prev) => ({
        ...prev,
        fps: report.avgFps,
        lowFps: report.lowFps1pct,
        jitter: report.jitter,
        heapUsed: report.heapUsedMb || 0,
      }));
      performanceMonitorRef.current.reset();
    }, 5000);
    return () => clearInterval(intervalId);
  }, [sdk, isSdkReady, appScreen, isPageVisible]);

  // --- CORE UNBOXING & SELLING ACTIONS ---
  const openDeskBox = useCallback(
    (box: DeskBoxEntity, autoByPet = false) => {
      const idx = boxesRef.current.findIndex((b) => b.id === box.id);
      if (idx === -1) return;
      boxesRef.current.splice(idx, 1);

      const s = saveRef.current;
      const boxColor = BOX_META[box.boxType].color;
      const cutterChance = (s.upgrades.cutterLevel * getConfig('cutterBonusPctPerLevel')) / 100;
      const pullCount = Math.random() < cutterChance ? 2 : 1;

      const pulledItems: UnboxRevealItem[] = [];
      const newlyDiscovered: number[] = [];
      const addedInv: Record<number, number> = {};
      let highestRarity: Rarity = 'common';

      for (let i = 0; i < pullCount; i++) {
        const fig = rollFigureFromBox(box.boxType, s.upgrades.rarityLuckLevel);
        if (RARITY_META[fig.rarity].order > RARITY_META[highestRarity].order) {
          highestRarity = fig.rarity;
        }
        const isNew =
          !s.discoveredIds.includes(fig.id) && !newlyDiscovered.includes(fig.id);
        if (isNew) newlyDiscovered.push(fig.id);
        addedInv[fig.id] = (addedInv[fig.id] || 0) + 1;
        lastPulledIdRef.current = fig.id;

        const streakMult = calcStreakMultiplier(
          s.upgrades.streakLevel,
          streakCountRef.current,
        );
        let sellPrice = calcFigureSellPrice(fig, s.upgrades.valueLevels, streakMult);
        const likesChance = calcLikesBonusChancePct(s.likesReceived) / 100;
        const likesBonusApplied = likesChance > 0 && Math.random() < likesChance;
        if (likesBonusApplied) {
          sellPrice = Math.round(
            sellPrice * (1 + getConfig('likesExtraCoinPct') / 100),
          );
        }

        pulledItems.push({figure: fig, isNew, sellPrice, likesBonusApplied});
      }

      const rarityColor = RARITY_META[highestRarity].color;
      const rarityOrder = RARITY_META[highestRarity].order;

      // Juice: Particles, camera shake, dramatic flash, pet celebration, SFX
      spawnParticles(box.x, box.y, rarityColor, rarityOrder >= 3 ? 28 : 14, rarityOrder >= 4 ? 'star' : 'square');
      spawnParticles(box.x, box.y, boxColor, 8, 'square');

      if (rarityOrder >= 4) {
        gameAudio.playLevelUpStinger();
        dramaticFlashRef.current = {color: rarityColor, alpha: 0.42};
        if (s.settings.screenShake) shakeTimerRef.current = 0.25;
      } else if (rarityOrder >= 2) {
        gameAudio.playPowerupChime();
        if (s.settings.screenShake) shakeTimerRef.current = 0.12;
      } else {
        gameAudio.playConfirmSelect();
      }

      if (rarityOrder >= 3) {
        petRef.current.mood = 'celebrate';
        petRef.current.moodTimer = 2.6;
        spawnParticles(petRef.current.x, petRef.current.y - 18, '#F472B6', 8, 'heart');
      }

      if (autoByPet) {
        // Pet assistant keeps discoveries, auto-sells duplicates smoothly without modal interruption!
        let earnedCoins = 0;
        updateSave((prev) => {
          const inv = {...prev.inventory};
          const disc = [...prev.discoveredIds];
          for (const item of pulledItems) {
            if (!disc.includes(item.figure.id)) {
              disc.push(item.figure.id);
              inv[item.figure.id] = (inv[item.figure.id] || 0) + 1;
            } else {
              earnedCoins += item.sellPrice;
            }
          }
          return {
            ...prev,
            coins: prev.coins + earnedCoins,
            totalEarned: prev.totalEarned + earnedCoins,
            discoveredIds: disc,
            inventory: inv,
          };
        });
        if (earnedCoins > 0) {
          gameAudio.playCoinPickup();
          spawnFloatingText(box.x, box.y - 16, `+💰${formatCoins(earnedCoins)}`, '#FBBF24', 14);
        } else {
          spawnFloatingText(box.x, box.y - 16, `¡NUEVA! ${pulledItems[0].figure.name}`, rarityColor, 13);
        }
        return;
      }

      // Add pulled figures to inventory immediately so closing popup keeps them safely
      updateSave((prev) => {
        const inv = {...prev.inventory};
        for (const [fidStr, cnt] of Object.entries(addedInv)) {
          const fid = Number(fidStr);
          inv[fid] = (inv[fid] || 0) + cnt;
        }
        const disc = [...prev.discoveredIds];
        for (const nid of newlyDiscovered) {
          if (!disc.includes(nid)) disc.push(nid);
        }
        return {
          ...prev,
          discoveredIds: disc,
          inventory: inv,
        };
      });

      setUnboxReveal(pulledItems);
    },
    [spawnFloatingText, spawnParticles, updateSave],
  );

  const registerSaleCoins = useCallback(
    (amount: number, popupX?: number, popupY?: number) => {
      gameAudio.playCoinPickup();
      if (saveRef.current.upgrades.streakLevel > 0) {
        setStreakCount((c) => Math.min(10, c + 1));
        streakTimerRef.current = getConfig('streakDurationSec');
      }
      spawnFloatingText(
        popupX ?? getConfig('width') * 0.5,
        popupY ?? getConfig('height') * 0.45,
        `+💰${formatCoins(amount)}`,
        '#FBBF24',
        16,
      );
    },
    [spawnFloatingText],
  );

  const handleSellRevealIndex = useCallback(
    (index: number) => {
      const target = unboxReveal[index];
      if (!target) return;
      updateSave((prev) => {
        const inv = {...prev.inventory};
        const cur = inv[target.figure.id] || 0;
        if (cur <= 0) return prev;
        inv[target.figure.id] = cur - 1;
        if (inv[target.figure.id] <= 0) delete inv[target.figure.id];
        return {
          ...prev,
          coins: prev.coins + target.sellPrice,
          totalEarned: prev.totalEarned + target.sellPrice,
          inventory: inv,
          shelfFigureIds:
            (inv[target.figure.id] || 0) > 0
              ? prev.shelfFigureIds
              : prev.shelfFigureIds.filter((id) => id !== target.figure.id),
        };
      });
      registerSaleCoins(target.sellPrice);
      setUnboxReveal((prev) => prev.filter((_, i) => i !== index));
    },
    [registerSaleCoins, unboxReveal, updateSave],
  );

  const handleSellRevealAll = useCallback(() => {
    if (unboxReveal.length === 0) return;
    let total = 0;
    updateSave((prev) => {
      const inv = {...prev.inventory};
      let shelf = [...prev.shelfFigureIds];
      for (const item of unboxReveal) {
        const cur = inv[item.figure.id] || 0;
        if (cur > 0) {
          inv[item.figure.id] = cur - 1;
          if (inv[item.figure.id] <= 0) {
            delete inv[item.figure.id];
            shelf = shelf.filter((id) => id !== item.figure.id);
          }
          total += item.sellPrice;
        }
      }
      return {
        ...prev,
        coins: prev.coins + total,
        totalEarned: prev.totalEarned + total,
        inventory: inv,
        shelfFigureIds: shelf,
      };
    });
    if (total > 0) registerSaleCoins(total);
    setUnboxReveal([]);
  }, [registerSaleCoins, unboxReveal, updateSave]);

  const handleExhibitRevealFirst = useCallback(() => {
    const first = unboxReveal[0];
    if (!first) return;
    const maxShelf = calcMaxShelfSlots(saveRef.current.upgrades.tableSizeLevel);
    updateSave((prev) => {
      if (prev.shelfFigureIds.includes(first.figure.id)) return prev;
      const nextShelf = [...prev.shelfFigureIds, first.figure.id].slice(-maxShelf);
      return {...prev, shelfFigureIds: nextShelf};
    });
    gameAudio.playPowerupChime();
    showToast(`✨ ¡${first.figure.name} exhibida en tu estantería!`);
    setUnboxReveal([]);
  }, [showToast, unboxReveal, updateSave]);

  // --- SHOP & COLLECTION HANDLERS ---
  const trySpend = useCallback(
    (cost: number, onSuccess: (prev: LocalPlayerSave) => LocalPlayerSave, greet?: string) => {
      if (saveRef.current.coins < cost) {
        gameAudio.playErrorBuzz();
        showToast('💸 Monedas insuficientes. ¡Abre más cajas!');
        return false;
      }
      updateSave((prev) => onSuccess({...prev, coins: prev.coins - cost}));
      gameAudio.playPowerupChime();
      shopGreetingRef.current = greet || '¡Gracias por tu compra! ♡';
      shopWaveTimerRef.current = 1.6;
      return true;
    },
    [showToast, updateSave],
  );

  const handleUnlockBox = (r: Rarity) => {
    const cost = BOX_META[r].unlockCost;
    trySpend(
      cost,
      (prev) => ({
        ...prev,
        upgrades: {
          ...prev.upgrades,
          unlockedBoxes: prev.upgrades.unlockedBoxes.includes(r)
            ? prev.upgrades.unlockedBoxes
            : [...prev.upgrades.unlockedBoxes, r],
        },
      }),
      `¡${BOX_META[r].label} desbloqueada! ✨`,
    );
  };

  const handleBuyOrEquipDecor = (item: DecorItem) => {
    const owned = saveRef.current.ownedDecorIds.includes(item.id);
    const applyEquip = (prev: LocalPlayerSave): LocalPlayerSave => {
      const decor = {...prev.decor};
      if (item.category === 'wall') decor.wallId = item.id;
      else if (item.category === 'lighting') decor.lightingId = item.id;
      else if (item.category === 'desk') decor.deskId = item.id;
      else if (item.category === 'lamp') decor.lampId = item.id;
      else if (item.category === 'pc') decor.pcId = item.id;
      else if (item.category === 'poster') decor.posterId = item.id;
      else if (item.category === 'rug') decor.rugId = item.id;
      else if (item.category === 'pet') decor.petId = item.id;
      else if (item.category === 'frame') decor.frameId = item.id;
      else if (item.category === 'avatar') decor.avatarId = item.id;
      return {
        ...prev,
        ownedDecorIds: prev.ownedDecorIds.includes(item.id)
          ? prev.ownedDecorIds
          : [...prev.ownedDecorIds, item.id],
        decor,
      };
    };

    if (owned) {
      gameAudio.playCrispClick();
      updateSave(applyEquip);
      showToast(`✨ Equipado: ${item.name}`);
    } else {
      trySpend(item.cost, applyEquip, `¡${item.name} ahora es tuyo! ♡`);
    }
  };

  const handleSellFromCollection = (figId: number) => {
    const fig = FIGURES_BY_ID[figId];
    if (!fig) return;
    if (saveRef.current.favoriteIds.includes(figId)) {
      gameAudio.playErrorBuzz();
      showToast('★ Quita el favorito antes de vender esta figura.');
      return;
    }
    const count = saveRef.current.inventory[figId] || 0;
    if (count <= 0) return;
    const streakMult = calcStreakMultiplier(
      saveRef.current.upgrades.streakLevel,
      streakCountRef.current,
    );
    const price = calcFigureSellPrice(fig, saveRef.current.upgrades.valueLevels, streakMult);
    updateSave((prev) => {
      const inv = {...prev.inventory};
      inv[figId] = Math.max(0, (inv[figId] || 0) - 1);
      if (inv[figId] === 0) delete inv[figId];
      return {
        ...prev,
        coins: prev.coins + price,
        totalEarned: prev.totalEarned + price,
        inventory: inv,
        shelfFigureIds:
          (inv[figId] || 0) > 0
            ? prev.shelfFigureIds
            : prev.shelfFigureIds.filter((id) => id !== figId),
      };
    });
    registerSaleCoins(price);
  };

  const handleSellAllDuplicates = () => {
    const s = saveRef.current;
    let totalEarned = 0;
    let soldCount = 0;
    const streakMult = calcStreakMultiplier(s.upgrades.streakLevel, streakCountRef.current);
    const nextInv = {...s.inventory};
    for (const [idStr, count] of Object.entries(nextInv)) {
      const fid = Number(idStr);
      if (count > 1 && !s.favoriteIds.includes(fid)) {
        const fig = FIGURES_BY_ID[fid];
        if (!fig) continue;
        const qty = count - 1;
        totalEarned += calcFigureSellPrice(fig, s.upgrades.valueLevels, streakMult) * qty;
        nextInv[fid] = 1;
        soldCount += qty;
      }
    }
    if (soldCount === 0) {
      gameAudio.playErrorBuzz();
      showToast('No hay figuras repetidas disponibles para vender.');
      return;
    }
    updateSave((prev) => ({
      ...prev,
      coins: prev.coins + totalEarned,
      totalEarned: prev.totalEarned + totalEarned,
      inventory: nextInv,
    }));
    registerSaleCoins(totalEarned);
    showToast(`💰 ¡Vendidas ${soldCount} repetidas por ${formatCoins(totalEarned)}!`);
  };

  // --- SOCIAL HANDLERS ---
  const handleAddFriendByCode = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 4);
    if (digits.length !== 4) {
      gameAudio.playErrorBuzz();
      showToast('Ingresa un código válido de 4 dígitos, ej. #1234');
      return;
    }
    const code = `#${digits}`;
    if (code === saveRef.current.personalCode) {
      gameAudio.playErrorBuzz();
      showToast('¡Ese es tu propio código personal!');
      return;
    }
    if (saveRef.current.friends.some((f) => f.code === code)) {
      showToast('Ese amigo ya está en tu lista.');
      return;
    }
    const rooms: Record<string, PlayerRoomSnapshot> =
      gameStateRef.current.playerRooms || {};
    const livePeer = Object.values(rooms).find((p) => p.code === code);
    updateSave((prev) => ({
      ...prev,
      friends: [
        ...prev.friends,
        {
          code,
          name: livePeer?.name || `Otaku ${digits}`,
          playerId: livePeer?.playerId,
          avatarId: livePeer?.decor.avatarId || 'avatar_neko',
          frameId: livePeer?.decor.frameId || 'frame_pink',
          lastSeenStatus: livePeer ? 'En sala' : 'Conectado',
          likedByMe: false,
        },
      ],
    }));
    gameAudio.playConfirmSelect();
    showToast(`👯 ¡Amigo ${code} agregado!`);
  };

  const handleAddRoomPeerAsFriend = (peer: PlayerRoomSnapshot) => {
    if (
      saveRef.current.friends.some(
        (f) => f.code === peer.code || f.playerId === peer.playerId,
      )
    ) {
      return;
    }
    updateSave((prev) => ({
      ...prev,
      friends: [
        ...prev.friends,
        {
          code: peer.code,
          name: peer.name,
          playerId: peer.playerId,
          avatarId: peer.decor.avatarId,
          frameId: peer.decor.frameId,
          lastSeenStatus: 'En sala',
          likedByMe: false,
        },
      ],
    }));
    gameAudio.playConfirmSelect();
    showToast(`👯 ¡${peer.name} agregado a tus Amigos!`);
  };

  const handleGiveLike = (targetPlayerId: string, targetCode: string) => {
    gameAudio.playPowerupChime();
    spawnParticles(getConfig('width') * 0.5, 190, '#F472B6', 12, 'heart');
    enqueueSocialAction('LIKE', {targetPlayerId});
    updateSave((prev) => ({
      ...prev,
      friends: prev.friends.map((f) =>
        f.code === targetCode || f.playerId === targetPlayerId
          ? {...f, likedByMe: true}
          : f,
      ),
    }));
    showToast('❤️ ¡Enviaste un Like!');
  };

  const handleSendChat = (channel: 'room' | string, text: string, emote?: string) => {
    gameAudio.playCrispClick();
    const msg: ChatMessage = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      channel,
      senderId: myPlayerIdRef.current || 'local',
      senderName: saveRef.current.playerName,
      senderCode: saveRef.current.personalCode,
      text,
      emote,
      ts: Date.now(),
    };
    if (channel === 'room') {
      enqueueSocialAction('CHAT', msg);
    } else {
      updateSave((prev) => ({
        ...prev,
        directMessages: [...prev.directMessages.slice(-40), msg],
      }));
      enqueueSocialAction('DIRECT_CHAT', msg);
    }
  };

  // --- INPUT SYNC (Continuous Real-Time Multiplayer Sync) ---
  const syncInputs = useCallback(() => {
    if (
      gameStateRef.current.status !== 'PLAYING' ||
      !sdk ||
      !lobbyIdRef.current
    ) {
      return;
    }
    const keysToSend = {
      snapshot: buildMyRoomSnapshot(),
      actions: [...pendingSocialActionsRef.current],
    };
    const inputTick = ++clientInputTickRef.current;

    if (isHostRef.current) {
      if (myPlayerIdRef.current) {
        clientInputsRef.current[myPlayerIdRef.current] = keysToSend;
      }
    } else {
      try {
        sdk.sendGameEvent({
          type: SyncEventType.INPUT_SYNC,
          gameId: GAME_ID,
          lobbyId: lobbyIdRef.current,
          round: gameStateRef.current.round,
          tick: gameStateRef.current.tick,
          payload: JSON.stringify({
            senderId: myPlayerIdRef.current,
            inputTick,
            keys: keysToSend,
          }),
        });
      } catch {}
    }
  }, [buildMyRoomSnapshot, sdk, lobbyIdRef]);

  // Track full-bleed room canvas container size for responsive zero-letterbox framing
  useEffect(() => {
    const updateViewportSize = () => {
      const container = canvasContainerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        viewportRef.current = computeRoomViewport(
          rect.width,
          rect.height,
          getConfig('width'),
          getConfig('height'),
        );
      }
    };
    updateViewportSize();
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && canvasContainerRef.current) {
      observer = new ResizeObserver(() => updateViewportSize());
      observer.observe(canvasContainerRef.current);
    }
    window.addEventListener('resize', updateViewportSize);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', updateViewportSize);
    };
  }, []);

  // --- CANVAS DIRECT TAP / CLICK INTERACTION ---
  const handleCanvasPointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (appScreenRef.current !== 'PLAYING') return;
      if (showSocialDockMenuRef.current) {
        setShowSocialDockMenu(false);
      }
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const vp = computeRoomViewport(
        rect.width,
        rect.height,
        getConfig('width'),
        getConfig('height'),
      );
      viewportRef.current = vp;
      const {x: lx, y: ly} = screenToRoomCoords(
        e.clientX - rect.left,
        e.clientY - rect.top,
        vp,
      );

      // Shop Room interaction: wave to shopkeeper!
      if (activeTabRef.current === 'shop') {
        if (hitTestShopkeeper(getConfig('width'), getConfig('height'), lx, ly)) {
          gameAudio.playRetroJump();
          shopGreetingRef.current =
            SHOP_GREETINGS[Math.floor(Math.random() * SHOP_GREETINGS.length)];
          shopWaveTimerRef.current = 1.6;
          spawnParticles(getConfig('width') * 0.5, 190, '#F472B6', 10, 'heart');
        }
        return;
      }

      // Visiting a friend's room: allow petting their pet!
      if (visitingPlayerIdRef.current) {
        if (hitTestPet(petRef.current, lx, ly)) {
          petRef.current.mood = 'happy';
          petRef.current.moodTimer = 1.6;
          gameAudio.playRetroJump();
          spawnParticles(petRef.current.x, petRef.current.y - 18, '#F472B6', 10, 'heart');
          spawnFloatingText(petRef.current.x, petRef.current.y - 34, '¡Miau! ♡', '#F472B6', 13);
        }
        return;
      }

      // Own room: 1. Check desk boxes
      const hitBox = hitTestDeskBox(boxesRef.current, lx, ly);
      if (hitBox) {
        hitBox.scaleX = 1.24;
        hitBox.scaleY = 0.78;
        hitBox.shakeTimer = 0.16;
        openDeskBox(hitBox, false);
        return;
      }

      // 2. Check interactive pet
      if (hitTestPet(petRef.current, lx, ly)) {
        petRef.current.mood = 'happy';
        petRef.current.moodTimer = 1.8;
        petRef.current.idleTimer = 0;
        gameAudio.playRetroJump();
        spawnParticles(petRef.current.x, petRef.current.y - 20, '#F472B6', 12, 'heart');
        spawnFloatingText(petRef.current.x, petRef.current.y - 38, '¡Purr! ♡', '#F472B6', 14);
      }
    },
    [openDeskBox, spawnFloatingText, spawnParticles],
  );

  // --- KEYBOARD SHORTCUTS (1-5, Space, Esc, F2) ---
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        setShowDebugHud((prev) => !prev);
        return;
      }
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if (e.key === 'Escape') {
        if (appScreenRef.current === 'START') {
          if (showSettingsRef.current) {
            setConfirmResetOpen(false);
            setShowSettings(false);
            return;
          }
          if (showStartProfileRef.current) {
            setShowStartProfile(false);
            return;
          }
          exitChat({}).catch(() => {});
          return;
        }
        if (appScreenRef.current !== 'PLAYING') {
          exitChat({}).catch(() => {});
          return;
        }
        if (showForfeitModalRef.current) setShowForfeitModal(false);
        else if (showHowToPlayRef.current) setShowHowToPlay(false);
        else if (showSettingsRef.current) {
          setConfirmResetOpen(false);
          setShowSettings(false);
        }
        else if (socialModalSectionRef.current) setSocialModalSection(null);
        else if (showSocialDockMenuRef.current) setShowSocialDockMenu(false);
        else if (activeTabRef.current !== 'room') setActiveTab('room');
        else setShowInGameMenu((prev) => !prev);
        return;
      }

      if (inInput || appScreenRef.current !== 'PLAYING') return;

      if (e.key === '1') {
        setVisitingPlayerId(null);
        setShowSocialDockMenu(false);
        setSocialModalSection(null);
        setActiveTab('room');
        gameAudio.playCrispClick();
      } else if (e.key === '2') {
        setVisitingPlayerId(null);
        setShowSocialDockMenu(false);
        setSocialModalSection(null);
        setActiveTab('shop');
        gameAudio.playCrispClick();
      } else if (e.key === '3') {
        setShowSocialDockMenu(false);
        setSocialModalSection(null);
        setActiveTab('collection');
        gameAudio.playCrispClick();
      } else if (e.key === '4') {
        setShowSocialDockMenu(false);
        setSocialModalSection(null);
        setActiveTab('profile');
        gameAudio.playCrispClick();
      } else if (e.key === '5') {
        setShowSocialDockMenu((prev) => !prev);
        gameAudio.playCrispClick();
      } else if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        if (
          activeTabRef.current === 'room' &&
          !visitingPlayerIdRef.current &&
          !socialModalSectionRef.current
        ) {
          const readyBox = boxesRef.current.find((b) => b.flightProgress >= 0.95);
          if (readyBox) openDeskBox(readyBox, false);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    (window as CustomWindow).__PLAYGROUND_DEBUG__ = (show: boolean) => {
      setShowDebugHud(show);
    };
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      delete (window as CustomWindow).__PLAYGROUND_DEBUG__;
    };
  }, [exitChat, openDeskBox]);

  // --- HELPER: SPAWN BOXES FROM DELIVERY TRUCK ---
  const launchBoxesOntoDesk = useCallback((count: number, forceCardboard = false) => {
    const s = saveRef.current;
    const maxBoxes = calcMaxDeskBoxes(
      s.upgrades.boxCapacityLevel,
      s.upgrades.tableSizeLevel,
    );
    const desk = getDeskGeometry(
      getConfig('width'),
      getConfig('height'),
      s.upgrades.tableSizeLevel,
    );
    const usedSlots = new Set(boxesRef.current.map((b) => b.slotIndex));
    const freeSlots: number[] = [];
    for (let i = 0; i < maxBoxes; i++) {
      if (!usedSlots.has(i)) freeSlots.push(i);
    }
    if (freeSlots.length === 0) return;

    const toSpawn = Math.min(count, freeSlots.length);
    for (let i = 0; i < toSpawn; i++) {
      const slotIdx = freeSlots.splice(
        Math.floor(Math.random() * freeSlots.length),
        1,
      )[0];
      const pos = getDeskSlotPosition(desk, slotIdx, maxBoxes);
      const boxType: BoxType = forceCardboard
        ? 'cardboard'
        : rollBoxType(s.upgrades.unlockedBoxes, s.upgrades.rarityLuckLevel);
      boxesRef.current.push({
        id: `box_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        boxType,
        slotIndex: slotIdx,
        startX: truckRef.current.x + 110,
        startY: truckRef.current.y + 18,
        x: truckRef.current.x + 110,
        y: truckRef.current.y + 18,
        targetX: pos.x,
        targetY: pos.y,
        flightProgress: 0,
        scaleX: 1,
        scaleY: 1,
        shakeTimer: 0,
        pulsePhase: Math.random() * Math.PI * 2,
        size: maxBoxes >= 9 ? 42 : 48,
      });
    }
  }, []);

  // ==========================================
  // 5. AUTHORITATIVE GAME LOOP & CLIENT SIMULATION
  // ==========================================
  const update = (dt: number) => {
    simTimeRef.current += dt;

    // Animate Black Cat & Shopkeeper spritesheets smoothly in both Start Menu & Playing
    const petForAnim = petRef.current;
    let isPetWalking = false;
    if (
      (appScreenRef.current === 'PLAYING' || appScreenRef.current === 'START') &&
      petForAnim.mood === 'idle'
    ) {
      const dx = petForAnim.targetX - petForAnim.x;
      if (Math.abs(dx) > 2) {
        isPetWalking = true;
        const step = Math.sign(dx) * Math.min(Math.abs(dx), 42 * dt);
        petForAnim.x += step;
        if (step > 0.01) petForAnim.facingRight = true;
        else if (step < -0.01) petForAnim.facingRight = false;
      } else {
        petForAnim.wanderTimer = (petForAnim.wanderTimer ?? 3) - dt;
        if (petForAnim.wanderTimer <= 0) {
          petForAnim.wanderTimer = 3.2 + Math.random() * 3.8;
          petForAnim.targetX = 86 + Math.random() * 136;
        }
      }
    }

    const desiredPetAction =
      petForAnim.mood === 'celebrate' ||
      petForAnim.mood === 'happy' ||
      petForAnim.mood === 'assist'
        ? 'QUAD_JUMP'
        : isPetWalking
          ? 'QUAD_WALK'
          : 'QUAD_IDLE';
    if (petAnimStateRef.current.currentAction !== desiredPetAction) {
      petAnimStateRef.current = {
        currentAction: desiredPetAction,
        currentFrame: 0,
        timer: 0,
      };
    }
    if (petSpriteRendererRef.current) {
      petAnimStateRef.current = petSpriteRendererRef.current.getNextState(
        petAnimStateRef.current,
        dt,
      );
    }

    const desiredShopAction = shopWaveTimerRef.current > 0 ? 'WALK' : 'IDLE';
    if (shopkeeperAnimStateRef.current.currentAction !== desiredShopAction) {
      shopkeeperAnimStateRef.current = {
        currentAction: desiredShopAction,
        currentFrame: 0,
        timer: 0,
      };
    }
    if (shopkeeperSpriteRendererRef.current) {
      shopkeeperAnimStateRef.current =
        shopkeeperSpriteRendererRef.current.getNextState(
          shopkeeperAnimStateRef.current,
          dt,
        );
    }

    // ------------------------------------------------------------------------
    // SECTION A: Shared Local 60 FPS Simulation (Bedroom, Truck, Pet, Particles)
    // ------------------------------------------------------------------------
    if (appScreenRef.current === 'PLAYING') {
      const s = saveRef.current;

      // Streak countdown
      if (streakTimerRef.current > 0) {
        streakTimerRef.current = Math.max(0, streakTimerRef.current - dt);
        if (streakTimerRef.current === 0 && streakCountRef.current > 0) {
          setStreakCount(0);
        }
      }

      // Dramatic flash & camera shake decay
      if (dramaticFlashRef.current.alpha > 0) {
        dramaticFlashRef.current.alpha = Math.max(
          0,
          dramaticFlashRef.current.alpha - dt * 1.4,
        );
      }
      if (shakeTimerRef.current > 0) {
        shakeTimerRef.current = Math.max(0, shakeTimerRef.current - dt);
      }
      if (shopWaveTimerRef.current > 0) {
        shopWaveTimerRef.current = Math.max(0, shopWaveTimerRef.current - dt);
      }

      // Delivery Truck state machine
      const maxBoxes = calcMaxDeskBoxes(
        s.upgrades.boxCapacityLevel,
        s.upgrades.tableSizeLevel,
      );
      const truck = truckRef.current;
      if (truck.honkBubbleTimer > 0) {
        truck.honkBubbleTimer = Math.max(0, truck.honkBubbleTimer - dt);
      }

      if (truck.phase === 'IDLE') {
        truckCooldownRef.current -= dt;
        // Anti-soft-lock: if desk is completely empty, summon truck almost immediately!
        if (boxesRef.current.length === 0 && truckCooldownRef.current > 0.35) {
          truckCooldownRef.current = 0.35;
        }
        if (truckCooldownRef.current <= 0 && boxesRef.current.length < maxBoxes) {
          truck.active = true;
          truck.phase = 'ENTERING';
          truck.x = -160;
          truck.phaseTimer = 0;
        }
      } else if (truck.phase === 'ENTERING') {
        truck.x += 280 * dt;
        truck.wheelPhase += dt;
        if (truck.x >= 26) {
          truck.x = 26;
          truck.phase = 'UNLOADING';
          truck.phaseTimer = 0.45;
          truck.honkBubbleTimer = 1.1;
          if (activeTabRef.current === 'room' && !visitingPlayerIdRef.current) {
            gameAudio.playRetroJump();
          }
          const freeCount = Math.max(0, maxBoxes - boxesRef.current.length);
          const batch = Math.min(freeCount, Math.max(1, Math.ceil(maxBoxes / 3)));
          // If player has 0 unlocked boxes, guarantee free cardboard
          launchBoxesOntoDesk(batch, s.upgrades.unlockedBoxes.length === 0);
        }
      } else if (truck.phase === 'UNLOADING') {
        truck.phaseTimer -= dt;
        if (truck.phaseTimer <= 0) {
          truck.phase = 'LEAVING';
        }
      } else if (truck.phase === 'LEAVING') {
        truck.x -= 260 * dt;
        truck.wheelPhase += dt;
        if (truck.x <= -180) {
          truck.active = false;
          truck.phase = 'IDLE';
          truckCooldownRef.current = calcTruckInterval(s.upgrades.truckSpeedLevel);
        }
      }

      // Parabolic box flights & elastic bounce
      for (const box of boxesRef.current) {
        if (box.flightProgress < 1) {
          box.flightProgress = Math.min(1, box.flightProgress + dt * 2.1);
          const t = box.flightProgress;
          box.x = box.startX + (box.targetX - box.startX) * t;
          const arc = Math.sin(t * Math.PI) * 115;
          box.y = box.startY + (box.targetY - box.startY) * t - arc;
          if (Math.random() < 0.35 && s.settings.graphicsQuality !== 'low') {
            particlesRef.current.push({
              x: box.x,
              y: box.y,
              vx: (Math.random() - 0.5) * 20,
              vy: 15,
              size: 4,
              color: BOX_META[box.boxType].color,
              ttl: 0.25,
              maxTtl: 0.25,
              shape: 'star',
            });
          }
          if (box.flightProgress >= 1) {
            box.x = box.targetX;
            box.y = box.targetY;
            box.scaleX = 1.2;
            box.scaleY = 0.82;
            if (activeTabRef.current === 'room' && !visitingPlayerIdRef.current) {
              gameAudio.playJumpLandingThud();
            }
          }
        } else {
          box.scaleX += (1 - box.scaleX) * Math.min(1, dt * 12);
          box.scaleY += (1 - box.scaleY) * Math.min(1, dt * 12);
          if (box.shakeTimer > 0) box.shakeTimer = Math.max(0, box.shakeTimer - dt);
        }
      }

      // Interactive Pet mood & Asistente Mascota auto-opener
      const pet = petRef.current;
      if (pet.moodTimer > 0) {
        pet.moodTimer = Math.max(0, pet.moodTimer - dt);
        if (pet.moodTimer === 0) pet.mood = 'idle';
      } else {
        pet.idleTimer += dt;
        if (pet.idleTimer > 12) pet.mood = 'sleep';
      }

      if (s.upgrades.petAssistantLevel > 0) {
        petAutoOpenTimerRef.current -= dt;
        if (petAutoOpenTimerRef.current <= 0) {
          petAutoOpenTimerRef.current = calcPetAutoOpenInterval(
            s.upgrades.petAssistantLevel,
          );
          const readyBox = boxesRef.current.find((b) => b.flightProgress >= 1);
          if (readyBox) {
            pet.mood = 'assist';
            pet.moodTimer = 0.9;
            pet.idleTimer = 0;
            openDeskBox(readyBox, true);
          }
        }
      }

      // Update Particles & Floating Texts
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 190 * dt;
        p.ttl -= dt;
        if (p.ttl <= 0) particlesRef.current.splice(i, 1);
      }
      for (let i = floatingTextsRef.current.length - 1; i >= 0; i--) {
        const ft = floatingTextsRef.current[i];
        ft.y += ft.vy * dt;
        ft.ttl -= dt;
        if (ft.ttl <= 0) floatingTextsRef.current.splice(i, 1);
      }
    }

    // ------------------------------------------------------------------------
    // SECTION B: Authoritative Host State Sync & Social Resolver
    // ------------------------------------------------------------------------
    if (isHostRef.current) {
      const currentGS = gameStateRef.current;
      let stateChanged = false;

      if (currentGS.status === 'PLAYING') {
        syncInputs();

        const nextRooms = {...(currentGS.playerRooms || {})};
        const nextScores = {...(currentGS.scores || {})};
        const nextChat = [...(currentGS.roomChat || [])];
        const nextDirectChat = [...(currentGS.directChat || [])];
        const nextTrades = [...(currentGS.trades || [])];
        const nextLikes = {...(currentGS.likeLedger || {})};

        // Prune removed/kicked/disconnected players from synced playerRooms
        const activeIdSet = new Set(currentGS.activePlayerIds);
        for (const existingPid of Object.keys(nextRooms)) {
          if (!activeIdSet.has(existingPid)) {
            delete nextRooms[existingPid];
            stateChanged = true;
          }
        }

        for (const pid of currentGS.activePlayerIds) {
          const inp = clientInputsRef.current[pid];
          if (!inp) continue;
          if (inp.snapshot) {
            const snap = inp.snapshot as PlayerRoomSnapshot;
            const prevSnap = nextRooms[pid];
            if (!prevSnap || JSON.stringify(prevSnap) !== JSON.stringify(snap)) {
              nextRooms[pid] = snap;
              const baseScore = currentGS.roundStartScores?.[pid] || 0;
              nextScores[pid] = Math.max(0, snap.collectionValue - baseScore);
              stateChanged = true;
            }
          }

          if (Array.isArray(inp.actions)) {
            for (const act of inp.actions as PendingSocialAction[]) {
              if (processedActionIdsRef.current.has(act.id)) continue;
              processedActionIdsRef.current.add(act.id);

              if (act.kind === 'CHAT' && act.payload) {
                nextChat.push(act.payload as ChatMessage);
                if (nextChat.length > 24) nextChat.shift();
                stateChanged = true;
              } else if (act.kind === 'DIRECT_CHAT' && act.payload) {
                nextDirectChat.push(act.payload as ChatMessage);
                if (nextDirectChat.length > 30) nextDirectChat.shift();
                stateChanged = true;
              } else if (act.kind === 'LIKE' && act.payload?.targetPlayerId) {
                const tid = act.payload.targetPlayerId as string;
                nextLikes[tid] = (nextLikes[tid] || 0) + 1;
                stateChanged = true;
              } else if (act.kind === 'TRADE_PROPOSE' && act.payload) {
                const {toPlayerId, offeredFigureId} = act.payload;
                nextTrades.push({
                  id: act.id,
                  fromPlayerId: pid,
                  fromName: nextRooms[pid]?.name || getPlayerName(pid),
                  toPlayerId,
                  toName: nextRooms[toPlayerId]?.name || getPlayerName(toPlayerId),
                  offeredFigureId,
                  requestedFigureId: null,
                  fromConfirmed: false,
                  toConfirmed: false,
                  status: 'PENDING',
                });
                stateChanged = true;
              } else if (act.kind === 'TRADE_SELECT' && act.payload) {
                const tr = nextTrades.find((t) => t.id === act.payload.tradeId);
                if (tr && tr.status === 'PENDING' && tr.toPlayerId === pid) {
                  tr.requestedFigureId = act.payload.requestedFigureId;
                  stateChanged = true;
                }
              } else if (act.kind === 'TRADE_CONFIRM' && act.payload) {
                const tr = nextTrades.find((t) => t.id === act.payload.tradeId);
                if (tr && tr.status === 'PENDING' && tr.requestedFigureId) {
                  if (tr.fromPlayerId === pid) tr.fromConfirmed = true;
                  if (tr.toPlayerId === pid) tr.toConfirmed = true;
                  if (tr.fromConfirmed && tr.toConfirmed) {
                    tr.status = 'COMPLETED';
                  }
                  stateChanged = true;
                }
              } else if (act.kind === 'TRADE_CANCEL' && act.payload) {
                const tr = nextTrades.find((t) => t.id === act.payload.tradeId);
                if (
                  tr &&
                  tr.status === 'PENDING' &&
                  (tr.fromPlayerId === pid || tr.toPlayerId === pid)
                ) {
                  tr.status = 'CANCELLED';
                  stateChanged = true;
                }
              }
            }
          }
        }

        if (stateChanged) {
          currentGS.playerRooms = nextRooms;
          currentGS.scores = nextScores;
          currentGS.roomChat = nextChat;
          currentGS.directChat = nextDirectChat;
          currentGS.trades = nextTrades.slice(-12);
          currentGS.likeLedger = nextLikes;
        }

        // Check Round Victory Condition: 100/100 figures, Maestro Otaku, or roundTargetScore
        const targetScore = getConfig('roundTargetScore');
        for (const pid of currentGS.activePlayerIds) {
          const snap = currentGS.playerRooms?.[pid];
          const rScore = currentGS.scores?.[pid] || 0;
          if (
            (snap && (snap.uniqueCount >= 100 || snap.maestroOtaku)) ||
            (targetScore > 0 && rScore >= targetScore)
          ) {
            hostEndMatch(pid);
            return;
          }
        }
      }

      if (stateChanged) pendingSyncRef.current = true;

      syncAccumulatorRef.current += dt * 1000;
      const syncIntervalMs = (getConfig('syncIntervalMs') as number) || 33.33;
      if (syncAccumulatorRef.current >= syncIntervalMs) {
        syncAccumulatorRef.current %= syncIntervalMs;
        const latestGS = gameStateRef.current;
        const shouldEvaluateSync =
          latestGS.status === 'PLAYING' || pendingSyncRef.current;

        if (
          shouldEvaluateSync &&
          sdk &&
          lobbyIdRef.current &&
          latestGS.status !== 'LOBBY'
        ) {
          pendingSyncRef.current = false;
          latestGS.tick++;
          const forceFullSync = latestGS.tick % 60 === 0;
          let payload: any;

          if (forceFullSync || !lastSentStateRef.current) {
            payload = {...latestGS, _full: true};
            lastSentStateRef.current = JSON.parse(JSON.stringify(latestGS));
            setGameState({...latestGS});
          } else {
            const diff = getGameStateDiff(lastSentStateRef.current, latestGS);
            if (diff) {
              payload = {...diff, tick: latestGS.tick};
              lastSentStateRef.current = JSON.parse(JSON.stringify(latestGS));
              setGameState({...latestGS});
            }
          }

          if (payload) {
            try {
              sdk.sendGameEvent({
                type: SyncEventType.STATE_SYNC,
                gameId: GAME_ID,
                lobbyId: lobbyIdRef.current,
                round: latestGS.round,
                tick: latestGS.tick,
                payload: JSON.stringify(payload),
              });
            } catch {}
          }
        }
      }
    } else {
      // ----------------------------------------------------------------------
      // SECTION C: Non-Host Client Loop (Guest ONLY)
      // ----------------------------------------------------------------------
      if (gameStateRef.current.status === 'PLAYING') {
        inputSyncAccumulatorRef.current += dt * 1000;
        const inputSyncIntervalMs =
          (getConfig('inputSyncIntervalMs') as number) || 33.33;
        if (inputSyncAccumulatorRef.current >= inputSyncIntervalMs) {
          inputSyncAccumulatorRef.current %= inputSyncIntervalMs;
          syncInputs();
        }
      }
    }
  };

  const draw = (ctx: CanvasRenderingContext2D) => {
    const w = getConfig('width');
    const h = getConfig('height');
    const container = canvasContainerRef.current;
    let vp = viewportRef.current;
    if (container && container.clientWidth > 0 && container.clientHeight > 0) {
      if (
        Math.abs(vp.viewW - container.clientWidth) > 1 ||
        Math.abs(vp.viewH - container.clientHeight) > 1
      ) {
        vp = computeRoomViewport(
          container.clientWidth,
          container.clientHeight,
          w,
          h,
        );
        viewportRef.current = vp;
      }
    }
    prepareCanvas(ctx, vp.viewW, vp.viewH);

    ctx.fillStyle = getConfig('backgroundColor') as string;
    ctx.fillRect(0, 0, vp.viewW, vp.viewH);

    if (!assetsReady) {
      ctx.fillStyle = THEME.outlineDark;
      ctx.font = 'bold 18px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        'Cargando figuras anime pixel art...',
        vp.viewW / 2,
        vp.viewH / 2,
      );
      return;
    }

    // Shop Room dedicated scene!
    if (activeTabRef.current === 'shop' && appScreenRef.current === 'PLAYING') {
      renderShopRoomScene(
        ctx,
        w,
        h,
        simTimeRef.current,
        assetsRef.current,
        shopGreetingRef.current,
        shopWaveTimerRef.current,
        particlesRef.current,
        floatingTextsRef.current,
        vp,
        shopkeeperSpriteRendererRef.current,
        shopkeeperAnimStateRef.current,
      );
      return;
    }

    const isStartMenu = appScreenRef.current === 'START';

    // Render either Start Menu's cozy pink bedroom, Visited Friend's Room, or Local Player's Room
    const visitingId = isStartMenu ? null : visitingPlayerIdRef.current;
    const friendRoom = visitingId
      ? gameStateRef.current.playerRooms?.[visitingId]
      : null;

    const activeDecor = isStartMenu
      ? {...saveRef.current.decor, wallId: 'wall_pink'}
      : friendRoom
        ? friendRoom.decor
        : saveRef.current.decor;
    const activeTableLvl = friendRoom
      ? friendRoom.tableSizeLevel
      : saveRef.current.upgrades.tableSizeLevel;
    const activeShelf = friendRoom
      ? friendRoom.shelfFigureIds
      : saveRef.current.shelfFigureIds;

    const shakeMag =
      !isStartMenu && shakeTimerRef.current > 0
        ? 5 * (shakeTimerRef.current / 0.25)
        : 0;
    const shakeOffset = {
      x: shakeMag > 0 ? (Math.random() - 0.5) * shakeMag * 2 : 0,
      y: shakeMag > 0 ? (Math.random() - 0.5) * shakeMag * 2 : 0,
    };

    renderRoomScene({
      ctx,
      width: w,
      height: h,
      time: simTimeRef.current,
      decor: activeDecor,
      tableSizeLevel: activeTableLvl,
      shelfFigureIds: activeShelf,
      boxes: isStartMenu || friendRoom ? [] : boxesRef.current,
      truck:
        isStartMenu || friendRoom
          ? {...truckRef.current, active: false}
          : truckRef.current,
      pet: petRef.current,
      petSpriteRenderer: petSpriteRendererRef.current,
      petAnimState: petAnimStateRef.current,
      particles: isStartMenu ? [] : particlesRef.current,
      floatingTexts: isStartMenu ? [] : floatingTextsRef.current,
      assets: assetsRef.current,
      visitingName: friendRoom ? friendRoom.name : null,
      shakeOffset,
      dramaticFlash: isStartMenu
        ? {color: '#F472B6', alpha: 0}
        : dramaticFlashRef.current,
      graphicsQuality: saveRef.current.settings.graphicsQuality,
      viewport: vp,
    });
  };

  const updateRef = useRef(update);
  const drawRef = useRef(draw);
  updateRef.current = update;
  drawRef.current = draw;

  useEffect(() => {
    if (!isPageVisible) return;
    stepperRef.current = createFixedStepper(
      getConfig('stepMs'),
      getConfig('maxSubSteps'),
    );
    let raf = 0;
    const loop = (time: number) => {
      raf = requestAnimationFrame(loop);
      if (appScreenRef.current === 'PLAYING') {
        performanceMonitorRef.current.recordFrame(time);
      }
      try {
        stepperRef.current?.(time, (dt) => {
          try {
            updateRef.current(dt);
          } catch (err) {
            console.error('[App] update error:', err);
          }
        });
      } catch (err) {
        console.error('[App] stepper error:', err);
      }
      try {
        const canvas = canvasRef.current;
        if (canvas) {
          const ctx = canvas.getContext('2d');
          if (ctx) drawRef.current(ctx);
        }
      } catch (err) {
        console.error('[App] draw error:', err);
      }
    };
    raf = requestAnimationFrame(loop);
    return () => {
      if (raf) cancelAnimationFrame(raf);
    };
  }, [isPageVisible]);

  const isMusicPlaying = appScreen === 'START' || appScreen === 'PLAYING';
  const activeMusicUrl = resolveActiveMusicTrack(appScreen, activeTab);

  const roomPlayersList = useMemo<PlayerRoomSnapshot[]>(() => {
    const rooms: Record<string, PlayerRoomSnapshot> =
      gameState.playerRooms || {};
    return Object.values(rooms);
  }, [gameState.playerRooms]);
  const visitedFriend = visitingPlayerId
    ? gameState.playerRooms?.[visitingPlayerId] || null
    : null;
  const likesBonusPct = calcLikesBonusChancePct(save.likesReceived);
  const streakMult = calcStreakMultiplier(save.upgrades.streakLevel, streakCount);
  const displayRoomCode = useMemo(
    () =>
      lobbyId
        ? generatePersonalCode(lobbyId).slice(1)
        : gameState.roomCode || '1024',
    [lobbyId, gameState.roomCode],
  );
  const hostPlayerId = useMemo(() => {
    const h = players.find((p) => p.isHost || p.is_host);
    if (h) return h.playerId;
    if (isHost && myPlayerId) return myPlayerId;
    return players[0]?.playerId || null;
  }, [players, isHost, myPlayerId]);

  const handleHostRemoveSlot = useCallback(
    (slotNum: 2 | 3) => {
      gameAudio.playCrispClick();
      removePlayerSlot(slotNum);
      showToast(`🚫 Jugador ${slotNum} quitado de la sala.`);
    },
    [removePlayerSlot, showToast],
  );

  const handleHostEnableSlot = useCallback(
    (slotNum: 2 | 3) => {
      gameAudio.playConfirmSelect();
      enablePlayerSlot(slotNum);
      showToast(`✅ Hueco de Jugador ${slotNum} habilitado.`);
    },
    [enablePlayerSlot, showToast],
  );

  const enabledSlotsCount =
    1 + (slotConfig.slot2Enabled ? 1 : 0) + (slotConfig.slot3Enabled ? 1 : 0);
  const pendingTradesCount = useMemo(
    () =>
      (gameState.trades || []).filter(
        (t) =>
          t.status === 'PENDING' &&
          (t.fromPlayerId === myPlayerId || t.toPlayerId === myPlayerId),
      ).length,
    [gameState.trades, myPlayerId],
  );

  const handleOpenSocialSection = useCallback((section: SocialSection) => {
    gameAudio.playCrispClick();
    setShowSocialDockMenu(false);
    setSocialModalSection(section);
    if (section === 'chat') {
      setUnreadChatCount(0);
      const directIn = (gameStateRef.current.directChat || []).filter(
        (m) => m.channel === saveRef.current.personalCode,
      ).length;
      lastSeenChatCountRef.current =
        (gameStateRef.current.roomChat?.length || 0) + directIn;
    }
  }, []);

  return (
    <div
      style={{fontFamily: THEME.bodyFontFamily}}
      className="fixed inset-0 overflow-hidden touch-none flex flex-col items-center justify-between bg-[#2A1135] text-[#2A1135] select-none">
      {/* Kawaii Pixel Font Import + 16-bit Pixel Chrome & Holographic Shimmer Keyframes */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Nunito:wght@700;900&family=Silkscreen:wght@400;700&display=swap');
        @keyframes unboxSlideUp {
          0% { opacity: 0; transform: translateY(16px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        @keyframes holoShimmer {
          0% { transform: translateX(-140%) skewX(-22deg); }
          100% { transform: translateX(240%) skewX(-22deg); }
        }
        @keyframes kawaiiFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-3px); }
        }
        .pixel-holo-card {
          position: relative;
          overflow: hidden;
        }
        .pixel-holo-card::after {
          content: '';
          position: absolute;
          inset: 0;
          width: 45%;
          background: linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.52) 50%, transparent 100%);
          animation: holoShimmer 2.8s linear infinite;
          pointer-events: none;
        }
        .pixel-header-stripes {
          background-image: repeating-linear-gradient(
            -45deg,
            rgba(255, 255, 255, 0.22) 0px,
            rgba(255, 255, 255, 0.22) 6px,
            transparent 6px,
            transparent 12px
          );
        }
      `}</style>

      <SingleTrackBgm
        url={activeMusicUrl}
        isPlaying={isMusicPlaying}
        isMuted={save.settings.musicVolume <= 0.01}
        volume={save.settings.musicVolume}
      />

      {/* Main Content Container respecting MultiplayerOverlays top safe-zone */}
      <div
        style={{
          paddingTop:
            appScreen === 'PLAYING'
              ? 'max(62px, calc(env(safe-area-inset-top, 0px) + 58px))'
              : undefined,
        }}
        className="flex-1 w-full min-h-0 relative flex flex-col items-center">
        {/* ULTRA-COMPACT PIXEL HUD BAR (Safe-area inset, zero overflow at 360px) */}
        {appScreen === 'PLAYING' && (
          <header
            style={{
              paddingLeft: 'max(18px, calc(env(safe-area-inset-left, 0px) + 14px))',
              paddingRight: 'max(18px, calc(env(safe-area-inset-right, 0px) + 14px))',
              background:
                'linear-gradient(180deg, #FFF7FB 0%, #FFE4F1 55%, #FBCFE8 100%)',
              boxShadow:
                'inset 0 2px 0 rgba(255,255,255,0.9), inset 0 -2px 0 rgba(219,39,119,0.2)',
            }}
            className="w-full max-w-full overflow-x-hidden shrink-0 py-1.5 border-y-2 border-[#2A1135] flex flex-wrap items-center justify-between gap-x-2 gap-y-1 z-20">
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              <div
                style={PIXEL_BTN_STYLE}
                className="px-2 py-0.5 bg-amber-200 text-[11px] font-black whitespace-nowrap">
                💰 {formatCoins(save.coins)}
              </div>
              <div
                style={PIXEL_BTN_STYLE}
                className="px-2 py-0.5 bg-pink-200 text-[11px] font-black whitespace-nowrap">
                ❤️ {save.likesReceived}
                <span className="max-[400px]:hidden ml-1 text-[10px] text-pink-800">
                  (+{likesBonusPct}%)
                </span>
              </div>
              <div
                style={PIXEL_BTN_STYLE}
                className="px-2 py-0.5 bg-purple-200 text-[11px] font-black whitespace-nowrap">
                📚 {save.discoveredIds.length}/100
              </div>
              {streakMult > 1 && (
                <div
                  style={PIXEL_BTN_STYLE}
                  className="px-1.5 py-0.5 bg-orange-300 text-[10px] font-black whitespace-nowrap animate-pulse">
                  🔥 x{streakMult.toFixed(2)}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              <div
                style={PIXEL_BTN_STYLE}
                className="px-2 py-0.5 bg-sky-100 text-[10px] font-black whitespace-nowrap">
                🌐 #{displayRoomCode}
                <span className="max-[400px]:hidden ml-1 text-purple-900">
                  ({gameState.activePlayerIds.length}/
                  {1 + (slotConfig.slot2Enabled ? 1 : 0) + (slotConfig.slot3Enabled ? 1 : 0)})
                </span>
              </div>
              {!isUsingTouch && (
                <span className="hidden md:inline-block text-[10px] font-bold text-purple-900/70 whitespace-nowrap">
                  [Espacio] Abrir
                </span>
              )}
              <button
                aria-label="Ajustes"
                onClick={() => {
                  gameAudio.playCrispClick();
                  openSettingsModal();
                }}
                style={PIXEL_BTN_STYLE}
                className="min-w-[40px] min-h-[36px] px-2.5 bg-white hover:bg-pink-100 text-xs font-black shrink-0 cursor-pointer">
                ⚙️
              </button>
            </div>
          </header>
        )}

        {/* Visiting Friend Banner */}
        {appScreen === 'PLAYING' && visitedFriend && activeTab === 'room' && (
          <div
            style={{
              paddingLeft: 'max(18px, calc(env(safe-area-inset-left, 0px) + 14px))',
              paddingRight: 'max(18px, calc(env(safe-area-inset-right, 0px) + 14px))',
            }}
            className="w-full shrink-0 py-1.5 bg-purple-700 text-white border-b-2 border-[#2A1135] flex flex-wrap items-center justify-between gap-2 z-20">
            <span className="text-xs font-black truncate">
              🏠 Visitando habitación de {visitedFriend.name} {visitedFriend.code} ({visitedFriend.uniqueCount}/100)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() =>
                  handleGiveLike(visitedFriend.playerId, visitedFriend.code)
                }
                style={PIXEL_BTN_STYLE}
                className="min-h-[36px] px-2.5 bg-pink-400 text-[#2A1135] text-[11px] font-black cursor-pointer">
                ❤️ Dar Like
              </button>
              <button
                onClick={() => {
                  gameAudio.playCrispClick();
                  setVisitingPlayerId(null);
                }}
                style={PIXEL_BTN_STYLE}
                className="min-h-[36px] px-2.5 bg-white text-[#2A1135] text-[11px] font-black cursor-pointer">
                ← Mi Sala
              </button>
            </div>
          </div>
        )}

        {/* FULL-BLEED RESPONSIVE PIXEL-ART CANVAS (Occupies 100% of room zone, zero dead margins) */}
        <div
          ref={canvasContainerRef}
          className="flex-1 w-full min-h-0 relative overflow-hidden bg-[#FCE7F3]">
          <canvas
            ref={canvasRef}
            width={getConfig('width')}
            height={getConfig('height')}
            onPointerDown={handleCanvasPointerDown}
            style={{imageRendering: 'pixelated'}}
            className="w-full h-full block cursor-pointer"
          />

          {/* CLEAN START MENU OVERLAY (Solo instant PLAY + optional Jugar con Amigos shortcut) */}
          {appScreen === 'START' && (
            <StartMenuOverlay
              save={save}
              kickedNotice={kickedNotice}
              onDismissKickedNotice={() => setKickedNotice(null)}
              statusBanner={startStatusBanner}
              onDismissStatusBanner={() => setStartStatusBanner(null)}
              onPlay={handlePlayFromStartMenu}
              onPlayWithFriends={handlePlayWithFriendsFromStartMenu}
              onOpenProfile={() => {
                gameAudio.resume();
                gameAudio.playCrispClick();
                setShowStartProfile(true);
              }}
              onOpenSettings={() => {
                gameAudio.resume();
                gameAudio.playCrispClick();
                openSettingsModal();
              }}
            />
          )}

          {/* IN-GAME-ONLY FIXED EXPANDABLE LEFT SOCIAL / ONLINE ROOM BUTTON */}
          {appScreen === 'PLAYING' &&
            activeTab !== 'collection' &&
            activeTab !== 'profile' &&
            !socialModalSection && (
              <InGameSocialDock
                expanded={showSocialDockMenu}
                onToggle={() => {
                  gameAudio.playCrispClick();
                  setShowSocialDockMenu((prev) => !prev);
                }}
                onSelectSection={handleOpenSocialSection}
                friendsCount={save.friends.length}
                roomCode={displayRoomCode}
                activePlayersCount={Math.max(
                  1,
                  gameState.activePlayerIds.length,
                )}
                enabledSlotsCount={enabledSlotsCount}
                unreadChatCount={unreadChatCount}
                pendingTradesCount={pendingTradesCount}
              />
            )}

          {/* Subtle non-blocking toast notification */}
          {toastMsg && (
            <div
              style={{
                border: `2px solid ${THEME.outlineDark}`,
                boxShadow: THEME.pixelShadowSm,
              }}
              className="absolute top-2 left-1/2 -translate-x-1/2 bg-[#FFF0F6] text-[#2A1135] px-3 py-1 text-xs font-black z-30 pointer-events-none whitespace-nowrap max-w-[92vw] truncate">
              {toastMsg}
            </div>
          )}

          {/* DRAWER OVERLAYS (Docked cleanly with safe-area margins so Shop Room stays visible behind Tienda!) */}
          {appScreen === 'PLAYING' && activeTab === 'shop' && (
            <div
              style={{
                paddingLeft: 'max(18px, calc(env(safe-area-inset-left, 0px) + 14px))',
                paddingRight: 'max(18px, calc(env(safe-area-inset-right, 0px) + 14px))',
              }}
              className="absolute inset-x-0 bottom-0 py-2.5 z-30 pointer-events-auto">
              <ShopPanel
                save={save}
                onClose={() => {
                  gameAudio.playCrispClick();
                  setActiveTab('room');
                }}
                onUnlockBox={handleUnlockBox}
                onUpgradeLuck={() =>
                  trySpend(
                    getRarityLuckCost(save.upgrades.rarityLuckLevel),
                    (prev) => ({
                      ...prev,
                      upgrades: {
                        ...prev.upgrades,
                        rarityLuckLevel: Math.min(20, prev.upgrades.rarityLuckLevel + 1),
                      },
                    }),
                  )
                }
                onUpgradeCapacity={() =>
                  trySpend(
                    getBoxCapacityCost(save.upgrades.boxCapacityLevel),
                    (prev) => ({
                      ...prev,
                      upgrades: {
                        ...prev.upgrades,
                        boxCapacityLevel: Math.min(9, prev.upgrades.boxCapacityLevel + 1),
                      },
                    }),
                  )
                }
                onUpgradeTruckSpeed={() =>
                  trySpend(
                    getTruckSpeedCost(save.upgrades.truckSpeedLevel),
                    (prev) => ({
                      ...prev,
                      upgrades: {
                        ...prev.upgrades,
                        truckSpeedLevel: Math.min(15, prev.upgrades.truckSpeedLevel + 1),
                      },
                    }),
                  )
                }
                onUpgradeTableSize={() =>
                  trySpend(
                    getTableSizeCost(save.upgrades.tableSizeLevel),
                    (prev) => ({
                      ...prev,
                      upgrades: {
                        ...prev.upgrades,
                        tableSizeLevel: Math.min(5, prev.upgrades.tableSizeLevel + 1),
                      },
                    }),
                    '¡Tu mesa y estantería crecieron! 🪑',
                  )
                }
                onUpgradeRarityValue={(r) =>
                  trySpend(
                    getRarityValueCost(r, save.upgrades.valueLevels[r] || 0),
                    (prev) => ({
                      ...prev,
                      upgrades: {
                        ...prev.upgrades,
                        valueLevels: {
                          ...prev.upgrades.valueLevels,
                          [r]: Math.min(20, (prev.upgrades.valueLevels[r] || 0) + 1),
                        },
                      },
                    }),
                  )
                }
                onUpgradeCutter={() =>
                  trySpend(
                    getCutterCost(save.upgrades.cutterLevel),
                    (prev) => ({
                      ...prev,
                      upgrades: {
                        ...prev.upgrades,
                        cutterLevel: Math.min(10, prev.upgrades.cutterLevel + 1),
                      },
                    }),
                  )
                }
                onUpgradePetAssistant={() =>
                  trySpend(
                    getPetAssistantCost(save.upgrades.petAssistantLevel),
                    (prev) => ({
                      ...prev,
                      upgrades: {
                        ...prev.upgrades,
                        petAssistantLevel: Math.min(
                          10,
                          prev.upgrades.petAssistantLevel + 1,
                        ),
                      },
                    }),
                  )
                }
                onUpgradeStreak={() =>
                  trySpend(
                    getStreakCost(save.upgrades.streakLevel),
                    (prev) => ({
                      ...prev,
                      upgrades: {
                        ...prev.upgrades,
                        streakLevel: Math.min(5, prev.upgrades.streakLevel + 1),
                      },
                    }),
                  )
                }
                onBuyOrEquipDecor={handleBuyOrEquipDecor}
              />
            </div>
          )}

          {appScreen === 'PLAYING' && activeTab === 'collection' && (
            <div
              style={{
                paddingLeft: 'max(18px, calc(env(safe-area-inset-left, 0px) + 14px))',
                paddingRight: 'max(18px, calc(env(safe-area-inset-right, 0px) + 14px))',
              }}
              className="absolute inset-0 bg-black/45 py-3 flex items-center justify-center z-30 pointer-events-auto">
              <CollectionPanel
                save={save}
                onClose={() => {
                  gameAudio.playCrispClick();
                  setActiveTab('room');
                }}
                onSellFigure={handleSellFromCollection}
                onSellAllDuplicates={handleSellAllDuplicates}
                onToggleFavorite={(fid) => {
                  gameAudio.playCrispClick();
                  updateSave((prev) => ({
                    ...prev,
                    favoriteIds: prev.favoriteIds.includes(fid)
                      ? prev.favoriteIds.filter((id) => id !== fid)
                      : [...prev.favoriteIds, fid],
                  }));
                }}
                onToggleShelf={(fid) => {
                  const maxShelf = calcMaxShelfSlots(save.upgrades.tableSizeLevel);
                  gameAudio.playCrispClick();
                  updateSave((prev) => {
                    if (prev.shelfFigureIds.includes(fid)) {
                      return {
                        ...prev,
                        shelfFigureIds: prev.shelfFigureIds.filter((id) => id !== fid),
                      };
                    }
                    const next = [...prev.shelfFigureIds, fid].slice(-maxShelf);
                    return {...prev, shelfFigureIds: next};
                  });
                }}
              />
            </div>
          )}

          {appScreen === 'PLAYING' && socialModalSection && (
            <div
              style={{
                paddingLeft: 'max(18px, calc(env(safe-area-inset-left, 0px) + 14px))',
                paddingRight: 'max(18px, calc(env(safe-area-inset-right, 0px) + 14px))',
              }}
              className="absolute inset-0 bg-black/45 py-3 flex items-center justify-center z-40 pointer-events-auto">
              <FriendsPanel
                save={save}
                initialSection={socialModalSection}
                myPlayerId={myPlayerId}
                isHost={isHost}
                lobbyId={lobbyId}
                roomCode={displayRoomCode}
                isOnlineProduction={isOnlineProduction}
                joinError={joinError}
                onJoinLobbyByCode={joinLobbyByCode}
                onCreateNewLobby={createNewLobby}
                slotConfig={slotConfig}
                slotAssignments={slotAssignments}
                hostPlayerId={hostPlayerId}
                getLobbyPlayerName={getPlayerName}
                roomPlayers={roomPlayersList}
                roomChat={gameState.roomChat || []}
                directChat={gameState.directChat || []}
                trades={gameState.trades || []}
                onRemovePlayerSlot={handleHostRemoveSlot}
                onEnablePlayerSlot={handleHostEnableSlot}
                onClose={() => {
                  gameAudio.playCrispClick();
                  setSocialModalSection(null);
                }}
                onAddFriendByCode={handleAddFriendByCode}
                onAddRoomPeerAsFriend={handleAddRoomPeerAsFriend}
                onRemoveFriend={(code) => {
                  gameAudio.playCrispClick();
                  updateSave((prev) => ({
                    ...prev,
                    friends: prev.friends.filter((f) => f.code !== code),
                  }));
                }}
                onVisitPlayer={(pid) => {
                  gameAudio.playConfirmSelect();
                  setVisitingPlayerId(pid);
                  setSocialModalSection(null);
                  setActiveTab('room');
                }}
                onGiveLike={handleGiveLike}
                onSendChat={handleSendChat}
                onProposeTrade={(targetPlayerId, offeredFigureId) => {
                  gameAudio.playConfirmSelect();
                  enqueueSocialAction('TRADE_PROPOSE', {
                    toPlayerId: targetPlayerId,
                    offeredFigureId,
                  });
                  showToast('🔄 ¡Oferta de intercambio enviada!');
                }}
                onSelectTradeReturnFigure={(tradeId, requestedFigureId) => {
                  gameAudio.playCrispClick();
                  enqueueSocialAction('TRADE_SELECT', {
                    tradeId,
                    requestedFigureId,
                  });
                }}
                onConfirmTrade={(tradeId) => {
                  gameAudio.playConfirmSelect();
                  enqueueSocialAction('TRADE_CONFIRM', {tradeId});
                }}
                onCancelTrade={(tradeId) => {
                  gameAudio.playCrispClick();
                  enqueueSocialAction('TRADE_CANCEL', {tradeId});
                }}
              />
            </div>
          )}

          {appScreen === 'PLAYING' && activeTab === 'profile' && (
            <div
              style={{
                paddingLeft: 'max(18px, calc(env(safe-area-inset-left, 0px) + 14px))',
                paddingRight: 'max(18px, calc(env(safe-area-inset-right, 0px) + 14px))',
              }}
              className="absolute inset-0 bg-black/45 py-3 flex items-center justify-center z-30 pointer-events-auto">
              <ProfilePanel
                save={save}
                onClose={() => {
                  gameAudio.playCrispClick();
                  setActiveTab('room');
                }}
                onChangeName={(name) => {
                  gameAudio.playConfirmSelect();
                  updateSave((prev) => ({...prev, playerName: name}));
                  showToast(`✏️ Nombre actualizado a ${name}`);
                }}
                onUploadAvatar={(dataUrl) => {
                  gameAudio.playPowerupChime();
                  updateSave((prev) => ({...prev, customAvatarDataUrl: dataUrl}));
                  showToast('📷 ¡Foto de perfil actualizada!');
                }}
                onClearCustomAvatar={() => {
                  gameAudio.playCrispClick();
                  updateSave((prev) => ({...prev, customAvatarDataUrl: null}));
                }}
              />
            </div>
          )}
        </div>

        {/* UNBOX REVEAL LOWER DOCK (Outside & Below Room Area — room stays visible above!) */}
        {appScreen === 'PLAYING' &&
          activeTab === 'room' &&
          unboxReveal.length > 0 && (
            <UnboxRevealModal
              items={unboxReveal}
              streakMultiplier={streakMult}
              onSellOne={handleSellRevealIndex}
              onSellAll={handleSellRevealAll}
              onKeepAll={() => {
                gameAudio.playCrispClick();
                setUnboxReveal([]);
              }}
              onExhibitFirst={handleExhibitRevealFirst}
            />
          )}

        {/* MINIMALIST 4-BUTTON PIXEL BOTTOM NAV BAR (Safe-area insets, balanced spacing) */}
        {appScreen === 'PLAYING' && (
          <nav
            aria-label="Navegación principal"
            data-testid="bottom-nav"
            style={{
              paddingTop: '8px',
              paddingBottom:
                'max(14px, calc(env(safe-area-inset-bottom, 0px) + 10px))',
              paddingLeft:
                'max(18px, calc(env(safe-area-inset-left, 0px) + 14px))',
              paddingRight:
                'max(18px, calc(env(safe-area-inset-right, 0px) + 14px))',
              background:
                'linear-gradient(180deg, #FFF7FB 0%, #FFE4F1 60%, #FBCFE8 100%)',
              boxShadow:
                'inset 0 2px 0 rgba(255,255,255,0.92), inset 0 -2px 0 rgba(219,39,119,0.18)',
            }}
            className="w-full shrink-0 border-t-2 border-[#2A1135] z-20">
            <div className="w-full max-w-3xl mx-auto grid grid-cols-4 gap-2 sm:gap-3">
              {(
                [
                  ['room', '🏠', 'Sala'],
                  ['shop', '🛍️', 'Tienda'],
                  ['collection', '📚', 'Colección'],
                  ['profile', '🎀', 'Perfil'],
                ] as const
              ).map(([id, icon, label]) => {
                const active = activeTab === id && !socialModalSection;
                return (
                  <button
                    key={id}
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setShowSocialDockMenu(false);
                      setSocialModalSection(null);
                      if (id === 'room' || id === 'shop') setVisitingPlayerId(null);
                      setActiveTab(id);
                    }}
                    style={PIXEL_BTN_STYLE}
                    className={`relative min-h-[48px] flex flex-col items-center justify-center px-1.5 py-1 text-[10px] sm:text-xs font-black cursor-pointer transition-transform active:scale-95 ${
                      active
                        ? 'bg-pink-500 text-white'
                        : 'bg-white text-[#2A1135] hover:bg-pink-100'
                    }`}>
                    <span className="text-sm sm:text-base leading-none">{icon}</span>
                    <span className="truncate max-w-full mt-0.5">{label}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        )}
      </div>

      {/* Start Menu Profile Modal (Opened directly from Start Menu top-left Profile button) */}
      {appScreen === 'START' && showStartProfile && (
        <div
          data-testid="start-profile-modal"
          style={{
            paddingTop: 'max(20px, calc(env(safe-area-inset-top, 0px) + 16px))',
            paddingBottom: 'max(20px, calc(env(safe-area-inset-bottom, 0px) + 16px))',
            paddingLeft: 'max(20px, calc(env(safe-area-inset-left, 0px) + 16px))',
            paddingRight: 'max(20px, calc(env(safe-area-inset-right, 0px) + 16px))',
          }}
          className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center touch-auto">
          <ProfilePanel
            save={save}
            onClose={() => {
              gameAudio.playCrispClick();
              setShowStartProfile(false);
            }}
            onChangeName={(name) => {
              gameAudio.playConfirmSelect();
              updateSave((prev) => ({...prev, playerName: name}));
              showToast(`✏️ Nombre actualizado a ${name}`);
            }}
            onUploadAvatar={(dataUrl) => {
              gameAudio.playPowerupChime();
              updateSave((prev) => ({...prev, customAvatarDataUrl: dataUrl}));
              showToast('📷 ¡Foto de perfil actualizada!');
            }}
            onClearCustomAvatar={() => {
              gameAudio.playCrispClick();
              updateSave((prev) => ({...prev, customAvatarDataUrl: null}));
            }}
          />
        </div>
      )}

      {/* Settings Modal (⚙️) — Cloud Account + Borrar Progreso + "Volver al Menú" in-game */}
      {showSettings && (
        <SettingsModal
          settings={save.settings}
          save={save}
          cloudAccount={save.cloudAccount}
          cloudHandleDraft={cloudHandleDraft}
          onCloudHandleDraftChange={setCloudHandleDraft}
          onConnectCloud={handleConnectCloud}
          onDisconnectCloud={handleDisconnectCloud}
          onSyncCloudNow={handleSyncCloudNow}
          onImportBackupCode={handleImportBackupCode}
          confirmResetOpen={confirmResetOpen}
          onOpenResetConfirm={() => {
            gameAudio.playCrispClick();
            setConfirmResetOpen(true);
          }}
          onCancelResetConfirm={() => {
            gameAudio.playCrispClick();
            setConfirmResetOpen(false);
          }}
          onConfirmResetProgress={handleResetProgress}
          onChange={(next: PlayerSettings) =>
            updateSave((prev) => ({...prev, settings: next}))
          }
          onClose={() => {
            gameAudio.playCrispClick();
            closeSettingsModal();
          }}
          onReturnToMenu={
            appScreen === 'PLAYING' ? handleReturnToStartMenu : undefined
          }
        />
      )}

      {/* Multiplayer UI Overlays & Modals (Hidden on clean Start Menu) */}
      <MultiplayerOverlays
        appScreen={appScreen === 'START' ? 'BOOT' : appScreen}
        gameState={gameState}
        players={players}
        myPlayerId={myPlayerId}
        isHost={isHost}
        networkStatus={appScreen === 'START' ? undefined : networkStatus}
        lobbyId={lobbyId}
        roomCode={displayRoomCode}
        isOnlineProduction={isOnlineProduction}
        slotConfig={slotConfig}
        slotAssignments={slotAssignments}
        kickedPlayerIds={kickedPlayerIds}
        kickedNotice={kickedNotice}
        onDismissKickedNotice={() => setKickedNotice(null)}
        onRemovePlayerSlot={handleHostRemoveSlot}
        onEnablePlayerSlot={handleHostEnableSlot}
        onJoinLobbyByCode={joinLobbyByCode}
        onCreateNewLobby={createNewLobby}
        joinError={joinError}
        customRounds={customRounds}
        defaultRounds={getDefaultRounds()}
        onSetCustomRounds={setCustomRounds}
        onCommenceTournament={commenceTournament}
        onStartNextRound={startNextRound}
        onRestartTournament={restartTournament}
        onReturnToLobby={handleReturnToStartMenu}
        onOpenFriendsMenu={() => handleOpenSocialSection('room')}
        onEndLobby={endLobby}
        onForfeit={handleForfeit}
        getPlayerName={getPlayerName}
        showDebugHud={showDebugHud}
        setShowDebugHud={setShowDebugHud}
        showInGameMenu={showInGameMenu}
        setShowInGameMenu={setShowInGameMenu}
        showHowToPlay={showHowToPlay}
        setShowHowToPlay={setShowHowToPlay}
        showForfeitModal={showForfeitModal}
        setShowForfeitModal={setShowForfeitModal}
        hudMetrics={hudMetrics}
        gameTitle="Sell the Anime Figures"
        subtitle="Online en dispositivos separados · 1 a 3 Jugadores · 100 Figuras Anime"
        howToPlayRules={HOW_TO_PLAY_RULES}
        labels={SPANISH_OVERLAY_LABELS}
      />
    </div>
  );
}
