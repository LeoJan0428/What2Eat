import type { FilterCriteria, RestaurantCardDTO } from '../types/restaurant.dto';
import type {
  CreateRoomInput,
  ParticipantStarVote,
  ParticipantVetoPayload,
  RoomPublicState,
} from '../types/room.dto';
import { getFirestoreDb } from './firebaseConfig';
import { FirestoreRoomRepository } from './firestoreRoomRepository';
import { InMemoryRoomRepository } from './inMemoryRoomRepository';

export type RoomSubscribeCallback = (
  room: RoomPublicState | null,
  error?: Error,
) => void;

export interface RoomRepository {
  createRoom(input: CreateRoomInput): Promise<RoomPublicState>;
  joinRoom(roomCode: string, guestToken: string): Promise<RoomPublicState>;
  leaveRoom(roomCode: string, guestToken: string): Promise<void>;
  startVetoPhase(roomCode: string, hostToken: string): Promise<RoomPublicState>;
  submitVeto(
    roomCode: string,
    guestToken: string,
    veto: ParticipantVetoPayload,
  ): Promise<RoomPublicState>;
  advanceToVoting(
    roomCode: string,
    hostToken: string,
    restaurants: readonly RestaurantCardDTO[],
    baseCriteria?: FilterCriteria,
  ): Promise<RoomPublicState>;
  submitCake531Shortlist(
    roomCode: string,
    guestToken: string,
    selectedIds: readonly string[],
  ): Promise<RoomPublicState>;
  submitCake531FinalPick(
    roomCode: string,
    guestToken: string,
    winnerId: string,
  ): Promise<RoomPublicState>;
  submitStarVote(
    roomCode: string,
    guestToken: string,
    vote: ParticipantStarVote,
  ): Promise<RoomPublicState>;
  settleRoom(roomCode: string, hostToken: string): Promise<RoomPublicState>;
  updateCandidateConfig(
    roomCode: string,
    hostToken: string,
    config: { candidateLimit?: number; nextBatch?: boolean },
  ): Promise<RoomPublicState>;
  switchToWheelMode(
    roomCode: string,
    hostToken: string,
  ): Promise<RoomPublicState>;
  startWheelSpin(
    roomCode: string,
    hostToken: string,
  ): Promise<RoomPublicState>;
  spinFallbackWheel(
    roomCode: string,
    hostToken: string,
  ): Promise<RoomPublicState>;
  restartRoom(roomCode: string, hostToken: string): Promise<RoomPublicState>;
  subscribeRoom(
    roomCode: string,
    onUpdate: RoomSubscribeCallback,
  ): () => void;
}

export function createAnonymousGuestToken(): string {
  const cryptoObj = globalThis.crypto;
  if (cryptoObj && typeof cryptoObj.randomUUID === 'function') {
    return cryptoObj.randomUUID();
  }
  const template = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx';
  return template.replace(/[xy]/g, (ch) => {
    const rand = Math.floor(Math.random() * 16);
    const val = ch === 'x' ? rand : (rand & 0x3) | 0x8;
    return val.toString(16);
  });
}

export function createDefaultRoomRepository(): {
  repository: RoomRepository;
  isLiveFirebase: boolean;
} {
  const db = getFirestoreDb();
  if (db) {
    return {
      repository: new FirestoreRoomRepository(db),
      isLiveFirebase: true,
    };
  }
  return {
    repository: new InMemoryRoomRepository(),
    isLiveFirebase: false,
  };
}
