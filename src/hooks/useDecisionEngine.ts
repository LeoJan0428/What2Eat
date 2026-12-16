import { useCallback, useMemo, useRef, useState } from 'react';
import {
  HybridRestaurantProvider,
  type ProviderFetchResult,
} from '../api/restaurantProvider';
import {
  createTournament,
  pickTournamentWinner,
  rerollAfterRegret,
  spinScapegoatWheel,
  type ScapegoatResult,
  type TournamentState,
} from '../engine/decisionEngine';
import {
  clampCandidateCount,
  createDefaultFilterCriteria,
  filterAndRankRestaurants,
  sliceWrappedCandidates,
} from '../engine/filterEngine';
import { YUNTECH_CENTER } from '../engine/geo';
import type {
  FilterCriteria,
  GeoPoint,
  RestaurantCardDTO,
} from '../types/restaurant.dto';

export type EngineUiStatus = 'idle' | 'loading' | 'ready' | 'empty' | 'error';

export interface UseDecisionEngineResult {
  status: EngineUiStatus;
  errorMessage: string | null;
  dataSource: ProviderFetchResult['source'] | null;
  origin: GeoPoint;
  criteria: FilterCriteria;
  candidateCount: number;
  candidates: RestaurantCardDTO[];
  eligiblePool: RestaurantCardDTO[];
  topThree: RestaurantCardDTO[];
  relaxedNotes: string[];
  totalMatchedBeforeCap: number;
  tournament: TournamentState | null;
  selectedResult: ScapegoatResult | null;
  regretUsed: boolean;
  rerollCount: number;
  loadRestaurantsForOrigin: (
    nextOrigin: GeoPoint,
    radiusMeters?: number,
  ) => Promise<void>;
  updateCriteria: (patch: Partial<FilterCriteria>) => void;
  setCandidateCount: (count: number) => void;
  refreshTopThree: () => void;
  startTournament: () => void;
  chooseTournamentSide: (winnerId: string) => void;
  spinWheel: () => void;
  selectWheelWinner: (chosen: RestaurantCardDTO, blameMessage?: string) => void;
  triggerRegretReroll: () => void;
  selectDirectly: (restaurant: RestaurantCardDTO) => void;
}

