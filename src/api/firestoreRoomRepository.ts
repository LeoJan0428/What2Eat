import {
  deleteDoc,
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
  clampCandidateCount,
  createCake531State,
  createDefaultFilterCriteria,
  createRoomWheelSpin,
  evaluateGroupVetoPool,
  isValidRoomCode,
  normalizeRoomCode,
  resolveRoomSpinResult,
  tallyStarBudgetVotes,
  validateStarVote,
} from '../engine';
import type { FilterCriteria, RestaurantCardDTO } from '../types/restaurant.dto';
import {
  ROOM_MAX_PARTICIPANTS,
  ROOM_TTL_MS,
  type Cake531State,
  type CreateRoomInput,
  type ParticipantStarVote,
  type ParticipantVetoPayload,
  type RoomBallotPrivate,
  type RoomParticipantPublic,
  type RoomPublicState,
} from '../types/room.dto';
import {
  allocateFirestoreRoomCode,
  ballotDocRef,
  ballotsCollectionRef,
  buildPublicState,
  commitFirestoreCandidateConfig,
  fetchFirestoreParticipants,
  fetchFirestoreRoomDoc,
  fetchFirestoreSnapshotState,
  participantDocRef,
  participantsCollectionRef,
  roomDocRef,
  stripUndefinedDeep,
  type FirestoreRoomDoc,
} from './firestoreRoomHelpers';
import type { RoomRepository, RoomSubscribeCallback } from './roomRepository';

export class FirestoreRoomRepository implements RoomRepository {
  private readonly db: Firestore;

