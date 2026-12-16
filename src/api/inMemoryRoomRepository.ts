import {
  applyCake531FinalPick,
  applyCake531Shortlist,
  buildJoinedGuestParticipant,
  buildNewRoomPublicState,
  buildRestartedRoomState,
  clampCandidateCount,
  createCake531State,
  createDefaultFilterCriteria,
  createRoomWheelSpin,
  evaluateGroupVetoPool,
  generateRoomCode,
  isRoomExpired,
  isValidRoomCode,
  normalizeRoomCode,
  recomputeRoomCandidateBatch,
  recomputeRoomCounts,
  resolveRoomSpinResult,
  tallyStarBudgetVotes,
  validateStarVote,
} from '../engine';
import type { FilterCriteria, RestaurantCardDTO } from '../types/restaurant.dto';
import type {
  CreateRoomInput,
  ParticipantStarVote,
  ParticipantVetoPayload,
  RoomBallotPrivate,
  RoomPublicState,
} from '../types/room.dto';
import type { RoomRepository, RoomSubscribeCallback } from './roomRepository';

interface InternalRoomRecord {
  publicState: RoomPublicState;
  ballots: Map<string, RoomBallotPrivate>;
}

function clonePublicState(state: RoomPublicState): RoomPublicState {
  return JSON.parse(JSON.stringify(state)) as RoomPublicState;
}

export class InMemoryRoomRepository implements RoomRepository {
  private readonly rooms = new Map<string, InternalRoomRecord>();
  private readonly listeners = new Map<string, Set<RoomSubscribeCallback>>();
  private readonly nowFn: () => number;
  private readonly rngFn: () => number;

  constructor(options?: { nowFn?: () => number; rngFn?: () => number }) {
    this.nowFn = options?.nowFn ?? (() => Date.now());
    this.rngFn = options?.rngFn ?? Math.random;
  }

  private getActiveRecord(roomCode: string): InternalRoomRecord {
    const code = normalizeRoomCode(roomCode);
    if (!isValidRoomCode(code)) {
      throw new Error('房號格式須為 4 碼英數大寫。');
    }
    const record = this.rooms.get(code);
    if (!record) {
      throw new Error(`找不到房間 ${code}，請確認房號是否正確。`);
    }
    if (isRoomExpired(record.publicState.expiresAt, this.nowFn())) {
      throw new Error(`房間 ${code} 已超過 24 小時效期並自動銷毀。`);
    }
    return record;
  }

  private requireHost(record: InternalRoomRecord, hostToken: string): void {
    if (record.publicState.hostToken !== hostToken) {
      throw new Error('僅主揪可執行此操作。');
    }
  }

  private notify(code: string): void {
    const subs = this.listeners.get(code);
    if (!subs || subs.size === 0) {
      return;
    }
    const record = this.rooms.get(code);
    const snapshot = record ? clonePublicState(record.publicState) : null;
    for (const cb of subs) {
      cb(snapshot ? clonePublicState(snapshot) : null);
    }
  }

  private allocateUniqueCode(): string {
    for (let attempt = 0; attempt < 25; attempt += 1) {
      const code = generateRoomCode(this.rngFn);
      if (!this.rooms.has(code)) {
        return code;
      }
    }
    throw new Error('無法產生不重複房號，請稍後再試。');
  }

  public async createRoom(input: CreateRoomInput): Promise<RoomPublicState> {
    const roomCode = this.allocateUniqueCode();
    const publicState = buildNewRoomPublicState(roomCode, input, this.nowFn());
    this.rooms.set(roomCode, { publicState, ballots: new Map() });
    this.notify(roomCode);
    return clonePublicState(publicState);
  }

  public async joinRoom(roomCode: string, guestToken: string): Promise<RoomPublicState> {
    const record = this.getActiveRecord(roomCode);
    const state = record.publicState;
    if (state.participants.some((p) => p.guestToken === guestToken)) {
      return clonePublicState(state);
    }
    if (state.participants.length >= state.maxParticipants) {
      throw new Error(`房間已達 ${state.maxParticipants} 人上限。`);
    }
    if (state.status === 'resolved') {
      throw new Error('此房間已完成開獎。');
    }

    const nextParticipant = buildJoinedGuestParticipant(
      state.participants,
      guestToken,
      this.nowFn(),
    );
    record.publicState = recomputeRoomCounts({
      ...state,
      participants: [...state.participants, nextParticipant],
    });
    this.notify(state.roomCode);
    return clonePublicState(record.publicState);
  }

