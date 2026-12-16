import {
  collection,
  doc,
  getDoc,
  getDocs,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import {
  clampCandidateCount,
  generateRoomCode,
  isRoomExpired,
  isValidRoomCode,
  normalizeRoomCode,
  recomputeRoomCandidateBatch,
} from '../engine';
import type {
  GeoPoint,
  GroupGameMode,
  RestaurantCardDTO,
  RoomStatus,
  TravelMode,
} from '../types/restaurant.dto';
import type {
  Cake531State,
  GroupDecisionResult,
  RoomFallbackReason,
  RoomParticipantPublic,
  RoomPublicState,
  RoomWheelSpinState,
} from '../types/room.dto';

export interface FirestoreRoomDoc {
  roomCode: string;
  status: RoomStatus;
  hostToken: string;
  createdAt: number;
  expiresAt: number;
  maxParticipants: number;
  origin: GeoPoint;
  travelMode: TravelMode;
  gameMode: GroupGameMode | null;
  candidates: RestaurantCardDTO[];
  eligiblePool?: RestaurantCardDTO[];
  candidateLimit?: number;
  batchOffset?: number;
  cake531: Cake531State | null;
  fallbackReason: RoomFallbackReason | null;
  wheelSpin?: RoomWheelSpinState | null;
  result: GroupDecisionResult | null;
}

export function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (val !== undefined) {
        out[key] = stripUndefinedDeep(val);
      }
    }
    return out as T;
  }
  return value;
}

export function buildPublicState(
  roomDoc: FirestoreRoomDoc,
  participants: readonly RoomParticipantPublic[],
): RoomPublicState {
  const sorted = [...participants].sort((a, b) => a.seatNumber - b.seatNumber);
  return {
    ...roomDoc,
    eligiblePool: roomDoc.eligiblePool ?? roomDoc.candidates ?? [],
    candidateLimit: clampCandidateCount(roomDoc.candidateLimit),
    batchOffset: typeof roomDoc.batchOffset === 'number' ? roomDoc.batchOffset : 0,
    wheelSpin: roomDoc.wheelSpin ?? null,
    participants: sorted,
    totalCount: sorted.length,
    vetoSubmittedCount: sorted.filter((p) => p.hasSubmittedVeto).length,
    votedCount: sorted.filter((p) => p.hasSubmittedVote).length,
  };
}

export function roomDocRef(db: Firestore, roomCode: string) {
  return doc(db, 'rooms', roomCode);
}

export function participantsCollectionRef(db: Firestore, roomCode: string) {
  return collection(db, 'rooms', roomCode, 'participants');
}

export function participantDocRef(db: Firestore, roomCode: string, guestToken: string) {
  return doc(db, 'rooms', roomCode, 'participants', guestToken);
}

export function ballotsCollectionRef(db: Firestore, roomCode: string) {
  return collection(db, 'rooms', roomCode, 'ballots');
}

export function ballotDocRef(db: Firestore, roomCode: string, guestToken: string) {
  return doc(db, 'rooms', roomCode, 'ballots', guestToken);
}

export async function fetchFirestoreRoomDoc(
  db: Firestore,
  rawCode: string,
): Promise<FirestoreRoomDoc> {
  const code = normalizeRoomCode(rawCode);
  if (!isValidRoomCode(code)) {
    throw new Error('房號格式須為 4 碼英數大寫。');
  }
  const snap = await getDoc(roomDocRef(db, code));
  if (!snap.exists()) {
    throw new Error(`找不到房間 ${code}，請確認房號是否正確。`);
  }
  const data = snap.data() as FirestoreRoomDoc;
  if (isRoomExpired(data.expiresAt, Date.now())) {
    throw new Error(`房間 ${code} 已超過 24 小時效期並自動銷毀。`);
  }
  return data;
}

export async function fetchFirestoreParticipants(
  db: Firestore,
  roomCode: string,
): Promise<RoomParticipantPublic[]> {
  const snap = await getDocs(participantsCollectionRef(db, roomCode));
  return snap.docs.map((d) => d.data() as RoomParticipantPublic);
}

export async function fetchFirestoreSnapshotState(
  db: Firestore,
  rawCode: string,
): Promise<RoomPublicState> {
  const roomDoc = await fetchFirestoreRoomDoc(db, rawCode);
  const participants = await fetchFirestoreParticipants(db, roomDoc.roomCode);
  return buildPublicState(roomDoc, participants);
}

export async function allocateFirestoreRoomCode(db: Firestore): Promise<string> {
  for (let attempt = 0; attempt < 15; attempt += 1) {
    const candidate = generateRoomCode();
    const existing = await getDoc(roomDocRef(db, candidate));
    if (!existing.exists()) {
      return candidate;
    }
  }
  throw new Error('無法產生不重複房號，請稍後再試。');
}

export async function commitFirestoreCandidateConfig(
  db: Firestore,
  roomDoc: FirestoreRoomDoc,
  config: { candidateLimit?: number; nextBatch?: boolean },
): Promise<RoomPublicState> {
  if (roomDoc.wheelSpin) {
    throw new Error('輪盤旋轉中，請等待開獎完成後再調整名單。');
  }
  const pool = roomDoc.eligiblePool?.length ? roomDoc.eligiblePool : roomDoc.candidates;
  if (pool.length === 0) {
    throw new Error('目前沒有可切換的候選餐廳池。');
  }
  const [participants, ballotsSnap] = await Promise.all([
    fetchFirestoreParticipants(db, roomDoc.roomCode),
    getDocs(ballotsCollectionRef(db, roomDoc.roomCode)),
  ]);
  const sorted = [...participants].sort((a, b) => a.seatNumber - b.seatNumber);
  const next = recomputeRoomCandidateBatch({
    eligiblePool: pool,
    currentLimit: roomDoc.candidateLimit ?? 5,
    currentOffset: roomDoc.batchOffset ?? 0,
    currentGameMode: roomDoc.gameMode,
    participants: sorted,
    config,
  });
  const batch = writeBatch(db);
  batch.update(
    roomDocRef(db, roomDoc.roomCode),
    stripUndefinedDeep({
      candidateLimit: next.candidateLimit,
      batchOffset: next.batchOffset,
      candidates: next.candidates,
      gameMode: next.gameMode,
      cake531: next.cake531,
      wheelSpin: null,
    }),
  );
  if (next.shouldResetVotes) {
    for (const p of sorted) {
      batch.update(participantDocRef(db, roomDoc.roomCode, p.guestToken), {
        hasSubmittedVote: false,
      });
    }
    for (const d of ballotsSnap.docs) {
      batch.update(d.ref, { starVotes: null, updatedAt: Date.now() });
    }
  }
  await batch.commit();
  return fetchFirestoreSnapshotState(db, roomDoc.roomCode);
}
