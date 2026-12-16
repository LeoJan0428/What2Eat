import type {
  CuisineType,
  DietaryTag,
  FilterCriteria,
  FoodCategory,
  GroupGameMode,
  RestaurantCardDTO,
} from '../types/restaurant.dto';
import {
  CAKE_531_INITIAL_COUNT,
  CAKE_531_SHORTLIST_COUNT,
  ROOM_CODE_LENGTH,
  STAR_BUDGET_PER_PARTICIPANT,
  type Cake531State,
  type GroupDecisionResult,
  type GroupRankingEntry,
  type ParticipantStarVote,
  type ParticipantVetoPayload,
  type RoomFallbackReason,
} from '../types/room.dto';
import { spinScapegoatWheel } from './decisionEngine';
import { clampCandidateCount, filterAndRankRestaurants } from './filterEngine';

export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export interface GroupVetoEvaluation {
  candidates: RestaurantCardDTO[];
  eligiblePool: RestaurantCardDTO[];
  gameMode: GroupGameMode;
  fallbackReason: RoomFallbackReason | null;
  relaxedNotes: string[];
}

export type StarTallyOutcome =
  | {
      outcome: 'resolved';
      result: GroupDecisionResult;
    }
  | {
      outcome: 'tie_wheel_fallback';
      tiedCandidates: RestaurantCardDTO[];
      rankings: GroupRankingEntry[];
      fallbackReason: 'tie_breaker';
      totalBallotsCounted: number;
    };

function dedupeAppend<T>(base: readonly T[] | undefined, extra: readonly T[]): T[] {
  const seen = new Set<T>(base ?? []);
  for (const item of extra) {
    seen.add(item);
  }
  return Array.from(seen);
}

export function generateRoomCode(rng: () => number = Math.random): string {
  let code = '';
  for (let i = 0; i < ROOM_CODE_LENGTH; i += 1) {
    const roll = Math.min(0.999999, Math.max(0, rng()));
    const index = Math.floor(roll * ROOM_CODE_ALPHABET.length);
    code += ROOM_CODE_ALPHABET[index];
  }
  return code;
}

export function normalizeRoomCode(raw: string): string {
  return raw.trim().toUpperCase();
}

export function isValidRoomCode(code: string): boolean {
  return /^[A-Z0-9]{4}$/.test(code);
}

export function isRoomExpired(
  expiresAt: number,
  nowMs: number = Date.now(),
): boolean {
  return nowMs >= expiresAt;
}

export function createEmptyVetoPayload(): ParticipantVetoPayload {
  return {
    requiredDietary: [],
    excludedCategories: [],
    excludedCuisines: [],
    noSpicy: false,
  };
}

export function selectGroupGameMode(
  participantCount: number,
  candidateCount: number,
): GroupGameMode {
  if (candidateCount === 0) {
    return 'wheel_fallback';
  }
  if (
    participantCount === 2 &&
    candidateCount >= CAKE_531_SHORTLIST_COUNT &&
    candidateCount <= CAKE_531_INITIAL_COUNT
  ) {
    return 'cake_531';
  }
  return 'star_budget';
}

export function mergeGroupVetoes(
  baseCriteria: FilterCriteria,
  vetoes: readonly ParticipantVetoPayload[],
): FilterCriteria {
  const requiredDietary: DietaryTag[] = [...baseCriteria.requiredDietary];
  const excludedCategories: FoodCategory[] = [...baseCriteria.excludedCategories];
  const excludedCuisines: CuisineType[] = [...(baseCriteria.excludedCuisines ?? [])];
  let spicePreference = baseCriteria.spicePreference ?? 'any';

  for (const veto of vetoes) {
    for (const tag of veto.requiredDietary) {
      if (!requiredDietary.includes(tag)) {
        requiredDietary.push(tag);
      }
    }
    for (const cat of veto.excludedCategories) {
      if (!excludedCategories.includes(cat)) {
        excludedCategories.push(cat);
      }
    }
    for (const cuisine of veto.excludedCuisines) {
      if (!excludedCuisines.includes(cuisine)) {
        excludedCuisines.push(cuisine);
      }
    }
    if (veto.noSpicy) {
      spicePreference = 'no_spicy';
    }
  }

  return {
    ...baseCriteria,
    requiredDietary,
    excludedCategories,
    excludedCuisines,
    spicePreference,
  };
}

