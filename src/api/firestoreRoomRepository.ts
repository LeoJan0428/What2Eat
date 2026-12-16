import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  setDoc,
  updateDoc,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import {
  applyCake531FinalPick,
  applyCake531Shortlist,
  createCake531State,
  createDefaultFilterCriteria,
  evaluateGroupVetoPool,
  generateRoomCode,
  isRoomExpired,
  isValidRoomCode,
  normalizeRoomCode,
  resolveGroupWheelFallback,
  tallyStarBudgetVotes,
  validateStarVote,
} from '../engine';
import type {
  FilterCriteria,
  GeoPoint,
  GroupGameMode,
  RestaurantCardDTO,
  RoomStatus,
  TravelMode,
} from '../types/restaurant.dto';
import {
  ROOM_MAX_PARTICIPANTS,
  ROOM_TTL_MS,
  type Cake531State,
  type CreateRoomInput,
  type GroupDecisionResult,
  type ParticipantStarVote,
  type ParticipantVetoPayload,
  type RoomBallotPrivate,
  type RoomFallbackReason,
  type RoomParticipantPublic,
  type RoomPublicState,
} from '../types/room.dto';
import type { RoomRepository, RoomSubscribeCallback } from './roomRepository';

interface FirestoreRoomDoc {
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
  cake531: Cake531State | null;
  fallbackReason: RoomFallbackReason | null;
  result: GroupDecisionResult | null;
}

