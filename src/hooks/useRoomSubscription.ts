import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  createAnonymousGuestToken,
  createDefaultRoomRepository,
  type RoomRepository,
} from '../api/roomRepository';
import { isRoomExpired, normalizeRoomCode } from '../engine/groupEngine';
import type {
  FilterCriteria,
  GeoPoint,
  RestaurantCardDTO,
  TravelMode,
} from '../types/restaurant.dto';
import type {
  ParticipantStarVote,
  ParticipantVetoPayload,
  RoomPublicState,
  RoomSnapshotView,
} from '../types/room.dto';

export interface UseRoomSubscriptionOptions {
  repository?: RoomRepository;
  guestToken?: string;
  roomCode?: string;
}

export interface UseRoomSubscriptionResult {
  guestToken: string;
  activeRoomCode: string | null;
  isLiveFirebase: boolean;
  loading: boolean;
  error: string | null;
  snapshot: RoomSnapshotView | null;
  createRoom: (
    origin: GeoPoint,
    travelMode: TravelMode,
    candidateLimit?: number,
  ) => Promise<RoomPublicState | null>;
  joinRoom: (roomCode: string) => Promise<RoomPublicState | null>;
  leaveRoom: () => Promise<void>;
  startVeto: () => Promise<RoomPublicState | null>;
  submitVeto: (veto: ParticipantVetoPayload) => Promise<RoomPublicState | null>;
  advanceToVoting: (
    restaurants: readonly RestaurantCardDTO[],
    baseCriteria?: FilterCriteria,
  ) => Promise<RoomPublicState | null>;
  updateCandidateConfig: (config: {
    candidateLimit?: number;
    nextBatch?: boolean;
  }) => Promise<RoomPublicState | null>;
  switchToWheelMode: () => Promise<RoomPublicState | null>;
  startWheelSpin: () => Promise<RoomPublicState | null>;
  submitCake531Shortlist: (
    selectedIds: readonly string[],
  ) => Promise<RoomPublicState | null>;
  submitCake531FinalPick: (winnerId: string) => Promise<RoomPublicState | null>;
  submitStarVote: (vote: ParticipantStarVote) => Promise<RoomPublicState | null>;
  settleRoom: () => Promise<RoomPublicState | null>;
  spinFallbackWheel: () => Promise<RoomPublicState | null>;
  restartRoom: () => Promise<RoomPublicState | null>;
  clearError: () => void;
}

function toErrorMessage(err: unknown): string {
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return '多人房間同步發生未知錯誤，請稍後再試。';
}

