// tslint:disable
/* eslint-disable */
import React, {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {THEME} from './constants';
import {RoomSlotAssignments, RoomSlotConfig} from './types';
import {Player} from './useMultiplayerLobby';
import {useModalDialog, useOverlayFocusNavigation} from './utils/helper';

const KAWAII_CARD_STYLE: React.CSSProperties = {
  backgroundColor: THEME.panelBg,
  border: `3px solid ${THEME.outlineDark}`,
  boxShadow: THEME.pixelBevelPanel,
  color: THEME.outlineDark,
};

const KAWAII_BTN_STYLE: React.CSSProperties = {
  border: `2px solid ${THEME.outlineDark}`,
  boxShadow: THEME.pixelBevelBtn,
};

function ModalDialog({
  children,
  className,
  debugHud,
  ariaLabel = 'Game dialog',
}: {
  children: React.ReactNode;
  className: string;
  debugHud?: React.ReactNode;
  ariaLabel?: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fallbackTitleId = useId();
  const [titleId, setTitleId] = useState<string | undefined>(undefined);
  useModalDialog(dialogRef);
  useOverlayFocusNavigation(dialogRef, true);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const heading = dialog.querySelector<HTMLElement>(
      'h1, h2, h3, [role="heading"]',
    );
    if (heading && heading.textContent?.trim()) {
      if (!heading.id) {
        heading.id = fallbackTitleId;
      }
      setTitleId(heading.id);
    } else {
      setTitleId(undefined);
    }
  }, [fallbackTitleId]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-label={titleId ? undefined : ariaLabel}
      data-overlay-container=""
      data-playground-modal="true"
      className={`fixed inset-0 z-50 m-0 p-0 max-w-none max-h-none w-full h-full border-0 text-inherit backdrop:bg-transparent overflow-y-auto touch-auto ${className}`}>
      {debugHud}
      <div
        style={{
          paddingTop: 'max(18px, calc(env(safe-area-inset-top, 0px) + 14px))',
          paddingBottom:
            'max(18px, calc(env(safe-area-inset-bottom, 0px) + 14px))',
          paddingLeft:
            'max(18px, calc(env(safe-area-inset-left, 0px) + 14px))',
          paddingRight:
            'max(18px, calc(env(safe-area-inset-right, 0px) + 14px))',
        }}
        className="min-h-full w-full flex flex-col items-center">
        <div className="m-auto w-full flex flex-col items-center">
          {children}
        </div>
      </div>
    </dialog>
  );
}

interface CustomWindow extends Window {
  __PLAYGROUND_DEBUG__?: (show: boolean) => void;
}

export interface MultiplayerGameState {
  status: 'LOBBY' | 'PLAYING' | 'PODIUM';
  tick: number;
  round: number;
  maxRounds: number;
  activePlayerIds: string[];
  queue: string[];
  forfeitedPlayerIds?: string[];
  scores?: Record<string, number>;
  winnerId: string | null;
  standings: Record<string, number>;
  tournamentWinnerId?: string | null;
  isForfeit?: boolean;
  forfeiterId?: string | null;
  [key: string]: any;
}

/** Optional localized display strings and formatters for `MultiplayerOverlays` chrome. */
export interface MultiplayerOverlayLabels {
  readonly gameDialogAriaLabel: string;
  readonly forfeit: string;
  readonly gameMenu: string;
  readonly multiplayerLobby: string;
  readonly tournamentMode: string;
  /** Template supporting `{count}` placeholder. */
  readonly playersJoined: string;
  readonly youBadge: string;
  readonly hostBadge: string;
  /** Template supporting `{number}` placeholder. */
  readonly playerSlot: string;
  readonly tournamentLength: string;
  readonly decreaseRoundsAriaLabel: string;
  readonly increaseRoundsAriaLabel: string;
  readonly formatRounds: (count: number) => string;
  readonly forfeitedSpectating: string;
  /** Template supporting `{round}` placeholder. */
  readonly startRound: string;
  readonly startTournament: string;
  readonly waitingForPlayers: string;
  /** Template supporting `{round}` placeholder. */
  readonly awaitingHostStartRound: string;
  readonly awaitingHostStart: string;
  readonly tournamentOver: string;
  readonly finalResults: string;
  readonly result: string;
  readonly drawResult: string;
  readonly grandChampion: string;
  readonly finalLeaderboard: string;
  readonly formatWins: (count: number) => string;
  readonly restartTournament: string;
  readonly closeLobby: string;
  readonly awaitingHostRestart: string;
  readonly matchComplete: string;
  readonly winner: string;
  readonly winnerByForfeit: string;
  readonly matchForfeited: string;
  /** Template supporting `{player}` placeholder. */
  readonly playerForfeited: string;
  readonly nextMatchup: string;
  /** Template supporting `{player1}` and `{player2}` placeholders. */
  readonly matchupVs: string;
  readonly formatPlayersActive: (count: number) => string;
  /** Template supporting `{player}` placeholder. */
  readonly awaitingChallengers: string;
  readonly awaitingPlayers: string;
  readonly startNextRound: string;
  readonly awaitingHostAdvance: string;
  readonly spectatingForfeited: string;
  readonly spectatingInQueue: string;
  readonly resumeGame: string;
  readonly hideDebugHud: string;
  readonly showDebugHud: string;
  readonly howToPlay: string;
  readonly defaultHowToPlayRules: readonly string[];
  readonly forfeitMatch: string;
  readonly hostControls: string;
  readonly restartMatch: string;
  readonly exitToLobby: string;
  readonly endLobby: string;
  readonly close: string;
  readonly forfeitMatchTitle: string;
  readonly forfeitConfirmBody: string;
  readonly cancel: string;
}

