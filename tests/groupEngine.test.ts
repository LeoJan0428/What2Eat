import { YUNTECH_SHOWCASE_RESTAURANTS } from '../src/api/yuntechShowcase';
import {
  applyCake531FinalPick,
  applyCake531Shortlist,
  createCake531State,
  createDefaultFilterCriteria,
  createEmptyVetoPayload,
  evaluateGroupVetoPool,
  generateRoomCode,
  isRoomExpired,
  isValidRoomCode,
  mergeGroupVetoes,
  normalizeRoomCode,
  resolveGroupWheelFallback,
  ROOM_CODE_ALPHABET,
  selectGroupGameMode,
  tallyStarBudgetVotes,
  validateStarVote,
} from '../src/engine';
import type { RestaurantCardDTO } from '../src/types/restaurant.dto';
import type { ParticipantVetoPayload, RoomPublicState } from '../src/types/room.dto';

function makeCandidate(id: string, name: string, walkingTimeMinutes: number): RestaurantCardDTO {
  const base = YUNTECH_SHOWCASE_RESTAURANTS[0];
  return {
    ...base,
    id,
    name,
    walkingTimeMinutes,
  };
}

describe('房號工具與有效期限檢查 (groupEngine)', () => {
  it('產生 4 碼大寫房號且不包含易混淆字元', () => {
    for (let i = 0; i < 30; i += 1) {
      const code = generateRoomCode();
      expect(code).toHaveLength(4);
      expect(isValidRoomCode(code)).toBe(true);
      for (const ch of code) {
        expect(ROOM_CODE_ALPHABET.includes(ch)).toBe(true);
      }
    }
    expect(normalizeRoomCode('  k7m9 ')).toBe('K7M9');
    expect(isValidRoomCode('K7M')).toBe(false);
    expect(isValidRoomCode('k7m9')).toBe(false);
  });

  it('正確判斷房間 24 小時 TTL 過期狀態', () => {
    const expiresAt = 1_700_000_000_000;
    expect(isRoomExpired(expiresAt, expiresAt - 1)).toBe(false);
    expect(isRoomExpired(expiresAt, expiresAt)).toBe(true);
    expect(isRoomExpired(expiresAt, expiresAt + 5000)).toBe(true);
  });
});

