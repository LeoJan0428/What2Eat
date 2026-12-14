import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { createDefaultFilterCriteria } from '../engine/filterEngine';
import {
  useDecisionEngine,
  type UseDecisionEngineResult,
} from '../hooks/useDecisionEngine';
import { pruneRecentVisits, useUserPrefsStore } from '../store';
import type {
  FilterCriteria,
  GeoPoint,
  RestaurantCardDTO,
  TravelMode,
} from '../types/restaurant.dto';

export type DecisionResultSource =
  | 'direct'
  | 'tournament'
  | 'wheel'
  | 'reroll'
  | null;

export interface DecisionSessionValue extends UseDecisionEngineResult {
  hasRefreshedTopThree: boolean;
  resultSource: DecisionResultSource;
  activeDecisionToken: number;
  resetFilters: () => void;
  syncTravelMode: (mode: TravelMode) => void;
  selectOriginAndLoad: (point: GeoPoint) => Promise<void>;
  refreshTopThreeOnce: () => void;
}

const DecisionSessionContext = createContext<DecisionSessionValue | null>(null);

export function DecisionSessionProvider({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement {
  const engine = useDecisionEngine();
  const savedOrigin = useUserPrefsStore((s) => s.savedOrigin);
  const travelMode = useUserPrefsStore((s) => s.travelMode);
  const recentVisits = useUserPrefsStore((s) => s.recentVisits);
  const blockedRestaurants = useUserPrefsStore((s) => s.blockedRestaurants);
  const setSavedOrigin = useUserPrefsStore((s) => s.setSavedOrigin);
  const setTravelMode = useUserPrefsStore((s) => s.setTravelMode);

  const [hasRefreshedTopThree, setHasRefreshedTopThree] = useState(false);
  const [resultSource, setResultSource] = useState<DecisionResultSource>(null);
  const [activeDecisionToken, setActiveDecisionToken] = useState(0);

  const blockedIdsKey = useMemo(
    () => blockedRestaurants.map((item) => item.id).join(','),
    [blockedRestaurants],
  );
  const recentIdsKey = useMemo(
    () =>
      pruneRecentVisits(recentVisits)
        .map((item) => item.restaurantId)
        .join(','),
    [recentVisits],
  );

  useEffect(() => {
    const blockedRestaurantIds = blockedIdsKey ? blockedIdsKey.split(',') : [];
    const recentRestaurantIds = recentIdsKey ? recentIdsKey.split(',') : [];
    engine.updateCriteria({
      travelMode,
      blockedRestaurantIds,
      recentRestaurantIds,
    });
    // Sync client preference slices when store updates
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [travelMode, blockedIdsKey, recentIdsKey]);

  const updateCriteria = useCallback(
    (patch: Partial<FilterCriteria>) => {
      setHasRefreshedTopThree(false);
      engine.updateCriteria(patch);
    },
    [engine],
  );

  const resetFilters = useCallback(() => {
    const blockedRestaurantIds = blockedRestaurants.map((item) => item.id);
    const recentRestaurantIds = pruneRecentVisits(recentVisits).map(
      (item) => item.restaurantId,
    );
    setHasRefreshedTopThree(false);
    engine.updateCriteria({
      ...createDefaultFilterCriteria(),
      maxPriceTwd: undefined,
      priceRanges: [],
      mealSlot: undefined,
      availableMinutes: undefined,
      openAtMinute: undefined,
      dayOfWeek: undefined,
      maxTravelMinutes: undefined,
      sensoryTarget: undefined,
      origin: savedOrigin,
      travelMode,
      blockedRestaurantIds,
      recentRestaurantIds,
    });
  }, [blockedRestaurants, engine, recentVisits, savedOrigin, travelMode]);

  const syncTravelMode = useCallback(
    (mode: TravelMode) => {
      setTravelMode(mode);
      engine.updateCriteria({ travelMode: mode });
    },
    [engine, setTravelMode],
  );

  const selectOriginAndLoad = useCallback(
    async (point: GeoPoint) => {
      setSavedOrigin(point);
      setHasRefreshedTopThree(false);
      const radiusMeters = travelMode === 'scooter' ? 2500 : 1200;
      await engine.loadRestaurantsForOrigin(point, radiusMeters);
    },
    [engine, setSavedOrigin, travelMode],
  );

  const refreshTopThreeOnce = useCallback(() => {
    if (hasRefreshedTopThree) {
      return;
    }
    engine.refreshTopThree();
    setHasRefreshedTopThree(true);
  }, [engine, hasRefreshedTopThree]);

  const chooseTournamentSide = useCallback(
    (winnerId: string) => {
      engine.chooseTournamentSide(winnerId);
      setResultSource('tournament');
      setActiveDecisionToken((prev) => prev + 1);
    },
    [engine],
  );

  const selectDirectly = useCallback(
    (restaurant: RestaurantCardDTO) => {
      engine.selectDirectly(restaurant);
      setResultSource('direct');
      setActiveDecisionToken((prev) => prev + 1);
    },
    [engine],
  );

  const spinWheel = useCallback(() => {
    engine.spinWheel();
    setResultSource('wheel');
    setActiveDecisionToken((prev) => prev + 1);
  }, [engine]);

  const selectWheelWinner = useCallback(
    (chosen: RestaurantCardDTO, blameMessage?: string) => {
      engine.selectWheelWinner(chosen, blameMessage);
      setResultSource('wheel');
      setActiveDecisionToken((prev) => prev + 1);
    },
    [engine],
  );

  const triggerRegretReroll = useCallback(() => {
    engine.triggerRegretReroll();
    setResultSource('reroll');
    setActiveDecisionToken((prev) => prev + 1);
  }, [engine]);

  const value: DecisionSessionValue = {
    ...engine,
    hasRefreshedTopThree,
    resultSource,
    activeDecisionToken,
    updateCriteria,
    resetFilters,
    syncTravelMode,
    selectOriginAndLoad,
    refreshTopThreeOnce,
    chooseTournamentSide,
    selectDirectly,
    spinWheel,
    selectWheelWinner,
    triggerRegretReroll,
  };

  return (
    <DecisionSessionContext.Provider value={value}>
      {children}
    </DecisionSessionContext.Provider>
  );
}

export function useDecisionSession(): DecisionSessionValue {
  const ctx = useContext(DecisionSessionContext);
  if (!ctx) {
    throw new Error(
      'useDecisionSession must be used inside DecisionSessionProvider',
    );
  }
  return ctx;
}