export function useDecisionEngine(
  provider?: HybridRestaurantProvider,
): UseDecisionEngineResult {
  const providerRef = useRef<HybridRestaurantProvider>(
    provider ?? new HybridRestaurantProvider(),
  );

  const [origin, setOrigin] = useState<GeoPoint>(YUNTECH_CENTER);
  const [criteria, setCriteria] = useState<FilterCriteria>(() =>
    createDefaultFilterCriteria(),
  );
  const [candidateCount, setCandidateCountState] = useState<number>(5);
  const [rawRestaurants, setRawRestaurants] = useState<RestaurantCardDTO[]>([]);
  const [status, setStatus] = useState<EngineUiStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [dataSource, setDataSource] =
    useState<ProviderFetchResult['source'] | null>(null);
  const [batchOffset, setBatchOffset] = useState<number>(0);
  const [tournament, setTournament] = useState<TournamentState | null>(null);
  const [selectedResult, setSelectedResult] = useState<ScapegoatResult | null>(
    null,
  );
  const [rerollCount, setRerollCount] = useState<number>(0);
  const [seenRerollIds, setSeenRerollIds] = useState<string[]>([]);

  const filterResult = useMemo(
    () =>
      filterAndRankRestaurants(
        rawRestaurants,
        {
          ...criteria,
          origin,
        },
        candidateCount,
      ),
    [rawRestaurants, criteria, origin, candidateCount],
  );

  const eligiblePool = filterResult.eligiblePool;

  const topThree = useMemo(
    () => sliceWrappedCandidates(eligiblePool, batchOffset, candidateCount),
    [eligiblePool, batchOffset, candidateCount],
  );

  const candidates = topThree;

  const loadRestaurantsForOrigin = useCallback(
    async (nextOrigin: GeoPoint, radiusMeters: number = 1200) => {
      setOrigin(nextOrigin);
      setStatus('loading');
      setErrorMessage(null);
      setBatchOffset(0);
      setTournament(null);
      setSelectedResult(null);
      setRerollCount(0);
      setSeenRerollIds([]);

      const response = await providerRef.current.fetchNearbyWithStatus(
        nextOrigin,
        radiusMeters,
      );
      if (response.errorMessage) {
        setRawRestaurants([]);
        setDataSource(response.source);
        setErrorMessage(response.errorMessage);
        setStatus('error');
        return;
      }

      setRawRestaurants(response.restaurants);
      setDataSource(response.source);
      const computed = filterAndRankRestaurants(response.restaurants, {
        ...criteria,
        origin: nextOrigin,
      });
      setStatus(computed.eligiblePool.length === 0 ? 'empty' : 'ready');
    },
    [criteria],
  );

  const updateCriteria = useCallback(
    (patch: Partial<FilterCriteria>) => {
      setCriteria((prev) => {
        const next = { ...prev, ...patch };
        if (rawRestaurants.length > 0) {
          const computed = filterAndRankRestaurants(rawRestaurants, {
            ...next,
            origin,
          });
          setStatus(computed.eligiblePool.length === 0 ? 'empty' : 'ready');
        }
        return next;
      });
      setBatchOffset(0);
      setTournament(null);
    },
    [origin, rawRestaurants],
  );

  const setCandidateCount = useCallback((count: number) => {
    setCandidateCountState(clampCandidateCount(count));
    setBatchOffset(0);
    setTournament(null);
  }, []);

  const refreshTopThree = useCallback(() => {
    setBatchOffset((prev) =>
      eligiblePool.length > 0 ? (prev + candidateCount) % eligiblePool.length : 0,
    );
    setTournament(null);
  }, [candidateCount, eligiblePool.length]);

  const startTournament = useCallback(() => {
    setTournament(createTournament(candidates));
  }, [candidates]);

  const chooseTournamentSide = useCallback((winnerId: string) => {
    setTournament((prev) => {
      if (!prev) {
        return prev;
      }
      const next = pickTournamentWinner(prev, winnerId);
      if (next.winner) {
        setSelectedResult({
          chosen: next.winner,
          blameMessage: '二選一淘汰賽勝出！這間就是今天的主角。',
        });
        setRerollCount(0);
        setSeenRerollIds([]);
      }
      return next;
    });
  }, []);

  const spinWheel = useCallback(() => {
    const targetPool = candidates.length > 0 ? candidates : eligiblePool;
    const picked = spinScapegoatWheel(targetPool);
    if (picked) {
      setSelectedResult(picked);
      setRerollCount(0);
      setSeenRerollIds([]);
    }
  }, [candidates, eligiblePool]);

  const selectWheelWinner = useCallback(
    (chosen: RestaurantCardDTO, blameMessage?: string) => {
      setSelectedResult({
        chosen,
        blameMessage: blameMessage ?? '命運輪盤已定案，不用再問意見了！',
      });
      setRerollCount(0);
      setSeenRerollIds([]);
    },
    [],
  );

  const triggerRegretReroll = useCallback(() => {
    if (!selectedResult || eligiblePool.length <= 1) {
      return;
    }
    const currentId = selectedResult.chosen.id;
    const unseen = eligiblePool.filter(
      (item) => item.id !== currentId && !seenRerollIds.includes(item.id),
    );
    const poolToRoll =
      unseen.length > 0
        ? unseen
        : eligiblePool.filter((item) => item.id !== currentId);

    const rerolled = rerollAfterRegret(poolToRoll, selectedResult.chosen);
    if (rerolled) {
      setSelectedResult(rerolled);
      setRerollCount((prev) => prev + 1);
      setSeenRerollIds((prev) =>
        unseen.length > 0 ? [...prev, currentId] : [currentId],
      );
    }
  }, [eligiblePool, seenRerollIds, selectedResult]);

  const selectDirectly = useCallback((restaurant: RestaurantCardDTO) => {
    setSelectedResult({
      chosen: restaurant,
      blameMessage: '精選直球鎖定！立刻出發吧。',
    });
    setRerollCount(0);
    setSeenRerollIds([]);
  }, []);

  return {
    status,
    errorMessage,
    dataSource,
    origin,
    criteria,
    candidateCount,
    candidates,
    eligiblePool,
    topThree,
    relaxedNotes: filterResult.relaxedNotes,
    totalMatchedBeforeCap: filterResult.totalMatchedBeforeCap,
    tournament,
    selectedResult,
    regretUsed: rerollCount > 0,
    rerollCount,
    loadRestaurantsForOrigin,
    updateCriteria,
    setCandidateCount,
    refreshTopThree,
    startTournament,
    chooseTournamentSide,
    spinWheel,
    selectWheelWinner,
    triggerRegretReroll,
    selectDirectly,
  };
}