  constructor(db: Firestore) {
    this.db = db;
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

  public async createRoom(input: CreateRoomInput): Promise<RoomPublicState> {
    const now = Date.now();
    const roomCode = await allocateFirestoreRoomCode(this.db);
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
      eligiblePool: [],
      candidateLimit: clampCandidateCount(input.candidateLimit),
      batchOffset: 0,
      cake531: null,
      fallbackReason: null,
      wheelSpin: null,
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
    batch.set(roomDocRef(this.db, roomCode), stripUndefinedDeep(roomDoc));
    batch.set(
      participantDocRef(this.db, roomCode, input.hostToken),
      stripUndefinedDeep(hostParticipant),
    );
    await batch.commit();

    return buildPublicState(roomDoc, [hostParticipant]);
  }

  public async joinRoom(roomCode: string, guestToken: string): Promise<RoomPublicState> {
    const roomDoc = await fetchFirestoreRoomDoc(this.db, roomCode);
    const participants = await fetchFirestoreParticipants(this.db, roomDoc.roomCode);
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

    await setDoc(
      participantDocRef(this.db, roomDoc.roomCode, guestToken),
      stripUndefinedDeep(participant),
    );
    return buildPublicState(roomDoc, [...participants, participant]);
  }

  public async leaveRoom(roomCode: string, guestToken: string): Promise<void> {
    const code = normalizeRoomCode(roomCode);
    if (!isValidRoomCode(code)) {
      return;
    }
    await Promise.all([
      deleteDoc(participantDocRef(this.db, code, guestToken)),
      deleteDoc(ballotDocRef(this.db, code, guestToken)),
    ]);
  }

  public async startVetoPhase(roomCode: string, hostToken: string): Promise<RoomPublicState> {
    const roomDoc = await fetchFirestoreRoomDoc(this.db, roomCode);
    this.requireHost(roomDoc, hostToken);
    if (roomDoc.status !== 'lobby') {
      throw new Error('只有大廳狀態可以進入地雷否決階段。');
    }
    await updateDoc(roomDocRef(this.db, roomDoc.roomCode), { status: 'veto' });
    return fetchFirestoreSnapshotState(this.db, roomDoc.roomCode);
  }

  public async submitVeto(
    roomCode: string,
    guestToken: string,
    veto: ParticipantVetoPayload,
  ): Promise<RoomPublicState> {
    const roomDoc = await fetchFirestoreRoomDoc(this.db, roomCode);
    if (roomDoc.status !== 'veto') {
      throw new Error('目前不在地雷否決階段。');
    }

    const pSnap = await getDoc(participantDocRef(this.db, roomDoc.roomCode, guestToken));
    if (!pSnap.exists()) {
      throw new Error('你尚未加入此房間。');
    }

    const ballotSnap = await getDoc(ballotDocRef(this.db, roomDoc.roomCode, guestToken));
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
    batch.set(
      ballotDocRef(this.db, roomDoc.roomCode, guestToken),
      stripUndefinedDeep(nextBallot),
    );
    batch.update(participantDocRef(this.db, roomDoc.roomCode, guestToken), {
      hasSubmittedVeto: true,
    });
    await batch.commit();

    return fetchFirestoreSnapshotState(this.db, roomDoc.roomCode);
  }

  public async advanceToVoting(
    roomCode: string,
    hostToken: string,
    restaurants: readonly RestaurantCardDTO[],
    baseCriteria?: FilterCriteria,
  ): Promise<RoomPublicState> {
    const roomDoc = await fetchFirestoreRoomDoc(this.db, roomCode);
    this.requireHost(roomDoc, hostToken);
    if (roomDoc.status !== 'veto') {
      throw new Error('目前不在地雷否決階段，無法進入投票。');
    }

    const [participants, ballotsSnap] = await Promise.all([
      fetchFirestoreParticipants(this.db, roomDoc.roomCode),
      getDocs(ballotsCollectionRef(this.db, roomDoc.roomCode)),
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
    const evaluation = evaluateGroupVetoPool(
      restaurants,
      criteria,
      vetoes,
      sorted.length,
      clampCandidateCount(roomDoc.candidateLimit),
    );
    const cake531 =
      evaluation.gameMode === 'cake_531' && sorted.length >= 2
        ? createCake531State(evaluation.candidates, sorted[0].guestToken, sorted[1].guestToken)
        : null;

    const batch = writeBatch(this.db);
    batch.update(
      roomDocRef(this.db, roomDoc.roomCode),
      stripUndefinedDeep({
        status: 'voting',
        gameMode: evaluation.gameMode,
        candidates: evaluation.candidates,
        eligiblePool: evaluation.eligiblePool,
        batchOffset: 0,
        cake531,
        fallbackReason: evaluation.fallbackReason,
        wheelSpin: null,
        result: null,
      }),
    );
    for (const participant of sorted) {
      batch.update(participantDocRef(this.db, roomDoc.roomCode, participant.guestToken), {
        hasSubmittedVote: false,
      });
    }
    await batch.commit();

    return fetchFirestoreSnapshotState(this.db, roomDoc.roomCode);
  }

  public async submitCake531Shortlist(
    roomCode: string,
    guestToken: string,
    selectedIds: readonly string[],
  ): Promise<RoomPublicState> {
    const roomDoc = await fetchFirestoreRoomDoc(this.db, roomCode);
    const cake = this.requireCake531State(roomDoc);
    const nextCake = applyCake531Shortlist(cake, guestToken, selectedIds);

    const batch = writeBatch(this.db);
    batch.update(roomDocRef(this.db, roomDoc.roomCode), {
      cake531: stripUndefinedDeep(nextCake),
    });
    batch.update(participantDocRef(this.db, roomDoc.roomCode, guestToken), {
      hasSubmittedVote: true,
    });
    await batch.commit();

    return fetchFirestoreSnapshotState(this.db, roomDoc.roomCode);
  }

  public async submitCake531FinalPick(
    roomCode: string,
    guestToken: string,
    winnerId: string,
  ): Promise<RoomPublicState> {
    const roomDoc = await fetchFirestoreRoomDoc(this.db, roomCode);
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
      roomDocRef(this.db, roomDoc.roomCode),
      stripUndefinedDeep({ status: 'resolved', cake531: nextState, result }),
    );
    batch.update(participantDocRef(this.db, roomDoc.roomCode, guestToken), {
      hasSubmittedVote: true,
    });
    await batch.commit();

    return fetchFirestoreSnapshotState(this.db, roomDoc.roomCode);
  }

  public async submitStarVote(
    roomCode: string,
    guestToken: string,
    vote: ParticipantStarVote,
  ): Promise<RoomPublicState> {
    const roomDoc = await fetchFirestoreRoomDoc(this.db, roomCode);
    if (roomDoc.status !== 'voting' || roomDoc.gameMode !== 'star_budget') {
      throw new Error('目前不在 5 顆星盲投階段。');
    }

    const pSnap = await getDoc(participantDocRef(this.db, roomDoc.roomCode, guestToken));
    if (!pSnap.exists()) {
      throw new Error('你尚未加入此房間。');
    }

    const check = validateStarVote(vote, roomDoc.candidates.map((c) => c.id));
    if (!check.valid) {
      throw new Error(check.error ?? '投票格式無效。');
    }

    const ballotSnap = await getDoc(ballotDocRef(this.db, roomDoc.roomCode, guestToken));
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
    batch.set(
      ballotDocRef(this.db, roomDoc.roomCode, guestToken),
      stripUndefinedDeep(nextBallot),
    );
    batch.update(participantDocRef(this.db, roomDoc.roomCode, guestToken), {
      hasSubmittedVote: true,
    });
    await batch.commit();

    return fetchFirestoreSnapshotState(this.db, roomDoc.roomCode);
  }

  public async settleRoom(roomCode: string, hostToken: string): Promise<RoomPublicState> {
    const roomDoc = await fetchFirestoreRoomDoc(this.db, roomCode);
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

    const ballotsSnap = await getDocs(ballotsCollectionRef(this.db, roomDoc.roomCode));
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
            wheelSpin: null,
            result: null,
          };

    await updateDoc(roomDocRef(this.db, roomDoc.roomCode), stripUndefinedDeep(updatePayload));
    return fetchFirestoreSnapshotState(this.db, roomDoc.roomCode);
  }

  public async updateCandidateConfig(
    roomCode: string,
    hostToken: string,
    config: { candidateLimit?: number; nextBatch?: boolean },
  ): Promise<RoomPublicState> {
    const roomDoc = await fetchFirestoreRoomDoc(this.db, roomCode);
    this.requireHost(roomDoc, hostToken);
    if (roomDoc.status === 'resolved') {
      throw new Error('本局已開獎，請重開一輪後再調整家數。');
    }
    if (roomDoc.status !== 'voting') {
      const nextLimit =
        config.candidateLimit !== undefined
          ? clampCandidateCount(config.candidateLimit)
          : clampCandidateCount(roomDoc.candidateLimit);
      await updateDoc(roomDocRef(this.db, roomDoc.roomCode), { candidateLimit: nextLimit });
      return fetchFirestoreSnapshotState(this.db, roomDoc.roomCode);
    }
    return commitFirestoreCandidateConfig(this.db, roomDoc, config);
  }

  public async switchToWheelMode(roomCode: string, hostToken: string): Promise<RoomPublicState> {
    const roomDoc = await fetchFirestoreRoomDoc(this.db, roomCode);
    this.requireHost(roomDoc, hostToken);
    if (roomDoc.status !== 'voting' || roomDoc.candidates.length === 0) {
      throw new Error('目前無法切換至群體輪盤模式。');
    }
    await updateDoc(
      roomDocRef(this.db, roomDoc.roomCode),
      stripUndefinedDeep({
        gameMode: 'wheel_fallback',
        fallbackReason: 'host_selected',
        wheelSpin: null,
        result: null,
      }),
    );
    return fetchFirestoreSnapshotState(this.db, roomDoc.roomCode);
  }

  public async startWheelSpin(roomCode: string, hostToken: string): Promise<RoomPublicState> {
    const roomDoc = await fetchFirestoreRoomDoc(this.db, roomCode);
    this.requireHost(roomDoc, hostToken);
    if (roomDoc.status !== 'voting' || roomDoc.candidates.length === 0) {
      throw new Error('目前無法轉動群體輪盤。');
    }
    const now = Date.now();
    if (roomDoc.wheelSpin && now - roomDoc.wheelSpin.startedAt < roomDoc.wheelSpin.durationMs + 5000) {
      return fetchFirestoreSnapshotState(this.db, roomDoc.roomCode);
    }
    const wheelSpin = createRoomWheelSpin(roomDoc.candidates, Math.random, now);
    if (!wheelSpin) {
      throw new Error('無可用候選餐廳可轉動輪盤。');
    }
    await updateDoc(
      roomDocRef(this.db, roomDoc.roomCode),
      stripUndefinedDeep({
        gameMode: 'wheel_fallback',
        fallbackReason: roomDoc.fallbackReason ?? 'host_selected',
        wheelSpin,
      }),
    );
    return fetchFirestoreSnapshotState(this.db, roomDoc.roomCode);
  }

  public async spinFallbackWheel(roomCode: string, hostToken: string): Promise<RoomPublicState> {
    const roomDoc = await fetchFirestoreRoomDoc(this.db, roomCode);
    this.requireHost(roomDoc, hostToken);
    if (roomDoc.status !== 'voting') {
      throw new Error('目前無法轉動群體輪盤。');
    }

    const participants = await fetchFirestoreParticipants(this.db, roomDoc.roomCode);
    const votedCount = participants.filter((p) => p.hasSubmittedVote).length;
    const reason = roomDoc.fallbackReason ?? 'zero_intersection';
    const result = resolveRoomSpinResult(
      roomDoc.candidates,
      roomDoc.wheelSpin ?? null,
      reason,
      votedCount,
      Math.random,
      Date.now(),
    );
    if (!result) {
      throw new Error('無可用候選餐廳可轉動輪盤。');
    }

    await updateDoc(
      roomDocRef(this.db, roomDoc.roomCode),
      stripUndefinedDeep({
        status: 'resolved',
        gameMode: 'wheel_fallback',
        fallbackReason: reason,
        wheelSpin: null,
        result,
      }),
    );

    return fetchFirestoreSnapshotState(this.db, roomDoc.roomCode);
  }

  public async restartRoom(roomCode: string, hostToken: string): Promise<RoomPublicState> {
    const roomDoc = await fetchFirestoreRoomDoc(this.db, roomCode);
    this.requireHost(roomDoc, hostToken);

    const [participants, ballotsSnap] = await Promise.all([
      fetchFirestoreParticipants(this.db, roomDoc.roomCode),
      getDocs(ballotsCollectionRef(this.db, roomDoc.roomCode)),
    ]);

    const batch = writeBatch(this.db);
    batch.update(roomDocRef(this.db, roomDoc.roomCode), {
      status: 'lobby',
      gameMode: null,
      candidates: [],
      eligiblePool: [],
      batchOffset: 0,
      cake531: null,
      fallbackReason: null,
      wheelSpin: null,
      result: null,
    });
    for (const p of participants) {
      batch.update(participantDocRef(this.db, roomDoc.roomCode, p.guestToken), {
        hasSubmittedVeto: false,
        hasSubmittedVote: false,
      });
    }
    for (const d of ballotsSnap.docs) {
      batch.delete(d.ref);
    }
    await batch.commit();

    return fetchFirestoreSnapshotState(this.db, roomDoc.roomCode);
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
      roomDocRef(this.db, code),
      (snap) => {
        latestRoomDoc = snap.exists() ? (snap.data() as FirestoreRoomDoc) : null;
        emit();
      },
      (error) => onUpdate(null, error),
    );

    const unsubParticipants = onSnapshot(
      participantsCollectionRef(this.db, code),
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