const DEFAULT_OVERLAY_LABELS: MultiplayerOverlayLabels = {
  gameDialogAriaLabel: 'Game dialog',
  forfeit: 'Forfeit',
  gameMenu: 'Game Menu',
  multiplayerLobby: 'Multiplayer Lobby',
  tournamentMode: 'Tournament Mode',
  playersJoined: 'Players Joined ({count})',
  youBadge: '(You)',
  hostBadge: 'HOST',
  playerSlot: 'P{number}',
  tournamentLength: 'Tournament Length',
  decreaseRoundsAriaLabel: 'Decrease rounds',
  increaseRoundsAriaLabel: 'Increase rounds',
  formatRounds: (count: number) =>
    `${count} ${count === 1 ? 'Round' : 'Rounds'}`,
  forfeitedSpectating: 'You forfeited this match. Spectating next round...',
  startRound: 'Start Round {round}',
  startTournament: 'Start Tournament',
  waitingForPlayers: 'Waiting for Players...',
  awaitingHostStartRound: 'Awaiting Host to start Round {round}...',
  awaitingHostStart: 'Awaiting Host to start tournament...',
  tournamentOver: 'Tournament Over',
  finalResults: 'Final Results',
  result: 'Result',
  drawResult: "It's a Draw!",
  grandChampion: 'Grand Champion',
  finalLeaderboard: 'Final Leaderboard',
  formatWins: (count: number) => `${count} ${count === 1 ? 'Win' : 'Wins'}`,
  restartTournament: 'Restart Tournament',
  closeLobby: 'Close Lobby',
  awaitingHostRestart: 'Awaiting Host to restart...',
  matchComplete: 'Match Complete',
  winner: 'Winner',
  winnerByForfeit: 'Winner (By Forfeit)',
  matchForfeited: 'Match Forfeited',
  playerForfeited: '{player} Forfeited',
  nextMatchup: 'Next Matchup',
  matchupVs: '{player1} VS {player2}',
  formatPlayersActive: (count: number) => `${count} Players Active`,
  awaitingChallengers: 'Awaiting Challengers ({player})',
  awaitingPlayers: 'Awaiting players...',
  startNextRound: 'Start Next Round',
  awaitingHostAdvance: 'Awaiting Host to advance...',
  spectatingForfeited: 'Spectating (Forfeited)',
  spectatingInQueue: 'Spectating (In Queue)',
  resumeGame: 'Resume Game',
  hideDebugHud: 'Hide Debug HUD',
  showDebugHud: 'Show Debug HUD',
  howToPlay: 'How to Play',
  defaultHowToPlayRules: [
    'Use your controls to maneuver and outscore your opponent.',
    'The host coordinates game state, round transitions, and standings.',
    'Press ESC or click the Menu button at any time to pause/access controls.',
  ],
  forfeitMatch: 'Forfeit Match',
  hostControls: 'Host Controls',
  restartMatch: 'Restart Match',
  exitToLobby: 'Exit to Lobby',
  endLobby: 'End Lobby',
  close: 'Close',
  forfeitMatchTitle: 'Forfeit Match?',
  forfeitConfirmBody:
    'Are you sure you want to forfeit this round? You will surrender your slot in this round and rotate to the back of the queue.',
  cancel: 'Cancel',
};

function mergeOverlayLabels(
  overrides?: Partial<MultiplayerOverlayLabels>,
): MultiplayerOverlayLabels {
  if (!overrides) return DEFAULT_OVERLAY_LABELS;
  const definedOverrides = Object.fromEntries(
    Object.entries(overrides).filter(
      ([key, value]) =>
        value != null &&
        Object.prototype.hasOwnProperty.call(DEFAULT_OVERLAY_LABELS, key),
    ),
  ) as Partial<MultiplayerOverlayLabels>;
  return {...DEFAULT_OVERLAY_LABELS, ...definedOverrides};
}

function formatTemplate(
  template: string,
  values: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    Object.prototype.hasOwnProperty.call(values, key)
      ? String(values[key])
      : match,
  );
}

export interface MultiplayerOverlaysProps {
  appScreen: 'BOOT' | 'LOBBY' | 'PLAYING' | 'PODIUM';
  gameState: MultiplayerGameState;
  players: Player[];
  myPlayerId: string | null;
  isHost: boolean;
  networkStatus?: string;
  /** Explicit connection state for the status indicator; overrides the default English `networkStatus` match when `networkStatus` is localized. */
  isNetworkConnected?: boolean;
  customRounds: number | null;
  defaultRounds: number;
  onSetCustomRounds: (
    rounds: number | ((prev: number | null) => number),
  ) => void;
  onCommenceTournament: () => void;
  onStartNextRound: () => void;
  onRestartTournament: () => void;
  onReturnToLobby?: () => void;
  onOpenFriendsMenu?: () => void;
  onEndLobby: () => void;
  onForfeit: () => void;
  getPlayerName: (id: string | null | undefined) => string;

  // Modal Visibility State & Handlers
  showDebugHud?: boolean;
  setShowDebugHud?: React.Dispatch<React.SetStateAction<boolean>>;
  showInGameMenu?: boolean;
  setShowInGameMenu?: React.Dispatch<React.SetStateAction<boolean>>;
  showHowToPlay?: boolean;
  setShowHowToPlay?: React.Dispatch<React.SetStateAction<boolean>>;
  showForfeitModal?: boolean;
  setShowForfeitModal?: React.Dispatch<React.SetStateAction<boolean>>;

  // Performance & WebRTC HUD Metrics
  hudMetrics?: {
    fps?: number;
    lowFps?: number;
    jitter?: number;
    rtt?: number;
    packetLoss?: number;
    heapUsed?: number;
  };

  // 3-Slot Online Room Management & Cross-Device Join Props
  lobbyId?: string | null;
  roomCode?: string;
  isOnlineProduction?: boolean;
  slotConfig?: RoomSlotConfig;
  slotAssignments?: RoomSlotAssignments;
  kickedPlayerIds?: string[];
  kickedNotice?: string | null;
  onDismissKickedNotice?: () => void;
  onRemovePlayerSlot?: (slotNumber: 2 | 3) => void;
  onEnablePlayerSlot?: (slotNumber: 2 | 3) => void;
  onJoinLobbyByCode?: (code: string) => Promise<boolean>;
  onCreateNewLobby?: () => void;
  joinError?: string | null;

  // Custom UI Text & Elements
  gameTitle?: string;
  subtitle?: string;
  howToPlayRules?: string[];
  howToPlayContent?: React.ReactNode;
  forfeitModalText?: string;
  topBarRightContent?: React.ReactNode;
  labels?: Partial<MultiplayerOverlayLabels>;
}