  public async leaveRoom(roomCode: string, guestToken: string): Promise<void> {
    const code = normalizeRoomCode(roomCode);
    const record = this.rooms.get(code);
    if (!record) {
      return;
    }
    record.ballots.delete(guestToken);
    record.publicState = recomputeRoomCounts({
      ...record.publicState,
      participants: record.publicState.participants.filter(
        (p) => p.guestToken !== guestToken,
      ),
    });
    this.notify(code);
  }

  public async startVetoPhase(
    roomCode: string,
    hostToken: string,
  ): Promise<RoomPublicState> {
    const record = this.getActiveRecord(roomCode);
    this.requireHost(record, hostToken);
    if (record.publicState.status !== 'lobby') {
      throw new Error('只有大廳狀態可以進入地雷否決階段。');
    }

    record.publicState = {
      ...record.publicState,
      status: 'veto',
    };
    this.notify(record.publicState.roomCode);
    return clonePublicState(record.publicState);
  }

  public async submitVeto(
    roomCode: string,
    guestToken: string,
    veto: ParticipantVetoPayload,
  ): Promise<RoomPublicState> {
    const record = this.getActiveRecord(roomCode);
    if (record.publicState.status !== 'veto') {
      throw new Error('目前不在地雷否決階段。');
    }
    const exists = record.publicState.participants.some(
      (p) => p.guestToken === guestToken,
    );
    if (!exists) {
      throw new Error('你尚未加入此房間。');
    }

    const prevBallot = record.ballots.get(guestToken);
    record.ballots.set(guestToken, {
      guestToken,
      veto: {
        requiredDietary: [...veto.requiredDietary],
        excludedCategories: [...veto.excludedCategories],
        excludedCuisines: [...veto.excludedCuisines],
        noSpicy: veto.noSpicy,
      },
      starVotes: prevBallot?.starVotes ?? null,
      updatedAt: this.nowFn(),
    });

    record.publicState = recomputeRoomCounts({
      ...record.publicState,
      participants: record.publicState.participants.map((p) =>
        p.guestToken === guestToken ? { ...p, hasSubmittedVeto: true } : p,
      ),
    });
    this.notify(record.publicState.roomCode);
    return clonePublicState(record.publicState);
  }

  public async advanceToVoting(
    roomCode: string,
    hostToken: string,
    restaurants: readonly RestaurantCardDTO[],
    baseCriteria?: FilterCriteria,
  ): Promise<RoomPublicState> {
    const record = this.getActiveRecord(roomCode);
    this.requireHost(record, hostToken);
    if (record.publicState.status !== 'veto') {
      throw new Error('目前不在地雷否決階段，無法進入投票。');
    }

    const vetoes: ParticipantVetoPayload[] = [];
    for (const ballot of record.ballots.values()) {
      if (ballot.veto) {
        vetoes.push(ballot.veto);
      }
    }

    const criteria: FilterCriteria = baseCriteria ?? {
      ...createDefaultFilterCriteria(),
      origin: record.publicState.origin,
      travelMode: record.publicState.travelMode,
    };

    const evaluation = evaluateGroupVetoPool(
      restaurants,
      criteria,
      vetoes,
      record.publicState.participants.length,
      clampCandidateCount(record.publicState.candidateLimit),
    );

    const cake531 =
      evaluation.gameMode === 'cake_531' &&
      record.publicState.participants.length >= 2
        ? createCake531State(
            evaluation.candidates,
            record.publicState.participants[0].guestToken,
            record.publicState.participants[1].guestToken,
          )
        : null;

    record.publicState = recomputeRoomCounts({
      ...record.publicState,
      status: 'voting',
      gameMode: evaluation.gameMode,
      candidates: evaluation.candidates,
      eligiblePool: evaluation.eligiblePool,
      batchOffset: 0,
      cake531,
      fallbackReason: evaluation.fallbackReason,
      wheelSpin: null,
      result: null,
      participants: record.publicState.participants.map((p) => ({
        ...p,
        hasSubmittedVote: false,
      })),
    });

    this.notify(record.publicState.roomCode);
    return clonePublicState(record.publicState);
  }

  public async submitCake531Shortlist(
    roomCode: string,
    guestToken: string,
    selectedIds: readonly string[],
  ): Promise<RoomPublicState> {
    const record = this.getActiveRecord(roomCode);
    const state = record.publicState;
    if (state.status !== 'voting' || state.gameMode !== 'cake_531' || !state.cake531) {
      throw new Error('目前不在 2 人 5-3-1 投票階段。');
    }

    const nextCake = applyCake531Shortlist(state.cake531, guestToken, selectedIds);
    record.publicState = recomputeRoomCounts({
      ...state,
      cake531: nextCake,
      participants: state.participants.map((p) =>
        p.guestToken === guestToken ? { ...p, hasSubmittedVote: true } : p,
      ),
    });
    this.notify(state.roomCode);
    return clonePublicState(record.publicState);
  }

