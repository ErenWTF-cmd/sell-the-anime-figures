// tslint:disable
/* eslint-disable */
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {getConfig} from './constants';
import {mergeGameStateDiff} from './delta_compression';
import {
  BaseTournamentGameState,
  Player,
  RoomSlotAssignments,
  RoomSlotConfig,
  SyncEventType,
} from './types';

export type {BaseTournamentGameState, RoomSlotAssignments, RoomSlotConfig};

/**
 * Pure helper to reconcile connected lobby players into the 3 explicit room slots
 * (Slot 1 = Host, Slot 2 = Optional Player 2, Slot 3 = Optional Player 3).
 * Preserves stable slot positions so removing Slot 2 does not disturb Slot 3.
 */
export function reconcileRoomSlots(
  players: Player[],
  hostId: string | null,
  slotConfig: RoomSlotConfig,
  prevAssignments: RoomSlotAssignments,
  kickedPlayerIds: string[],
): RoomSlotAssignments {
  const presentIds = new Set(players.map((p) => p.playerId));
  const kickedSet = new Set(kickedPlayerIds);

  let slot2 =
    slotConfig.slot2Enabled &&
    prevAssignments.slot2 &&
    prevAssignments.slot2 !== hostId &&
    presentIds.has(prevAssignments.slot2) &&
    !kickedSet.has(prevAssignments.slot2)
      ? prevAssignments.slot2
      : null;

  let slot3 =
    slotConfig.slot3Enabled &&
    prevAssignments.slot3 &&
    prevAssignments.slot3 !== hostId &&
    prevAssignments.slot3 !== slot2 &&
    presentIds.has(prevAssignments.slot3) &&
    !kickedSet.has(prevAssignments.slot3)
      ? prevAssignments.slot3
      : null;

  const unassignedGuests = players.filter(
    (p) =>
      p.playerId !== hostId &&
      !kickedSet.has(p.playerId) &&
      p.playerId !== slot2 &&
      p.playerId !== slot3,
  );

  for (const guest of unassignedGuests) {
    if (slotConfig.slot2Enabled && !slot2) {
      slot2 = guest.playerId;
    } else if (slotConfig.slot3Enabled && !slot3) {
      slot3 = guest.playerId;
    }
  }

  return {slot2, slot3};
}

/**
 * Returns the exact active player IDs allowed in a match based on enabled slots.
 * Never spawns placeholders or bots for disabled/empty slots.
 */
export function getEnabledActivePlayerIds(
  hostId: string | null,
  slotConfig: RoomSlotConfig,
  assignments: RoomSlotAssignments,
): string[] {
  const ids: string[] = [];
  if (hostId) ids.push(hostId);
  if (slotConfig.slot2Enabled && assignments.slot2) {
    ids.push(assignments.slot2);
  }
  if (slotConfig.slot3Enabled && assignments.slot3) {
    ids.push(assignments.slot3);
  }
  return ids;
}

/**
 * @fileoverview Reusable Tournament State Machine & Forfeit Management Hook.
 * Encapsulates tournament rounds configuration, match commencement,
 * cumulative standings, 1v1 spectator queue rotation (Winner Stays On),
 * round reset, tournament podium winner resolution, and forfeit handling.
 */

export interface UseTournamentOptions<T extends BaseTournamentGameState> {
  gameId?: string;
  sdk: any;
  isHost: boolean;
  isHostRef: React.MutableRefObject<boolean>;
  myPlayerId: string | null;
  myPlayerIdRef: React.MutableRefObject<string | null>;
  players: Player[];
  playersRef?: React.MutableRefObject<Player[]>;
  lobbyId: string | null;
  lobbyIdRef: React.MutableRefObject<string | null>;
  appScreen: string;
  appScreenRef: React.MutableRefObject<string>;
  setAppScreen: (screen: any) => void;
  onGameEventRef?: React.MutableRefObject<
    ((event: any) => void) | null | undefined
  >;
  initialCustomState?: Partial<T>;
  onInitRound?: (isFirstRound: boolean, baseState: T) => Partial<T>;
  onResetMatch?: () => Partial<T>;
  onForfeit?: (
    forfeiterId: string,
    remainingActivePlayerIds: string[],
    currentGS: T,
  ) => Partial<T> | void;
  onCustomGameEvent?: (event: any, payload: any, senderId?: string) => void;
  onStateSync?: (payload: any, prevGameState: T) => void;
  onPlayerKicked?: (kickedPlayerId: string) => Partial<T> | void;
  onKickedByHost?: () => void;
  maxActivePlayers?: number;
}