export function MultiplayerOverlays({
  appScreen,
  gameState,
  players,
  myPlayerId,
  isHost,
  networkStatus,
  isNetworkConnected,
  customRounds,
  defaultRounds,
  onSetCustomRounds,
  onCommenceTournament,
  onStartNextRound,
  onRestartTournament,
  onReturnToLobby,
  onOpenFriendsMenu,
  onEndLobby,
  onForfeit,
  getPlayerName,
  showDebugHud: controlledShowDebugHud,
  setShowDebugHud: controlledSetShowDebugHud,
  showInGameMenu: controlledShowInGameMenu,
  setShowInGameMenu: controlledSetShowInGameMenu,
  showHowToPlay: controlledShowHowToPlay,
  setShowHowToPlay: controlledSetShowHowToPlay,
  showForfeitModal: controlledShowForfeitModal,
  setShowForfeitModal: controlledSetShowForfeitModal,
  hudMetrics,
  lobbyId,
  roomCode,
  isOnlineProduction,
  slotConfig,
  slotAssignments,
  kickedPlayerIds,
  kickedNotice,
  onDismissKickedNotice,
  onRemovePlayerSlot,
  onEnablePlayerSlot,
  onJoinLobbyByCode,
  onCreateNewLobby,
  joinError,
  gameTitle,
  subtitle,
  howToPlayRules,
  howToPlayContent,
  forfeitModalText,
  topBarRightContent,
  labels,
}: MultiplayerOverlaysProps): React.ReactElement {
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [joiningRoom, setJoiningRoom] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  // Internal modal states if not controlled from parent
  const [internalShowDebugHud, setInternalShowDebugHud] = useState(false);
  const [internalShowInGameMenu, setInternalShowInGameMenu] = useState(false);
  const [internalShowHowToPlay, setInternalShowHowToPlay] = useState(false);
  const [internalShowForfeitModal, setInternalShowForfeitModal] =
    useState(false);

  const showDebugHud =
    controlledShowDebugHud !== undefined
      ? controlledShowDebugHud
      : internalShowDebugHud;
  const setShowDebugHud = controlledSetShowDebugHud || setInternalShowDebugHud;

  const showInGameMenu =
    controlledShowInGameMenu !== undefined
      ? controlledShowInGameMenu
      : internalShowInGameMenu;
  const setShowInGameMenu =
    controlledSetShowInGameMenu || setInternalShowInGameMenu;

  const showHowToPlay =
    controlledShowHowToPlay !== undefined
      ? controlledShowHowToPlay
      : internalShowHowToPlay;
  const setShowHowToPlay =
    controlledSetShowHowToPlay || setInternalShowHowToPlay;

  const showForfeitModal =
    controlledShowForfeitModal !== undefined
      ? controlledShowForfeitModal
      : internalShowForfeitModal;
  const setShowForfeitModal =
    controlledSetShowForfeitModal || setInternalShowForfeitModal;

  useEffect(() => {
    if (appScreen !== 'PLAYING') {
      setShowInGameMenu(false);
      setShowHowToPlay(false);
      setShowForfeitModal(false);
    }
  }, [appScreen, setShowInGameMenu, setShowHowToPlay, setShowForfeitModal]);

  // Keyboard shortcut listener for F2 Debug HUD toggle (only when uncontrolled)
  useEffect(() => {
    if (controlledSetShowDebugHud) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        setShowDebugHud((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [controlledSetShowDebugHud, setShowDebugHud]);

  // Window hook to toggle debug HUD
  useEffect(() => {
    (window as CustomWindow).__PLAYGROUND_DEBUG__ = (show: boolean) => {
      setShowDebugHud(show);
    };
  }, [setShowDebugHud]);

  const resolvedLabels = useMemo(() => mergeOverlayLabels(labels), [labels]);

  const effectiveRounds = customRounds !== null ? customRounds : defaultRounds;

  const isForfeited =
    !!myPlayerId &&
    ((gameState.isForfeit && gameState.forfeiterId === myPlayerId) ||
      !!gameState.forfeitedPlayerIds?.includes(myPlayerId));

  const isSpectating =
    appScreen === 'PLAYING' &&
    gameState.status === 'PLAYING' &&
    !!myPlayerId &&
    !gameState.activePlayerIds.includes(myPlayerId);

  const activeModal = showForfeitModal
    ? 'FORFEIT'
    : showHowToPlay
      ? 'HOW_TO_PLAY'
      : showInGameMenu
        ? 'MENU'
        : appScreen === 'PODIUM'
          ? 'PODIUM'
          : appScreen === 'LOBBY'
            ? 'LOBBY'
            : null;

  const debugHudNode = showDebugHud ? (
    <div
      style={{
        position: 'fixed',
        top: '10px',
        left: '10px',
        backgroundColor: 'rgba(0, 0, 0, 0.85)',
        color: '#00ffcc',
        padding: '10px',
        borderRadius: '5px',
        fontFamily: 'monospace',
        fontSize: '12px',
        zIndex: 9999,
        pointerEvents: 'none',
        border: '1px solid #00ffcc',
        boxShadow: '0 0 10px rgba(0, 255, 204, 0.5)',
      }}>
      <div style={{fontWeight: 'bold', marginBottom: '5px'}}>DEBUG HUD</div>
      <div>
        FPS: {hudMetrics?.fps ?? 0} (1% low: {hudMetrics?.lowFps ?? 0})
      </div>
      <div>Jitter: {hudMetrics?.jitter ?? 0} ms</div>
      <div>Heap: {hudMetrics?.heapUsed ?? 0} MB</div>
      <div style={{margin: '5px 0', borderTop: '1px solid #333'}} />
      <div>RTT: {hudMetrics?.rtt ?? 0} ms</div>
      <div>Loss: {hudMetrics?.packetLoss ?? 0}%</div>
    </div>
  ) : null;

  const hasConnectedStatus =
    isNetworkConnected ??
    (networkStatus === 'Connected' ||
      Boolean(networkStatus?.startsWith('CONNECTED')));

  const resolvedSlotConfig: RoomSlotConfig = slotConfig ||
    gameState.slotConfig || {slot2Enabled: true, slot3Enabled: true};
  const resolvedAssignments: RoomSlotAssignments = slotAssignments ||
    gameState.slotAssignments || {slot2: null, slot3: null};
  const resolvedKicked: string[] =
    kickedPlayerIds || gameState.kickedPlayerIds || [];

  const hostPlayer =
    players.find((p) => p.isHost || p.is_host) || players[0] || null;
  const hostId = hostPlayer?.playerId || (isHost ? myPlayerId : null);

  const isMeKicked = !!myPlayerId && resolvedKicked.includes(myPlayerId);

  const enabledSlotCount =
    1 +
    (resolvedSlotConfig.slot2Enabled ? 1 : 0) +
    (resolvedSlotConfig.slot3Enabled ? 1 : 0);

  const connectedInSlotsCount =
    (hostId ? 1 : 0) +
    (resolvedSlotConfig.slot2Enabled && resolvedAssignments.slot2 ? 1 : 0) +
    (resolvedSlotConfig.slot3Enabled && resolvedAssignments.slot3 ? 1 : 0);

  const shareCodeText = lobbyId || roomCode || '1024';

  const handleCopyRoomInvite = () => {
    try {
      let textToCopy = shareCodeText;
      if (typeof window !== 'undefined' && lobbyId && isOnlineProduction) {
        const url = new URL(window.location.href);
        url.searchParams.set('room', lobbyId);
        textToCopy = url.toString();
      }
      navigator.clipboard?.writeText(textToCopy);
    } catch {
      // ignore clipboard restrictions in sandbox
    }
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleJoinSubmit = async () => {
    if (!onJoinLobbyByCode || !joinCodeInput.trim()) return;
    setJoiningRoom(true);
    const ok = await onJoinLobbyByCode(joinCodeInput.trim());
    setJoiningRoom(false);
    if (ok) setJoinCodeInput('');
  };

  const formatSlotName = (pid: string | null) => {
    if (!pid) return null;
    const raw = getPlayerName(pid);
    if (raw.includes('Waiting')) return 'Conectando por internet...';
    return raw;
  };

  const renderOptionalSlotRow = (slotNum: 2 | 3) => {
    const enabled =
      slotNum === 2
        ? resolvedSlotConfig.slot2Enabled
        : resolvedSlotConfig.slot3Enabled;
    const occupantId =
      slotNum === 2 ? resolvedAssignments.slot2 : resolvedAssignments.slot3;
    const occupantName = formatSlotName(occupantId);
    const isMeInSlot = !!occupantId && occupantId === myPlayerId;

    return (
      <div
        key={slotNum}
        style={{border: `2px solid ${THEME.outlineDark}`}}
        className={`flex items-center justify-between gap-2 px-2.5 py-1.5 ${
          !enabled
            ? 'bg-zinc-200/80 opacity-85'
            : occupantId
              ? 'bg-emerald-100'
              : 'bg-white'
        }`}>
        <div className="min-w-0 text-left flex-1">
          <div className="flex items-center gap-1.5">
            <span
              style={{border: `1px solid ${THEME.outlineDark}`}}
              className={`text-[10px] font-black px-1.5 py-0.5 shrink-0 ${
                !enabled
                  ? 'bg-zinc-300 text-zinc-700'
                  : occupantId
                    ? 'bg-emerald-300 text-[#2A1135]'
                    : 'bg-sky-200 text-[#2A1135]'
              }`}>
              Jugador {slotNum}
            </span>
            <span className="text-xs font-black truncate text-[#2A1135]">
              {!enabled
                ? 'Hueco cerrado'
                : occupantName
                  ? `${occupantName}${isMeInSlot ? ` ${resolvedLabels.youBadge}` : ''}`
                  : 'Hueco abierto'}
            </span>
          </div>
          <div className="text-[10px] font-bold text-purple-900/75 truncate mt-0.5">
            {!enabled
              ? 'Quitado · No entra a la partida'
              : occupantId
                ? '🟢 Conectado en sala online'
                : '🌐 Esperando amigo desde otro dispositivo...'}
          </div>
        </div>

        {isHost && (
          <div className="shrink-0">
            {enabled ? (
              <button
                type="button"
                aria-label={`Quitar Jugador ${slotNum}`}
                onClick={() => onRemovePlayerSlot?.(slotNum)}
                style={KAWAII_BTN_STYLE}
                className="min-h-[40px] px-2.5 py-1 bg-rose-300 hover:bg-rose-200 text-[#2A1135] text-[11px] font-black cursor-pointer active:translate-y-0.5 whitespace-nowrap">
                ✕ Quitar
              </button>
            ) : (
              <button
                type="button"
                aria-label={`Habilitar Jugador ${slotNum}`}
                onClick={() => onEnablePlayerSlot?.(slotNum)}
                style={KAWAII_BTN_STYLE}
                className="min-h-[40px] px-2.5 py-1 bg-emerald-300 hover:bg-emerald-200 text-[#2A1135] text-[11px] font-black cursor-pointer active:translate-y-0.5 whitespace-nowrap">
                + Habilitar
              </button>
            )}
          </div>
        )}
      </div>
    );
  };

  const startButtonSubtitle =
    connectedInSlotsCount <= 1
      ? 'Solo 1 Jugador'
      : `${connectedInSlotsCount}/${enabledSlotCount} Jugadores`;

  return (
    <>
      {/* ==========================================
       * 1 & 2. TOP BAR (NETWORK STATUS + FORFEIT / MENU)
       * ========================================== */}
      {(networkStatus || appScreen === 'PLAYING') && (
        <div
          style={{
            top: 'max(10px, calc(env(safe-area-inset-top, 0px) + 8px))',
            paddingLeft:
              'max(18px, calc(env(safe-area-inset-left, 0px) + 14px))',
            paddingRight:
              'max(24px, calc(env(safe-area-inset-right, 0px) + 18px))',
          }}
          className="absolute inset-x-0 flex items-center justify-between gap-2 z-50 pointer-events-none">
          {networkStatus ? (
            <div
              data-multiplayer-overlay="top-left"
              style={KAWAII_BTN_STYLE}
              className="min-w-0 max-w-full flex items-center gap-1.5 bg-[#FFF0F6]/95 px-2.5 py-1 text-xs text-[#2A1135]">
              <span
                className={`shrink-0 w-2.5 h-2.5 border border-[#2A1135] ${
                  hasConnectedStatus || networkStatus === 'ERROR'
                    ? 'bg-emerald-400'
                    : 'bg-amber-400 animate-pulse'
                }`}
              />
              <span className="truncate font-mono text-[10px] uppercase font-black">
                {networkStatus === 'ERROR'
                  ? '🎀 SOLITARIO'
                  : hasConnectedStatus
                    ? isHost
                      ? connectedInSlotsCount <= 1 &&
                        gameState.activePlayerIds.length <= 1
                        ? '🎀 SOLITARIO · 1/3'
                        : '🌐 ONLINE · ANFITRIÓN'
                      : '🌐 ONLINE · INVITADO'
                    : '🎀 SOLITARIO · LISTO'}
              </span>
            </div>
          ) : (
            <div />
          )}

          {appScreen === 'PLAYING' && (
            <div
              data-multiplayer-overlay="top-right"
              className="shrink-0 flex items-center gap-2 pointer-events-auto">
              {topBarRightContent}

              {gameState.activePlayerIds.includes(myPlayerId || '') && (
                <button
                  onClick={() => setShowForfeitModal(true)}
                  style={KAWAII_BTN_STYLE}
                  className="min-h-[48px] bg-rose-200 hover:bg-rose-300 text-[#2A1135] px-3 py-1.5 text-xs font-black uppercase transition-transform active:scale-95 cursor-pointer flex items-center gap-1.5">
                  <span>🏳️</span>
                  <span>{resolvedLabels.forfeit}</span>
                </button>
              )}

              <button
                aria-label={resolvedLabels.gameMenu}
                onClick={() => setShowInGameMenu(true)}
                style={KAWAII_BTN_STYLE}
                className="min-w-[48px] min-h-[48px] w-12 h-12 bg-[#FFF0F6] hover:bg-pink-200 text-[#2A1135] flex items-center justify-center text-lg font-black transition-transform active:scale-95 cursor-pointer">
                ≡
              </button>
            </div>
          )}
        </div>
      )}

      {/* ==========================================
       * 3. LOBBY SCREEN OVERLAY ("CREAR PARTIDA · SALA ONLINE")
       * ========================================== */}
      {appScreen === 'LOBBY' && (
        <ModalDialog
          className="bg-[#2A1135]/85 backdrop-blur-sm animate-in fade-in duration-200"
          debugHud={activeModal === 'LOBBY' ? debugHudNode : null}
          ariaLabel={resolvedLabels.gameDialogAriaLabel}>
          <div
            style={KAWAII_CARD_STYLE}
            className="w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto p-4 [@media(max-height:450px)]:p-2.5 text-center flex flex-col gap-2.5 [@media(max-height:450px)]:gap-1.5">
            {/* Title & Online Status */}
            <div>
              <h1
                style={{fontFamily: THEME.fontFamily}}
                className="text-xl sm:text-2xl [@media(max-height:450px)]:text-lg leading-tight font-black uppercase text-pink-600">
                🎀 {gameTitle || resolvedLabels.multiplayerLobby}
              </h1>
              <p className="text-[11px] font-bold text-purple-900/85 mt-0.5 [@media(max-height:450px)]:hidden">
                {subtitle || resolvedLabels.tournamentMode}
              </p>
            </div>

            {/* Shareable Online Room Code Bar */}
            <div
              style={{border: `2px solid ${THEME.outlineDark}`}}
              className="bg-sky-100 px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2 text-left">
              <div className="min-w-0">
                <div className="text-[10px] font-black uppercase text-sky-900">
                  🌐 Sala Online {isOnlineProduction ? '(Internet)' : '(Multijugador)'}
                </div>
                <div className="text-xs font-black text-[#2A1135] truncate">
                  Código: <span className="font-mono">#{roomCode || '1024'}</span>
                  {lobbyId && lobbyId !== roomCode && (
                    <span className="ml-1.5 text-[10px] font-mono text-purple-900/80">
                      ({lobbyId.slice(0, 14)})
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={handleCopyRoomInvite}
                style={KAWAII_BTN_STYLE}
                className="min-h-[38px] px-2.5 py-1 bg-white hover:bg-pink-100 text-[#2A1135] text-[11px] font-black cursor-pointer shrink-0">
                {copiedCode ? '✓ ¡Copiado!' : '📋 Copiar Código'}
              </button>
            </div>

            {/* Polite Pixel-Art Notice if Removed by Host */}
            {(kickedNotice || isMeKicked) && (
              <div
                style={{border: `2px solid ${THEME.outlineDark}`}}
                className="bg-rose-100 px-2.5 py-2 text-left flex items-start justify-between gap-2">
                <div className="text-[11px] font-bold text-rose-950">
                  💌{' '}
                  {kickedNotice ||
                    'El anfitrión cerró tu hueco en esta sala. Puedes unirte a otra sala online o esperar una nueva invitación.'}
                </div>
                {onDismissKickedNotice && (
                  <button
                    type="button"
                    onClick={onDismissKickedNotice}
                    style={KAWAII_BTN_STYLE}
                    className="min-w-[32px] min-h-[32px] bg-white text-xs font-black shrink-0 cursor-pointer">
                    ✕
                  </button>
                )}
              </div>
            )}

            {/* Primary CTA placed prominently so short landscape never clips it */}
            {isForfeited && gameState.status === 'PODIUM' ? (
              <p className="text-xs text-rose-700 uppercase font-black animate-pulse">
                {resolvedLabels.forfeitedSpectating}
              </p>
            ) : isHost ? (
              <button
                type="button"
                data-testid="start-button"
                onClick={
                  gameState.round > 1 ? onStartNextRound : onCommenceTournament
                }
                style={KAWAII_BTN_STYLE}
                className="w-full min-h-[48px] py-2.5 px-3 bg-pink-500 hover:bg-pink-400 text-white font-black uppercase text-sm transition-transform active:scale-95 cursor-pointer">
                {gameState.round > 1
                  ? formatTemplate(resolvedLabels.startRound, {
                      round: gameState.round,
                    })
                  : connectedInSlotsCount <= 1
                    ? '▶ Jugar en Solitario (1 Jugador)'
                    : `🌐 Abrir Sala Online (${startButtonSubtitle})`}
              </button>
            ) : (
              <div
                style={{border: `2px solid ${THEME.outlineDark}`}}
                className="w-full py-2.5 px-3 bg-purple-100 text-[#2A1135] text-xs font-black uppercase">
                {isMeKicked
                  ? '💌 Fuera de la sala actual · Únete a otra sala abajo'
                  : gameState.round > 1
                    ? formatTemplate(resolvedLabels.awaitingHostStartRound, {
                        round: gameState.round,
                      })
                    : resolvedLabels.awaitingHostStart}
              </div>
            )}

            {/* 3 Explicit Player Slots (Jugador 1 Anfitrión, Jugador 2, Jugador 3) */}
            <div className="space-y-1.5 text-left">
              <div className="flex items-center justify-between text-[10px] uppercase font-black text-pink-700">
                <span>👥 Huecos de Sala ({connectedInSlotsCount}/{enabledSlotCount})</span>
                {isHost && <span>Quita J2/J3 si quieres jugar sol@</span>}
              </div>

              <div className="flex flex-col gap-1.5">
                {/* Slot 1: Host */}
                <div
                  style={{border: `2px solid ${THEME.outlineDark}`}}
                  className="flex items-center justify-between gap-2 bg-pink-200 px-2.5 py-1.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        style={{border: `1px solid ${THEME.outlineDark}`}}
                        className="text-[10px] font-black px-1.5 py-0.5 bg-amber-300 text-[#2A1135] shrink-0">
                        Jugador 1
                      </span>
                      <span className="text-xs font-black truncate text-[#2A1135]">
                        {hostId ? getPlayerName(hostId) : 'Anfitrión'}{' '}
                        {hostId === myPlayerId && resolvedLabels.youBadge}
                      </span>
                    </div>
                    <div className="text-[10px] font-bold text-purple-900 mt-0.5">
                      👑 {resolvedLabels.hostBadge} · Siempre activo
                    </div>
                  </div>
                </div>

                {/* Slot 2 & Slot 3 with explicit Remove / Re-enable buttons */}
                {renderOptionalSlotRow(2)}
                {renderOptionalSlotRow(3)}
              </div>
            </div>

            {/* Join Another Online Room Across Separate Devices */}
            {onJoinLobbyByCode && (
              <div
                style={{border: `2px solid ${THEME.outlineDark}`}}
                className="bg-white p-2 space-y-1.5 text-left">
                <div className="text-[10px] font-black uppercase text-pink-700">
                  🔗 Unirse a Sala Online (Otro Dispositivo)
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={joinCodeInput}
                    onChange={(e) => setJoinCodeInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleJoinSubmit();
                    }}
                    placeholder="Código o ID de sala..."
                    className="flex-1 min-w-0 min-h-[40px] px-2 border-2 border-[#2A1135] bg-pink-50 text-xs font-bold text-[#2A1135] outline-none"
                  />
                  <button
                    type="button"
                    disabled={joiningRoom || !joinCodeInput.trim()}
                    onClick={handleJoinSubmit}
                    style={KAWAII_BTN_STYLE}
                    className={`min-h-[40px] px-3 text-xs font-black cursor-pointer shrink-0 ${
                      joinCodeInput.trim()
                        ? 'bg-sky-300 hover:bg-sky-200 text-[#2A1135]'
                        : 'bg-zinc-200 text-zinc-500 cursor-not-allowed'
                    }`}>
                    {joiningRoom ? '...' : 'Unirse'}
                  </button>
                  {onCreateNewLobby && !isHost && (
                    <button
                      type="button"
                      onClick={onCreateNewLobby}
                      style={KAWAII_BTN_STYLE}
                      className="min-h-[40px] px-2.5 bg-amber-200 hover:bg-amber-100 text-[#2A1135] text-[11px] font-black cursor-pointer shrink-0">
                      Abrir Sala
                    </button>
                  )}
                </div>
                {joinError && (
                  <div className="text-[10px] font-bold text-rose-700">
                    ⚠️ {joinError}
                  </div>
                )}
              </div>
            )}

            {/* Tournament Rounds Configuration */}
            <div
              style={{border: `2px solid ${THEME.outlineDark}`}}
              className="bg-pink-100 px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2">
              <div className="text-[10px] uppercase font-black text-purple-900">
                {resolvedLabels.tournamentLength}
              </div>
              {isHost ? (
                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    aria-label={resolvedLabels.decreaseRoundsAriaLabel}
                    onClick={() =>
                      onSetCustomRounds((prev) =>
                        Math.max(1, (prev !== null ? prev : defaultRounds) - 1),
                      )
                    }
                    style={KAWAII_BTN_STYLE}
                    className="shrink-0 min-w-[44px] min-h-[44px] bg-white hover:bg-pink-200 text-[#2A1135] font-black cursor-pointer">
                    -
                  </button>
                  <span className="text-xs sm:text-sm font-mono font-black text-pink-700 min-w-[72px]">
                    {resolvedLabels.formatRounds(effectiveRounds)}
                  </span>
                  <button
                    type="button"
                    aria-label={resolvedLabels.increaseRoundsAriaLabel}
                    onClick={() =>
                      onSetCustomRounds((prev) =>
                        Math.min(
                          10,
                          (prev !== null ? prev : defaultRounds) + 1,
                        ),
                      )
                    }
                    style={KAWAII_BTN_STYLE}
                    className="shrink-0 min-w-[44px] min-h-[44px] bg-white hover:bg-pink-200 text-[#2A1135] font-black cursor-pointer">
                    +
                  </button>
                </div>
              ) : (
                <div className="text-xs font-mono font-black text-pink-700">
                  {resolvedLabels.formatRounds(effectiveRounds)}
                </div>
              )}
            </div>
          </div>
        </ModalDialog>
      )}

      {/* ==========================================
       * 4. PODIUM SCREEN OVERLAY
       * ========================================== */}
      {appScreen === 'PODIUM' && (
        <ModalDialog
          className="bg-[#2A1135]/85 backdrop-blur-sm animate-in fade-in duration-200"
          debugHud={activeModal === 'PODIUM' ? debugHudNode : null}
          ariaLabel={resolvedLabels.gameDialogAriaLabel}>
          {gameState.tournamentWinnerId ? (
            <div
              style={KAWAII_CARD_STYLE}
              className="w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto p-4 [@media(max-height:450px)]:p-2.5 text-center flex flex-col gap-2.5 [@media(max-height:450px)]:gap-1.5">
              <div>
                <h2
                  style={{fontFamily: THEME.fontFamily}}
                  className="text-xl sm:text-2xl [@media(max-height:450px)]:text-lg font-black text-pink-600 uppercase">
                  🏆 {resolvedLabels.tournamentOver}
                </h2>
                <p className="text-[10px] sm:text-xs font-bold text-purple-900 uppercase [@media(max-height:450px)]:hidden">
                  {resolvedLabels.finalResults}
                </p>
              </div>

              {/* Champion Announcement */}
              <div
                style={{border: `2px solid ${THEME.outlineDark}`}}
                className="flex flex-col items-center bg-amber-100 p-2.5">
                <span className="text-2xl [@media(max-height:450px)]:hidden">🏆</span>
                {gameState.tournamentWinnerId === 'TIE' ? (
                  <>
                    <span className="text-[10px] text-purple-900 uppercase font-black">
                      {resolvedLabels.result}
                    </span>
                    <span className="text-base font-black text-[#2A1135]">
                      {resolvedLabels.drawResult}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-[10px] text-pink-700 uppercase font-black">
                      {resolvedLabels.grandChampion}
                    </span>
                    <span className="text-lg font-black text-[#2A1135] truncate max-w-[280px]">
                      {getPlayerName(gameState.tournamentWinnerId ?? null)}
                    </span>
                  </>
                )}
              </div>

              {/* Final Leaderboard */}
              <div
                style={{border: `2px solid ${THEME.outlineDark}`}}
                className="text-start bg-white p-2.5">
                <h3 className="text-[10px] text-pink-700 uppercase mb-1.5 border-b-2 border-[#2A1135]/15 pb-1 font-black">
                  {resolvedLabels.finalLeaderboard}
                </h3>
                <div className="flex flex-col gap-1.5 max-h-28 sm:max-h-36 overflow-y-auto">
                  {Object.entries(gameState.standings)
                    .sort(([, a], [, b]) => b - a)
                    .map(([playerId, wins], idx) => {
                      const isFirst = idx === 0 && wins > 0;
                      return (
                        <div
                          key={playerId}
                          style={{border: `2px solid ${THEME.outlineDark}`}}
                          className={`flex justify-between items-center px-2.5 py-1 ${
                            isFirst ? 'bg-amber-200' : 'bg-pink-50'
                          }`}>
                          <div className="flex items-center gap-2 truncate">
                            <span className="text-xs font-mono font-black w-4">
                              #{idx + 1}
                            </span>
                            <span className="text-xs sm:text-sm truncate font-black">
                              {getPlayerName(playerId)}
                            </span>
                          </div>
                          <span className="text-xs sm:text-sm font-black font-mono">
                            {resolvedLabels.formatWins(wins)}
                          </span>
                        </div>
                      );
                    })}
                </div>
              </div>

              {isHost ? (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={onRestartTournament}
                    style={KAWAII_BTN_STYLE}
                    className="w-full min-h-[48px] py-2 bg-pink-500 hover:bg-pink-400 text-white font-black uppercase text-xs cursor-pointer">
                    {resolvedLabels.restartTournament}
                  </button>
                  <button
                    onClick={onEndLobby}
                    style={KAWAII_BTN_STYLE}
                    className="w-full min-h-[48px] py-2 bg-rose-200 hover:bg-rose-300 text-[#2A1135] font-black uppercase text-xs cursor-pointer">
                    {resolvedLabels.closeLobby}
                  </button>
                </div>
              ) : (
                <p className="text-xs text-pink-700 font-black uppercase animate-pulse">
                  {resolvedLabels.awaitingHostRestart}
                </p>
              )}
            </div>
          ) : (
            <div
              style={KAWAII_CARD_STYLE}
              className="w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto p-4 [@media(max-height:450px)]:p-2.5 text-center flex flex-col gap-2.5 [@media(max-height:450px)]:gap-1.5">
              <h2
                style={{fontFamily: THEME.fontFamily}}
                className="text-xl sm:text-2xl [@media(max-height:450px)]:text-lg font-black text-pink-600 uppercase">
                ✨ {resolvedLabels.matchComplete}
              </h2>

              <div
                style={{border: `2px solid ${THEME.outlineDark}`}}
                className="flex flex-col items-center bg-white p-2.5">
                {gameState.winnerId && gameState.winnerId !== 'DRAW' ? (
                  <>
                    <span className="text-2xl [@media(max-height:450px)]:hidden">👑</span>
                    <span className="text-[10px] text-pink-700 uppercase font-black">
                      {gameState.isForfeit
                        ? resolvedLabels.winnerByForfeit
                        : resolvedLabels.winner}
                    </span>
                    <span className="text-lg font-black truncate text-[#2A1135]">
                      {getPlayerName(gameState.winnerId)}
                    </span>
                  </>
                ) : gameState.isForfeit && gameState.forfeiterId ? (
                  <>
                    <span className="text-2xl [@media(max-height:450px)]:hidden">🏳️</span>
                    <span className="text-[10px] text-rose-700 uppercase font-black">
                      {resolvedLabels.matchForfeited}
                    </span>
                    <span className="text-base font-black truncate text-[#2A1135]">
                      {formatTemplate(resolvedLabels.playerForfeited, {
                        player: getPlayerName(gameState.forfeiterId),
                      })}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-2xl [@media(max-height:450px)]:hidden">🤝</span>
                    <span className="text-[10px] text-purple-900 uppercase font-black">
                      {resolvedLabels.result}
                    </span>
                    <span className="text-base font-black truncate text-[#2A1135]">
                      {resolvedLabels.drawResult}
                    </span>
                  </>
                )}
              </div>

              <div
                style={{border: `2px solid ${THEME.outlineDark}`}}
                className="bg-pink-100 p-2">
                <div className="text-[10px] text-purple-900 uppercase font-black">
                  {resolvedLabels.nextMatchup}
                </div>
                <div className="text-xs sm:text-sm text-[#2A1135] font-black">
                  {gameState.activePlayerIds.length === 2
                    ? formatTemplate(resolvedLabels.matchupVs, {
                        player1: getPlayerName(gameState.activePlayerIds[0]),
                        player2: getPlayerName(gameState.activePlayerIds[1]),
                      })
                    : gameState.activePlayerIds.length > 2
                      ? resolvedLabels.formatPlayersActive(
                          gameState.activePlayerIds.length,
                        )
                      : gameState.activePlayerIds.length === 1
                        ? `Solo: ${getPlayerName(gameState.activePlayerIds[0])}`
                        : resolvedLabels.awaitingPlayers}
                </div>
              </div>

              {isHost ? (
                <button
                  onClick={onStartNextRound}
                  style={KAWAII_BTN_STYLE}
                  className="w-full min-h-[48px] py-2.5 bg-pink-500 hover:bg-pink-400 text-white font-black uppercase text-xs cursor-pointer">
                  {resolvedLabels.startNextRound}
                </button>
              ) : (
                <p className="text-xs text-pink-700 font-black uppercase animate-pulse">
                  {resolvedLabels.awaitingHostAdvance}
                </p>
              )}
            </div>
          )}
        </ModalDialog>
      )}

      {/* ==========================================
       * 5. SPECTATOR BANNER (Queue / Forfeit indicator)
       * ========================================== */}
      {isSpectating && (
        <div
          style={KAWAII_BTN_STYLE}
          className="absolute bottom-16 left-1/2 -translate-x-1/2 bg-amber-200 text-[#2A1135] px-4 py-1.5 text-xs font-black uppercase pointer-events-none z-40">
          {isForfeited && gameState.status === 'PLAYING'
            ? resolvedLabels.spectatingForfeited
            : resolvedLabels.spectatingInQueue}
        </div>
      )}

      {/* ==========================================
       * 6. IN-GAME MENU MODAL (Resume full-width + grid-cols-2 secondary)
       * ========================================== */}
      {showInGameMenu && (
        <ModalDialog
          className="bg-[#2A1135]/80 backdrop-blur-sm animate-in fade-in duration-150"
          debugHud={activeModal === 'MENU' ? debugHudNode : null}
          ariaLabel={resolvedLabels.gameDialogAriaLabel}>
          <div
            style={KAWAII_CARD_STYLE}
            className="w-full max-w-sm max-h-[calc(100dvh-16px)] overflow-y-auto p-4 [@media(max-height:450px)]:p-2.5 text-center flex flex-col gap-2 [@media(max-height:450px)]:gap-1.5">
            <h3
              style={{fontFamily: THEME.fontFamily}}
              className="text-lg font-black text-pink-600 uppercase border-b-2 border-[#2A1135]/20 pb-1">
              🎀 {resolvedLabels.gameMenu}
            </h3>

            <button
              onClick={() => setShowInGameMenu(false)}
              style={KAWAII_BTN_STYLE}
              className="w-full min-h-[48px] py-2 bg-pink-500 hover:bg-pink-400 text-white font-black uppercase text-xs cursor-pointer">
              ▶ {resolvedLabels.resumeGame}
            </button>

            <div className="w-full grid grid-cols-2 gap-2 [@media(max-height:450px)]:gap-1.5">
              <button
                onClick={() => {
                  setShowDebugHud((prev) => !prev);
                  setShowInGameMenu(false);
                }}
                style={KAWAII_BTN_STYLE}
                className="w-full min-h-[48px] px-2 py-2 bg-white hover:bg-pink-100 text-[#2A1135] text-xs font-black uppercase cursor-pointer">
                {showDebugHud
                  ? resolvedLabels.hideDebugHud
                  : resolvedLabels.showDebugHud}
              </button>

              <button
                onClick={() => setShowHowToPlay(true)}
                style={KAWAII_BTN_STYLE}
                className="w-full min-h-[48px] px-2 py-2 bg-sky-200 hover:bg-sky-100 text-[#2A1135] text-xs font-black uppercase cursor-pointer">
                {resolvedLabels.howToPlay}
              </button>

              {onOpenFriendsMenu && (
                <button
                  type="button"
                  data-testid="menu-friends-button"
                  onClick={() => {
                    setShowInGameMenu(false);
                    onOpenFriendsMenu();
                  }}
                  style={KAWAII_BTN_STYLE}
                  className="w-full min-h-[48px] px-2 py-2 bg-emerald-200 hover:bg-emerald-100 text-[#2A1135] text-xs font-black uppercase cursor-pointer">
                  🌐 Jugar con Amigos
                </button>
              )}

              {gameState.activePlayerIds.includes(myPlayerId || '') && (
                <button
                  onClick={() => {
                    setShowInGameMenu(false);
                    setShowForfeitModal(true);
                  }}
                  style={KAWAII_BTN_STYLE}
                  className="w-full min-h-[48px] px-2 py-2 bg-rose-200 hover:bg-rose-300 text-[#2A1135] text-xs font-black uppercase cursor-pointer">
                  🏳️ {resolvedLabels.forfeitMatch}
                </button>
              )}

              {isHost && onReturnToLobby && (
                <button
                  onClick={() => {
                    setShowInGameMenu(false);
                    onReturnToLobby();
                  }}
                  style={KAWAII_BTN_STYLE}
                  className="w-full min-h-[48px] px-2 py-2 bg-purple-200 hover:bg-purple-100 text-[#2A1135] text-xs font-black uppercase cursor-pointer">
                  {resolvedLabels.exitToLobby}
                </button>
              )}

              {isHost && (
                <button
                  onClick={() => {
                    setShowInGameMenu(false);
                    onRestartTournament();
                  }}
                  style={KAWAII_BTN_STYLE}
                  className="w-full min-h-[48px] px-2 py-2 bg-amber-200 hover:bg-amber-100 text-[#2A1135] text-xs font-black uppercase cursor-pointer">
                  {resolvedLabels.restartMatch}
                </button>
              )}

              {isHost && (
                <button
                  onClick={() => {
                    setShowInGameMenu(false);
                    onEndLobby();
                  }}
                  style={KAWAII_BTN_STYLE}
                  className="w-full min-h-[48px] px-2 py-2 bg-rose-300 hover:bg-rose-200 text-[#2A1135] text-xs font-black uppercase cursor-pointer">
                  {resolvedLabels.endLobby}
                </button>
              )}
            </div>
          </div>
        </ModalDialog>
      )}

      {/* ==========================================
       * 7. HOW TO PLAY MODAL
       * ========================================== */}
      {showHowToPlay && (
        <ModalDialog
          className="bg-[#2A1135]/85 backdrop-blur-sm animate-in fade-in duration-150"
          debugHud={activeModal === 'HOW_TO_PLAY' ? debugHudNode : null}
          ariaLabel={resolvedLabels.gameDialogAriaLabel}>
          <div
            style={KAWAII_CARD_STYLE}
            className="w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto p-4 [@media(max-height:450px)]:p-2.5 text-start flex flex-col gap-2.5">
            <h3
              style={{fontFamily: THEME.fontFamily}}
              className="text-lg font-black text-pink-600 uppercase border-b-2 border-[#2A1135]/20 pb-1">
              📖 {resolvedLabels.howToPlay}
            </h3>
            {howToPlayContent || (
              <div className="text-xs font-bold text-[#2A1135] space-y-2 max-h-48 sm:max-h-60 overflow-y-auto pe-1">
                {(howToPlayRules && howToPlayRules.length > 0
                  ? howToPlayRules
                  : resolvedLabels.defaultHowToPlayRules
                ).map((rule, idx) => (
                  <p key={idx}>• {rule}</p>
                ))}
              </div>
            )}
            <button
              onClick={() => setShowHowToPlay(false)}
              style={KAWAII_BTN_STYLE}
              className="w-full min-h-[48px] py-2 bg-pink-500 hover:bg-pink-400 text-white font-black uppercase text-xs cursor-pointer">
              {resolvedLabels.close}
            </button>
          </div>
        </ModalDialog>
      )}

      {/* ==========================================
       * 8. FORFEIT CONFIRMATION MODAL
       * ========================================== */}
      {showForfeitModal && (
        <ModalDialog
          className="bg-[#2A1135]/85 backdrop-blur-sm animate-in fade-in duration-150"
          debugHud={activeModal === 'FORFEIT' ? debugHudNode : null}
          ariaLabel={resolvedLabels.gameDialogAriaLabel}>
          <div
            style={KAWAII_CARD_STYLE}
            className="w-full max-w-sm max-h-[calc(100dvh-16px)] overflow-y-auto p-4 [@media(max-height:450px)]:p-2.5 text-center flex flex-col gap-2.5">
            <div className="text-2xl [@media(max-height:450px)]:hidden">🏳️</div>
            <h3
              style={{fontFamily: THEME.fontFamily}}
              className="text-lg font-black text-rose-600 uppercase">
              {resolvedLabels.forfeitMatchTitle}
            </h3>
            <p className="text-xs font-bold text-[#2A1135]">
              {forfeitModalText || resolvedLabels.forfeitConfirmBody}
            </p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                onClick={() => setShowForfeitModal(false)}
                style={KAWAII_BTN_STYLE}
                className="min-h-[48px] py-2 bg-white hover:bg-pink-100 text-[#2A1135] font-black uppercase text-xs cursor-pointer">
                {resolvedLabels.cancel}
              </button>
              <button
                onClick={() => {
                  setShowForfeitModal(false);
                  onForfeit();
                }}
                style={KAWAII_BTN_STYLE}
                className="min-h-[48px] py-2 bg-rose-500 hover:bg-rose-400 text-white font-black uppercase text-xs cursor-pointer">
                {resolvedLabels.forfeit}
              </button>
            </div>
          </div>
        </ModalDialog>
      )}

      {/* ==========================================
       * 9. DEBUG / PERFORMANCE HUD
       * ========================================== */}
      {!activeModal && debugHudNode}
    </>
  );
}