describe('F12 群體地雷交集與模式分流', () => {
  it('合併多位成員地雷時正確取聯集並去重，且任一人不吃辣即鎖定不吃辣', () => {
    const base = createDefaultFilterCriteria();
    const vetoA: ParticipantVetoPayload = {
      requiredDietary: ['no_beef'],
      excludedCategories: ['fried', 'noodle'],
      excludedCuisines: ['american'],
      noSpicy: false,
    };
    const vetoB: ParticipantVetoPayload = {
      requiredDietary: ['no_beef', 'no_pork'],
      excludedCategories: ['noodle', 'hotpot'],
      excludedCuisines: ['korean'],
      noSpicy: true,
    };

    const merged = mergeGroupVetoes(base, [vetoA, vetoB]);
    expect(merged.requiredDietary).toEqual(['no_beef', 'no_pork']);
    expect(merged.excludedCategories).toEqual(['fried', 'noodle', 'hotpot']);
    expect(merged.excludedCuisines).toEqual(['american', 'korean']);
    expect(merged.spicePreference).toBe('no_spicy');
  });

  it('2 人且候選 >= 3 家自動選 cake_531；3 人以上選 star_budget；2 人不足 3 家改 star_budget', () => {
    expect(selectGroupGameMode(2, 5)).toBe('cake_531');
    expect(selectGroupGameMode(2, 3)).toBe('cake_531');
    expect(selectGroupGameMode(2, 2)).toBe('star_budget');
    expect(selectGroupGameMode(2, 10)).toBe('star_budget');
    expect(selectGroupGameMode(3, 5)).toBe('star_budget');
    expect(selectGroupGameMode(4, 0)).toBe('wheel_fallback');
  });

  it('地雷篩選支持自訂 10/20 家上限並完整保留 20 家 eligiblePool', () => {
    const base = createDefaultFilterCriteria();
    const tenResult = evaluateGroupVetoPool(
      YUNTECH_SHOWCASE_RESTAURANTS,
      base,
      [createEmptyVetoPayload(), createEmptyVetoPayload()],
      2,
      10,
    );
    expect(tenResult.candidates).toHaveLength(10);
    expect(tenResult.eligiblePool).toHaveLength(20);
    expect(tenResult.gameMode).toBe('star_budget');

    const twentyResult = evaluateGroupVetoPool(
      YUNTECH_SHOWCASE_RESTAURANTS,
      base,
      [createEmptyVetoPayload(), createEmptyVetoPayload(), createEmptyVetoPayload()],
      3,
      20,
    );
    expect(twentyResult.candidates).toHaveLength(20);
    expect(twentyResult.eligiblePool).toHaveLength(20);
    expect(twentyResult.gameMode).toBe('star_budget');
  });

  it('地雷篩選正常保留 3~5 家並分流至對應多人遊戲模式', () => {
    const base = createDefaultFilterCriteria();
    const duoResult = evaluateGroupVetoPool(
      YUNTECH_SHOWCASE_RESTAURANTS,
      base,
      [createEmptyVetoPayload(), createEmptyVetoPayload()],
      2,
    );
    expect(duoResult.candidates.length).toBeGreaterThanOrEqual(3);
    expect(duoResult.candidates.length).toBeLessThanOrEqual(5);
    expect(duoResult.gameMode).toBe('cake_531');
    expect(duoResult.fallbackReason).toBeNull();

    const squadResult = evaluateGroupVetoPool(
      YUNTECH_SHOWCASE_RESTAURANTS,
      base,
      [createEmptyVetoPayload(), createEmptyVetoPayload(), createEmptyVetoPayload()],
      4,
    );
    expect(squadResult.gameMode).toBe('star_budget');
  });

  it('當全員地雷交集為 0 時自動啟動 wheel_fallback 並提供 3~5 家保底候選', () => {
    const base = createDefaultFilterCriteria();
    const impossibleVetoes: ParticipantVetoPayload[] = [
      {
        requiredDietary: ['vegetarian', 'gluten_free', 'low_fat'],
        excludedCategories: [
          'rice',
          'noodle',
          'bento',
          'hotpot',
          'light',
          'fried',
          'breakfast',
        ],
        excludedCuisines: ['taiwanese', 'japanese', 'american'],
        noSpicy: true,
      },
    ];

    const result = evaluateGroupVetoPool(
      YUNTECH_SHOWCASE_RESTAURANTS,
      base,
      impossibleVetoes,
      3,
    );
    expect(result.gameMode).toBe('wheel_fallback');
    expect(result.fallbackReason).toBe('zero_intersection');
    expect(result.candidates.length).toBeGreaterThanOrEqual(3);
    expect(result.candidates.length).toBeLessThanOrEqual(5);
    expect(result.relaxedNotes.some((n) => n.includes('代罪羔羊輪盤'))).toBe(true);
  });
});

describe('F23 雙人 5-3-1 切蛋糕快決流程', () => {
  const five = YUNTECH_SHOWCASE_RESTAURANTS.slice(0, 5);

  it('完整執行 5 -> 3 -> 1 流程並產出決策結果', () => {
    const init = createCake531State(five, 'user-a', 'user-b');
    expect(init.phase).toBe('pick_3');
    expect(init.initialFiveIds).toHaveLength(5);

    const shortlisted = applyCake531Shortlist(init, 'user-a', [
      five[0].id,
      five[2].id,
      five[4].id,
    ]);
    expect(shortlisted.phase).toBe('pick_1');
    expect(shortlisted.shortlistedThreeIds).toEqual([
      five[0].id,
      five[2].id,
      five[4].id,
    ]);

    const final = applyCake531FinalPick(
      shortlisted,
      'user-b',
      five[2].id,
      five,
      1_700_000_123_000,
    );
    expect(final.nextState.phase).toBe('done');
    expect(final.nextState.finalWinnerId).toBe(five[2].id);
    expect(final.result.winner.id).toBe(five[2].id);
    expect(final.result.method).toBe('cake_531');
    expect(final.result.rankings).toHaveLength(3);
  });

  it('阻擋越權選取、數量不符或不在候選內的選項', () => {
    const init = createCake531State(five, 'user-a', 'user-b');
    expect(() =>
      applyCake531Shortlist(init, 'user-b', [five[0].id, five[1].id, five[2].id]),
    ).toThrow();
    expect(() =>
      applyCake531Shortlist(init, 'user-a', [five[0].id, five[1].id]),
    ).toThrow();
    expect(() =>
      applyCake531Shortlist(init, 'user-a', [five[0].id, five[0].id, five[1].id]),
    ).toThrow();

    const step2 = applyCake531Shortlist(init, 'user-a', [
      five[0].id,
      five[1].id,
      five[2].id,
    ]);
    expect(() =>
      applyCake531FinalPick(step2, 'user-a', five[0].id, five),
    ).toThrow();
    expect(() =>
      applyCake531FinalPick(step2, 'user-b', five[4].id, five),
    ).toThrow();
  });

  it('候選 <= 3 家時自動略過選 3 步驟直接進入選最終 1 家', () => {
    const three = five.slice(0, 3);
    const init = createCake531State(three, 'user-a', 'user-b');
    expect(init.phase).toBe('pick_1');
    expect(init.shortlistedThreeIds).toEqual(three.map((r) => r.id));

    const final = applyCake531FinalPick(init, 'user-b', three[1].id, three);
    expect(final.result.winner.id).toBe(three[1].id);
  });
});

