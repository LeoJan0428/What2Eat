import type { RestaurantCardDTO } from '../types/restaurant.dto';

export const SCAPEGOAT_MESSAGES: readonly string[] = [
  '系統幫你拍板了，這餐不好吃算演算法的！',
  '命運輪盤已定案，不用再問室友意見了。',
  '選擇困難終結：今天就吃這家，立刻出發！',
  '演算法扛下這局責任，放心走去點餐吧。',
];

export interface TournamentMatch {
  left: RestaurantCardDTO;
  right: RestaurantCardDTO;
}

export interface TournamentState {
  round: number;
  completedMatches: number;
  pool: RestaurantCardDTO[];
  nextRoundWinners: RestaurantCardDTO[];
  currentMatchIndex: number;
  currentMatch: TournamentMatch | null;
  winner: RestaurantCardDTO | null;
}

export interface ScapegoatResult {
  chosen: RestaurantCardDTO;
  blameMessage: string;
}

export function getTopRecommendations(
  candidates: readonly RestaurantCardDTO[],
  count: number = 3,
): RestaurantCardDTO[] {
  const safeCount = Math.min(20, Math.max(1, count));
  return candidates.slice(0, safeCount);
}

export function getAlternativeBatch(
  allScored: readonly RestaurantCardDTO[],
  previouslyShownIds: readonly string[],
  count: number = 3,
): RestaurantCardDTO[] {
  const safeCount = Math.min(20, Math.max(1, count));
  const unseen = allScored.filter(
    (item) => !previouslyShownIds.includes(item.id),
  );
  if (unseen.length >= safeCount) {
    return unseen.slice(0, safeCount);
  }
  const seenFallback = allScored.filter((item) =>
    previouslyShownIds.includes(item.id),
  );
  return [...unseen, ...seenFallback].slice(0, safeCount);
}

function buildMatchAt(
  pool: readonly RestaurantCardDTO[],
  index: number,
): TournamentMatch | null {
  const left = pool[index * 2];
  const right = pool[index * 2 + 1];
  if (!left || !right) {
    return null;
  }
  return { left, right };
}

export function createTournament(
  candidates: readonly RestaurantCardDTO[],
): TournamentState {
  const pool = candidates.slice(0, 20);
  if (pool.length === 0) {
    return {
      round: 1,
      completedMatches: 0,
      pool: [],
      nextRoundWinners: [],
      currentMatchIndex: 0,
      currentMatch: null,
      winner: null,
    };
  }
  if (pool.length === 1) {
    return {
      round: 1,
      completedMatches: 0,
      pool,
      nextRoundWinners: [],
      currentMatchIndex: 0,
      currentMatch: null,
      winner: pool[0],
    };
  }

  return {
    round: 1,
    completedMatches: 0,
    pool,
    nextRoundWinners: [],
    currentMatchIndex: 0,
    currentMatch: buildMatchAt(pool, 0),
    winner: null,
  };
}

export function pickTournamentWinner(
  state: TournamentState,
  winnerId: string,
): TournamentState {
  if (state.winner || !state.currentMatch) {
    return state;
  }

  const chosen =
    state.currentMatch.left.id === winnerId
      ? state.currentMatch.left
      : state.currentMatch.right.id === winnerId
        ? state.currentMatch.right
        : null;

  if (!chosen) {
    return state;
  }

  const updatedWinners = [...state.nextRoundWinners, chosen];
  const nextCompleted = state.completedMatches + 1;
  const nextIndex = state.currentMatchIndex + 1;
  const nextMatch = buildMatchAt(state.pool, nextIndex);

  if (nextMatch) {
    return {
      ...state,
      completedMatches: nextCompleted,
      nextRoundWinners: updatedWinners,
      currentMatchIndex: nextIndex,
      currentMatch: nextMatch,
    };
  }

  const carryBye =
    state.pool.length % 2 === 1 ? [state.pool[state.pool.length - 1]] : [];
  const nextPool = [...updatedWinners, ...carryBye];

  if (nextPool.length === 1) {
    return {
      ...state,
      completedMatches: nextCompleted,
      pool: nextPool,
      nextRoundWinners: [],
      currentMatchIndex: 0,
      currentMatch: null,
      winner: nextPool[0],
    };
  }

  return {
    round: state.round + 1,
    completedMatches: nextCompleted,
    pool: nextPool,
    nextRoundWinners: [],
    currentMatchIndex: 0,
    currentMatch: buildMatchAt(nextPool, 0),
    winner: null,
  };
}

export function spinScapegoatWheel(
  candidates: readonly RestaurantCardDTO[],
  rng: () => number = Math.random,
): ScapegoatResult | null {
  if (candidates.length === 0) {
    return null;
  }
  const safeRoll = Math.min(0.999999, Math.max(0, rng()));
  const index = Math.floor(safeRoll * candidates.length);
  const msgIndex = Math.floor(safeRoll * SCAPEGOAT_MESSAGES.length);
  return {
    chosen: candidates[index],
    blameMessage: SCAPEGOAT_MESSAGES[msgIndex],
  };
}

export function rerollAfterRegret(
  candidates: readonly RestaurantCardDTO[],
  rejected: RestaurantCardDTO,
  rng: () => number = Math.random,
): ScapegoatResult | null {
  const remaining = candidates.filter((item) => item.id !== rejected.id);
  if (remaining.length === 0) {
    return null;
  }

  const primaryRejectedCuisine = rejected.cuisines[0];
  const differentCuisinePool = primaryRejectedCuisine
    ? remaining.filter((item) => item.cuisines[0] !== primaryRejectedCuisine)
    : remaining;

  const targetPool =
    differentCuisinePool.length > 0 ? differentCuisinePool : remaining;
  return spinScapegoatWheel(targetPool, rng);
}
