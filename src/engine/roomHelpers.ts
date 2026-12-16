import type { GroupGameMode, RestaurantCardDTO } from '../types/restaurant.dto';
import type {
  Cake531State,
  CreateRoomInput,
  GroupDecisionResult,
  GroupRankingEntry,
  RoomFallbackReason,
  RoomParticipantPublic,
  RoomPublicState,
  RoomWheelSpinState,
} from '../types/room.dto';
import { ROOM_MAX_PARTICIPANTS, ROOM_TTL_MS } from '../types/room.dto';
import { spinScapegoatWheel } from './decisionEngine';
import { clampCandidateCount, sliceWrappedCandidates } from './filterEngine';
import {
  createCake531State,
  resolveGroupWheelFallback,
  selectGroupGameMode,
} from './groupEngine';

export function recomputeRoomCounts(state: RoomPublicState): RoomPublicState {
  const sortedParticipants = [...state.participants].sort(
    (a, b) => a.seatNumber - b.seatNumber,
  );
  return {
    ...state,
    participants: sortedParticipants,
    totalCount: sortedParticipants.length,
    vetoSubmittedCount: sortedParticipants.filter((p) => p.hasSubmittedVeto).length,
    votedCount: sortedParticipants.filter((p) => p.hasSubmittedVote).length,
  };
}

export function buildNewRoomPublicState(
  roomCode: string,
  input: CreateRoomInput,
  now: number,
): RoomPublicState {
  const hostParticipant: RoomParticipantPublic = {
    guestToken: input.hostToken,
    seatNumber: 1,
    isHost: true,
    joinedAt: now,
    hasSubmittedVeto: false,
    hasSubmittedVote: false,
  };
  return recomputeRoomCounts({
    roomCode,
    status: 'lobby',
    hostToken: input.hostToken,
    createdAt: now,
    expiresAt: now + ROOM_TTL_MS,
    maxParticipants: ROOM_MAX_PARTICIPANTS,
    origin: input.origin,
    travelMode: input.travelMode,
    gameMode: null,
    participants: [hostParticipant],
    vetoSubmittedCount: 0,
    votedCount: 0,
    totalCount: 1,
    candidates: [],
    eligiblePool: [],
    candidateLimit: clampCandidateCount(input.candidateLimit),
    batchOffset: 0,
    cake531: null,
    fallbackReason: null,
    wheelSpin: null,
    result: null,
  });
}

export function buildJoinedGuestParticipant(
  participants: readonly RoomParticipantPublic[],
  guestToken: string,
  now: number,
): RoomParticipantPublic {
  const maxSeat = participants.reduce((max, p) => Math.max(max, p.seatNumber), 0);
  return {
    guestToken,
    seatNumber: maxSeat + 1,
    isHost: false,
    joinedAt: now,
    hasSubmittedVeto: false,
    hasSubmittedVote: false,
  };
}

export function buildRestartedRoomState(state: RoomPublicState): RoomPublicState {
  return recomputeRoomCounts({
    ...state,
    status: 'lobby',
    gameMode: null,
    candidates: [],
    eligiblePool: [],
    batchOffset: 0,
    cake531: null,
    fallbackReason: null,
    wheelSpin: null,
    result: null,
    participants: state.participants.map((p) => ({
      ...p,
      hasSubmittedVeto: false,
      hasSubmittedVote: false,
    })),
  });
}

export const DEFAULT_GROUP_SPIN_DURATION_MS = 2200;

export function createRoomWheelSpin(
  candidates: readonly RestaurantCardDTO[],
  rng: () => number = Math.random,
  nowMs: number = Date.now(),
  durationMs: number = DEFAULT_GROUP_SPIN_DURATION_MS,
): RoomWheelSpinState | null {
  const spin = spinScapegoatWheel(candidates, rng);
  if (!spin) {
    return null;
  }
  const suffix = Math.floor(Math.min(0.999999, Math.max(0, rng())) * 1_000_000);
  return {
    spinId: `spin-${nowMs}-${suffix}`,
    winnerId: spin.chosen.id,
    blameMessage: spin.blameMessage,
    startedAt: nowMs,
    durationMs,
  };
}

export function resolveRoomSpinResult(
  candidates: readonly RestaurantCardDTO[],
  wheelSpin: RoomWheelSpinState | null,
  fallbackReason: RoomFallbackReason,
  totalBallotsCounted: number = 0,
  rng: () => number = Math.random,
  nowMs: number = Date.now(),
): GroupDecisionResult | null {
  if (wheelSpin) {
    const lockedWinner = candidates.find((item) => item.id === wheelSpin.winnerId);
    if (lockedWinner) {
      const rankings: GroupRankingEntry[] = [
        { restaurant: lockedWinner, totalStars: 0, rank: 1 },
      ];
      let rank = 2;
      for (const item of candidates) {
        if (item.id === lockedWinner.id) {
          continue;
        }
        rankings.push({ restaurant: item, totalStars: 0, rank });
        rank += 1;
      }
      return {
        winner: lockedWinner,
        rankings,
        method: 'wheel_fallback',
        blameMessage: wheelSpin.blameMessage,
        fallbackReason,
        totalBallotsCounted,
        resolvedAt: nowMs,
      };
    }
  }

  return resolveGroupWheelFallback(
    candidates,
    fallbackReason,
    undefined,
    totalBallotsCounted,
    rng,
    nowMs,
  );
}

export interface RecomputeRoomBatchParams {
  eligiblePool: readonly RestaurantCardDTO[];
  currentLimit: number;
  currentOffset: number;
  currentGameMode: GroupGameMode | null;
  participants: readonly { guestToken: string }[];
  config: { candidateLimit?: number; nextBatch?: boolean };
}

export interface RecomputeRoomBatchResult {
  candidateLimit: number;
  batchOffset: number;
  candidates: RestaurantCardDTO[];
  gameMode: GroupGameMode;
  cake531: Cake531State | null;
  shouldResetVotes: boolean;
}

export function recomputeRoomCandidateBatch(
  params: RecomputeRoomBatchParams,
): RecomputeRoomBatchResult {
  const candidateLimit =
    params.config.candidateLimit !== undefined
      ? clampCandidateCount(params.config.candidateLimit)
      : clampCandidateCount(params.currentLimit);

  const poolLength = params.eligiblePool.length;
  const batchOffset =
    params.config.nextBatch && poolLength > 0
      ? (params.currentOffset + candidateLimit) % poolLength
      : 0;

  const candidates = sliceWrappedCandidates(
    params.eligiblePool,
    batchOffset,
    candidateLimit,
  );

  const gameMode: GroupGameMode =
    params.currentGameMode === 'wheel_fallback' && candidates.length > 0
      ? 'wheel_fallback'
      : selectGroupGameMode(params.participants.length, candidates.length);

  const cake531 =
    gameMode === 'cake_531' && params.participants.length >= 2
      ? createCake531State(
          candidates,
          params.participants[0].guestToken,
          params.participants[1].guestToken,
        )
      : null;

  return {
    candidateLimit,
    batchOffset,
    candidates,
    gameMode,
    cake531,
    shouldResetVotes: gameMode !== 'wheel_fallback',
  };
}