  public async submitCake531FinalPick(
    roomCode: string,
    guestToken: string,
    winnerId: string,
  ): Promise<RoomPublicState> {
    const record = this.getActiveRecord(roomCode);
    const state = record.publicState;
    if (state.status !== 'voting' || state.gameMode !== 'cake_531' || !state.cake531) {
      throw new Error('目前不在 2 人 5-3-1 投票階段。');
    }

    const { nextState, result } = applyCake531FinalPick(
      state.cake531,
      guestToken,
      winnerId,
      state.candidates,
      this.nowFn(),
    );

    record.publicState = recomputeRoomCounts({
      ...state,
      status: 'resolved',
      cake531: nextState,
      result,
      participants: state.participants.map((p) =>
        p.guestToken === guestToken ? { ...p, hasSubmittedVote: true } : p,
      ),
    });
    this.notify(state.roomCode);
    return clonePublicState(record.publicState);
  }

  public async submitStarVote(
    roomCode: string,
    guestToken: string,
    vote: ParticipantStarVote,
  ): Promise<RoomPublicState> {
    const record = this.getActiveRecord(roomCode);
    const state = record.publicState;
    if (state.status !== 'voting' || state.gameMode !== 'star_budget') {
      throw new Error('目前不在 5 顆星盲投階段。');
    }
    const exists = state.participants.some((p) => p.guestToken === guestToken);
    if (!exists) {
      throw new Error('你尚未加入此房間。');
    }

    const check = validateStarVote(
      vote,
      state.candidates.map((c) => c.id),
    );
    if (!check.valid) {
      throw new Error(check.error ?? '投票格式無效。');
    }

    const prevBallot = record.ballots.get(guestToken);
    record.ballots.set(guestToken, {
      guestToken,
      veto: prevBallot?.veto ?? null,
      starVotes: { ...vote },
      updatedAt: this.nowFn(),
    });

    record.publicState = recomputeRoomCounts({
      ...state,
      participants: state.participants.map((p) =>
        p.guestToken === guestToken ? { ...p, hasSubmittedVote: true } : p,
      ),
    });
    this.notify(state.roomCode);
    return clonePublicState(record.publicState);
  }

  public async settleRoom(
    roomCode: string,
    hostToken: string,
  ): Promise<RoomPublicState> {
    const record = this.getActiveRecord(roomCode);
    this.requireHost(record, hostToken);
    const state = record.publicState;
    if (state.status !== 'voting') {
      throw new Error('只有在投票階段才能進行結算。');
    }
    if (state.gameMode === 'wheel_fallback') {
      return this.spinFallbackWheel(roomCode, hostToken);
    }
    if (state.gameMode !== 'star_budget') {
      throw new Error('5-3-1 模式須由第二位夥伴拍板或改轉輪盤。');
    }

    const ballots: ParticipantStarVote[] = [];
    for (const ballot of record.ballots.values()) {
      if (ballot.starVotes) {
        ballots.push(ballot.starVotes);
      }
    }

    const tally = tallyStarBudgetVotes(state.candidates, ballots, this.nowFn());
    if (tally.outcome === 'resolved') {
      record.publicState = {
        ...state,
        status: 'resolved',
        fallbackReason: null,
        result: tally.result,
      };
    } else {
      record.publicState = {
        ...state,
        status: 'voting',
        gameMode: 'wheel_fallback',
        fallbackReason: tally.fallbackReason,
        candidates: tally.tiedCandidates,
        wheelSpin: null,
        result: null,
      };
    }

    this.notify(state.roomCode);
    return clonePublicState(record.publicState);
  }