export function useTournament<T extends BaseTournamentGameState>(
  options: UseTournamentOptions<T>,
) {
  const {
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
    setAppScreen,
    onGameEventRef,
    initialCustomState,
    onInitRound,
    onResetMatch,
    onForfeit,
    onCustomGameEvent,
    onStateSync,
    onPlayerKicked,
    onKickedByHost,
    gameId,
  } = options;

  const gameIdRef = useRef(gameId || 'playground_multiplayer_game');
  useEffect(() => {
    if (gameId) gameIdRef.current = gameId;
  }, [gameId]);

  const onCustomGameEventRef = useRef(onCustomGameEvent);
  useEffect(() => {
    onCustomGameEventRef.current = onCustomGameEvent;
  }, [onCustomGameEvent]);

  const onStateSyncRef = useRef(onStateSync);
  useEffect(() => {
    onStateSyncRef.current = onStateSync;
  }, [onStateSync]);

  const onPlayerKickedRef = useRef(onPlayerKicked);
  useEffect(() => {
    onPlayerKickedRef.current = onPlayerKicked;
  }, [onPlayerKicked]);

  const onKickedByHostRef = useRef(onKickedByHost);
  useEffect(() => {
    onKickedByHostRef.current = onKickedByHost;
  }, [onKickedByHost]);

  // --- 3-Slot Room Management (Jugador 1 Host + Optional Jugador 2 & Jugador 3) ---
  const [slotConfig, setSlotConfig] = useState<RoomSlotConfig>({
    slot2Enabled: true,
    slot3Enabled: true,
  });
  const slotConfigRef = useRef<RoomSlotConfig>(slotConfig);
  slotConfigRef.current = slotConfig;

  const [slotAssignments, setSlotAssignments] = useState<RoomSlotAssignments>({
    slot2: null,
    slot3: null,
  });
  const slotAssignmentsRef = useRef<RoomSlotAssignments>(slotAssignments);
  slotAssignmentsRef.current = slotAssignments;

  const [kickedPlayerIds, setKickedPlayerIds] = useState<string[]>([]);
  const kickedPlayerIdsRef = useRef<string[]>(kickedPlayerIds);
  kickedPlayerIdsRef.current = kickedPlayerIds;

  const lastRemovedFromSlotRef = useRef<{2?: string; 3?: string}>({});

  // --- Main Tournament Game State ---
  const [gameState, setGameState] = useState<T>(() => ({
    status: 'LOBBY',
    tick: 0,
    round: 1,
    maxRounds: 3,
    activePlayerIds: [],
    queue: [],
    forfeitedPlayerIds: [],
    scores: {},
    winnerId: null,
    standings: {},
    tournamentWinnerId: null,
    isForfeit: false,
    forfeiterId: null,
    slotConfig: {slot2Enabled: true, slot3Enabled: true},
    slotAssignments: {slot2: null, slot3: null},
    kickedPlayerIds: [],
    ...(initialCustomState as any),
  }));

  const gameStateRef = useRef(gameState);
  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  const lastSentStateRef = useRef<T | null>(null);
  const roundActivePlayerIdsRef = useRef<string[]>([]);
  const maxActivePlayersRef = useRef<number>(options.maxActivePlayers || 3);
  useEffect(() => {
    if (options.maxActivePlayers) {
      maxActivePlayersRef.current = options.maxActivePlayers;
    }
  }, [options.maxActivePlayers]);

  // --- Tournament Round Settings & Helper ---
  const [customRounds, setCustomRounds] = useState<number | null>(null);

  const getDefaultRounds = useCallback(() => {
    try {
      const configRounds = (getConfig as any)('tournamentRounds');
      if (typeof configRounds === 'number' && configRounds > 0) {
        return configRounds;
      }
    } catch (e) {}
    return players.length >= 1 ? Math.max(1, players.length) : 3;
  }, [players.length]);

  const resolveHostId = useCallback(
    (roster: Player[]): string | null => {
      const explicitHost = roster.find((p) => p.isHost || p.is_host);
      if (explicitHost) return explicitHost.playerId;
      if (isHostRef.current && myPlayerIdRef.current) {
        return myPlayerIdRef.current;
      }
      return roster[0]?.playerId || null;
    },
    [],
  );

  // Reconcile players into the 3 explicit slots whenever roster, slotConfig, or kicks change (Host)
  useEffect(() => {
    if (!isHost) return;
    const hostId = resolveHostId(players);
    const nextAssignments = reconcileRoomSlots(
      players,
      hostId,
      slotConfigRef.current,
      slotAssignmentsRef.current,
      kickedPlayerIdsRef.current,
    );

    const assignmentsChanged =
      nextAssignments.slot2 !== slotAssignmentsRef.current.slot2 ||
      nextAssignments.slot3 !== slotAssignmentsRef.current.slot3;

    if (assignmentsChanged) {
      slotAssignmentsRef.current = nextAssignments;
      setSlotAssignments(nextAssignments);
    }

    // If a match is already PLAYING, seamlessly admit newly joined online players into enabled open slots
    // or remove disconnected players!
    const currentGS = gameStateRef.current;
    if (currentGS.status === 'PLAYING' && hostId) {
      const nextActive = getEnabledActivePlayerIds(
        hostId,
        slotConfigRef.current,
        nextAssignments,
      );
      const prevActive = currentGS.activePlayerIds;
      const activeChanged =
        nextActive.length !== prevActive.length ||
        nextActive.some((id, idx) => prevActive[idx] !== id);

      if (activeChanged || assignmentsChanged) {
        const nextStandings = {...currentGS.standings};
        const nextScores = {...currentGS.scores};
        for (const pid of nextActive) {
          if (nextStandings[pid] === undefined) nextStandings[pid] = 0;
          if (nextScores[pid] === undefined) nextScores[pid] = 0;
        }
        const updatedGS: T = {
          ...currentGS,
          tick: currentGS.tick + 1,
          activePlayerIds: nextActive,
          standings: nextStandings,
          scores: nextScores,
          slotConfig: {...slotConfigRef.current},
          slotAssignments: {...nextAssignments},
          kickedPlayerIds: [...kickedPlayerIdsRef.current],
        };
        gameStateRef.current = updatedGS;
        setGameState(updatedGS);
        if (sdk && lobbyIdRef.current) {
          lastSentStateRef.current = JSON.parse(JSON.stringify(updatedGS));
          sdk.sendGameEvent({
            type: SyncEventType.STATE_SYNC,
            gameId: gameIdRef.current,
            lobbyId: lobbyIdRef.current,
            round: updatedGS.round,
            tick: updatedGS.tick,
            payload: JSON.stringify({...updatedGS, _full: true}),
          });
        }
      }
    }
  }, [players, isHost, slotConfig, kickedPlayerIds, resolveHostId, sdk, lobbyIdRef]);

  // Broadcast host's custom rounds & 3-slot configuration to all players in the lobby in real-time
  useEffect(() => {
    if (isHost && sdk && lobbyId) {
      try {
        sdk.sendGameEvent({
          type: 'LOBBY_CONFIG_SYNC',
          payload: JSON.stringify({
            customRounds,
            slotConfig,
            slotAssignments,
            kickedPlayerIds,
          }),
        });
      } catch {}
    }
  }, [
    customRounds,
    slotConfig,
    slotAssignments,
    kickedPlayerIds,
    isHost,
    sdk,
    lobbyId,
  ]);

  // Host Action: Remove / disable Jugador 2 or Jugador 3 (works in Lobby AND during active match!)
  const removePlayerSlot = useCallback(
    (slotNumber: 2 | 3) => {
      if (!isHostRef.current) return;
      const occupantId =
        slotNumber === 2
          ? slotAssignmentsRef.current.slot2
          : slotAssignmentsRef.current.slot3;

      const nextConfig: RoomSlotConfig = {
        ...slotConfigRef.current,
        ...(slotNumber === 2 ? {slot2Enabled: false} : {slot3Enabled: false}),
      };
      slotConfigRef.current = nextConfig;
      setSlotConfig(nextConfig);

      const nextAssignments: RoomSlotAssignments = {
        ...slotAssignmentsRef.current,
        ...(slotNumber === 2 ? {slot2: null} : {slot3: null}),
      };
      slotAssignmentsRef.current = nextAssignments;
      setSlotAssignments(nextAssignments);

      const nextKicked = [...kickedPlayerIdsRef.current];
      if (occupantId) {
        lastRemovedFromSlotRef.current[slotNumber] = occupantId;
        if (!nextKicked.includes(occupantId)) {
          nextKicked.push(occupantId);
        }
      }
      kickedPlayerIdsRef.current = nextKicked;
      setKickedPlayerIds(nextKicked);

      const currentGS = gameStateRef.current;
      let patch: Partial<T> = {};
      if (occupantId && onPlayerKickedRef.current) {
        patch = onPlayerKickedRef.current(occupantId) || {};
      }

      const nextActive = currentGS.activePlayerIds.filter(
        (id) => id !== occupantId,
      );
      const nextQueue = currentGS.queue.filter((id) => id !== occupantId);

      const updatedGS: T = {
        ...currentGS,
        ...patch,
        tick: currentGS.tick + 1,
        activePlayerIds: nextActive,
        queue: nextQueue,
        slotConfig: nextConfig,
        slotAssignments: nextAssignments,
        kickedPlayerIds: nextKicked,
      };
      gameStateRef.current = updatedGS;
      setGameState(updatedGS);

      if (sdk && lobbyIdRef.current) {
        sdk.sendGameEvent({
          type: 'LOBBY_CONFIG_SYNC',
          payload: JSON.stringify({
            customRounds,
            slotConfig: nextConfig,
            slotAssignments: nextAssignments,
            kickedPlayerIds: nextKicked,
          }),
        });
        if (currentGS.status !== 'LOBBY') {
          lastSentStateRef.current = JSON.parse(JSON.stringify(updatedGS));
          sdk.sendGameEvent({
            type: SyncEventType.STATE_SYNC,
            gameId: gameIdRef.current,
            lobbyId: lobbyIdRef.current,
            round: updatedGS.round,
            tick: updatedGS.tick,
            payload: JSON.stringify({...updatedGS, _full: true}),
          });
        }
      }
    },
    [sdk, lobbyIdRef, customRounds],
  );

  // Host Action: Re-enable / restore Jugador 2 or Jugador 3 slot
  const enablePlayerSlot = useCallback(
    (slotNumber: 2 | 3) => {
      if (!isHostRef.current) return;
      const nextConfig: RoomSlotConfig = {
        ...slotConfigRef.current,
        ...(slotNumber === 2 ? {slot2Enabled: true} : {slot3Enabled: true}),
      };
      slotConfigRef.current = nextConfig;
      setSlotConfig(nextConfig);

      // In Lobby, restoring a slot allows a previously removed player still in the lobby to re-occupy it.
      let nextKicked = [...kickedPlayerIdsRef.current];
      const prevRemovedId = lastRemovedFromSlotRef.current[slotNumber];
      if (gameStateRef.current.status === 'LOBBY' && prevRemovedId) {
        nextKicked = nextKicked.filter((id) => id !== prevRemovedId);
        delete lastRemovedFromSlotRef.current[slotNumber];
        kickedPlayerIdsRef.current = nextKicked;
        setKickedPlayerIds(nextKicked);
      }

      const roster = playersRef?.current?.length ? playersRef.current : players;
      const hostId = resolveHostId(roster);
      const nextAssignments = reconcileRoomSlots(
        roster,
        hostId,
        nextConfig,
        slotAssignmentsRef.current,
        nextKicked,
      );
      slotAssignmentsRef.current = nextAssignments;
      setSlotAssignments(nextAssignments);

      const currentGS = gameStateRef.current;
      const updatedGS: T = {
        ...currentGS,
        tick: currentGS.tick + 1,
        slotConfig: nextConfig,
        slotAssignments: nextAssignments,
        kickedPlayerIds: nextKicked,
      };
      gameStateRef.current = updatedGS;
      setGameState(updatedGS);

      if (sdk && lobbyIdRef.current) {
        sdk.sendGameEvent({
          type: 'LOBBY_CONFIG_SYNC',
          payload: JSON.stringify({
            customRounds,
            slotConfig: nextConfig,
            slotAssignments: nextAssignments,
            kickedPlayerIds: nextKicked,
          }),
        });
        if (currentGS.status !== 'LOBBY') {
          lastSentStateRef.current = JSON.parse(JSON.stringify(updatedGS));
          sdk.sendGameEvent({
            type: SyncEventType.STATE_SYNC,
            gameId: gameIdRef.current,
            lobbyId: lobbyIdRef.current,
            round: updatedGS.round,
            tick: updatedGS.tick,
            payload: JSON.stringify({...updatedGS, _full: true}),
          });
        }
      }
    },
    [sdk, lobbyIdRef, customRounds, players, playersRef, resolveHostId],
  );

  useEffect(() => {
    (window as any).canHandleBackKey =
      appScreen === 'PLAYING' &&
      ['PLAYING', 'PAUSED'].includes(gameState.status);
  }, [gameState.status, appScreen]);

  const hostEndMatchRef =
    useRef<
      (
        winnerId: string | null,
        options?: {isForfeit?: boolean; forfeiterId?: string},
      ) => void
    >();

  // ==========================================
  // 1. MATCH COMMENCEMENT (HOST)
  // ==========================================
  const commenceTournament = useCallback(() => {
    console.log('[useTournament] commenceTournament invoked');
    const roster = playersRef?.current?.length ? playersRef.current : players;
    if (!isHostRef.current || roster.length < 1 || !sdk) {
      console.warn('[useTournament] commenceTournament guard check failed');
      return;
    }
    const currentGS = gameStateRef.current;
    try {
      sdk.startGame();
    } catch {}

    const hostId = resolveHostId(roster);
    const reconciled = reconcileRoomSlots(
      roster,
      hostId,
      slotConfigRef.current,
      slotAssignmentsRef.current,
      kickedPlayerIdsRef.current,
    );
    slotAssignmentsRef.current = reconciled;
    setSlotAssignments(reconciled);

    const activePlayerIds = getEnabledActivePlayerIds(
      hostId,
      slotConfigRef.current,
      reconciled,
    );
    const enabledMaxSlots =
      1 +
      (slotConfigRef.current.slot2Enabled ? 1 : 0) +
      (slotConfigRef.current.slot3Enabled ? 1 : 0);
    maxActivePlayersRef.current = Math.max(1, enabledMaxSlots);

    const kickedSet = new Set(kickedPlayerIdsRef.current);
    const activeSet = new Set(activePlayerIds);
    const queue = roster
      .filter((p) => !activeSet.has(p.playerId) && !kickedSet.has(p.playerId))
      .map((p) => p.playerId);

    roundActivePlayerIdsRef.current = [...activePlayerIds];

    const initialStandings: Record<string, number> = {};
    activePlayerIds.forEach((id) => (initialStandings[id] = 0));
    queue.forEach((id) => (initialStandings[id] = 0));

    const initialScores: Record<string, number> = {};
    activePlayerIds.forEach((id) => (initialScores[id] = 0));

    const maxRounds = customRounds !== null ? customRounds : getDefaultRounds();

    let initGameState: T = {
      ...currentGS,
      status: 'PLAYING',
      tick: currentGS.tick + 1,
      round: 1,
      maxRounds,
      activePlayerIds,
      queue,
      forfeitedPlayerIds: [],
      scores: initialScores,
      winnerId: null,
      standings: initialStandings,
      tournamentWinnerId: null,
      isForfeit: false,
      forfeiterId: null,
      slotConfig: {...slotConfigRef.current},
      slotAssignments: {...reconciled},
      kickedPlayerIds: [...kickedPlayerIdsRef.current],
    };

    if (onInitRound) {
      const customInit = onInitRound(true, initGameState);
      if (customInit) {
        initGameState = {...initGameState, ...customInit};
      }
    }

    gameStateRef.current = initGameState;
    setGameState(initGameState);
    setAppScreen('PLAYING');

    console.log(
      '[useTournament] Broadcasting initial STATE_SYNC:',
      initGameState,
    );
    lastSentStateRef.current = JSON.parse(JSON.stringify(initGameState));
    try {
      sdk.sendGameEvent({
        type: SyncEventType.STATE_SYNC,
        gameId: gameIdRef.current,
        lobbyId: lobbyIdRef.current,
        round: initGameState.round,
        tick: initGameState.tick,
        payload: JSON.stringify({...initGameState, _full: true}),
      });
    } catch {}
  }, [players, sdk, customRounds, getDefaultRounds, onInitRound, setAppScreen]);

  // ==========================================
  // 2. NEXT ROUND INITIALIZATION (HOST)
  // ==========================================
  const startNextRound = useCallback(() => {
    console.log('[useTournament] startNextRound invoked');
    if (!isHostRef.current || !sdk) return;

    const currentGS = gameStateRef.current;
    roundActivePlayerIdsRef.current = [...currentGS.activePlayerIds];
    let nextGameState: T = {
      ...currentGS,
      status: 'PLAYING',
      tick: currentGS.tick + 1,
      scores: currentGS.activePlayerIds.reduce(
        (acc, id) => ({...acc, [id]: 0}),
        {},
      ),
      winnerId: null,
      isForfeit: false,
      forfeiterId: null,
      forfeitedPlayerIds: [],
    };

    if (onInitRound) {
      const customInit = onInitRound(false, nextGameState);
      if (customInit) {
        nextGameState = {...nextGameState, ...customInit};
      }
    }

    gameStateRef.current = nextGameState;
    setGameState(nextGameState);
    setAppScreen('PLAYING');

    console.log(
      '[useTournament] Broadcasting next round STATE_SYNC:',
      nextGameState,
    );
    lastSentStateRef.current = JSON.parse(JSON.stringify(nextGameState));
    sdk.sendGameEvent({
      type: SyncEventType.STATE_SYNC,
      gameId: gameIdRef.current,
      lobbyId: lobbyIdRef.current,
      round: nextGameState.round,
      tick: nextGameState.tick,
      payload: JSON.stringify({...nextGameState, _full: true}),
    });
  }, [sdk, onInitRound, setAppScreen]);

  // ==========================================
  // 3. MATCH CONCLUSION & PODIUM / QUEUE ROTATION (HOST)
  // ==========================================
  const hostEndMatch = useCallback(
    (
      winnerId: string | null,
      matchOptions?: {isForfeit?: boolean; forfeiterId?: string},
    ) => {
      console.log(
        '[useTournament] hostEndMatch called for winnerId:',
        winnerId,
        matchOptions,
      );
      if (!isHostRef.current || !sdk || !lobbyIdRef.current) return;

      const currentGS = gameStateRef.current;
      const isForfeit = matchOptions?.isForfeit ?? false;

      const nextStandings = {...currentGS.standings};

      if (winnerId && winnerId !== 'DRAW') {
        nextStandings[winnerId] = (nextStandings[winnerId] || 0) + 1;
        console.log(
          '[useTournament] Reporting score and complete triggers to SDK. Standing:',
          nextStandings[winnerId],
          'Round:',
          currentGS.round,
        );
        sdk.scoreUpdated({
          value: nextStandings[winnerId],
          level: String(currentGS.round),
        });
      }
      sdk.levelComplete(currentGS.round);

      let nextActivePlayerIds = [...currentGS.activePlayerIds];
      let nextQueue = [...currentGS.queue];
      const targetActiveCount = maxActivePlayersRef.current;

      // Defensively obtain the participants who entered this round.
      // If game logic filtered currentGS.activePlayerIds during gameplay (e.g. on player death),
      // roundActivePlayerIdsRef preserves the full roster that entered the round.
      const roundParticipants =
        roundActivePlayerIdsRef.current.length > 0
          ? roundActivePlayerIdsRef.current
          : currentGS.activePlayerIds;

      let loserId =
        matchOptions?.forfeiterId ||
        roundParticipants.find((id) => id !== winnerId);

      const forfeitedPlayerIds = isForfeit && loserId ? [loserId] : [];

      if (loserId) {
        // Loser or forfeiter rotates to the end of the queue (never eliminated forever)
        nextQueue.push(loserId);
      }

      // Retain the remaining active participant(s) (e.g. winner)
      nextActivePlayerIds = roundParticipants.filter((id) => id !== loserId);

      // Pull next challenger(s) from front of the queue to seat the next match
      while (
        nextQueue.length > 0 &&
        nextActivePlayerIds.length < targetActiveCount
      ) {
        const nextChallenger = nextQueue.shift();
        if (nextChallenger) {
          nextActivePlayerIds.push(nextChallenger);
        }
      }

      // Check if tournament is complete:
      // Support 1-player solo rooms (when J2 & J3 are removed) as well as 2-3 player rooms.
      const availablePlayers = playersRef?.current?.length
        ? playersRef.current
        : players;
      const nonKickedCount = availablePlayers.filter(
        (p) => !kickedPlayerIdsRef.current.includes(p.playerId),
      ).length;
      const isSoloMatch = roundParticipants.length <= 1;
      const hasEnoughActivePlayers = isSoloMatch
        ? nextActivePlayerIds.length >= 1 && !isForfeit
        : nonKickedCount >= 2;
      const isTournamentOver =
        currentGS.round >= currentGS.maxRounds || !hasEnoughActivePlayers;
      let tournamentWinnerId: string | null = null;

      if (isTournamentOver) {
        if (!hasEnoughActivePlayers && nextActivePlayerIds.length > 0) {
          tournamentWinnerId = nextActivePlayerIds[0];
        } else {
          let maxWins = -1;
          let bestPlayerId: string | null = null;
          let isTie = false;

          Object.entries(nextStandings).forEach(([playerId, wins]) => {
            if (wins > maxWins) {
              maxWins = wins;
              bestPlayerId = playerId;
              isTie = false;
            } else if (wins === maxWins) {
              isTie = true;
            }
          });

          tournamentWinnerId = isTie ? 'TIE' : bestPlayerId;
        }
      }

      let nextGameState: T = {
        ...currentGS,
        status: 'PODIUM',
        tick: currentGS.tick + 1,
        round: isTournamentOver ? currentGS.round : currentGS.round + 1,
        maxRounds: currentGS.maxRounds,
        activePlayerIds: nextActivePlayerIds,
        queue: nextQueue,
        forfeitedPlayerIds,
        winnerId,
        standings: nextStandings,
        tournamentWinnerId,
        isForfeit,
        forfeiterId: matchOptions?.forfeiterId || null,
      };

      if (onResetMatch) {
        const customReset = onResetMatch();
        if (customReset) {
          nextGameState = {...nextGameState, ...customReset};
        }
      }

      gameStateRef.current = nextGameState;
      setGameState(nextGameState);
      setAppScreen('PODIUM');

      console.log(
        `[useTournament] Broadcasting PODIUM STATE_SYNC:`,
        nextGameState,
      );
      lastSentStateRef.current = JSON.parse(JSON.stringify(nextGameState));
      sdk.sendGameEvent({
        type: SyncEventType.STATE_SYNC,
        gameId: gameIdRef.current,
        lobbyId: lobbyIdRef.current,
        round: nextGameState.round,
        tick: nextGameState.tick,
        payload: JSON.stringify({...nextGameState, _full: true}),
      });
    },
    [sdk, onResetMatch, setAppScreen],
  );
  useEffect(() => {
    hostEndMatchRef.current = hostEndMatch;
  }, [hostEndMatch]);

  // ==========================================
  // 4. TOURNAMENT RESTART & LOBBY MANAGEMENT
  // ==========================================
  const restartTournament = useCallback(() => {
    if (!isHostRef.current || !sdk) return;

    roundActivePlayerIdsRef.current = [];
    kickedPlayerIdsRef.current = [];
    setKickedPlayerIds([]);
    lastRemovedFromSlotRef.current = {};

    let resetGameState: T = {
      ...(initialCustomState as any),
      status: 'LOBBY',
      tick: gameStateRef.current.tick + 1,
      round: 1,
      maxRounds: gameStateRef.current.maxRounds,
      activePlayerIds: [],
      queue: [],
      forfeitedPlayerIds: [],
      scores: {},
      winnerId: null,
      standings: {},
      tournamentWinnerId: null,
      isForfeit: false,
      forfeiterId: null,
      slotConfig: {...slotConfigRef.current},
      slotAssignments: {...slotAssignmentsRef.current},
      kickedPlayerIds: [],
    };

    if (onResetMatch) {
      const customReset = onResetMatch();
      if (customReset) {
        resetGameState = {...resetGameState, ...customReset};
      }
    }

    gameStateRef.current = resetGameState;
    setGameState(resetGameState);
    setAppScreen('LOBBY');

    console.log(
      '[useTournament] Broadcasting LOBBY_SYNC restart:',
      resetGameState,
    );
    lastSentStateRef.current = JSON.parse(JSON.stringify(resetGameState));
    sdk.sendGameEvent({
      type: 'LOBBY_SYNC',
      gameId: gameIdRef.current,
      lobbyId: lobbyIdRef.current,
      payload: JSON.stringify(resetGameState),
    });
  }, [sdk, initialCustomState, onResetMatch, setAppScreen]);

    const endLobby = useCallback(() => {
    if (sdk && lobbyIdRef.current && myPlayerIdRef.current) {
      try {
        sdk.updatePlayerPresence(lobbyIdRef.current, 'LEAVE');
      } catch {}
    }
    setAppScreen('BOOT');
  }, [sdk, setAppScreen]);

  const returnToLobby = useCallback(() => {
    setAppScreen('LOBBY');
  }, [setAppScreen]);

  const handleForfeit = useCallback(() => {
    const myId = myPlayerIdRef.current;
    if (!myId) return;

    if (isHostRef.current) {
      const currentGS = gameStateRef.current;
      if (currentGS.status !== 'PLAYING') return;

      const remainingActive = currentGS.activePlayerIds.filter(
        (id) => id !== myId,
      );

      if (onForfeit) {
        const forfeitPatch = onForfeit(myId, remainingActive, currentGS);
        if (forfeitPatch) {
          const patched = {...currentGS, ...forfeitPatch};
          gameStateRef.current = patched;
          setGameState(patched);
        }
      }

      let winner: string | null = null;
      if (remainingActive.length === 1) {
        winner = remainingActive[0];
      } else if (remainingActive.length > 1) {
        let maxScore = -Infinity;
        let isTie = false;
        for (const id of remainingActive) {
          const s = currentGS.scores?.[id] ?? 0;
          if (s > maxScore) {
            maxScore = s;
            winner = id;
            isTie = false;
          } else if (s === maxScore) {
            isTie = true;
          }
        }
        if (isTie) winner = null;
      }

      hostEndMatchRef.current?.(winner, {
        isForfeit: true,
        forfeiterId: myId,
      });
    } else {
      if (sdk && lobbyIdRef.current) {
        sdk.sendGameEvent({
          type: 'FORFEIT_MATCH',
          gameId: gameIdRef.current,
          lobbyId: lobbyIdRef.current,
          payload: JSON.stringify({senderId: myId}),
        });
      }
    }
  }, [sdk, onForfeit]);

  // ==========================================
  // 5. INCOMING NETWORK EVENT DISPATCHER
  // ==========================================
  const handleTournamentEvent = useCallback(
    (event: any) => {
      console.log(
        '[useTournament] handleTournamentEvent received:',
        event.type,
      );
      let payload: any = {};
      try {
        payload = JSON.parse(event.payload);
      } catch (e) {}
      const senderId = event.from || payload.senderId;

      if (isHostRef.current) {
        if (event.type === 'FORFEIT_MATCH' && senderId) {
          const currentGS = gameStateRef.current;
          if (currentGS.status === 'PLAYING') {
            if (currentGS.activePlayerIds.includes(senderId)) {
              const remainingActive = currentGS.activePlayerIds.filter(
                (id) => id !== senderId,
              );
              if (onForfeit) {
                const forfeitPatch = onForfeit(
                  senderId,
                  remainingActive,
                  currentGS,
                );
                if (forfeitPatch) {
                  const patched = {...currentGS, ...forfeitPatch};
                  gameStateRef.current = patched;
                  setGameState(patched);
                }
              }
              let winner: string | null = null;
              if (remainingActive.length === 1) {
                winner = remainingActive[0];
              } else if (remainingActive.length > 1) {
                let maxScore = -Infinity;
                let isTie = false;
                for (const id of remainingActive) {
                  const s = currentGS.scores?.[id] ?? 0;
                  if (s > maxScore) {
                    maxScore = s;
                    winner = id;
                    isTie = false;
                  } else if (s === maxScore) {
                    isTie = true;
                  }
                }
                if (isTie) winner = null;
              }
              hostEndMatchRef.current?.(winner, {
                isForfeit: true,
                forfeiterId: senderId,
              });
            }
          }
          return;
        }
      } else {
        if (event.type === SyncEventType.STATE_SYNC) {
          // Discard out-of-order packets
          if (payload.tick < gameStateRef.current.tick) {
            console.warn(
              `[useTournament] Dropping out-of-order STATE_SYNC: ${payload.tick} < ${gameStateRef.current.tick}`,
            );
            return;
          }

          let nextState: T;
          if (payload._full) {
            const {_full, ...cleanState} = payload;
            nextState = cleanState as T;
          } else {
            nextState = mergeGameStateDiff(gameStateRef.current, payload);
          }

          const prevState = gameStateRef.current;
          gameStateRef.current = nextState;
          setGameState(nextState);

          if (nextState.slotConfig) {
            slotConfigRef.current = nextState.slotConfig;
            setSlotConfig(nextState.slotConfig);
          }
          if (nextState.slotAssignments) {
            slotAssignmentsRef.current = nextState.slotAssignments;
            setSlotAssignments(nextState.slotAssignments);
          }
          if (Array.isArray(nextState.kickedPlayerIds)) {
            kickedPlayerIdsRef.current = nextState.kickedPlayerIds;
            setKickedPlayerIds(nextState.kickedPlayerIds);
          }

          if (onStateSyncRef.current) {
            onStateSyncRef.current(payload, prevState);
          }

          const myId = myPlayerIdRef.current;
          const isKickedNow =
            !!myId && !!nextState.kickedPlayerIds?.includes(myId);
          const wasKickedBefore =
            !!myId && !!prevState.kickedPlayerIds?.includes(myId);

          if (isKickedNow) {
            if (!wasKickedBefore || appScreenRef.current !== 'LOBBY') {
              onKickedByHostRef.current?.();
            }
            if (appScreenRef.current !== 'LOBBY') {
              setAppScreen('LOBBY');
            }
            return;
          }

          // Map game status to UI screen
          if (payload.status) {
            let targetScreen: 'LOBBY' | 'PLAYING' | 'PODIUM' | null = null;
            if (payload.status === 'LOBBY') {
              targetScreen = 'LOBBY';
            } else if (payload.status === 'PLAYING') {
              targetScreen = 'PLAYING';
            } else if (payload.status === 'PODIUM') {
              targetScreen = 'PODIUM';
            }

            if (targetScreen && appScreenRef.current !== targetScreen) {
              console.log(
                `[useTournament] Transitioning appScreen to ${targetScreen} on STATE_SYNC`,
              );
              setAppScreen(targetScreen);
            }
          }
          return;
        } else if (event.type === 'LOBBY_CONFIG_SYNC') {
          if (payload.customRounds !== undefined) {
            setCustomRounds(payload.customRounds);
          }
          if (payload.slotConfig) {
            slotConfigRef.current = payload.slotConfig;
            setSlotConfig(payload.slotConfig);
          }
          if (payload.slotAssignments) {
            slotAssignmentsRef.current = payload.slotAssignments;
            setSlotAssignments(payload.slotAssignments);
          }
          if (Array.isArray(payload.kickedPlayerIds)) {
            const myId = myPlayerIdRef.current;
            const prevKicked = kickedPlayerIdsRef.current;
            kickedPlayerIdsRef.current = payload.kickedPlayerIds;
            setKickedPlayerIds(payload.kickedPlayerIds);
            if (
              myId &&
              payload.kickedPlayerIds.includes(myId) &&
              !prevKicked.includes(myId)
            ) {
              onKickedByHostRef.current?.();
            }
          }
          return;
        } else if (event.type === 'LOBBY_SYNC') {
          gameStateRef.current = payload;
          setGameState(payload);
          setAppScreen('LOBBY');
          return;
        }
      }

      // Delegate any remaining custom events (e.g. INPUT_SYNC, WEBRTC_STATS) to client handler
      if (onCustomGameEventRef.current) {
        onCustomGameEventRef.current(event, payload, senderId);
      }
    },
    [onForfeit, setAppScreen],
  );

  // Hook up event dispatcher to SDK via onGameEventRef if provided
  useEffect(() => {
    if (onGameEventRef) {
      onGameEventRef.current = handleTournamentEvent;
    }
  }, [handleTournamentEvent, onGameEventRef]);

  return {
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
    returnToLobby,
    handleForfeit,
    handleTournamentEvent,
  };
}