export function evaluateGroupVetoPool(
  restaurants: readonly RestaurantCardDTO[],
  baseCriteria: FilterCriteria,
  vetoes: readonly ParticipantVetoPayload[],
  participantCount: number,
  candidateLimit: number = CAKE_531_INITIAL_COUNT,
): GroupVetoEvaluation {
  const effectiveLimit = clampCandidateCount(candidateLimit);
  const merged = mergeGroupVetoes(baseCriteria, vetoes);
  const primary = filterAndRankRestaurants(
    restaurants,
    merged,
    effectiveLimit,
  );

  if (primary.candidates.length > 0) {
    return {
      candidates: primary.candidates,
      eligiblePool: primary.eligiblePool,
      gameMode: selectGroupGameMode(participantCount, primary.candidates.length),
      fallbackReason: null,
      relaxedNotes: primary.relaxedNotes,
    };
  }

  // Zero-intersection fallback step 1: preserve strict dietary tags, relax category/cuisine/spice vetoes
  const unionDietary = dedupeAppend(
    baseCriteria.requiredDietary,
    vetoes.flatMap((v) => v.requiredDietary),
  );
  const dietaryOnlyCriteria: FilterCriteria = {
    ...baseCriteria,
    requiredDietary: unionDietary,
  };
  const dietaryOnly = filterAndRankRestaurants(
    restaurants,
    dietaryOnlyCriteria,
    effectiveLimit,
  );

  if (dietaryOnly.candidates.length > 0) {
    return {
      candidates: dietaryOnly.candidates,
      eligiblePool: dietaryOnly.eligiblePool,
      gameMode: 'wheel_fallback',
      fallbackReason: 'zero_intersection',
      relaxedNotes: [
        ...dietaryOnly.relaxedNotes,
        '群體地雷交集為 0，已啟動演算法代罪羔羊輪盤保底。',
      ],
    };
  }

  // Zero-intersection fallback step 2: fall back to baseCriteria alone
  const baseFallback = filterAndRankRestaurants(
    restaurants,
    baseCriteria,
    effectiveLimit,
  );

  return {
    candidates: baseFallback.candidates,
    eligiblePool: baseFallback.eligiblePool,
    gameMode: 'wheel_fallback',
    fallbackReason: 'zero_intersection',
    relaxedNotes: [
      ...baseFallback.relaxedNotes,
      '群體地雷交集為 0，已啟動演算法代罪羔羊輪盤保底。',
    ],
  };
}

export function createCake531State(
  candidates: readonly RestaurantCardDTO[],
  pickerAToken: string,
  pickerBToken: string,
): Cake531State {
  const initialFiveIds = candidates
    .slice(0, CAKE_531_INITIAL_COUNT)
    .map((item) => item.id);

  if (initialFiveIds.length <= CAKE_531_SHORTLIST_COUNT) {
    return {
      phase: 'pick_1',
      pickerAToken,
      pickerBToken,
      initialFiveIds,
      shortlistedThreeIds: [...initialFiveIds],
      finalWinnerId: null,
    };
  }

  return {
    phase: 'pick_3',
    pickerAToken,
    pickerBToken,
    initialFiveIds,
    shortlistedThreeIds: [],
    finalWinnerId: null,
  };
}

export function applyCake531Shortlist(
  state: Cake531State,
  actorToken: string,
  selectedIds: readonly string[],
): Cake531State {
  if (state.phase !== 'pick_3') {
    throw new Error('5-3-1 目前不在第一階段，無法挑選 3 家候選餐廳。');
  }
  if (actorToken !== state.pickerAToken) {
    throw new Error('目前輪到第一位夥伴挑選 3 家候選餐廳。');
  }

  const expectedCount = Math.min(
    CAKE_531_SHORTLIST_COUNT,
    state.initialFiveIds.length,
  );
  const uniqueIds = Array.from(new Set(selectedIds));
  if (uniqueIds.length !== selectedIds.length || uniqueIds.length !== expectedCount) {
    throw new Error(`請精確選擇 ${expectedCount} 家不同的餐廳。`);
  }

  const initialSet = new Set(state.initialFiveIds);
  for (const id of uniqueIds) {
    if (!initialSet.has(id)) {
      throw new Error(`所選餐廳 ${id} 不在本局候選清單內。`);
    }
  }

  return {
    ...state,
    phase: 'pick_1',
    shortlistedThreeIds: uniqueIds,
  };
}

export function applyCake531FinalPick(
  state: Cake531State,
  actorToken: string,
  winnerId: string,
  candidates: readonly RestaurantCardDTO[],
  nowMs: number = Date.now(),
): { nextState: Cake531State; result: GroupDecisionResult } {
  if (state.phase !== 'pick_1') {
    throw new Error('5-3-1 目前尚未進入最終拍板階段。');
  }
  if (actorToken !== state.pickerBToken) {
    throw new Error('目前輪到第二位夥伴從 3 家中拍板最終 1 家。');
  }
  if (!state.shortlistedThreeIds.includes(winnerId)) {
    throw new Error('最終選擇必須在已縮圈的 3 家候選餐廳內。');
  }

  const winner = candidates.find((c) => c.id === winnerId);
  if (!winner) {
    throw new Error('找不到最終拍板的餐廳資料。');
  }

  const rankings: GroupRankingEntry[] = [
    { restaurant: winner, totalStars: 1, rank: 1 },
  ];
  for (const id of state.shortlistedThreeIds) {
    if (id === winnerId) {
      continue;
    }
    const item = candidates.find((c) => c.id === id);
    if (item) {
      rankings.push({ restaurant: item, totalStars: 0, rank: 2 });
    }
  }

  return {
    nextState: {
      ...state,
      phase: 'done',
      finalWinnerId: winnerId,
    },
    result: {
      winner,
      rankings,
      method: 'cake_531',
      totalBallotsCounted: 2,
      resolvedAt: nowMs,
    },
  };
}