  public async updateCandidateConfig(
    roomCode: string,
    hostToken: string,
    config: { candidateLimit?: number; nextBatch?: boolean },
  ): Promise<RoomPublicState> {
    const record = this.getActiveRecord(roomCode);
    this.requireHost(record, hostToken);
    const state = record.publicState;
    if (state.status === 'resolved') {
      throw new Error('本局已開獎，請重開一輪後再調整家數。');
    }
    if (state.status !== 'voting') {
      const nextLimit =
        config.candidateLimit !== undefined
          ? clampCandidateCount(config.candidateLimit)
          : clampCandidateCount(state.candidateLimit);
      record.publicState = { ...state, candidateLimit: nextLimit };
      this.notify(state.roomCode);
      return clonePublicState(record.publicState);
    }
    if (state.wheelSpin) {
      throw new Error('輪盤旋轉中，請等待開獎完成後再調整名單。');
    }
    const pool = state.eligiblePool.length > 0 ? state.eligiblePool : state.candidates;
    if (pool.length === 0) {
      throw new Error('目前沒有可切換的候選餐廳池。');
    }
    const next = recomputeRoomCandidateBatch({
      eligiblePool: pool,
      currentLimit: state.candidateLimit,
      currentOffset: state.batchOffset,
      currentGameMode: state.gameMode,
      participants: state.participants,
      config,
    });
    if (next.shouldResetVotes) {
      for (const [token, ballot] of record.ballots.entries()) {
        record.ballots.set(token, { ...ballot, starVotes: null });
      }
    }
    record.publicState = recomputeRoomCounts({
      ...state,
      candidateLimit: next.candidateLimit,
      batchOffset: next.batchOffset,
      candidates: next.candidates,
      gameMode: next.gameMode,
      cake531: next.cake531,
      wheelSpin: null,
      participants: next.shouldResetVotes
        ? state.participants.map((p) => ({ ...p, hasSubmittedVote: false }))
        : state.participants,
    });
    this.notify(state.roomCode);
    return clonePublicState(record.publicState);
  }

  public async switchToWheelMode(
    roomCode: string,
    hostToken: string,
  ): Promise<RoomPublicState> {
    const record = this.getActiveRecord(roomCode);
    this.requireHost(record, hostToken);
    const state = record.publicState;
    if (state.status !== 'voting' || state.candidates.length === 0) {
      throw new Error('目前無法切換至群體輪盤模式。');
    }
    record.publicState = {
      ...state,
      gameMode: 'wheel_fallback',
      fallbackReason: 'host_selected',
      wheelSpin: null,
      result: null,
    };
    this.notify(state.roomCode);
    return clonePublicState(record.publicState);
  }

  public async startWheelSpin(
    roomCode: string,
    hostToken: string,
  ): Promise<RoomPublicState> {
    const record = this.getActiveRecord(roomCode);
    this.requireHost(record, hostToken);
    const state = record.publicState;
    if (state.status !== 'voting' || state.candidates.length === 0) {
      throw new Error('目前無法轉動群體輪盤。');
    }
    const now = this.nowFn();
    if (state.wheelSpin && now - state.wheelSpin.startedAt < state.wheelSpin.durationMs + 5000) {
      return clonePublicState(state);
    }
    const wheelSpin = createRoomWheelSpin(state.candidates, this.rngFn, now);
    if (!wheelSpin) {
      throw new Error('無可用候選餐廳可轉動輪盤。');
    }
    record.publicState = {
      ...state,
      gameMode: 'wheel_fallback',
      fallbackReason: state.fallbackReason ?? 'host_selected',
      wheelSpin,
    };
    this.notify(state.roomCode);
    return clonePublicState(record.publicState);
  }

  public async spinFallbackWheel(
    roomCode: string,
    hostToken: string,
  ): Promise<RoomPublicState> {
    const record = this.getActiveRecord(roomCode);
    this.requireHost(record, hostToken);
    const state = record.publicState;
    if (state.status !== 'voting') {
      throw new Error('目前無法轉動群體輪盤。');
    }

    const reason = state.fallbackReason ?? 'zero_intersection';
    const result = resolveRoomSpinResult(
      state.candidates,
      state.wheelSpin,
      reason,
      state.votedCount,
      this.rngFn,
      this.nowFn(),
    );
    if (!result) {
      throw new Error('無可用候選餐廳可轉動輪盤。');
    }

    record.publicState = {
      ...state,
      status: 'resolved',
      gameMode: 'wheel_fallback',
      fallbackReason: reason,
      wheelSpin: null,
      result,
    };
    this.notify(state.roomCode);
    return clonePublicState(record.publicState);
  }

  public async restartRoom(roomCode: string, hostToken: string): Promise<RoomPublicState> {
    const record = this.getActiveRecord(roomCode);
    this.requireHost(record, hostToken);
    record.ballots.clear();
    record.publicState = buildRestartedRoomState(record.publicState);
    this.notify(record.publicState.roomCode);
    return clonePublicState(record.publicState);
  }

  public subscribeRoom(
    roomCode: string,
    onUpdate: RoomSubscribeCallback,
  ): () => void {
    const code = normalizeRoomCode(roomCode);
    let set = this.listeners.get(code);
    if (!set) {
      set = new Set();
      this.listeners.set(code, set);
    }
    set.add(onUpdate);

    const record = this.rooms.get(code);
    onUpdate(record ? clonePublicState(record.publicState) : null);

    return () => {
      const current = this.listeners.get(code);
      if (!current) {
        return;
      }
      current.delete(onUpdate);
      if (current.size === 0) {
        this.listeners.delete(code);
      }
    };
  }
}