describe('F24 五顆星配額盲投與 F7 平手輪盤保底', () => {
  const candidates = [
    makeCandidate('r1', '店家一', 3),
    makeCandidate('r2', '店家二', 5),
    makeCandidate('r3', '店家三', 7),
    makeCandidate('r4', '店家四', 9),
  ];
  const candidateIds = candidates.map((c) => c.id);

  it('驗證星數配額邊界：全押 5 顆與分散配票合法，0 顆/超額/負數/未知店家拒收', () => {
    expect(validateStarVote({ r1: 5 }, candidateIds)).toEqual({
      valid: true,
      totalStars: 5,
    });
    expect(validateStarVote({ r1: 2, r2: 2, r3: 1 }, candidateIds)).toEqual({
      valid: true,
      totalStars: 5,
    });
    expect(validateStarVote({ r1: 0, r2: 0 }, candidateIds).valid).toBe(false);
    expect(validateStarVote({ r1: 3, r2: 3 }, candidateIds).valid).toBe(false);
    expect(validateStarVote({ r1: -1, r2: 4 }, candidateIds).valid).toBe(false);
    expect(validateStarVote({ r1: 1.5, r2: 2 }, candidateIds).valid).toBe(false);
    expect(validateStarVote({ unknown: 3 }, candidateIds).valid).toBe(false);
  });

  it('單一最高票時直接產出排名結果且不含個人票數細節', () => {
    const tally = tallyStarBudgetVotes(
      candidates,
      [{ r1: 3, r2: 2 }, { r2: 4, r3: 1 }, { r2: 2, r4: 3 }],
      1_700_000_456_000,
    );

    expect(tally.outcome).toBe('resolved');
    if (tally.outcome === 'resolved') {
      expect(tally.result.winner.id).toBe('r2');
      expect(tally.result.method).toBe('star_budget');
      expect(tally.result.totalBallotsCounted).toBe(3);
      expect(tally.result.rankings.map((e) => [e.restaurant.id, e.totalStars, e.rank])).toEqual([
        ['r2', 8, 1],
        ['r1', 3, 2],
        ['r4', 3, 2],
        ['r3', 1, 4],
      ]);
    }
  });

  it('最高票平手或 0 票強制結算時切入 tie_wheel_fallback 並可由輪盤決出勝者', () => {
    const tied = tallyStarBudgetVotes(candidates, [
      { r1: 5 },
      { r3: 5 },
    ]);
    expect(tied.outcome).toBe('tie_wheel_fallback');
    if (tied.outcome === 'tie_wheel_fallback') {
      expect(tied.fallbackReason).toBe('tie_breaker');
      expect(tied.tiedCandidates.map((c) => c.id)).toEqual(['r1', 'r3']);

      const wheelResult = resolveGroupWheelFallback(
        tied.tiedCandidates,
        tied.fallbackReason,
        tied.rankings,
        tied.totalBallotsCounted,
        () => 0.75,
      );
      expect(wheelResult).not.toBeNull();
      expect(wheelResult?.winner.id).toBe('r3');
      expect(wheelResult?.method).toBe('wheel_fallback');
      expect(wheelResult?.blameMessage).toBeTruthy();
    }

    const emptyBallots = tallyStarBudgetVotes(candidates, []);
    expect(emptyBallots.outcome).toBe('tie_wheel_fallback');
  });
});

export type _EnsurePublicStateTypeOnlyCheck = RoomPublicState | null;
