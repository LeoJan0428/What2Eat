import { useCallback, useMemo, useRef, useState } from 'react';
import {
  HybridRestaurantProvider,
  type ProviderFetchResult,
} from '../api/restaurantProvider';
import {
  createTournament,
  getAlternativeBatch,
  getTopRecommendations,
  pickTournamentWinner,
  rerollAfterRegret,
  spinScapegoatWheel,
  type ScapegoatResult,
  type TournamentState,
} from '../engine/decisionEngine';
import {
  createDefaultFilterCriteria,
  filterAndRankRestaurants,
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
  candidates: RestaurantCardDTO[];
  topThree: RestaurantCardDTO[];
  relaxedNotes: string[];
  totalMatchedBeforeCap: number;
  tournament: TournamentState | null;
  selectedResult: ScapegoatResult | null;
  regretUsed: boolean;
  loadRestaurantsForOrigin: (
    nextOrigin: GeoPoint,
    radiusMeters?: number,
  ) => Promise<void>;
  updateCriteria: (patch: Partial<FilterCriteria>) => void;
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
  const [rawRestaurants, setRawRestaurants] = useState<RestaurantCardDTO[]>([]);
  const [status, setStatus] = useState<EngineUiStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [dataSource, setDataSource] =
    useState<ProviderFetchResult['source'] | null>(null);
  const [topThreeOffsetIds, setTopThreeOffsetIds] = useState<string[]>([]);
  const [tournament, setTournament] = useState<TournamentState | null>(null);
  const [selectedResult, setSelectedResult] = useState<ScapegoatResult | null>(
    null,
  );
  const [regretUsed, setRegretUsed] = useState<boolean>(false);

  const filterResult = useMemo(
    () =>
      filterAndRankRestaurants(rawRestaurants, {
        ...criteria,
        origin,
      }),
    [rawRestaurants, criteria, origin],
  );

  const topThree = useMemo(() => {
    if (topThreeOffsetIds.length === 0) {
      return getTopRecommendations(filterResult.candidates, 3);
    }
    return getAlternativeBatch(filterResult.candidates, topThreeOffsetIds, 3);
  }, [filterResult.candidates, topThreeOffsetIds]);

  const loadRestaurantsForOrigin = useCallback(
    async (nextOrigin: GeoPoint, radiusMeters: number = 1200) => {
      setOrigin(nextOrigin);
      setStatus('loading');
      setErrorMessage(null);
      setTopThreeOffsetIds([]);
      setTournament(null);
      setSelectedResult(null);
      setRegretUsed(false);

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
      setStatus(computed.candidates.length === 0 ? 'empty' : 'ready');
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
          setStatus(computed.candidates.length === 0 ? 'empty' : 'ready');
        }
        return next;
      });
      setTopThreeOffsetIds([]);
    },
    [origin, rawRestaurants],
  );

  const refreshTopThree = useCallback(() => {
    setTopThreeOffsetIds(topThree.map((item) => item.id));
  }, [topThree]);

  const startTournament = useCallback(() => {
    setTournament(createTournament(filterResult.candidates));
  }, [filterResult.candidates]);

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
        setRegretUsed(false);
      }
      return next;
    });
  }, []);

  const spinWheel = useCallback(() => {
    const picked = spinScapegoatWheel(filterResult.candidates);
    if (picked) {
      setSelectedResult(picked);
      setRegretUsed(false);
    }
  }, [filterResult.candidates]);

  const selectWheelWinner = useCallback(
    (chosen: RestaurantCardDTO, blameMessage?: string) => {
      setSelectedResult({
        chosen,
        blameMessage: blameMessage ?? '命運輪盤已定案，不用再問意見了！',
      });
      setRegretUsed(false);
    },
    [],
  );

  const triggerRegretReroll = useCallback(() => {
    if (regretUsed || !selectedResult) {
      return;
    }
    const rerolled = rerollAfterRegret(
      filterResult.candidates,
      selectedResult.chosen,
    );
    if (rerolled) {
      setSelectedResult(rerolled);
      setRegretUsed(true);
    }
  }, [filterResult.candidates, regretUsed, selectedResult]);

  const selectDirectly = useCallback((restaurant: RestaurantCardDTO) => {
    setSelectedResult({
      chosen: restaurant,
      blameMessage: '精選直球鎖定！立刻出發吧。',
    });
    setRegretUsed(false);
  }, []);

  return {
    status,
    errorMessage,
    dataSource,
    origin,
    criteria,
    candidates: filterResult.candidates,
    topThree,
    relaxedNotes: filterResult.relaxedNotes,
    totalMatchedBeforeCap: filterResult.totalMatchedBeforeCap,
    tournament,
    selectedResult,
    regretUsed,
    loadRestaurantsForOrigin,
    updateCriteria,
    refreshTopThree,
    startTournament,
    chooseTournamentSide,
    spinWheel,
    selectWheelWinner,
    triggerRegretReroll,
    selectDirectly,
  };
}