function stripUndefinedDeep<T>(value: T): T {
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

function buildPublicState(
  roomDoc: FirestoreRoomDoc,
  participants: readonly RoomParticipantPublic[],
): RoomPublicState {
  const sorted = [...participants].sort((a, b) => a.seatNumber - b.seatNumber);
  return {
    ...roomDoc,
    participants: sorted,
    totalCount: sorted.length,
    vetoSubmittedCount: sorted.filter((p) => p.hasSubmittedVeto).length,
    votedCount: sorted.filter((p) => p.hasSubmittedVote).length,
  };
}

export class FirestoreRoomRepository implements RoomRepository {
  private readonly db: Firestore;

  constructor(db: Firestore) {
    this.db = db;
  }

  private roomRef(roomCode: string) {
    return doc(this.db, 'rooms', roomCode);
  }

  private participantsCol(roomCode: string) {
    return collection(this.db, 'rooms', roomCode, 'participants');
  }

  private participantRef(roomCode: string, guestToken: string) {
    return doc(this.db, 'rooms', roomCode, 'participants', guestToken);
  }

  private ballotsCol(roomCode: string) {
    return collection(this.db, 'rooms', roomCode, 'ballots');
  }

  private ballotRef(roomCode: string, guestToken: string) {
    return doc(this.db, 'rooms', roomCode, 'ballots', guestToken);
  }

  private async fetchRoomDoc(rawCode: string): Promise<FirestoreRoomDoc> {
    const code = normalizeRoomCode(rawCode);
    if (!isValidRoomCode(code)) {
      throw new Error('房號格式須為 4 碼英數大寫。');
    }
    const snap = await getDoc(this.roomRef(code));
    if (!snap.exists()) {
      throw new Error(`找不到房間 ${code}，請確認房號是否正確。`);
    }
    const data = snap.data() as FirestoreRoomDoc;
    if (isRoomExpired(data.expiresAt, Date.now())) {
      throw new Error(`房間 ${code} 已超過 24 小時效期並自動銷毀。`);
    }
    return data;
  }

  private async fetchParticipants(roomCode: string): Promise<RoomParticipantPublic[]> {
    const snap = await getDocs(this.participantsCol(roomCode));
    return snap.docs.map((d) => d.data() as RoomParticipantPublic);
  }

  private async fetchSnapshotState(rawCode: string): Promise<RoomPublicState> {
    const roomDoc = await this.fetchRoomDoc(rawCode);
    const participants = await this.fetchParticipants(roomDoc.roomCode);
    return buildPublicState(roomDoc, participants);
  }

  private requireHost(roomDoc: FirestoreRoomDoc, hostToken: string): void {
    if (roomDoc.hostToken !== hostToken) {
      throw new Error('僅主揪可執行此操作。');
    }
  }

  private requireCake531State(roomDoc: FirestoreRoomDoc): Cake531State {
    if (roomDoc.status !== 'voting' || roomDoc.gameMode !== 'cake_531' || !roomDoc.cake531) {
      throw new Error('目前不在 2 人 5-3-1 投票階段。');
    }
    return roomDoc.cake531;
  }

  private async allocateUniqueRoomCode(): Promise<string> {
    for (let attempt = 0; attempt < 15; attempt += 1) {
      const candidate = generateRoomCode();
      const existing = await getDoc(this.roomRef(candidate));
      if (!existing.exists()) {
        return candidate;
      }
    }
    throw new Error('無法產生不重複房號，請稍後再試。');
  }

  public async createRoom(input: CreateRoomInput): Promise<RoomPublicState> {
    const now = Date.now();
    const roomCode = await this.allocateUniqueRoomCode();
    const roomDoc: FirestoreRoomDoc = {
      roomCode,
      status: 'lobby',
      hostToken: input.hostToken,
      createdAt: now,
      expiresAt: now + ROOM_TTL_MS,
      maxParticipants: ROOM_MAX_PARTICIPANTS,
      origin: input.origin,
      travelMode: input.travelMode,
      gameMode: null,
      candidates: [],
      cake531: null,
      fallbackReason: null,
      result: null,
    };
    const hostParticipant: RoomParticipantPublic = {
      guestToken: input.hostToken,
      seatNumber: 1,
      isHost: true,
      joinedAt: now,
      hasSubmittedVeto: false,
      hasSubmittedVote: false,
    };

    const batch = writeBatch(this.db);
    batch.set(this.roomRef(roomCode), stripUndefinedDeep(roomDoc));
    batch.set(this.participantRef(roomCode, input.hostToken), stripUndefinedDeep(hostParticipant));
    await batch.commit();

    return buildPublicState(roomDoc, [hostParticipant]);
  }

  public async joinRoom(roomCode: string, guestToken: string): Promise<RoomPublicState> {
    const roomDoc = await this.fetchRoomDoc(roomCode);
    const participants = await this.fetchParticipants(roomDoc.roomCode);
    if (participants.some((p) => p.guestToken === guestToken)) {
      return buildPublicState(roomDoc, participants);
    }
    if (participants.length >= roomDoc.maxParticipants) {
      throw new Error(`房間已達 ${roomDoc.maxParticipants} 人上限。`);
    }
    if (roomDoc.status === 'resolved') {
      throw new Error('此房間已完成開獎。');
    }

    const maxSeat = participants.reduce((max, p) => Math.max(max, p.seatNumber), 0);
    const participant: RoomParticipantPublic = {
      guestToken,
      seatNumber: maxSeat + 1,
      isHost: false,
      joinedAt: Date.now(),
      hasSubmittedVeto: false,
      hasSubmittedVote: false,
    };

    await setDoc(this.participantRef(roomDoc.roomCode, guestToken), stripUndefinedDeep(participant));
    return buildPublicState(roomDoc, [...participants, participant]);
  }

  public async leaveRoom(roomCode: string, guestToken: string): Promise<void> {
    const code = normalizeRoomCode(roomCode);
    if (!isValidRoomCode(code)) {
      return;
    }
    await Promise.all([
      deleteDoc(this.participantRef(code, guestToken)),
      deleteDoc(this.ballotRef(code, guestToken)),
    ]);
  }

  public async startVetoPhase(roomCode: string, hostToken: string): Promise<RoomPublicState> {
    const roomDoc = await this.fetchRoomDoc(roomCode);
    this.requireHost(roomDoc, hostToken);
    if (roomDoc.status !== 'lobby') {
      throw new Error('只有大廳狀態可以進入地雷否決階段。');
    }
    await updateDoc(this.roomRef(roomDoc.roomCode), { status: 'veto' });
    return this.fetchSnapshotState(roomDoc.roomCode);
  }

  public async submitVeto(
    roomCode: string,
    guestToken: string,
    veto: ParticipantVetoPayload,
  ): Promise<RoomPublicState> {
    const roomDoc = await this.fetchRoomDoc(roomCode);
    if (roomDoc.status !== 'veto') {
      throw new Error('目前不在地雷否決階段。');
    }

    const pSnap = await getDoc(this.participantRef(roomDoc.roomCode, guestToken));
    if (!pSnap.exists()) {
      throw new Error('你尚未加入此房間。');
    }

    const ballotSnap = await getDoc(this.ballotRef(roomDoc.roomCode, guestToken));
    const prevStarVotes = ballotSnap.exists()
      ? ((ballotSnap.data() as RoomBallotPrivate).starVotes ?? null)
      : null;

    const nextBallot: RoomBallotPrivate = {
      guestToken,
      veto,
      starVotes: prevStarVotes,
      updatedAt: Date.now(),
    };

    const batch = writeBatch(this.db);
    batch.set(this.ballotRef(roomDoc.roomCode, guestToken), stripUndefinedDeep(nextBallot));
    batch.update(this.participantRef(roomDoc.roomCode, guestToken), { hasSubmittedVeto: true });
    await batch.commit();

    return this.fetchSnapshotState(roomDoc.roomCode);
  }

  public async advanceToVoting(
    roomCode: string,
    hostToken: string,
    restaurants: readonly RestaurantCardDTO[],
    baseCriteria?: FilterCriteria,
  ): Promise<RoomPublicState> {
    const roomDoc = await this.fetchRoomDoc(roomCode);
    this.requireHost(roomDoc, hostToken);
    if (roomDoc.status !== 'veto') {
      throw new Error('目前不在地雷否決階段，無法進入投票。');
    }

    const [participants, ballotsSnap] = await Promise.all([
      this.fetchParticipants(roomDoc.roomCode),
      getDocs(this.ballotsCol(roomDoc.roomCode)),
    ]);
    const sorted = [...participants].sort((a, b) => a.seatNumber - b.seatNumber);
    const vetoes: ParticipantVetoPayload[] = [];
    for (const d of ballotsSnap.docs) {
      const ballot = d.data() as RoomBallotPrivate;
      if (ballot.veto) {
        vetoes.push(ballot.veto);
      }
    }

    const criteria: FilterCriteria = baseCriteria ?? {
      ...createDefaultFilterCriteria(),
      origin: roomDoc.origin,
      travelMode: roomDoc.travelMode,
    };
    const evaluation = evaluateGroupVetoPool(restaurants, criteria, vetoes, sorted.length);
    const cake531 =
      evaluation.gameMode === 'cake_531' && sorted.length >= 2
        ? createCake531State(evaluation.candidates, sorted[0].guestToken, sorted[1].guestToken)
        : null;

    const batch = writeBatch(this.db);
    batch.update(
      this.roomRef(roomDoc.roomCode),
      stripUndefinedDeep({
        status: 'voting',
        gameMode: evaluation.gameMode,
        candidates: evaluation.candidates,
        cake531,
        fallbackReason: evaluation.fallbackReason,
        result: null,
      }),
    );
    for (const participant of sorted) {
      batch.update(this.participantRef(roomDoc.roomCode, participant.guestToken), {
        hasSubmittedVote: false,
      });
    }
    await batch.commit();

    return this.fetchSnapshotState(roomDoc.roomCode);
  }

  public async submitCake531Shortlist(
    roomCode: string,
    guestToken: string,
    selectedIds: readonly string[],
  ): Promise<RoomPublicState> {
    const roomDoc = await this.fetchRoomDoc(roomCode);
    const cake = this.requireCake531State(roomDoc);
    const nextCake = applyCake531Shortlist(cake, guestToken, selectedIds);

    const batch = writeBatch(this.db);
    batch.update(this.roomRef(roomDoc.roomCode), { cake531: stripUndefinedDeep(nextCake) });
    batch.update(this.participantRef(roomDoc.roomCode, guestToken), { hasSubmittedVote: true });
    await batch.commit();

    return this.fetchSnapshotState(roomDoc.roomCode);
  }

  public async submitCake531FinalPick(
    roomCode: string,
    guestToken: string,
    winnerId: string,
  ): Promise<RoomPublicState> {
    const roomDoc = await this.fetchRoomDoc(roomCode);
    const cake = this.requireCake531State(roomDoc);
    const { nextState, result } = applyCake531FinalPick(
      cake,
      guestToken,
      winnerId,
      roomDoc.candidates,
      Date.now(),
    );

    const batch = writeBatch(this.db);
    batch.update(
      this.roomRef(roomDoc.roomCode),
      stripUndefinedDeep({ status: 'resolved', cake531: nextState, result }),
    );
    batch.update(this.participantRef(roomDoc.roomCode, guestToken), { hasSubmittedVote: true });
    await batch.commit();

    return this.fetchSnapshotState(roomDoc.roomCode);
  }

  public async submitStarVote(
    roomCode: string,
    guestToken: string,
    vote: ParticipantStarVote,
  ): Promise<RoomPublicState> {
    const roomDoc = await this.fetchRoomDoc(roomCode);
    if (roomDoc.status !== 'voting' || roomDoc.gameMode !== 'star_budget') {
      throw new Error('目前不在 5 顆星盲投階段。');
    }

    const pSnap = await getDoc(this.participantRef(roomDoc.roomCode, guestToken));
    if (!pSnap.exists()) {
      throw new Error('你尚未加入此房間。');
    }

    const check = validateStarVote(vote, roomDoc.candidates.map((c) => c.id));
    if (!check.valid) {
      throw new Error(check.error ?? '投票格式無效。');
    }

    const ballotSnap = await getDoc(this.ballotRef(roomDoc.roomCode, guestToken));
    const prevVeto = ballotSnap.exists()
      ? ((ballotSnap.data() as RoomBallotPrivate).veto ?? null)
      : null;

    const nextBallot: RoomBallotPrivate = {
      guestToken,
      veto: prevVeto,
      starVotes: { ...vote },
      updatedAt: Date.now(),
    };

    const batch = writeBatch(this.db);
    batch.set(this.ballotRef(roomDoc.roomCode, guestToken), stripUndefinedDeep(nextBallot));
    batch.update(this.participantRef(roomDoc.roomCode, guestToken), { hasSubmittedVote: true });
    await batch.commit();

    return this.fetchSnapshotState(roomDoc.roomCode);
  }

  public async settleRoom(roomCode: string, hostToken: string): Promise<RoomPublicState> {
    const roomDoc = await this.fetchRoomDoc(roomCode);
    this.requireHost(roomDoc, hostToken);
    if (roomDoc.status !== 'voting') {
      throw new Error('只有在投票階段才能進行結算。');
    }
    if (roomDoc.gameMode === 'wheel_fallback') {
      return this.spinFallbackWheel(roomCode, hostToken);
    }
    if (roomDoc.gameMode !== 'star_budget') {
      throw new Error('5-3-1 模式須由第二位夥伴拍板或改轉輪盤。');
    }

    const ballotsSnap = await getDocs(this.ballotsCol(roomDoc.roomCode));
    const ballots: ParticipantStarVote[] = [];
    for (const d of ballotsSnap.docs) {
      const ballot = d.data() as RoomBallotPrivate;
      if (ballot.starVotes) {
        ballots.push(ballot.starVotes);
      }
    }

    const tally = tallyStarBudgetVotes(roomDoc.candidates, ballots, Date.now());
    const updatePayload =
      tally.outcome === 'resolved'
        ? { status: 'resolved', fallbackReason: null, result: tally.result }
        : {
            status: 'voting',
            gameMode: 'wheel_fallback',
            fallbackReason: tally.fallbackReason,
            candidates: tally.tiedCandidates,
            result: null,
          };

    await updateDoc(this.roomRef(roomDoc.roomCode), stripUndefinedDeep(updatePayload));
    return this.fetchSnapshotState(roomDoc.roomCode);
  }

  public async spinFallbackWheel(roomCode: string, hostToken: string): Promise<RoomPublicState> {
    const roomDoc = await this.fetchRoomDoc(roomCode);
    this.requireHost(roomDoc, hostToken);
    if (roomDoc.status !== 'voting') {
      throw new Error('目前無法轉動群體輪盤。');
    }

    const participants = await this.fetchParticipants(roomDoc.roomCode);
    const votedCount = participants.filter((p) => p.hasSubmittedVote).length;
    const reason = roomDoc.fallbackReason ?? 'zero_intersection';
    const result = resolveGroupWheelFallback(
      roomDoc.candidates,
      reason,
      undefined,
      votedCount,
      Math.random,
      Date.now(),
    );
    if (!result) {
      throw new Error('無可用候選餐廳可轉動輪盤。');
    }

    await updateDoc(
      this.roomRef(roomDoc.roomCode),
      stripUndefinedDeep({
        status: 'resolved',
        gameMode: 'wheel_fallback',
        fallbackReason: reason,
        result,
      }),
    );

    return this.fetchSnapshotState(roomDoc.roomCode);
  }

  public async restartRoom(roomCode: string, hostToken: string): Promise<RoomPublicState> {
    const roomDoc = await this.fetchRoomDoc(roomCode);
    this.requireHost(roomDoc, hostToken);

    const [participants, ballotsSnap] = await Promise.all([
      this.fetchParticipants(roomDoc.roomCode),
      getDocs(this.ballotsCol(roomDoc.roomCode)),
    ]);

    const batch = writeBatch(this.db);
    batch.update(this.roomRef(roomDoc.roomCode), {
      status: 'lobby',
      gameMode: null,
      candidates: [],
      cake531: null,
      fallbackReason: null,
      result: null,
    });
    for (const p of participants) {
      batch.update(this.participantRef(roomDoc.roomCode, p.guestToken), {
        hasSubmittedVeto: false,
        hasSubmittedVote: false,
      });
    }
    for (const d of ballotsSnap.docs) {
      batch.delete(d.ref);
    }
    await batch.commit();

    return this.fetchSnapshotState(roomDoc.roomCode);
  }

  public subscribeRoom(roomCode: string, onUpdate: RoomSubscribeCallback): () => void {
    const code = normalizeRoomCode(roomCode);
    if (!isValidRoomCode(code)) {
      onUpdate(null, new Error('房號格式須為 4 碼英數大寫。'));
      return () => {};
    }

    let latestRoomDoc: FirestoreRoomDoc | null = null;
    let latestParticipants: RoomParticipantPublic[] = [];

    const emit = () => {
      if (!latestRoomDoc) {
        onUpdate(null);
        return;
      }
      onUpdate(buildPublicState(latestRoomDoc, latestParticipants));
    };

    const unsubRoom = onSnapshot(
      this.roomRef(code),
      (snap) => {
        latestRoomDoc = snap.exists() ? (snap.data() as FirestoreRoomDoc) : null;
        emit();
      },
      (error) => onUpdate(null, error),
    );

    const unsubParticipants = onSnapshot(
      this.participantsCol(code),
      (snap) => {
        latestParticipants = snap.docs.map((d) => d.data() as RoomParticipantPublic);
        if (latestRoomDoc) {
          emit();
        }
      },
      (error) => onUpdate(null, error),
    );

    return () => {
      unsubRoom();
      unsubParticipants();
    };
  }
}