export function validateStarVote(
  vote: ParticipantStarVote,
  candidateIds: readonly string[],
  budget: number = STAR_BUDGET_PER_PARTICIPANT,
): { valid: boolean; totalStars: number; error?: string } {
  const validSet = new Set(candidateIds);
  let totalStars = 0;

  for (const [id, rawCount] of Object.entries(vote)) {
    if (!validSet.has(id)) {
      return {
        valid: false,
        totalStars: 0,
        error: `投票包含無效的候選餐廳：${id}`,
      };
    }
    if (
      typeof rawCount !== 'number' ||
      !Number.isFinite(rawCount) ||
      !Number.isInteger(rawCount) ||
      rawCount < 0
    ) {
      return {
        valid: false,
        totalStars: 0,
        error: '每家餐廳的星數必須為非負整數。',
      };
    }
    totalStars += rawCount;
  }

  if (totalStars < 1) {
    return {
      valid: false,
      totalStars,
      error: '請至少投出 1 顆星。',
    };
  }
  if (totalStars > budget) {
    return {
      valid: false,
      totalStars,
      error: `每人最多只能投出 ${budget} 顆星。`,
    };
  }

  return { valid: true, totalStars };
}

export function tallyStarBudgetVotes(
  candidates: readonly RestaurantCardDTO[],
  ballots: readonly ParticipantStarVote[],
  nowMs: number = Date.now(),
): StarTallyOutcome {
  const totals = new Map<string, number>();
  for (const candidate of candidates) {
    totals.set(candidate.id, 0);
  }

  for (const ballot of ballots) {
    for (const [restaurantId, stars] of Object.entries(ballot)) {
      if (!totals.has(restaurantId)) {
        continue;
      }
      if (Number.isInteger(stars) && stars > 0) {
        totals.set(restaurantId, (totals.get(restaurantId) ?? 0) + stars);
      }
    }
  }

  const sorted = [...candidates].sort((a, b) => {
    const diff = (totals.get(b.id) ?? 0) - (totals.get(a.id) ?? 0);
    if (diff !== 0) {
      return diff;
    }
    return a.walkingTimeMinutes - b.walkingTimeMinutes;
  });

  const rankings: GroupRankingEntry[] = [];
  let currentRank = 1;
  for (let i = 0; i < sorted.length; i += 1) {
    const item = sorted[i];
    const stars = totals.get(item.id) ?? 0;
    if (i > 0) {
      const prevStars = totals.get(sorted[i - 1].id) ?? 0;
      if (stars < prevStars) {
        currentRank = i + 1;
      }
    }
    rankings.push({
      restaurant: item,
      totalStars: stars,
      rank: currentRank,
    });
  }

  if (rankings.length === 0) {
    return {
      outcome: 'tie_wheel_fallback',
      tiedCandidates: [],
      rankings: [],
      fallbackReason: 'tie_breaker',
      totalBallotsCounted: ballots.length,
    };
  }

  const topStars = rankings[0].totalStars;
  const topTied = rankings
    .filter((entry) => entry.totalStars === topStars)
    .map((entry) => entry.restaurant);

  if (ballots.length === 0 || topStars === 0 || topTied.length > 1) {
    return {
      outcome: 'tie_wheel_fallback',
      tiedCandidates: topTied.length > 0 ? topTied : candidates.slice(0, 5),
      rankings,
      fallbackReason: 'tie_breaker',
      totalBallotsCounted: ballots.length,
    };
  }

  return {
    outcome: 'resolved',
    result: {
      winner: topTied[0],
      rankings,
      method: 'star_budget',
      totalBallotsCounted: ballots.length,
      resolvedAt: nowMs,
    },
  };
}

export function resolveGroupWheelFallback(
  candidates: readonly RestaurantCardDTO[],
  fallbackReason: RoomFallbackReason,
  rankings?: readonly GroupRankingEntry[],
  totalBallotsCounted: number = 0,
  rng: () => number = Math.random,
  nowMs: number = Date.now(),
): GroupDecisionResult | null {
  const spin = spinScapegoatWheel(candidates, rng);
  if (!spin) {
    return null;
  }

  const finalRankings: GroupRankingEntry[] =
    rankings && rankings.length > 0
      ? [...rankings]
      : candidates.map((restaurant, idx) => ({
          restaurant,
          totalStars: 0,
          rank: restaurant.id === spin.chosen.id ? 1 : idx + 2,
        }));

  return {
    winner: spin.chosen,
    rankings: finalRankings,
    method: 'wheel_fallback',
    blameMessage: spin.blameMessage,
    fallbackReason,
    totalBallotsCounted,
    resolvedAt: nowMs,
  };
}