export function useRoomSubscription(
  options?: UseRoomSubscriptionOptions,
): UseRoomSubscriptionResult {
  const defaultRepoBundle = useMemo(() => {
    if (options?.repository) {
      return { repository: options.repository, isLiveFirebase: false };
    }
    return createDefaultRoomRepository();
  }, [options?.repository]);

  const repositoryRef = useRef<RoomRepository>(defaultRepoBundle.repository);
  repositoryRef.current = defaultRepoBundle.repository;

  const guestTokenRef = useRef<string>(
    options?.guestToken ?? createAnonymousGuestToken(),
  );
  if (options?.guestToken) {
    guestTokenRef.current = options.guestToken;
  }
  const guestToken = guestTokenRef.current;

  const [activeRoomCode, setActiveRoomCode] = useState<string | null>(() =>
    options?.roomCode ? normalizeRoomCode(options.roomCode) : null,
  );
  const [roomState, setRoomState] = useState<RoomPublicState | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (options?.roomCode) {
      setActiveRoomCode(normalizeRoomCode(options.roomCode));
    }
  }, [options?.roomCode]);

  useEffect(() => {
    if (!activeRoomCode) {
      setRoomState(null);
      return;
    }

    const unsubscribe = repositoryRef.current.subscribeRoom(
      activeRoomCode,
      (nextRoom, subError) => {
        if (subError) {
          setError(subError.message);
          return;
        }
        setRoomState(nextRoom);
      },
    );

    return () => {
      unsubscribe();
    };
  }, [activeRoomCode, defaultRepoBundle.repository]);

  const snapshot = useMemo<RoomSnapshotView | null>(() => {
    if (!roomState) {
      return null;
    }
    const myParticipant =
      roomState.participants.find((p) => p.guestToken === guestToken) ?? null;
    return {
      room: roomState,
      myParticipant,
      isHost: roomState.hostToken === guestToken,
      isExpired: isRoomExpired(roomState.expiresAt),
      myVetoSubmitted: Boolean(myParticipant?.hasSubmittedVeto),
      myVoteSubmitted: Boolean(myParticipant?.hasSubmittedVote),
    };
  }, [roomState, guestToken]);

  const runAction = useCallback(
    async <T>(action: () => Promise<T>): Promise<T | null> => {
      setLoading(true);
      setError(null);
      try {
        return await action();
      } catch (err) {
        setError(toErrorMessage(err));
        return null;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const runRoomMutation = useCallback(
    async (action: () => Promise<RoomPublicState>): Promise<RoomPublicState | null> => {
      const next = await runAction(action);
      if (next) {
        setRoomState(next);
      }
      return next;
    },
    [runAction],
  );

  const createRoom = useCallback(
    async (origin: GeoPoint, travelMode: TravelMode, candidateLimit?: number) =>
      runAction(async () => {
        const created = await repositoryRef.current.createRoom({
          hostToken: guestToken,
          origin,
          travelMode,
          candidateLimit,
        });
        setActiveRoomCode(created.roomCode);
        setRoomState(created);
        return created;
      }),
    [guestToken, runAction],
  );

  const joinRoom = useCallback(
    async (roomCode: string) =>
      runAction(async () => {
        const normalized = normalizeRoomCode(roomCode);
        const joined = await repositoryRef.current.joinRoom(
          normalized,
          guestToken,
        );
        setActiveRoomCode(joined.roomCode);
        setRoomState(joined);
        return joined;
      }),
    [guestToken, runAction],
  );

  const leaveRoom = useCallback(async () => {
    if (!activeRoomCode) {
      return;
    }
    const targetCode = activeRoomCode;
    await runAction(async () => {
      await repositoryRef.current.leaveRoom(targetCode, guestToken);
      setActiveRoomCode(null);
      setRoomState(null);
    });
  }, [activeRoomCode, guestToken, runAction]);

  const startVeto = useCallback(async () => {
    if (!activeRoomCode) {
      setError('尚未加入任何房間。');
      return null;
    }
    return runRoomMutation(() =>
      repositoryRef.current.startVetoPhase(activeRoomCode, guestToken),
    );
  }, [activeRoomCode, guestToken, runRoomMutation]);

  const submitVeto = useCallback(
    async (veto: ParticipantVetoPayload) => {
      if (!activeRoomCode) {
        setError('尚未加入任何房間。');
        return null;
      }
      return runRoomMutation(() =>
        repositoryRef.current.submitVeto(activeRoomCode, guestToken, veto),
      );
    },
    [activeRoomCode, guestToken, runRoomMutation],
  );

  const advanceToVoting = useCallback(
    async (
      restaurants: readonly RestaurantCardDTO[],
      baseCriteria?: FilterCriteria,
    ) => {
      if (!activeRoomCode) {
        setError('尚未加入任何房間。');
        return null;
      }
      return runRoomMutation(() =>
        repositoryRef.current.advanceToVoting(
          activeRoomCode,
          guestToken,
          restaurants,
          baseCriteria,
        ),
      );
    },
    [activeRoomCode, guestToken, runRoomMutation],
  );

  const updateCandidateConfig = useCallback(
    async (config: { candidateLimit?: number; nextBatch?: boolean }) => {
      if (!activeRoomCode) {
        setError('尚未加入任何房間。');
        return null;
      }
      return runRoomMutation(() =>
        repositoryRef.current.updateCandidateConfig(
          activeRoomCode,
          guestToken,
          config,
        ),
      );
    },
    [activeRoomCode, guestToken, runRoomMutation],
  );

  const switchToWheelMode = useCallback(async () => {
    if (!activeRoomCode) {
      setError('尚未加入任何房間。');
      return null;
    }
    return runRoomMutation(() =>
      repositoryRef.current.switchToWheelMode(activeRoomCode, guestToken),
    );
  }, [activeRoomCode, guestToken, runRoomMutation]);

  const startWheelSpin = useCallback(async () => {
    if (!activeRoomCode) {
      setError('尚未加入任何房間。');
      return null;
    }
    return runRoomMutation(() =>
      repositoryRef.current.startWheelSpin(activeRoomCode, guestToken),
    );
  }, [activeRoomCode, guestToken, runRoomMutation]);

  const submitCake531Shortlist = useCallback(
    async (selectedIds: readonly string[]) => {
      if (!activeRoomCode) {
        setError('尚未加入任何房間。');
        return null;
      }
      return runRoomMutation(() =>
        repositoryRef.current.submitCake531Shortlist(
          activeRoomCode,
          guestToken,
          selectedIds,
        ),
      );
    },
    [activeRoomCode, guestToken, runRoomMutation],
  );

  const submitCake531FinalPick = useCallback(
    async (winnerId: string) => {
      if (!activeRoomCode) {
        setError('尚未加入任何房間。');
        return null;
      }
      return runRoomMutation(() =>
        repositoryRef.current.submitCake531FinalPick(
          activeRoomCode,
          guestToken,
          winnerId,
        ),
      );
    },
    [activeRoomCode, guestToken, runRoomMutation],
  );

  const submitStarVote = useCallback(
    async (vote: ParticipantStarVote) => {
      if (!activeRoomCode) {
        setError('尚未加入任何房間。');
        return null;
      }
      return runRoomMutation(() =>
        repositoryRef.current.submitStarVote(activeRoomCode, guestToken, vote),
      );
    },
    [activeRoomCode, guestToken, runRoomMutation],
  );

  const settleRoom = useCallback(async () => {
    if (!activeRoomCode) {
      setError('尚未加入任何房間。');
      return null;
    }
    return runRoomMutation(() =>
      repositoryRef.current.settleRoom(activeRoomCode, guestToken),
    );
  }, [activeRoomCode, guestToken, runRoomMutation]);

  const spinFallbackWheel = useCallback(async () => {
    if (!activeRoomCode) {
      setError('尚未加入任何房間。');
      return null;
    }
    return runRoomMutation(() =>
      repositoryRef.current.spinFallbackWheel(activeRoomCode, guestToken),
    );
  }, [activeRoomCode, guestToken, runRoomMutation]);

  const restartRoom = useCallback(async () => {
    if (!activeRoomCode) {
      setError('尚未加入任何房間。');
      return null;
    }
    return runRoomMutation(() =>
      repositoryRef.current.restartRoom(activeRoomCode, guestToken),
    );
  }, [activeRoomCode, guestToken, runRoomMutation]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    guestToken,
    activeRoomCode,
    isLiveFirebase: defaultRepoBundle.isLiveFirebase,
    loading,
    error,
    snapshot,
    createRoom,
    joinRoom,
    leaveRoom,
    startVeto,
    submitVeto,
    advanceToVoting,
    updateCandidateConfig,
    switchToWheelMode,
    startWheelSpin,
    submitCake531Shortlist,
    submitCake531FinalPick,
    submitStarVote,
    settleRoom,
    spinFallbackWheel,
    restartRoom,
    clearError,
  };
}
