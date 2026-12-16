import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useEffect, useRef, useState } from 'react';
import { HybridRestaurantProvider } from '../api/restaurantProvider';
import { YUNTECH_SHOWCASE_RESTAURANTS } from '../api/yuntechShowcase';
import {
  GroupCake531View,
  GroupEntryView,
  GroupLobbyView,
  GroupLoadingView,
  GroupResultView,
  GroupStarVoteView,
  GroupVetoView,
  GroupWheelView,
  LocationSearchModal,
} from '../components/composite';
import { AppBox, AppScreen, AppText } from '../components/primitives';
import { useDecisionSession } from '../context';
import { useRoomSubscription } from '../hooks';
import type { RootStackParamList } from '../navigation/types';
import { useUserPrefsStore } from '../store';
import { spacing } from '../theme';
import type { GeoPoint } from '../types/restaurant.dto';
import { DEFAULT_ROOM_CANDIDATE_LIMIT } from '../types/room.dto';

export interface GroupRoomScreenProps {
  navigation: NativeStackNavigationProp<RootStackParamList, 'GroupRoom'>;
  route: RouteProp<RootStackParamList, 'GroupRoom'>;
}

export function GroupRoomScreen({
  navigation,
  route,
}: GroupRoomScreenProps): React.ReactElement {
  const initialCode = route.params?.code;
  const savedOrigin = useUserPrefsStore((s) => s.savedOrigin);
  const travelMode = useUserPrefsStore((s) => s.travelMode);
  const setSavedOrigin = useUserPrefsStore((s) => s.setSavedOrigin);
  const { syncTravelMode } = useDecisionSession();

  const {
    guestToken,
    activeRoomCode,
    isLiveFirebase,
    loading,
    error,
    snapshot,
    createRoom,
    joinRoom,
    leaveRoom,
    startVeto,
    submitVeto,
    advanceToVoting,
    updateCandidateConfig,
    switchToWheelMode,
    startWheelSpin,
    submitCake531Shortlist,
    submitCake531FinalPick,
    submitStarVote,
    settleRoom,
    spinFallbackWheel,
    restartRoom,
    clearError,
  } = useRoomSubscription();

  const providerRef = useRef(new HybridRestaurantProvider());
  const autoJoinedCodeRef = useRef<string | null>(null);
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [preparingPool, setPreparingPool] = useState(false);
  const [preferredCandidateLimit, setPreferredCandidateLimit] = useState<number>(
    DEFAULT_ROOM_CANDIDATE_LIMIT,
  );

  useEffect(() => {
    if (initialCode && autoJoinedCodeRef.current !== initialCode) {
      autoJoinedCodeRef.current = initialCode;
      void joinRoom(initialCode);
    }
  }, [initialCode, joinRoom]);

  const handleBackOrLeave = () => {
    if (activeRoomCode) {
      void leaveRoom();
    }
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('Home');
    }
  };

  const handleAdvanceToVoting = async () => {
    if (!snapshot) {
      return;
    }
    setPreparingPool(true);
    try {
      const radiusMeters = snapshot.room.travelMode === 'scooter' ? 2500 : 1200;
      const fetched = await providerRef.current.fetchNearbyWithStatus(
        snapshot.room.origin,
        radiusMeters,
      );
      const pool =
        fetched.restaurants.length > 0
          ? fetched.restaurants
          : YUNTECH_SHOWCASE_RESTAURANTS;
      await advanceToVoting(pool);
    } finally {
      setPreparingPool(false);
    }
  };

  const handleSelectOrigin = (point: GeoPoint) => {
    setSavedOrigin(point);
  };

  const room = snapshot?.room ?? null;
  const headerTitle = !room
    ? initialCode
      ? '加入房間'
      : '多人匿名揪團'
    : room.status === 'resolved'
      ? '開獎結果'
      : room.status === 'voting' && room.gameMode === 'star_budget'
        ? '匿名盲投'
        : '多人匿名揪團';

  const headerSubtitle = room ? `房號 ${room.roomCode}` : 'What2Eat M2';

  const renderBody = () => {
    if ((loading && !room) || preparingPool) {
      return <GroupLoadingView onCancel={handleBackOrLeave} />;
    }

    if (!room || !snapshot) {
      return (
        <GroupEntryView
          origin={savedOrigin}
          travelMode={travelMode}
          candidateLimit={preferredCandidateLimit}
          loading={loading}
          errorMessage={error}
          isLiveFirebase={isLiveFirebase}
          onChangeTravelMode={syncTravelMode}
          onChangeCandidateLimit={setPreferredCandidateLimit}
          onOpenLocationModal={() => setLocationModalOpen(true)}
          onCreateRoom={() =>
            void createRoom(savedOrigin, travelMode, preferredCandidateLimit)
          }
          onJoinRoom={(code) => void joinRoom(code)}
          onClearError={clearError}
        />
      );
    }

    if (room.status === 'lobby') {
      return (
        <GroupLobbyView
          room={room}
          isHost={snapshot.isHost}
          loading={loading}
          onChangeCandidateLimit={(count) =>
            void updateCandidateConfig({ candidateLimit: count })
          }
          onStartVeto={() => void startVeto()}
        />
      );
    }

    if (room.status === 'veto') {
      return (
        <GroupVetoView
          room={room}
          isHost={snapshot.isHost}
          myVetoSubmitted={snapshot.myVetoSubmitted}
          loading={loading}
          onChangeCandidateLimit={(count) =>
            void updateCandidateConfig({ candidateLimit: count })
          }
          onSubmitVeto={(veto) => void submitVeto(veto)}
          onAdvanceToVoting={() => void handleAdvanceToVoting()}
        />
      );
    }

    if (room.status === 'voting') {
      if (room.gameMode === 'cake_531') {
        return (
          <GroupCake531View
            room={room}
            guestToken={guestToken}
            isHost={snapshot.isHost}
            loading={loading}
            onSubmitShortlist={(ids) => void submitCake531Shortlist(ids)}
            onSubmitFinalPick={(id) => void submitCake531FinalPick(id)}
            onChangeCandidateLimit={(count) =>
              void updateCandidateConfig({ candidateLimit: count })
            }
            onNextBatch={() => void updateCandidateConfig({ nextBatch: true })}
            onSwitchToWheel={() => void switchToWheelMode()}
          />
        );
      }

      if (room.gameMode === 'wheel_fallback') {
        return (
          <GroupWheelView
            room={room}
            isHost={snapshot.isHost}
            loading={loading}
            onStartWheelSpin={() => void startWheelSpin()}
            onFinalizeWheelSpin={() => void spinFallbackWheel()}
            onChangeCandidateLimit={(count) =>
              void updateCandidateConfig({ candidateLimit: count })
            }
            onNextBatch={() => void updateCandidateConfig({ nextBatch: true })}
          />
        );
      }

      return (
        <GroupStarVoteView
          room={room}
          isHost={snapshot.isHost}
          myVoteSubmitted={snapshot.myVoteSubmitted}
          loading={loading}
          reconnectingMessage={error}
          onSubmitStarVote={(vote) => void submitStarVote(vote)}
          onSettleRoom={() => void settleRoom()}
          onChangeCandidateLimit={(count) =>
            void updateCandidateConfig({ candidateLimit: count })
          }
          onNextBatch={() => void updateCandidateConfig({ nextBatch: true })}
          onSwitchToWheel={() => void switchToWheelMode()}
        />
      );
    }

    return (
      <GroupResultView
        room={room}
        isHost={snapshot.isHost}
        loading={loading}
        onRestartRoom={() => void restartRoom()}
      />
    );
  };

  return (
    <AppScreen
      title={headerTitle}
      subtitle={headerSubtitle}
      onBack={handleBackOrLeave}
      onClose={handleBackOrLeave}
    >
      {error && room && !(room.status === 'voting' && room.gameMode === 'star_budget') ? (
        <AppBox
          bg="primaryLight"
          borderColor="danger"
          borderWidth={1.5}
          radius={12}
          padding={spacing.sm}
          row
          align="center"
          justify="space-between"
          gap={spacing.sm}
          style={{ marginBottom: spacing.md }}
        >
          <AppText variant="caption" weight="bold" tone="danger" style={{ flex: 1 }}>
            {error}
          </AppText>
          <AppBox onPress={clearError} padding={spacing.xs}>
            <AppText variant="label" weight="bold">
              ✕
            </AppText>
          </AppBox>
        </AppBox>
      ) : null}

      {renderBody()}

      <LocationSearchModal
        visible={locationModalOpen}
        currentOrigin={savedOrigin}
        onClose={() => setLocationModalOpen(false)}
        onSelectOrigin={handleSelectOrigin}
      />
    </AppScreen>
  );
}
