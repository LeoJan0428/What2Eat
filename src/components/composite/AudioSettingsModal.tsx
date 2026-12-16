import React from 'react';
import { useFeedback } from '../../context';
import { spacing } from '../../theme';
import { AppBox, AppButton, AppCard, AppChip, AppModal, AppText } from '../primitives';

export interface AudioSettingsModalProps {
  visible: boolean;
  onClose: () => void;
}

const MUSIC_PRESETS = [15, 25, 50, 80] as const;

export function AudioSettingsModal({
  visible,
  onClose,
}: AudioSettingsModalProps): React.ReactElement {
  const {
    preferences,
    canVibrate,
    updatePreferences,
    toggleMusic,
    toggleEffects,
    toggleHaptics,
    activate,
    play,
  } = useFeedback();

  const adjustVolume = (key: 'musicVolume' | 'effectsVolume', delta: number) => {
    activate();
    play('pop');
    updatePreferences({ [key]: preferences[key] + delta });
  };

  return (
    <AppModal
      visible={visible}
      title="聲音與震動"
      variant="sheet"
      onClose={() => {
        play('pop');
        onClose();
      }}
      footer={
        <AppButton
          label="完成"
          variant="gold"
          fullWidth
          onPress={() => {
            play('confirm');
            onClose();
          }}
        />
      }
    >
      <AppCard style={{ marginBottom: spacing.md }}>
        <AppBox
          row
          align="center"
          justify="space-between"
          gap={spacing.sm}
          style={{ marginBottom: spacing.sm }}
        >
          <AppBox flex={1} gap={2}>
            <AppText variant="title" weight="bold">
              背景音樂（Lo-fi）
            </AppText>
            <AppText variant="caption" tone="muted">
              8 小節原創暖調循環，預設音量 25%
            </AppText>
          </AppBox>
          <AppChip
            label={preferences.music ? '開啟中' : '已靜音'}
            tone={preferences.music ? 'default' : 'slate'}
            selected={preferences.music}
            onPress={() => {
              toggleMusic();
              play('pop');
            }}
          />
        </AppBox>

        <AppBox
          row
          align="center"
          justify="space-between"
          gap={spacing.sm}
          style={{ marginBottom: spacing.xs }}
        >
          <AppText variant="caption" weight="semibold">
            音樂音量：{preferences.musicVolume}%
          </AppText>
          <AppBox row align="center" gap={spacing.xs}>
            <AppButton
              label="-5%"
              variant="outline"
              onPress={() => adjustVolume('musicVolume', -5)}
              accessibilityLabel="降低背景音樂音量"
            />
            <AppButton
              label="+5%"
              variant="outline"
              onPress={() => adjustVolume('musicVolume', 5)}
              accessibilityLabel="提高背景音樂音量"
            />
          </AppBox>
        </AppBox>

        <AppBox row wrap gap={spacing.xs}>
          {MUSIC_PRESETS.map((preset) => (
            <AppChip
              key={preset}
              label={`${preset}%`}
              selected={preferences.musicVolume === preset}
              onPress={() => {
                activate();
                play('move');
                updatePreferences({ musicVolume: preset, music: true });
              }}
            />
          ))}
        </AppBox>
      </AppCard>

      <AppCard style={{ marginBottom: spacing.md }}>
        <AppBox
          row
          align="center"
          justify="space-between"
          gap={spacing.sm}
          style={{ marginBottom: spacing.sm }}
        >
          <AppBox flex={1} gap={2}>
            <AppText variant="title" weight="bold">
              互動音效
            </AppText>
            <AppText variant="caption" tone="muted">
              點擊、切換交通、抽獎與開獎提示音
            </AppText>
          </AppBox>
          <AppChip
            label={preferences.effects ? '開啟中' : '已關閉'}
            tone={preferences.effects ? 'default' : 'slate'}
            selected={preferences.effects}
            onPress={() => {
              toggleEffects();
              play('pop');
            }}
          />
        </AppBox>

        <AppBox
          row
          align="center"
          justify="space-between"
          gap={spacing.sm}
          style={{ marginBottom: spacing.xs }}
        >
          <AppText variant="caption" weight="semibold">
            音效音量：{preferences.effectsVolume}%
          </AppText>
          <AppBox row align="center" gap={spacing.xs}>
            <AppButton
              label="-10%"
              variant="outline"
              onPress={() => adjustVolume('effectsVolume', -10)}
              accessibilityLabel="降低互動音效音量"
            />
            <AppButton
              label="+10%"
              variant="outline"
              onPress={() => adjustVolume('effectsVolume', 10)}
              accessibilityLabel="提高互動音效音量"
            />
          </AppBox>
        </AppBox>

        <AppBox row gap={spacing.xs}>
          <AppChip
            label="試聽開獎音效"
            tone="slate"
            onPress={() => {
              activate();
              play('reward');
            }}
          />
          <AppChip
            label="試聽 Munch 音效"
            tone="slate"
            onPress={() => {
              activate();
              play('random');
            }}
          />
        </AppBox>
      </AppCard>

      <AppCard style={{ marginBottom: spacing.sm }}>
        <AppBox row align="center" justify="space-between" gap={spacing.sm}>
          <AppBox flex={1} gap={2}>
            <AppText variant="title" weight="bold">
              觸覺震動回饋
            </AppText>
            <AppText variant="caption" tone="muted">
              {canVibrate
                ? '按鈕點擊與開獎時提供輕微觸覺提示'
                : '目前瀏覽器不支援震動 API，將自動略過'}
            </AppText>
          </AppBox>
          <AppChip
            label={preferences.haptics ? '開啟中' : '已關閉'}
            tone={preferences.haptics ? 'default' : 'slate'}
            selected={preferences.haptics}
            onPress={() => {
              toggleHaptics();
              play('pop');
            }}
          />
        </AppBox>
      </AppCard>

      <AppText variant="label" tone="muted" align="center">
        預設靜音；開啟背景音樂後將於各頁面無縫循環播放。
      </AppText>
    </AppModal>
  );
}
