import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import {
  ArrowRightIcon,
  AudioSettingsModal,
  BoltIcon,
  HomeOriginSection,
  LocationSearchModal,
  LockIcon,
  MunchMascot,
  SparkleIcon,
  SpeakerIcon,
  UsersIcon,
  UtensilsIcon,
} from '../components/composite';
import {
  AppBox,
  AppButton,
  AppModal,
  AppScreen,
  AppText,
} from '../components/primitives';
import { useDecisionSession, useFeedback } from '../context';
import { useLocation } from '../hooks/useLocation';
import type { RootStackParamList } from '../navigation/types';
import { useUserPrefsStore } from '../store';
import { spacing, useAppTheme } from '../theme';
import type { GeoPoint } from '../types/restaurant.dto';

export interface HomeScreenProps {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Home'>;
}

export function HomeScreen({ navigation }: HomeScreenProps): React.ReactElement {
  const theme = useAppTheme();
  const savedOrigin = useUserPrefsStore((s) => s.savedOrigin);
  const travelMode = useUserPrefsStore((s) => s.travelMode);
  const setSavedOrigin = useUserPrefsStore((s) => s.setSavedOrigin);

  const { selectOriginAndLoad, syncTravelMode } = useDecisionSession();
  const { preferences, toggleMusic, activate, play } = useFeedback();
  const { locating, locationError, clearLocationError, requestCurrentLocation } =
    useLocation();

  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [groupPreviewOpen, setGroupPreviewOpen] = useState(false);
  const [audioModalOpen, setAudioModalOpen] = useState(false);

  const handleUseGps = async () => {
    activate();
    play('pop');
    const point = await requestCurrentLocation();
    if (point) {
      setSavedOrigin(point);
      play('confirm');
    } else {
      play('error');
    }
  };

  const handleSelectOrigin = (point: GeoPoint) => {
    clearLocationError();
    setSavedOrigin(point);
    play('confirm');
  };

  const handleStartSolo = () => {
    activate();
    play('confirm');
    void selectOriginAndLoad(savedOrigin);
    navigation.navigate('Recommend');
  };

  return (
    <AppScreen
      padded={false}
      style={{ backgroundColor: theme.munchCanvas }}
      contentContainerStyle={styles.screenContent}
    >
      <AppBox
        row
        align="center"
        justify="space-between"
        bg="munchHeaderBg"
        style={styles.brandBar}
      >
        <AppBox row align="center" gap={7}>
          <AppBox
            bg="primaryGold"
            radius={8}
            align="center"
            justify="center"
            style={styles.logoBadge}
          >
            <UtensilsIcon size={16} />
          </AppBox>
          <AppText style={styles.brandTitle}>What2Eat</AppText>
        </AppBox>

        <AppBox row align="center" gap={spacing.sm}>
          <AppBox row align="center" gap={5}>
            <SparkleIcon size={12} />
            <AppText style={styles.brandTagline}>外食決策所</AppText>
          </AppBox>

          <AppBox
            onPress={() => {
              activate();
              play('pop');
              setAudioModalOpen(true);
            }}
            onLongPress={() => {
              toggleMusic();
              play('pop');
            }}
            bg={preferences.music ? 'munchGoldIconBg' : 'munchSoundBtnBg'}
            borderColor={preferences.music ? 'primaryGold' : 'border'}
            borderWidth={preferences.music ? 1.5 : 1}
            radius={22}
            align="center"
            justify="center"
            accessibilityLabel={
              preferences.music
                ? '聲音與震動設定（背景音樂播放中，長按可快速靜音）'
                : '聲音與震動設定（目前靜音，長按可快速開啟音樂）'
            }
            style={styles.soundButton}
          >
            <SpeakerIcon size={18} active={preferences.music} />
          </AppBox>
        </AppBox>
      </AppBox>

      <AppBox style={styles.body}>
        <AppBox
          bg="munchHeroBg"
          radius={28}
          align="center"
          style={styles.heroCard}
        >
          <AppBox
            bg="munchCardSurface"
            radius={12}
            paddingH={10}
            paddingV={4}
            style={styles.heroPill}
          >
            <AppText style={styles.heroPillText}>開飯提案</AppText>
          </AppBox>

          <AppText tone="ink" style={styles.heroTitle}>
            今天吃什麼？
          </AppText>
          <AppText tone="ink" style={styles.heroSubtitle}>
            選個起點，開飯去！
          </AppText>

          <MunchMascot
            onPress={() => {
              activate();
              play('random');
            }}
          />
        </AppBox>

        <HomeOriginSection
          originLabel={savedOrigin.label}
          travelMode={travelMode}
          locating={locating}
          locationError={locationError}
          onUseGps={() => void handleUseGps()}
          onOpenSearch={() => {
            activate();
            play('pop');
            setLocationModalOpen(true);
          }}
          onSelectTravelMode={(mode) => {
            activate();
            play('move');
            syncTravelMode(mode);
          }}
        />

        <AppBox
          row
          align="center"
          justify="space-between"
          style={styles.sectionHeader}
        >
          <AppBox row align="center" gap={spacing.xs}>
            <AppBox
              bg="primaryLight"
              radius={8}
              align="center"
              justify="center"
              style={styles.stepBadge}
            >
              <AppText tone="ink" style={styles.stepBadgeText}>
                02
              </AppText>
            </AppBox>
            <AppText style={styles.sectionTitle}>怎麼吃？</AppText>
          </AppBox>
          <AppText style={styles.sectionHint}>選個模式</AppText>
        </AppBox>

        <AppBox
          row
          align="center"
          gap={10}
          bg="primaryGold"
          radius={22}
          paddingH={12}
          onPress={handleStartSolo}
          accessibilityLabel="單人快速選餐"
          style={styles.soloCard}
        >
          <AppBox
            bg="munchGoldIconBg"
            radius={18}
            align="center"
            justify="center"
            style={styles.iconSquircle}
          >
            <BoltIcon size={22} />
          </AppBox>
          <AppBox flex={1} gap={2}>
            <AppText tone="ink" style={styles.soloTitle}>
              單人快速選餐
            </AppText>
            <AppText tone="ink" style={styles.soloSubtitle}>
              附近吃什麼，交給我！
            </AppText>
          </AppBox>
          <AppBox
            bg="munchGoldIconBg"
            radius={17}
            align="center"
            justify="center"
            style={styles.arrowCircle}
          >
            <ArrowRightIcon size={18} />
          </AppBox>
        </AppBox>

        <AppBox
          row
          align="center"
          gap={10}
          bg="primaryLight"
          radius={28}
          paddingH={12}
          onPress={() => {
            activate();
            play('pop');
            setGroupPreviewOpen(true);
          }}
          accessibilityLabel="跨手機多人匿名房"
          style={styles.groupCard}
        >
          <AppBox
            radius={18}
            align="center"
            justify="center"
            style={styles.iconSquircle}
          >
            <UsersIcon size={22} />
          </AppBox>
          <AppBox flex={1} gap={3}>
            <AppText tone="ink" style={styles.groupTitle}>
              跨手機多人匿名房
            </AppText>
            <AppText tone="ink" style={styles.groupTag}>
              M2 敬請期待
            </AppText>
          </AppBox>
          <AppBox align="center" justify="center" style={styles.arrowCircle}>
            <LockIcon size={17} />
          </AppBox>
        </AppBox>

        <AppBox row align="center" gap={9} style={styles.footerRow}>
          <AppBox flex={1} bg="munchDivider" style={styles.footerLine} />
          <AppText style={styles.footerText}>少一點猶豫，多一點好吃。</AppText>
          <AppBox flex={1} bg="munchDivider" style={styles.footerLine} />
        </AppBox>
      </AppBox>

      <LocationSearchModal
        visible={locationModalOpen}
        currentOrigin={savedOrigin}
        onClose={() => setLocationModalOpen(false)}
        onSelectOrigin={handleSelectOrigin}
      />

      <AudioSettingsModal
        visible={audioModalOpen}
        onClose={() => setAudioModalOpen(false)}
      />

      <AppModal
        visible={groupPreviewOpen}
        title="跨手機多人匿名房 (M2 預告)"
        variant="dialog"
        onClose={() => {
          play('pop');
          setGroupPreviewOpen(false);
        }}
        footer={
          <AppButton
            label="先用單人快速選餐體驗核心流程"
            variant="gold"
            fullWidth
            onPress={() => {
              setGroupPreviewOpen(false);
              handleStartSolo();
            }}
          />
        }
      >
        <AppText variant="body" style={{ marginBottom: spacing.sm }}>
          多人模式將於 Milestone 2（Ticket-005 / Ticket-006）串接 Firebase Firestore 即時房間：
        </AppText>
        <AppText variant="caption" tone="muted" style={{ marginBottom: spacing.xs }}>
          {'• 主揪產生 4 碼房號與免下載網頁訪客連結 (/room/XXXX)'}
        </AppText>
        <AppText variant="caption" tone="muted" style={{ marginBottom: spacing.xs }}>
          {'• 投票前先執行全員匿名地雷否決，零社交壓力'}
        </AppText>
        <AppText variant="caption" tone="muted">
          {'• 2 人自動切 5-3-1 快決、3 人以上採 5 顆星匿名盲投，平手轉命運輪盤'}
        </AppText>
      </AppModal>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  screenContent: {
    paddingBottom: 20,
  },
  brandBar: {
    minHeight: 54,
    paddingHorizontal: 22,
    paddingVertical: 8,
  },
  logoBadge: {
    width: 27,
    height: 27,
  },
  brandTitle: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '900',
    letterSpacing: -1.1,
  },
  brandTagline: {
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '700',
    letterSpacing: 1.1,
  },
  soundButton: {
    width: 44,
    height: 44,
  },
  body: {
    paddingHorizontal: 22,
    paddingTop: 8,
  },
  heroCard: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 10,
    marginBottom: 14,
  },
  heroPill: {
    marginBottom: 4,
  },
  heroPillText: {
    fontSize: 10,
    lineHeight: 13,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
  heroTitle: {
    fontSize: 36,
    lineHeight: 46,
    fontWeight: '900',
    letterSpacing: -1.4,
  },
  heroSubtitle: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  sectionHeader: {
    marginBottom: 8,
  },
  stepBadge: {
    width: 31,
    height: 25,
  },
  stepBadgeText: {
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '900',
    letterSpacing: 0.15,
  },
  sectionTitle: {
    fontSize: 21,
    lineHeight: 27,
    fontWeight: '900',
    letterSpacing: -0.25,
  },
  sectionHint: {
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '700',
    letterSpacing: 0.35,
  },
  iconSquircle: {
    width: 43,
    height: 43,
  },
  soloCard: {
    minHeight: 72,
    paddingVertical: 12,
    marginBottom: 10,
  },
  soloTitle: {
    fontSize: 20,
    lineHeight: 25,
    fontWeight: '900',
    letterSpacing: -0.25,
  },
  soloSubtitle: {
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '700',
    letterSpacing: 0.13,
  },
  arrowCircle: {
    width: 34,
    height: 34,
  },
  groupCard: {
    minHeight: 70,
    paddingVertical: 12,
    marginBottom: 12,
  },
  groupTitle: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '900',
    letterSpacing: -0.25,
  },
  groupTag: {
    fontSize: 10,
    lineHeight: 14,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  footerRow: {
    height: 22,
    marginTop: 2,
  },
  footerLine: {
    height: 1,
  },
  footerText: {
    fontSize: 10,
    lineHeight: 15,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
});
