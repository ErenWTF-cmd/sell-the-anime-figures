// tslint:disable
/* eslint-disable */
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {usePlaygroundMultiplayer} from './usePlaygroundMultiplayer';

/**
 * @fileoverview Hook for managing Playground SDK and multiplayer lobby lifecycle.
 * Encapsulates SDK initialization, lobby discovery/creation retry loops,
 * player presence events, and local player identification.
 */

export interface Player {
  playerId: string;
  name?: string;
  displayName?: string;
  isHost?: boolean;
  is_host?: boolean;
  isCurrentPlayer?: boolean;
  is_current_player?: boolean;
  avatarUrl?: string;
}

export interface UseMultiplayerLobbyOptions {
  onGameEvent?: (event: any) => void;
  onLobbyJoined?: (lobbyId: string, players: Player[], isHost: boolean) => void;
}

export function useMultiplayerLobby(options?: UseMultiplayerLobbyOptions) {
  const {sdk, isReady, onGameEventRef, onPresenceEventRef, onLobbyStatusRef} =
    usePlaygroundMultiplayer();

  // Connection State
  const [lobbyId, setLobbyId] = useState<string | null>(null);
  const [isHost, setIsHost] = useState(false);
  const [myPlayerId, setMyPlayerId] = useState<string | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [networkStatus, setNetworkStatus] = useState('INIT'); // INIT, CONNECTING, CONNECTED, ERROR
  const [joinError, setJoinError] = useState<string | null>(null);
  const isOnlineProduction =
    typeof window !== 'undefined' &&
    !(window as any).__PLAYGROUND_MULTIPLAYER__;

  // Stable references for high-frequency loops & async event listeners
  const lobbyIdRef = useRef<string | null>(null);
  const isHostRef = useRef(false);
  const myPlayerIdRef = useRef<string | null>(null);
  const playersRef = useRef<Player[]>([]);

  useEffect(() => {
    isHostRef.current = isHost;
  }, [isHost]);

  useEffect(() => {
    myPlayerIdRef.current = myPlayerId;
  }, [myPlayerId]);

  useEffect(() => {
    playersRef.current = players;
  }, [players]);

  const onGameEventCallbackRef = useRef(options?.onGameEvent);
  useEffect(() => {
    onGameEventCallbackRef.current = options?.onGameEvent;
  }, [options?.onGameEvent]);

  const onLobbyJoinedRef = useRef(options?.onLobbyJoined);
  useEffect(() => {
    onLobbyJoinedRef.current = options?.onLobbyJoined;
  }, [options?.onLobbyJoined]);

  // Refresh lobby participants & local player status
  const refreshLobbyData = useCallback(
    (targetLobbyId?: string) => {
      const activeLobbyId = targetLobbyId || lobbyIdRef.current;
      if (!sdk || !activeLobbyId) return;
      try {
        sdk.getLobby((info: any) => {
          if (!info?.players) return;
          setPlayers(info.players);

          const local = info.players.find(
            (p: any) => p.is_current_player || p.isCurrentPlayer,
          );
          if (local) {
            setMyPlayerId(local.playerId);
            const host = !!(local.is_host || local.isHost);
            setIsHost(host);
            setNetworkStatus(`CONNECTED ${host ? '(Host)' : '(Client)'}`);
            onLobbyJoinedRef.current?.(activeLobbyId, info.players, host);
          }
        }, activeLobbyId);
      } catch {
        setNetworkStatus('ERROR');
      }
    },
    [sdk],
  );

  // Discovery & Fallback creation polling loop
  useEffect(() => {
    if (!sdk || !isReady) return;
    setNetworkStatus('CONNECTING');

    let attempts = 0;
    const urlParams =
      typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search)
        : null;
    const requestedLobbyId =
      urlParams?.get('lobbyId')?.trim() ||
      urlParams?.get('room')?.trim() ||
      undefined;

    const tryConnect = () => {
      attempts++;
      const tid = setTimeout(() => {
        if (attempts < 4) {
          tryConnect();
        } else {
          createFallback();
        }
      }, 1500);

      try {
        const handleLobbyInfo = (info: any) => {
          clearTimeout(tid);
          if (info?.lobbyId) {
            lobbyIdRef.current = info.lobbyId;
            setLobbyId(info.lobbyId);
            sdk.updatePlayerPresence(info.lobbyId, 'JOIN');
            refreshLobbyData(info.lobbyId);
          } else if (attempts < 4) {
            setTimeout(tryConnect, 800);
          } else {
            createFallback();
          }
        };
        if (requestedLobbyId) {
          sdk.getLobby(handleLobbyInfo, requestedLobbyId);
        } else {
          sdk.getLobby(handleLobbyInfo);
        }
      } catch (e) {
        clearTimeout(tid);
        if (attempts < 4) setTimeout(tryConnect, 800);
      }
    };

    const createFallback = () => {
      try {
        sdk.createLobby((info: any) => {
          if (info?.lobbyId) {
            lobbyIdRef.current = info.lobbyId;
            setLobbyId(info.lobbyId);
            try {
              sdk.updatePlayerPresence(info.lobbyId, 'JOIN');
            } catch {}
            refreshLobbyData(info.lobbyId);
          } else {
            setNetworkStatus('ERROR');
          }
        });
      } catch {
        setNetworkStatus('ERROR');
      }
    };

    setTimeout(tryConnect, 200);
  }, [sdk, isReady, refreshLobbyData]);

  // Hook up event callbacks to SDK
  const handlePresenceEvent = useCallback(() => {
    if (lobbyIdRef.current) refreshLobbyData(lobbyIdRef.current);
  }, [refreshLobbyData]);

  const handleLobbyStatus = useCallback((status: any) => {
    console.log('[useMultiplayerLobby] Lobby status event:', status);
  }, []);

  useEffect(() => {
    onPresenceEventRef.current = handlePresenceEvent;
    onLobbyStatusRef.current = handleLobbyStatus;
  }, [
    handlePresenceEvent,
    handleLobbyStatus,
    onPresenceEventRef,
    onLobbyStatusRef,
  ]);

  useEffect(() => {
    if (options?.onGameEvent) {
      onGameEventRef.current = (event: any) => {
        onGameEventCallbackRef.current?.(event);
      };
    }
  }, [options?.onGameEvent, onGameEventRef]);

  // Join an existing online room by Lobby ID / Invite Code via Playground SDK
  const joinLobbyByCode = useCallback(
    (rawCode: string): Promise<boolean> => {
      const cleaned = rawCode.trim().replace(/^#/, '');
      if (!sdk || !cleaned) {
        setJoinError('Ingresa un código o ID de sala válido.');
        return Promise.resolve(false);
      }
      setJoinError(null);
      setNetworkStatus('CONNECTING');
      return new Promise<boolean>((resolve) => {
        let settled = false;
        const timeout = setTimeout(() => {
          if (!settled) {
            settled = true;
            setJoinError('No se encontró esa sala online. Verifica el código.');
            setNetworkStatus(
              lobbyIdRef.current
                ? `CONNECTED ${isHostRef.current ? '(Host)' : '(Client)'}`
                : 'ERROR',
            );
            resolve(false);
          }
        }, 3000);

        try {
          if (lobbyIdRef.current && lobbyIdRef.current !== cleaned) {
            try {
              sdk.updatePlayerPresence(lobbyIdRef.current, 'LEAVE');
            } catch {}
          }
          sdk.getLobby((info: any) => {
            if (settled) return;
            clearTimeout(timeout);
            if (info?.lobbyId) {
              settled = true;
              lobbyIdRef.current = info.lobbyId;
              setLobbyId(info.lobbyId);
              sdk.updatePlayerPresence(info.lobbyId, 'JOIN');
              refreshLobbyData(info.lobbyId);
              resolve(true);
            } else {
              settled = true;
              setJoinError(
                'Sala no encontrada. Asegúrate de copiar el ID/código de tu amigo.',
              );
              setNetworkStatus(
                lobbyIdRef.current
                  ? `CONNECTED ${isHostRef.current ? '(Host)' : '(Client)'}`
                  : 'ERROR',
              );
              resolve(false);
            }
          }, cleaned);
        } catch {
          clearTimeout(timeout);
          if (!settled) {
            settled = true;
            setJoinError('Error al conectar con la sala online.');
            resolve(false);
          }
        }
      });
    },
    [sdk, refreshLobbyData],
  );

  // Create a brand new online room as Host
  const createNewLobby = useCallback(() => {
    if (!sdk) return;
    setJoinError(null);
    setNetworkStatus('CONNECTING');
    if (lobbyIdRef.current) {
      try {
        sdk.updatePlayerPresence(lobbyIdRef.current, 'LEAVE');
      } catch {}
    }
    try {
      sdk.createLobby((info: any) => {
        if (info?.lobbyId) {
          lobbyIdRef.current = info.lobbyId;
          setLobbyId(info.lobbyId);
          sdk.updatePlayerPresence(info.lobbyId, 'JOIN');
          refreshLobbyData(info.lobbyId);
        } else {
          setNetworkStatus('ERROR');
        }
      });
    } catch {
      setNetworkStatus('ERROR');
    }
  }, [sdk, refreshLobbyData]);

  // Player Name Resolver Helper
  const getPlayerName = useCallback(
    (id: string | null | undefined): string => {
      if (!id) return 'Esperando...';
      const player = players.find((p) => p.playerId === id);
      return player
        ? player.displayName || player.name || id.substring(0, 5)
        : 'Esperando...';
    },
    [players],
  );

  return {
    sdk,
    isSdkReady: isReady,
    lobbyId,
    lobbyIdRef,
    isHost,
    isHostRef,
    myPlayerId,
    myPlayerIdRef,
    players,
    playersRef,
    networkStatus,
    setNetworkStatus,
    isOnlineProduction,
    joinError,
    setJoinError,
    joinLobbyByCode,
    createNewLobby,
    refreshLobbyData,
    getPlayerName,
    onGameEventRef,
  };
}
