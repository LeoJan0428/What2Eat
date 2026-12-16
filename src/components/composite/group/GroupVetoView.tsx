import React, { useState } from 'react';
import { spacing } from '../../../theme';
import type { DietaryTag, FoodCategory } from '../../../types/restaurant.dto';
import type { ParticipantVetoPayload, RoomPublicState } from '../../../types/room.dto';
import { AppBox, AppButton, AppCard, AppChip, AppText } from '../../primitives';
import { CandidateCountBar } from '../CandidateCountBar';

export interface GroupVetoViewProps {
  room: RoomPublicState;
  isHost: boolean;
  myVetoSubmitted: boolean;
  loading: boolean;
  onChangeCandidateLimit?: (count: number) => void;
  onSubmitVeto: (veto: ParticipantVetoPayload) => void;
  onAdvanceToVoting: () => void;
}

const DIETARY_OPTIONS: ReadonlyArray<{ key: DietaryTag; label: string }> = [
  { key: 'vegetarian', label: '素食' },
  { key: 'no_beef', label: '不吃牛' },
  { key: 'no_pork', label: '不吃豬' },
  { key: 'gluten_free', label: '無麩質' },
  { key: 'low_fat', label: '減脂' },
];

const EXCLUDE_CATEGORY_OPTIONS: ReadonlyArray<{
  key: FoodCategory;
  label: string;
}> = [
  { key: 'noodle', label: '不要麵' },
  { key: 'rice', label: '不要飯' },
  { key: 'bento', label: '不要便當' },
  { key: 'fried', label: '不要炸物' },
  { key: 'hotpot', label: '不要火鍋' },
  { key: 'campus_canteen', label: '不要學餐' },
];

export function GroupVetoView({
  room,
  isHost,
  myVetoSubmitted,
  loading,
  onChangeCandidateLimit,
  onSubmitVeto,
  onAdvanceToVoting,
}: GroupVetoViewProps): React.ReactElement {
  const [dietary, setDietary] = useState<DietaryTag[]>([]);
  const [excludedCategories, setExcludedCategories] = useState<FoodCategory[]>([]);
  const [noSpicy, setNoSpicy] = useState(false);

  const toggleDietary = (tag: DietaryTag) => {
    setDietary((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag],
    );
  };

  const toggleCategory = (cat: FoodCategory) => {
    setExcludedCategories((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat],
    );
  };

  const handleSubmit = () => {
    onSubmitVeto({
      requiredDietary: dietary,
      excludedCategories,
      excludedCuisines: [],
      noSpicy,
    });
  };

  return (
    <AppBox gap={spacing.md}>
      <AppBox row gap={spacing.xs}>
        {['1. 地雷否決', '2. 匿名投票', '3. 開獎'].map((stepLabel, idx) => (
          <AppBox
            key={stepLabel}
            flex={1}
            bg={idx === 0 ? 'primaryGold' : 'surfaceWarm'}
            borderColor={idx === 0 ? 'ink' : 'border'}
            borderWidth={1.5}
            radius={10}
            paddingV={6}
            align="center"
          >
            <AppText
              variant="label"
              weight="bold"
              tone={idx === 0 ? 'ink' : 'muted'}
              numberOfLines={1}
            >
              {stepLabel}
            </AppText>
          </AppBox>
        ))}
      </AppBox>

      <AppBox row justify="space-between" align="center">
        <AppText variant="h2" weight="bold">
          先排除你的地雷
        </AppText>
        <AppBox
          bg="slateSurface"
          borderColor="slateBorder"
          borderWidth={1}
          radius={99}
          paddingH={10}
          paddingV={4}
        >
          <AppText variant="label" weight="bold">
            {`已匿名提交 ${room.vetoSubmittedCount} / ${room.totalCount} 人`}
          </AppText>
        </AppBox>
      </AppBox>

      <AppBox
        bg="slateSurface"
        borderColor="slateBorder"
        borderWidth={1}
        radius={12}
        padding={spacing.sm}
        gap={spacing.xs}
      >
        <AppText variant="caption" weight="medium">
          {`以下勾選完全匿名，系統只過濾餐廳，不會公開是誰不吃什麼。（每輪候選 ${room.candidateLimit} 家）`}
        </AppText>
        {isHost && onChangeCandidateLimit ? (
          <CandidateCountBar
            label="主揪調整家數："
            value={room.candidateLimit}
            disabled={loading}
            onChange={onChangeCandidateLimit}
          />
        ) : null}
      </AppBox>

      <AppCard retro>
        <AppBox gap={spacing.sm}>
          <AppBox row justify="space-between" align="center">
            <AppText variant="title" weight="bold">
              01 飲食禁忌
            </AppText>
            <AppText variant="label" tone="muted">
              可多選
            </AppText>
          </AppBox>
          <AppBox row wrap gap={spacing.xs}>
            {DIETARY_OPTIONS.map((opt) => (
              <AppChip
                key={opt.key}
                label={opt.label}
                selected={dietary.includes(opt.key)}
                onPress={() => toggleDietary(opt.key)}
              />
            ))}
            <AppChip
              label="不吃辣"
              selected={noSpicy}
              onPress={() => setNoSpicy((prev) => !prev)}
            />
          </AppBox>
        </AppBox>
      </AppCard>

      <AppCard retro>
        <AppBox gap={spacing.sm}>
          <AppText variant="title" weight="bold">
            02 今天絕不吃類別
          </AppText>
          <AppBox row wrap gap={spacing.xs}>
            {EXCLUDE_CATEGORY_OPTIONS.map((opt) => (
              <AppChip
                key={opt.key}
                label={opt.label}
                tone="danger"
                selected={excludedCategories.includes(opt.key)}
                onPress={() => toggleCategory(opt.key)}
              />
            ))}
          </AppBox>
        </AppBox>
      </AppCard>

      <AppBox gap={spacing.sm}>
        <AppButton
          label={
            myVetoSubmitted
              ? '已匿名提交（點此更新地雷）'
              : '送出我的地雷（可略過）'
          }
          variant="gold"
          size="lg"
          fullWidth
          loading={loading}
          onPress={handleSubmit}
        />
        {isHost ? (
          <AppButton
            label="主揪強制進入投票（跳過未填者）"
            variant="outline"
            fullWidth
            disabled={loading}
            onPress={onAdvanceToVoting}
          />
        ) : null}
      </AppBox>
    </AppBox>
  );
}
